import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";

const id = (n: number) => `00000000-0000-0000-0000-00000000000${n}`;
const [dana, eli, ray, rayDriver, denise] = [1, 2, 3, 4, 5].map(id);
let db: PGlite;

/** Runs one query as a signed-in person, the way Supabase would, and undoes it. */
async function as(person: string, sql: string) {
  await db.exec("begin");
  try {
    await db.exec(`set local role authenticated; set local test.person = '${person}';`);
    return (await db.query(sql)).rows;
  } finally {
    await db.exec("rollback");
  }
}

const offer = (broker: string, pays = 1420, to = "dayton") =>
  `insert into offers (broker, from_place, to_place, pays, trailer, pounds, pickup_opens, pickup_closes, delivery_opens, delivery_closes)
   values ('${broker}', 'nashville', '${to}', ${pays}, 'dry van', 30000, '2026-12-16 14:00-05', '2026-12-16 17:00-05', '2026-12-17 05:00-05', '2026-12-17 11:00-05')`;
const booking = (offerId: number, truck: string, by = eli) => `insert into bookings (offer_id, truck_number, booked_by) values (${offerId}, '${truck}', '${by}')`;

beforeAll(async () => {
  db = await PGlite.create();
  // Supabase brings these; PGlite does not.
  await db.exec(`create role authenticated; create schema auth; grant usage on schema auth to authenticated;
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.person', true), '')::uuid $$;`);
  await db.exec(readFileSync("supabase/migrations/0001_init.sql", "utf8"));
  await db.exec(`grant select, insert, update, delete on all tables in schema public to authenticated;
    insert into places values ('nashville', 'Nashville', 'TN', 'CT'), ('dayton', 'Dayton', 'OH', 'ET'), ('chicago', 'Chicago', 'IL', 'CT');
    insert into drivers (id, name) values ('${rayDriver}', 'Ray Kowalczyk'), ('${denise}', 'Denise Walton');
    insert into people values ('${dana}', 'Dana Whitlock', 'manager', null), ('${eli}', 'Eli Brandt', 'dispatcher', null), ('${ray}', 'Ray Kowalczyk', 'driver', '${rayDriver}');
    insert into trucks values ('214', 'dry van', '${rayDriver}', 'nashville', now()), ('207', 'reefer', '${denise}', 'chicago', now());
    insert into cost_rates (driver_per_mile, wear_per_mile, night_out) values (0.62, 0.21, 75);
    ${offer("Bluestem Freight")}; ${offer("Prairie Line")}; ${booking(1, "214")};`);
}, 60_000);

describe("constraints", () => {
  it.each([
    ["a load that pays nothing", offer("Free Freight", 0)],
    ["a load that goes nowhere", offer("Round Trip", 900, "nashville")],
    ["the same load twice", offer("Bluestem Freight")],
    ["a second truck on one load", booking(1, "207")],
    ["a second open load on one truck", booking(2, "214")],
    ["a driver account without a driver", `insert into people values ('${id(9)}', 'Nobody', 'driver', null)`],
    ["a second row of cost rates", "insert into cost_rates values (false, 1, 1, 1)"],
  ])("refuse %s", async (_, sql) => {
    await expect(db.exec(sql)).rejects.toThrow();
  });
});

describe("row level security", () => {
  it("shows a driver only the driver's own truck and no money", async () => {
    expect(await as(ray, "select number from trucks")).toEqual([{ number: "214" }]);
    for (const table of ["offers", "bookings", "cost_rates", "next_loads", "past_trips", "diesel_prices"]) {
      expect(await as(ray, `select * from ${table}`), table).toEqual([]);
    }
  });

  it("lets a dispatcher book, but only in the dispatcher's own name", async () => {
    expect(await as(eli, `${booking(2, "207")} returning truck_number`)).toEqual([{ truck_number: "207" }]);
    await expect(as(eli, booking(2, "207", dana))).rejects.toThrow(/row-level security/);
    await expect(as(ray, booking(2, "207", ray))).rejects.toThrow(/row-level security/);
  });

  it("lets only the manager change cost rates", async () => {
    const change = "update cost_rates set night_out = 90 returning night_out";
    expect(await as(eli, change)).toEqual([]);
    expect(await as(dana, change)).toEqual([{ night_out: 90 }]);
  });

  it("shows nothing to someone who is not on the list", async () => {
    expect(await as(id(9), "select * from trucks")).toEqual([]);
    expect(await as(id(9), "select * from places")).toEqual([]);
  });
});
