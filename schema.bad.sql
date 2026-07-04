create schema app;

create table app.account (
  id uuid primary key,
  name text not null
);

create table app.currency (
  id integer primary key,
  code text not null unique
);

create table app.event_code (
  code text primary key
);

insert into app.event_code (code) values ('created');

create table app.session (
  id uuid primary key,
  account_id uuid not null references app.account(id),
  currency_id integer not null references app.currency(id),
  current_event_id uuid
);

create table app.event (
  id uuid primary key,
  session_id uuid not null references app.session(id),
  code text not null references app.event_code(code),
  created_at timestamptz not null default now()
);

alter table app.session
  add constraint session_current_event_id_fkey
  foreign key (current_event_id) references app.event(id);

create index session_current_event_id_idx on app.session(current_event_id);
create index session_account_id_idx on app.session(account_id);
create index session_currency_id_idx on app.session(currency_id);

create table app.event__created (
  id uuid primary key references app.event(id) on delete cascade,
  note text
);
