# Repro

`PostGraphileConnectionFilterPreset` exposes `filter` on a connection backed by
a SQL set-returning function, but applying that filter crashes the Grafast plan.

Requirements: Node 22 and local PostgreSQL on `127.0.0.1:5432` with a
`postgres` superuser role.

## Versions

- `postgraphile@5.0.0-rc.10`
- `graphile@5.0.0-rc.6`
- `postgraphile-plugin-connection-filter@3.0.0-rc.3`
- `@graphile/simplify-inflection@8.0.0-rc.5`

## Repro

```bash
yarn
PORT=5708 ./scripts/repro.sh
```

The schema exposes a computed connection:

```sql
create function app_api.asset__my_wallet()
  returns setof asset.wallet
  language sql
  security definer
as $$
  select ...
$$;
```

The important detail is that the function is not marked `STABLE`; PostgreSQL
treats it as `VOLATILE`. The unfiltered connection still works, but adding
`filter` crashes the Grafast plan.

This query works:

```graphql
query {
  appApiAssetMyWallet {
    nodes {
      balance
      segment { code }
    }
  }
}
```

These fail:

```graphql
query {
  appApiAssetMyWallet(filter: { segmentId: { equalTo: 1 } }) {
    nodes { balance }
  }
}
```

```graphql
query {
  appApiAssetMyWallet(
    filter: { segment: { code: { equalTo: "main" } } }
  ) {
    nodes { balance }
  }
}
```

## Expected

Either:

- the filter should work on a function-backed connection, or
- unsupported `filter` args should not be exposed for that field, or
- the request should fail with a clear user-facing validation/planning error.

## Actual

The unfiltered query returns rows, but both scalar and relation filters fail at
runtime with an internal Grafast planning error:

```text
PgSelect<asset__my_wallet(mutation)>[...] may not depend on ApplyInput[...] as it would create an invalid heirarchy (for example a cycle or an unreachable path through the graph).
```

The stack points through `postgraphile-plugin-connection-filter`:

```text
at PgSelectStep.addUnaryDependency (.../grafast/dist/step.js:415:47)
at .../postgraphile-plugin-connection-filter/dist/PgConnectionArgFilterPlugin.js:327:46
at processAfter (.../grafast/dist/operationPlan-input.js:204:28)
at Object.autoApply (.../grafast/dist/operationPlan-input.js:106:17)
```

Observed `./scripts/repro.sh` summary:

```json
{
  "results": [
    { "name": "noFilter", "status": 200, "count": 4, "errors": null },
    {
      "name": "scalarFilter",
      "status": 200,
      "count": null,
      "errors": ["An error occurred (logged with hash: '...', id: '...')"]
    },
    {
      "name": "relationFilter",
      "status": 200,
      "count": null,
      "errors": ["An error occurred (logged with hash: '...', id: '...')"]
    }
  ]
}
```
