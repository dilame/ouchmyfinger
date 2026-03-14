create schema casino;
create schema bonus;
create schema wagering;

create table casino.category (
  code text primary key,
  name text not null,
  is_archived timestamptz
);

create table wagering.requirement (
  id integer generated always as identity primary key,
  name text not null
);

create table bonus.campaign (
  id integer generated always as identity primary key,
  wagering_requirement_id integer references wagering.requirement(id),
  wagering_requirement_id_to_void integer references wagering.requirement(id),
  is_archived timestamptz
);
