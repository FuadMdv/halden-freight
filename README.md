# Halden Freight

[![Checks](https://github.com/FuadMdv/halden-freight/actions/workflows/checks.yml/badge.svg)](https://github.com/FuadMdv/halden-freight/actions/workflows/checks.yml)

Software for a made-up trucking company in Columbus, Ohio. It starts with one question: a truck is empty and far from home, so which load should it take back?

Load boards show the rate. The rate is not what the trip earns. This app takes off empty miles, fuel, driver pay, truck wear, nights out and the next load the truck would miss. Then it compares the result with driving home empty. The load with the highest rate is often not the one that earns the most.

The same app then follows the load to the money: the signed delivery paper, the invoice, and who has not paid.

The company, people, brokers and prices are made up. Road miles and coordinates are approximate.

![The best load home for an empty truck](docs/home.png)

## Screens

| Screen | What it is for |
| --- | --- |
| Today `/` | Every truck on a live map. Pick one to see its trip and its money, read the broker's email, and book the load home. |
| Return loads `/loads` | Every load one truck could take, all ways home on one map, best profit first. The ones it cannot take say why. |
| One load `/loads/[id]` | The full bill of the trip next to going home empty and the best earner, with the route on a live map. Booking happens here. |
| Broker email `/loads/email` | Paste an email, check what the AI read, add the load. It can also be typed in by hand. |
| Drivers `/drivers` | Hours driven, hours needed to get home, and the legal limit for each driver. One driver opens with the way home on the map and the day so far. |
| Trips `/trips` | Every load of the week by day: on the road, no signed paper, ready to invoice. Loads booked today join the list. |
| One trip `/trips/[id]` | Time at the dock, the signed paper, and the invoice with pay for a long wait. |
| Invoices `/invoices` | The unpaid invoices, piled by the week the money comes, for all customers or for one. One invoice shows its days on a line, from sent to due to late, and has a reminder letter to copy. |
| Lanes `/lanes` | Lanes ranked by what we earned on them, with the pay next to it. The chosen lane is drawn on the map with its trips. |
| Costs `/costs` | Diesel prices on the map, driver pay, wear, a night out. Shows what a change does to today's loads before it is saved. |
| My trip `/my-trip` | The driver's own plan step by step, hours and route, and the signed paper of the last load. No money. |

Three people can be chosen in the top bar. The operations manager does everything. The dispatcher books loads but cannot change costs. The dispatcher can invoice, but the manager marks payments and decides about damaged loads. The driver sees only their own trip.

## Run it

```
npm install
npm run dev         # no keys needed
npm test            # rules, API routes, database policies
npm run eval        # email reading, offline
npm run typecheck && npm run lint && npm run build
```

Data is kept in memory and starts fresh when the server restarts. The clock of the demo always says Wednesday, December 16, 2026, 2:00 PM.

## How it is built

- `src/lib` holds the rules as plain functions: roads (`route.ts`), hours of service (`hours.ts`), the cost of a trip (`trip.ts`), ranking (`compare.ts`), papers, waiting pay and late invoices (`haul.ts`).
- `src/components/map` draws the map with MapLibre. Streets come from OpenFreeMap (OpenStreetMap data, credited on the map), so the map needs internet; without it the ground is blank and everything else works. The shape of each road was fetched once from OSRM with `scripts/fetch-road-shapes.ts` and is saved in the repo.
- `src/server/store.ts` is the only way to the data. `supabase/migrations` has the same data as tables with row level security, tested with PGlite.
- Pages and `GET` routes call the same functions in `src/server/views.ts`, so a figure cannot differ between them. Every change goes through an API route that checks the role and the input.

## How the AI is kept honest

A dispatcher can paste a broker's email and get a filled-in load. A company can also connect its mailbox (see below).

1. The model only copies facts. Cities and trailers come from a list the code gives it. Its answer has no field for profit, ranking or booking.
2. Each fact must come with the exact words it was read from. Code looks for those words in the email and checks that they really name that city, amount, day and hour. If not, the field stays empty and becomes a question.
3. If the email names two amounts, a person picks the pay.
4. Code turns Central time into Columbus time.
5. Nothing is saved until a person checks the form and adds the load. The server checks it again.

`npm run eval` runs eight emails, one with hidden orders for the AI. The answers are recorded, and some are wrong on purpose. **This checks what our code does with an answer. It does not measure how well the model reads.** Without a key the app shows one saved example and says so. `npm run eval -- --live` asks Claude fourteen emails and writes accuracy, time and cost to `evals/RESULTS.md`. It has not been run yet, because no key was used.

## For a company: its own tables and accounts

The demo needs no sign-in, and a visitor can look at it as any of the example people. With `COMPANY_DATABASE_URL` set, the
switch between people is gone: everybody signs in with an email and a password, "today" is the real day, and everything is
kept in the tables of `supabase/migrations`. Any Postgres works; on a plain one the setup adds the few parts of Supabase the
tables expect.

```
export COMPANY_DATABASE_URL=postgres://...
npm run db:setup -- --example     # tables, example people and their records, moved to this week
npm run account -- dana@halden.example "Dana Whitlock"
npm run build && npm start
```

Leave out `-- --example` for an empty company, and add a role after the name to create the first person.

- Passwords are saved as scrypt hashes, session tokens as SHA-256 hashes. A session lasts 12 hours, and a new password ends all of them.
- After five wrong passwords the account waits 15 minutes. Whoever knows an email can cause that wait on purpose.
- There is no screen for accounts and no "forgot password": both go through `npm run account`.
- One change is saved at a time, and a page reads all the tables. That fits one office, not a chain of them.
- `tests/company.test.ts` runs in memory with PGlite, and in GitHub Actions on a Postgres 17 server with an ordinary user.
- No real company has worked on it yet.
- Where the trucks are, the logbooks, the dock times and new trips are read from the tables. Nothing fills them yet: that takes a connection to the devices in the trucks.
- A driver's account needs `driver_id` set in `people`.

### Emails straight from the mailbox

`POST /api/incoming-email` takes an email from another program. `docs/gmail.gs` is a ready Google Apps Script that hands over
every Gmail message with the label `loads`; n8n, Zapier or a mail service can do the same.

- The body is JSON: `messageId`, `from`, `name`, `subject`, `text`. The header `x-timestamp` holds the time in seconds, and
  `x-signature` is `sha256=` plus the HMAC-SHA256 of `timestamp.body` in hex, made with `INCOMING_EMAIL_SECRET`. Requests older
  than five minutes are refused.
- The same email is taken once, also when it arrives twice at the same moment.
- An email with every fact competes with the other loads at once. One with a question left waits on "Read an email" for a dispatcher.
  One without a load stays off the screens.
- Nothing is booked and no load is saved before a person takes it. Emails are deleted after a month.
- When Claude is away the request fails and the sender tries again, so no email is lost.
- It is tested with a pretend Claude and signed requests. It has not run on a real mailbox yet.

## The public demo

On a host with several servers the demo needs one Postgres database, or each server would show its own data.

1. Run `supabase/migrations/0002_public_demo.sql` in the database. The demo needs no other table.
2. Set `DATABASE_URL` on the host, and `ANTHROPIC_API_KEY` for live answers.

The whole state is one row (`src/lib/shared-state.ts`), and it starts over every day at 8:00 UTC and with every release. One change is
saved at a time. That is enough for a demo. A real customer gets the tables described above.

All visitors together get `AI_CALLS_PER_DAY` calls to Claude, 40 by default (`src/lib/claude-limit.ts`). After that the app works as it
does without a key.

## Limits

- The signed paper is recorded as a name and a note. A photo of it cannot be added. The app does not send invoices or letters itself.
- The profit of a load leaves out tolls, traffic and waiting pay. All driving is planned at 55 miles an hour.
- Hours of service cover the 11-hour, 14-hour and 70-hour limits, the 30-minute break and the 10-hour rest. Split rests and the 34-hour restart are left out.
- Booking only records the decision here. The dispatcher still calls the broker.
