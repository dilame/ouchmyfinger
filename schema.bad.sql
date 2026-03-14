create schema inventory;
create schema promo;
create schema workflow;

create table inventory.category (
  code text primary key,
  name text not null,
  is_archived timestamptz
);

create table workflow.requirement (
  id integer generated always as identity primary key,
  name text not null
);

create table promo.campaign (
  id integer generated always as identity primary key,
  requirement_id integer references workflow.requirement(id),
  requirement_id_to_archive integer references workflow.requirement(id),
  is_archived timestamptz
);
