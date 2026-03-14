# Repro

`PgSimplifyInflectionPreset` + `PostGraphileConnectionFilterPreset` can let a relation naming conflict in one table affect `filter` generation for an unrelated connection.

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
./scripts/repro.sh bad
```

Observed output:

```json
{
  "inventoryCategories": null,
  "allInventoryCategories": null,
  "inventoryCategoryFilterExists": false,
  "campaignFilterExists": true
}
```

Good schema:

```bash
./scripts/repro.sh good
```

Observed output:

```json
{
  "inventoryCategories": ["first", "last", "offset", "before", "after", "condition", "filter", "orderBy", "includeArchived"],
  "allInventoryCategories": null,
  "inventoryCategoryFilterExists": true,
  "campaignFilterExists": true
}
```

## Difference

Bad:

```sql
requirement_id_to_archive integer references workflow.requirement(id)
```

Good:

```sql
archive_requirement_id integer references workflow.requirement(id)
```

## Expected

The naming conflict on `promo.campaign` should be local to the conflicting relation/filter fields. It should not remove `filter` support from the unrelated `inventoryCategories` connection.

## Actual

With the bad column name, `InventoryCategoryFilter` disappears and `inventoryCategories(filter: ...)` is no longer generated, even though `inventory.category` is unrelated to the conflicting relations.
