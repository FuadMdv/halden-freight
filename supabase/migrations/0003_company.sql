-- What a company needs to work on these tables every day: this week's trips and their papers, invoices, and sign-in.

-- A truck is in the yard, empty somewhere, or on its way home.
alter table trucks
  add column inbound_near text references places,
  add column carrying text,                    -- null when it drives home empty
  add constraint one_place_at_a_time check (empty_at is null or inbound_near is null),
  add constraint only_on_the_way check (carrying is null or inbound_near is not null);

-- One price per area is enough: a finished trip keeps what it earned at the prices of its own week.
alter table diesel_prices drop column week_of;
alter table diesel_prices add primary key (area);

alter table cost_rates
  add column miles_per_hour integer not null default 55 check (miles_per_hour between 30 and 75),
  add column mpg_loaded numeric(4, 2) not null default 6.4 check (mpg_loaded > 0),
  add column mpg_empty numeric(4, 2) not null default 7.8 check (mpg_empty > 0),
  add column dock_minutes integer not null default 90 check (dock_minutes >= 0),
  add column turnaround_minutes integer not null default 60 check (turnaround_minutes >= 0),
  add column search_miles integer not null default 180 check (search_miles > 0),
  add column max_pounds integer not null default 45000 check (max_pounds > 0);

alter table past_trips alter column id drop identity;
alter table past_trips alter column id type text;

create table hauls (
  id text primary key,
  truck_number text not null references trucks (number),
  driver_id uuid not null references drivers (id),
  customer text not null,
  cargo text not null,
  from_place text not null references places (id),
  to_place text not null references places (id),
  pays integer not null check (pays > 0),
  dock_arrived timestamptz,
  dock_left timestamptz check (dock_left >= dock_arrived),
  signed_by text,
  paper_problem text,
  paper_sent_by text,
  paper_sent_at timestamptz,
  check ((dock_arrived is null) = (dock_left is null)),
  -- Nobody signs for a load that has not arrived.
  check (signed_by is null or (dock_left is not null and paper_sent_by is not null and paper_sent_at is not null)),
  check (paper_problem is null or signed_by is not null)
);

create table invoices (
  number integer primary key,
  haul_id text unique references hauls (id),   -- one invoice per trip
  customer text not null,
  from_place text not null references places (id),
  to_place text not null references places (id),
  delivered_at timestamptz not null,
  pays integer not null check (pays > 0),
  waiting integer not null default 0 check (waiting >= 0),
  taken_off integer not null default 0 check (taken_off between 0 and pays),
  sent_at timestamptz not null,
  paid_at timestamptz,
  reminded_at timestamptz
);

-- The app sends a driver the trip without its price, so a driver reads neither table directly.
alter table hauls enable row level security;
alter table invoices enable row level security;
create policy "office sees hauls" on hauls for select using (is_office());
create policy "office sees invoices" on invoices for select using (is_office());

-- The cities and starting costs the app works with. The operations manager changes the costs on the Costs page.
insert into places (id, name, state, time_zone) values
  ('columbus', 'Columbus', 'OH', 'ET'),
  ('dayton', 'Dayton', 'OH', 'ET'),
  ('cincinnati', 'Cincinnati', 'OH', 'ET'),
  ('toledo', 'Toledo', 'OH', 'ET'),
  ('cleveland', 'Cleveland', 'OH', 'ET'),
  ('akron', 'Akron', 'OH', 'ET'),
  ('pittsburgh', 'Pittsburgh', 'PA', 'ET'),
  ('charleston', 'Charleston', 'WV', 'ET'),
  ('detroit', 'Detroit', 'MI', 'ET'),
  ('grandRapids', 'Grand Rapids', 'MI', 'ET'),
  ('milwaukee', 'Milwaukee', 'WI', 'CT'),
  ('fortWayne', 'Fort Wayne', 'IN', 'ET'),
  ('southBend', 'South Bend', 'IN', 'ET'),
  ('indianapolis', 'Indianapolis', 'IN', 'ET'),
  ('evansville', 'Evansville', 'IN', 'CT'),
  ('chicago', 'Chicago', 'IL', 'CT'),
  ('springfield', 'Springfield', 'IL', 'CT'),
  ('stLouis', 'St. Louis', 'MO', 'CT'),
  ('desMoines', 'Des Moines', 'IA', 'CT'),
  ('louisville', 'Louisville', 'KY', 'ET'),
  ('lexington', 'Lexington', 'KY', 'ET'),
  ('nashville', 'Nashville', 'TN', 'CT'),
  ('knoxville', 'Knoxville', 'TN', 'ET')
on conflict do nothing;
insert into diesel_prices (area, price) values
  ('Ohio', 3.72),
  ('Indiana and Illinois', 3.81),
  ('Kentucky and Tennessee', 3.55),
  ('Michigan and Wisconsin', 3.78),
  ('Missouri and Iowa', 3.49),
  ('Pennsylvania and West Virginia', 4.02);
insert into cost_rates (driver_per_mile, wear_per_mile, night_out) values (0.62, 0.21, 75) on conflict do nothing;

-- The order in which rows were added. The app reads them back in it.
alter table drivers add column seq bigint generated always as identity;
alter table people add column seq bigint generated always as identity;
alter table trucks add column seq bigint generated always as identity;
alter table next_loads add column seq bigint generated always as identity;
alter table duty_entries add column seq bigint generated always as identity;
alter table offers add column seq bigint generated always as identity;
alter table bookings add column seq bigint generated always as identity;
alter table diesel_prices add column seq bigint generated always as identity;
alter table cost_rates add column seq bigint generated always as identity;
alter table past_trips add column seq bigint generated always as identity;
alter table hauls add column seq bigint generated always as identity;
alter table invoices add column seq bigint generated always as identity;

-- ---------- Sign-in ----------

create table accounts (
  person_id uuid primary key references people on delete cascade,
  email text not null unique check (email = lower(email) and email like '%_@_%'),
  password_hash text not null,               -- scrypt, with a salt of its own
  failed_tries integer not null default 0 check (failed_tries >= 0),
  locked_until timestamptz
);

create table sessions (
  token_hash text primary key check (token_hash ~ '^[0-9a-f]{64}$'), -- the token itself is only in the browser
  person_id uuid not null references accounts on delete cascade,
  expires_at timestamptz not null
);
create index on sessions (person_id);

-- Only the server reads these: there are no policies and no grants.
alter table accounts enable row level security;
alter table sessions enable row level security;
revoke all on accounts, sessions from anon, authenticated;
