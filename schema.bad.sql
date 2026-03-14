create schema catalog;
create schema offer;
create schema workflow;

create table catalog.category (
  code text primary key,
  name text not null,
  is_archived timestamptz
);

create table workflow.review_requirement (
  id integer generated always as identity primary key,
  name text not null
);

create table offer.campaign (
  id integer generated always as identity primary key,
  review_requirement_id integer references workflow.review_requirement(id),
  review_requirement_id_to_archive integer references workflow.review_requirement(id),
  is_archived timestamptz
);
