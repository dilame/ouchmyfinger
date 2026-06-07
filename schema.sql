create schema app;
create schema asset;
create schema app_api;

create table app."user" (
  id uuid primary key,
  username text not null
);

create table asset.segment (
  id smallint primary key,
  code text not null unique
);

create table asset.currency (
  id smallint primary key,
  code text not null unique
);

create table asset.wallet (
  created_at timestamptz not null default now(),
  user_id uuid not null references app."user"(id),
  segment_id smallint not null references asset.segment(id),
  currency_id smallint not null references asset.currency(id),
  balance numeric(36, 18) not null,
  primary key (user_id, segment_id, currency_id)
);

insert into app."user" (id, username)
values ('00000000-0000-0000-0000-000000000001', 'current');

insert into asset.segment (id, code)
values
  (1, 'main'),
  (2, 'bonus');

insert into asset.currency (id, code)
values
  (1, 'BTC'),
  (2, 'USDT');

insert into asset.wallet (user_id, segment_id, currency_id, balance)
values ('00000000-0000-0000-0000-000000000001', 1, 2, 123.45);

create function app_api.asset__my_wallet()
  returns setof asset.wallet
  language sql
  security definer
as $$
  select
    coalesce(w.created_at, now()) as created_at,
    '00000000-0000-0000-0000-000000000001'::uuid as user_id,
    s.id as segment_id,
    c.id as currency_id,
    coalesce(w.balance, 0::numeric) as balance
  from asset.segment s
  cross join asset.currency c
  left join asset.wallet w
    on w.segment_id = s.id
   and w.currency_id = c.id
   and w.user_id = '00000000-0000-0000-0000-000000000001'::uuid;
$$;
