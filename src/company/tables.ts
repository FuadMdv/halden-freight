import { drivers } from "@/data/drivers";
import { people } from "@/data/people";
import { localTime, MINUTE, NOW, now, type Instant } from "@/lib/clock";
import type { Driver, Truck } from "@/lib/fleet";
import type { Haul, Invoice } from "@/lib/haul";
import type { PastTrip } from "@/lib/lanes";
import type { Mail } from "@/lib/mail";
import { FUEL_AREAS } from "@/lib/places";
import type { Db } from "@/lib/shared-state";
import type { DieselPrices, Offer } from "@/lib/trip";
import { FIRST_NUMBER, seed, type Booking, type Data, type Person } from "@/server/store";
import { uuidOf, uuidOrNull } from "./ids";
import { fillTables, type CompanyTables, type Row } from "./table-state";

const iso = (instant: Instant) => new Date(instant).toISOString();
const isoOrNull = (instant: Instant | null) => (instant === null ? null : iso(instant));
const instant = (time: unknown): Instant => Date.parse(String(time));
const instantOrNull = (time: unknown) => (time === null ? null : instant(time));

/** Loads are "L-4201" and bookings "B-4202" on the screen, and plain numbers in the tables. */
const numberOf = (id: string) => Number(id.slice(2));

/** How the company's data lies in the tables of supabase/migrations. */
export const companyTables: CompanyTables<Data> = {
  timeZone: "America/New_York",
  tables: [
    { name: "drivers", key: ["id"], rows: (data) => data.drivers.map(({ id, name, weekBefore }) => ({ id: uuidOf(id), name, week_before_minutes: weekBefore })) },
    { name: "people", key: ["id"], rows: (data) => data.people.map(({ id, name, role, driverId }) => ({ id: uuidOf(id), name, role, driver_id: uuidOrNull(driverId) })) },
    {
      name: "trucks", key: ["number"],
      rows: ({ trucks }) => trucks.map(({ id, trailer, driverId, status }) => ({
        number: id, trailer, driver_id: uuidOrNull(driverId),
        empty_at: status.kind === "empty" ? status.at : null, empty_since: status.kind === "empty" ? iso(status.since) : null,
        inbound_near: status.kind === "inbound" ? status.near : null, carrying: status.kind === "inbound" ? status.carrying : null,
      })),
    },
    {
      name: "next_loads", key: ["truck_number"],
      rows: ({ trucks }) => trucks.flatMap(({ id, nextOut }) => (nextOut ? [{ truck_number: id, to_place: nextOut.to, leaves_at: iso(nextOut.leavesAt), earns: nextOut.earns }] : [])),
    },
    {
      name: "duty_entries", key: ["driver_id", "starts_at"],
      rows: (data) => data.drivers.flatMap(({ id, log }) => log.map(({ kind, from, to }) => ({ driver_id: uuidOf(id), kind, starts_at: iso(from), ends_at: iso(to) }))),
    },
    {
      name: "offers", key: ["id"],
      rows: ({ offers }) => offers.map(({ id, broker, from, to, pays, trailer, pounds, pickup, delivery }) => ({
        id: numberOf(id), broker, from_place: from, to_place: to, pays, trailer, pounds,
        pickup_opens: iso(pickup.opens), pickup_closes: iso(pickup.closes), delivery_opens: iso(delivery.opens), delivery_closes: iso(delivery.closes),
      })),
    },
    {
      name: "broker_emails", key: ["id"],
      rows: ({ mails }) => mails.map(({ id, sender, receivedAt, text, isLoadOffer, draft, sources, questions, isDone }) => ({
        id, sender, received_at: iso(receivedAt), body: text, is_load_offer: isLoadOffer, draft, sources, questions, is_done: isDone,
      })),
    },
    {
      name: "bookings", key: ["id"],
      rows: ({ bookings }) => bookings.map(({ id, offerId, truckId, bookedBy, bookedAt }) => ({
        id: numberOf(id), offer_id: numberOf(offerId), truck_number: truckId, booked_by: uuidOf(bookedBy), booked_at: iso(bookedAt),
      })),
    },
    { name: "diesel_prices", key: ["area"], rows: ({ costs }) => FUEL_AREAS.map((area) => ({ area, price: costs.diesel[area] })) },
    {
      name: "cost_rates", key: ["only_row"],
      rows: ({ costs: { rates } }) => [{
        only_row: true, driver_per_mile: rates.driverPerMile, wear_per_mile: rates.wearPerMile, night_out: rates.nightOut, miles_per_hour: rates.milesPerHour,
        mpg_loaded: rates.mpgLoaded, mpg_empty: rates.mpgEmpty, dock_minutes: rates.dockMinutes, turnaround_minutes: rates.turnaroundMinutes,
        search_miles: rates.searchMiles, max_pounds: rates.maxPounds,
      }],
    },
    {
      name: "past_trips", key: ["id"],
      rows: ({ pastTrips }) => pastTrips.map(({ id, from, to, closedAt, pays, gain, nights }) => ({ id, from_place: from, to_place: to, closed_at: iso(closedAt), pays, gain, nights })),
    },
    {
      name: "hauls", key: ["id"],
      rows: ({ books }) => books.hauls.map(({ id, truckId, driverId, customer, cargo, from, to, pays, dock, paper }) => ({
        id, truck_number: truckId, driver_id: uuidOf(driverId), customer, cargo, from_place: from, to_place: to, pays,
        dock_arrived: dock && iso(dock.arrived), dock_left: dock && iso(dock.left),
        signed_by: paper && paper.signedBy, paper_problem: paper && paper.problem, paper_sent_by: paper && paper.sentBy, paper_sent_at: paper && iso(paper.sentAt),
      })),
    },
    {
      name: "invoices", key: ["number"],
      rows: ({ books }) => books.invoices.map((invoice) => ({
        number: Number(invoice.number), haul_id: invoice.haulId, customer: invoice.customer, from_place: invoice.from, to_place: invoice.to, delivered_at: iso(invoice.deliveredAt),
        pays: invoice.pays, waiting: invoice.waiting, taken_off: invoice.takenOff, sent_at: iso(invoice.sentAt), paid_at: isoOrNull(invoice.paidAt), reminded_at: isoOrNull(invoice.remindedAt),
      })),
    },
  ],

  open(rows) {
    const nextOf = new Map(rows.next_loads.map((row) => [row.truck_number, { to: row.to_place, leavesAt: instant(row.leaves_at), earns: row.earns }]));
    const logOf = Map.groupBy(rows.duty_entries, (row) => row.driver_id);
    const statusOf = ({ empty_at, empty_since, inbound_near, carrying }: Row) => {
      if (empty_at) return { kind: "empty", at: empty_at, since: instant(empty_since) };
      return inbound_near ? { kind: "inbound", near: inbound_near, carrying } : { kind: "yard" };
    };
    const [rates] = rows.cost_rates;
    return {
      people: rows.people.map((row) => ({ id: row.id, name: row.name, role: row.role, driverId: row.driver_id })) as Person[],
      drivers: rows.drivers.map((row) => ({
        id: row.id, name: row.name, weekBefore: row.week_before_minutes,
        // What a driver does right now has no end yet.
        log: (logOf.get(row.id) ?? []).map(({ kind, starts_at, ends_at }) => ({ kind, from: instant(starts_at), to: instantOrNull(ends_at) ?? now() })),
      })) as Driver[],
      trucks: rows.trucks.map((row) => ({ id: row.number, trailer: row.trailer, driverId: row.driver_id, nextOut: nextOf.get(row.number) ?? null, status: statusOf(row) })) as Truck[],
      offers: rows.offers.map((row) => ({
        id: `L-${row.id}`, broker: row.broker, from: row.from_place, to: row.to_place, pays: row.pays, trailer: row.trailer, pounds: row.pounds,
        pickup: { opens: instant(row.pickup_opens), closes: instant(row.pickup_closes) }, delivery: { opens: instant(row.delivery_opens), closes: instant(row.delivery_closes) },
      })) as Offer[],
      mails: rows.broker_emails.map((row) => ({
        id: row.id, sender: row.sender, receivedAt: instant(row.received_at), text: row.body, isLoadOffer: row.is_load_offer, draft: row.draft,
        sources: row.sources, questions: row.questions, isDone: row.is_done,
      })) as Mail[],
      bookings: rows.bookings.map((row) => ({
        id: `B-${row.id}`, offerId: `L-${row.offer_id}`, truckId: row.truck_number, bookedBy: row.booked_by, bookedAt: instant(row.booked_at),
      })) as Booking[],
      lastNumber: Math.max(FIRST_NUMBER, ...[...rows.offers, ...rows.bookings].map(({ id }) => Number(id))),
      costs: {
        rates: {
          milesPerHour: Number(rates.miles_per_hour), mpgLoaded: Number(rates.mpg_loaded), mpgEmpty: Number(rates.mpg_empty), driverPerMile: Number(rates.driver_per_mile),
          wearPerMile: Number(rates.wear_per_mile), nightOut: Number(rates.night_out), dockMinutes: Number(rates.dock_minutes), turnaroundMinutes: Number(rates.turnaround_minutes),
          searchMiles: Number(rates.search_miles), maxPounds: Number(rates.max_pounds),
        },
        diesel: Object.fromEntries(rows.diesel_prices.map(({ area, price }) => [area, price])) as DieselPrices,
      },
      pastTrips: rows.past_trips.map((row) => ({
        id: row.id, from: row.from_place, to: row.to_place, closedAt: instant(row.closed_at), pays: row.pays, gain: row.gain, nights: row.nights,
      })) as PastTrip[],
      books: {
        hauls: rows.hauls.map((row) => ({
          id: row.id, truckId: row.truck_number, driverId: row.driver_id, customer: row.customer, cargo: row.cargo, from: row.from_place, to: row.to_place, pays: row.pays,
          dock: row.dock_arrived ? { arrived: instant(row.dock_arrived), left: instant(row.dock_left) } : null,
          paper: row.signed_by ? { signedBy: row.signed_by, problem: row.paper_problem, sentBy: row.paper_sent_by, sentAt: instant(row.paper_sent_at) } : null,
        })) as Haul[],
        invoices: rows.invoices.map((row) => ({
          number: String(row.number), haulId: row.haul_id, customer: row.customer, from: row.from_place, to: row.to_place, deliveredAt: instant(row.delivered_at), pays: row.pays,
          waiting: row.waiting, takenOff: row.taken_off, sentAt: instant(row.sent_at), paidAt: instantOrNull(row.paid_at), remindedAt: instantOrNull(row.reminded_at),
        })) as Invoice[],
      },
    };
  },
};

/** Every date in the example is an instant, and every instant is later than this one. */
const FIRST_INSTANT = localTime("2026-01-01", "00:00");

function moveInstants<T>(value: T, by: number): T {
  if (typeof value === "number") return (value > FIRST_INSTANT ? value + by : value) as T;
  if (Array.isArray(value)) return value.map((item) => moveInstants(item, by)) as T;
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, moveInstants(item, by)])) as T;
  return value;
}

/** Puts in the example as it stands in the demo, moved so that its afternoon is the present moment. */
export async function addExample(db: Db) {
  const quarter = 15 * MINUTE;
  const by = Math.floor((now() - NOW) / quarter) * quarter;
  // The migration has put in the starting costs, which are the ones of the example.
  const tables = companyTables.tables.filter(({ name }) => name !== "diesel_prices" && name !== "cost_rates");
  // The emails stay out: they say "today" and "tomorrow", and that day has passed.
  await fillTables(db, { ...companyTables, tables }, moveInstants({ ...seed(), people, drivers, mails: [] }, by));
  await db.query("update duty_entries set ends_at = null where ends_at = $1::timestamptz", [iso(NOW + by)]);
}
