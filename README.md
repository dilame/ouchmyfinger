# PgManyToMany + relational polymorphism repro

`@graphile-contrib/pg-many-to-many` adds shortcut fields to relational polymorphic interfaces but not to their concrete implementations. GraphQL schema construction then fails because implementations do not satisfy the interface contract.

Requirements: Node 22 and local PostgreSQL on `127.0.0.1:5432` with a `postgres` superuser role.

## Versions

- `postgraphile@5.0.0-rc.10`
- `graphile@5.0.0-rc.6`
- `@graphile-contrib/pg-many-to-many@2.0.0-rc.2`

## Repro

Install dependencies:

```bash
corepack yarn
```

Bad mode: same SQL, `PgManyToManyPreset` enabled, no relation suppression.

```bash
PORT=5708 ./scripts/repro.sh bad
```

Expected: schema builds, or m2m fields are not added to a polymorphic interface unless every implementation can provide them.

Actual: server exits during schema construction with errors like:

```text
Interface field Event.accountsBySessionCurrentEventIdAndAccountId expected but EventCreated does not provide it.
Interface field Event.currenciesBySessionCurrentEventIdAndCurrencyId expected but EventCreated does not provide it.
```

Good mode: same SQL and same `PgManyToManyPreset`, but the cursor FK has `backwardBehavior: '-manyToMany'`.

```bash
PORT=5709 ./scripts/repro.sh good
```

Observed output:

```json
{
  "eventKind": "INTERFACE",
  "hasManyToManyLeakOnInterface": false
}
```

## Minimal SQL shape

```sql
create table app.session (
  id uuid primary key,
  account_id uuid not null references app.account(id),
  currency_id integer not null references app.currency(id),
  current_event_id uuid
);

create table app.event (
  id uuid primary key,
  session_id uuid not null references app.session(id),
  code text not null references app.event_code(code)
);

alter table app.session
  add constraint session_current_event_id_fkey
  foreign key (current_event_id) references app.event(id);

create table app.event__created (
  id uuid primary key references app.event(id),
  note text
);
```

## Smart tags

```ts
makeJSONPgSmartTagsPlugin({
  version: 1,
  config: {
    class: {
      'app.event': {
        tags: {
          interface: 'mode:relational type:code',
          type: ['created references:event__created'],
        },
      },
    },
  },
})
```

The many-to-many plugin discovers paths such as:

```text
event <- session.current_event_id
session.account_id -> account
session.currency_id -> currency
```

and adds fields to `Event` interface. `EventCreated` does not get those fields.

## Workaround

```ts
'app.session': {
  constraint: {
    session_current_event_id_fkey: {
      tags: { backwardBehavior: '-manyToMany' },
    },
  },
}
```

This preserves the forward `session.currentEvent` relation and only suppresses the backward many-to-many shortcut path.
