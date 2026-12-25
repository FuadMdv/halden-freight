-- Halden Freight: trucks, drivers, broker loads, bookings and the costs behind every trip.

create type person_role as enum ('manager', 'dispatcher', 'driver');
create type trailer_kind as enum ('dry van', 'reefer', 'flatbed');
create type duty_kind as enum ('drive', 'work', 'off');

create table drivers (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(name) between 2 and 80),
  -- Minutes on duty in the seven days before today.
  week_before_minutes integer not null default 0 check (week_before_minutes between 0 and 4200)
);

create table people (
  id uuid primary key,                                  -- same id as the auth user
  name text not null,
  role person_role not null,
  driver_id uuid unique references drivers (id),
  check ((role = 'driver') = (driver_id is not null))
);

create table places (
  id text primary key,
  name text not null,
  state char(2) not null,
  time_zone text not null check (time_zone in ('ET', 'CT'))
);

create table trucks (
  number text primary key check (number ~ '^\d{3}$'),
  trailer trailer_kind not null,
  driver_id uuid unique references drivers (id),
  -- Null while the truck stands in the yard.
  empty_at text references places (id),
  empty_since timestamptz,
  check ((empty_at is null) = (empty_since is null))
);

-- What the next load out of the yard would earn. Kept apart from trucks, because drivers may read trucks.
create table next_loads (
  truck_number text primary key references trucks (number) on delete cascade,
  to_place text not null references places (id),
  leaves_at timestamptz not null,
  earns integer not null check (earns >= 0)
);

create table duty_entries (
  id bigint generated always as identity primary key,
  driver_id uuid not null references drivers (id) on delete cascade,
  kind duty_kind not null,
  starts_at timestamptz not null,
  ends_at timestamptz,
  check (ends_at is null or ends_at > starts_at)
);
create index duty_entries_by_driver on duty_entries (driver_id, starts_at);

create table offers (
  id bigint generated always as identity primary key,
  broker text not null check (length(broker) between 2 and 80),
  from_place text not null references places (id),
  to_place text not null references places (id),
  pays integer not null check (pays between 100 and 20000),
  trailer trailer_kind not null,
  pounds integer not null check (pounds between 1 and 80000),
  pickup_opens timestamptz not null,
  pickup_closes timestamptz not null,
  delivery_opens timestamptz not null,
  delivery_closes timestamptz not null,
  check (from_place <> to_place),
  check (pickup_closes >= pickup_opens),
  check (delivery_closes >= delivery_opens),
  check (delivery_closes > pickup_opens),
  unique (broker, from_place, to_place, pickup_opens)
);

create table bookings (
  id bigint generated always as identity primary key,
  offer_id bigint not null references offers (id),
  truck_number text not null references trucks (number),
  booked_by uuid not null references people (id),
  booked_at timestamptz not null default now(),
  finished_at timestamptz
);
-- One truck per load, ever; one open load per truck. The database settles two people booking at once.
create unique index one_booking_per_offer on bookings (offer_id);
create unique index one_open_booking_per_truck on bookings (truck_number) where finished_at is null;

create table diesel_prices (
  area text not null,
  week_of date not null check (extract(isodow from week_of) = 1),
  price numeric(4, 2) not null check (price between 1 and 12),
  primary key (area, week_of)
);

create table cost_rates (
  -- A single row.
  only_row boolean primary key default true check (only_row),
  driver_per_mile numeric(4, 2) not null check (driver_per_mile between 0.1 and 5),
  wear_per_mile numeric(4, 2) not null check (wear_per_mile between 0 and 5),
  night_out integer not null check (night_out between 0 and 1000)
);

create table past_trips (
  id bigint generated always as identity primary key,
  from_place text not null references places (id),
  to_place text not null references places (id),
  closed_at timestamptz not null,
  pays integer not null check (pays > 0),
  gain integer not null,
  nights integer not null check (nights >= 0)
);

-- ---------- Row level security ----------

-- Security definer, so the policies on "people" can use them without calling themselves.
create function my_role() returns person_role language sql stable security definer set search_path = public
  as $$ select role from people where id = auth.uid() $$;
create function my_driver_id() returns uuid language sql stable security definer set search_path = public
  as $$ select driver_id from people where id = auth.uid() $$;
create function is_office() returns boolean language sql stable security definer set search_path = public
  as $$ select coalesce(my_role() in ('manager', 'dispatcher'), false) $$;

alter table people enable row level security;
alter table drivers enable row level security;
alter table places enable row level security;
alter table trucks enable row level security;
alter table next_loads enable row level security;
alter table duty_entries enable row level security;
alter table offers enable row level security;
alter table bookings enable row level security;
alter table diesel_prices enable row level security;
alter table cost_rates enable row level security;
alter table past_trips enable row level security;

create policy "people see themselves, the office sees everyone" on people for select using (id = auth.uid() or is_office());
create policy "everyone signed in sees places" on places for select using (my_role() is not null);

create policy "drivers see their own row" on drivers for select using (is_office() or id = my_driver_id());
create policy "drivers see their own truck" on trucks for select using (is_office() or driver_id = my_driver_id());
create policy "drivers see their own logbook" on duty_entries for select using (is_office() or driver_id = my_driver_id());

-- Rates, bookings and costs never reach a driver. The app sends the driver a trip without money.
create policy "office sees next loads" on next_loads for select using (is_office());
create policy "office sees offers" on offers for select using (is_office());
create policy "office adds offers" on offers for insert with check (is_office());
create policy "office sees bookings" on bookings for select using (is_office());
create policy "office books in its own name" on bookings for insert with check (is_office() and booked_by = auth.uid());
create policy "office cancels open bookings" on bookings for delete using (is_office() and finished_at is null);
create policy "office sees past trips" on past_trips for select using (is_office());

create policy "office sees diesel prices" on diesel_prices for select using (is_office());
create policy "manager adds diesel prices" on diesel_prices for insert with check (my_role() = 'manager');
create policy "manager corrects diesel prices" on diesel_prices for update using (my_role() = 'manager');
create policy "office sees cost rates" on cost_rates for select using (is_office());
create policy "manager changes cost rates" on cost_rates for update using (my_role() = 'manager');
