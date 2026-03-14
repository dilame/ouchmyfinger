# Repro

`PgSimplifyInflectionPreset` + `PostGraphileConnectionFilterPreset` let a relation naming conflict in one table affect unrelated schema generation.

Requirements: Node 22 and local PostgreSQL on `127.0.0.1:5432` with a `postgres` superuser role.

## Versions

- `postgraphile@5.0.0-rc.10`
- `graphile@5.0.0-rc.6`
- `postgraphile-plugin-connection-filter@3.0.0-rc.3`
- `@graphile/simplify-inflection@8.0.0-rc.5`

## Repro

Bad schema:

```bash
yarn
PORT=5708 ./scripts/repro.sh bad
```

Expected: the conflict should be local to `bonus.campaign`.

Actual: the schema check fails with an internal error from `postgraphile-plugin-connection-filter` while introspecting the schema.

Good schema:

```bash
PORT=5709 ./scripts/repro.sh good
```

Observed output:

```json
{
  "casinoCategories": ["first", "last", "offset", "before", "after", "condition", "filter", "orderBy", "includeArchived"],
  "allCasinoCategories": null,
  "casinoCategoryFilterExists": true,
  "bonusCampaignFilterExists": false
}
```

## Difference

Bad:

```sql
wagering_requirement_id_to_void integer references wagering.requirement(id)
```

Good:

```sql
void_wagering_requirement_id integer references wagering.requirement(id)
```

## Expected

A relation naming conflict on `bonus.campaign` should not break schema generation for unrelated types and connections.

## Actual

With the bad column name, a `PgConnectionArgFilterForwardRelationsPlugin` naming conflict bubbles out as a global schema/introspection failure.
