-- Emails from brokers with what was found in them. Kept for a month, see src/server/store.ts.
create table broker_emails (
  id text primary key check (length(id) between 3 and 500),  -- the Message-ID, so the same email is taken once
  sender text not null,
  received_at timestamptz not null,
  body text not null,
  is_load_offer boolean not null,
  draft jsonb not null,                                      -- the facts that hold, empty where a person is asked
  sources jsonb not null,                                    -- the words each fact was read from
  questions jsonb not null,
  is_done boolean not null default false,
  seq bigint generated always as identity
);

-- Only the server reads it: there are no policies and no grants.
alter table broker_emails enable row level security;
revoke all on broker_emails from anon, authenticated;
