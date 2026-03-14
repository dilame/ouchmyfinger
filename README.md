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
PORT=5704 ./scripts/repro.sh bad
```

Expected: the conflict should be local to `offer.campaign`.

Actual: the schema check fails with an internal error from `postgraphile-plugin-connection-filter` while introspecting the schema, and unrelated `catalogCategories(filter: ...)` metadata is not available.

Good schema:

```bash
PORT=5705 ./scripts/repro.sh good
```

Observed output:

```json
{
  "catalogCategories": ["first", "last", "offset", "before", "after", "condition", "filter", "orderBy", "includeArchived"],
  "allCatalogCategories": null,
  "catalogCategoryFilterExists": true,
  "offerCampaignFilterExists": false
}
```

## Difference

Bad:

```sql
review_requirement_id_to_archive integer references workflow.review_requirement(id)
```

Good:

```sql
archive_review_requirement_id integer references workflow.review_requirement(id)
```

## Expected

A relation naming conflict on `offer.campaign` should not break schema generation for unrelated types and connections.

## Actual

With the bad column name, a `PgConnectionArgFilterForwardRelationsPlugin` naming conflict bubbles out as a global schema/introspection failure.
