import { inboundSegments, tripSegments, type Segment } from "@/lib/board";
import { monthOf, now, type Instant } from "@/lib/clock";
import { assignLoads, EMPTY_WAY, type Comparison } from "@/lib/compare";
import { arrivalFor, driverDay, isLateFor, type DriverDay } from "@/lib/fleet";
import { summarizeLanes, type Lane } from "@/lib/lanes";
import type { Debt } from "@/lib/haul";
import type { DutyEntry, TimedEntry } from "@/lib/hours";
import type { Dollars } from "@/lib/money";
import type { PlaceId } from "@/lib/places";
import type { EmptyTruck, Leg, NextOut, Offer, RunnablePlan, Stop, Trailer } from "@/lib/trip";
import { debtOf, myDelivery, type MyDelivery } from "./haulViews";
import { RequestError } from "./http";
import { mailOf, snapshotWithInbox, type MailLoad } from "./inbox";
import { clockOf, compareFor, driverOf, emptyTrucks, planOf, snapshot } from "./snapshot";
import { getStore, type Person } from "./store";

/* What each screen shows. Pages and API routes both call these functions. */

/* ---------- Today ---------- */

type BoardTruck = {
  truckId: string;
  driver: string;
  place: PlaceId;
  /** What the truck did since the morning, from the driver's logbook. */
  past: DutyEntry[];
  /** What comes next. For a waiting truck this is the suggested load. */
  segments: Segment[];
  homeAt: Instant;
  nights: number;
  nextOut: NextOut | null;
  isLate: boolean;
  drivingLeft: number;
};

export type BoardRow = BoardTruck &
  (
    | {
        state: "waiting";
        since: Instant;
        loads: number;
        best: RunnablePlan | null;
        /** The email the suggested load came from. Null for a load from the list. */
        mail: MailLoad | null;
        /** What driving home with nothing on costs. */
        emptyTripCost: Dollars;
        /** How much more the suggested load earns than the next best one for this truck. */
        lead: Dollars | null;
      }
    | { state: "booked"; bookingId: string; plan: RunnablePlan; mail: MailLoad | null }
    | { state: "inbound"; miles: number; carrying: string | null }
  );

export type TodayView = {
  trucksOut: number;
  trucksTotal: number;
  /** Trucks without a load first, then by time home. An email that waits for an answer goes to the top. */
  rows: BoardRow[];
  openGain: Dollars;
  bookedGain: Dollars;
};

export async function todayView(): Promise<TodayView> {
  const { data, mails } = await snapshotWithInbox();
  const { trucks, drivers, bookings, costs } = data;
  const compared = emptyTrucks(data).map((row) => {
    const comparison = compareFor(row, data);
    const booking = bookings.find((b) => b.truckId === row.truck.id);
    return { ...row, comparison, booking, booked: booking && planOf(comparison, booking.offerId) };
  });
  const assigned = assignLoads(compared.filter((row) => !row.booking).map(({ truck, comparison }) => ({ truckId: truck.id, comparison })));

  const away = compared.map(({ truck, driver, comparison, booking, booked }): BoardRow => {
    const best = assigned.get(truck.id) ?? null;
    // With no load worth taking, the row shows the empty way home.
    const trip = booked?.trip ?? best?.trip ?? comparison.empty;
    const shared = {
      truckId: truck.id, driver: driver.name, place: truck.status.at, past: driver.log, segments: tripSegments(trip),
      homeAt: trip.homeAt, nights: trip.nights, nextOut: truck.nextOut, isLate: trip.missesNextOut, drivingLeft: driverDay(driver, now()).drivingLeft,
    };
    if (booking && booked) return { ...shared, state: "booked", bookingId: booking.id, plan: booked, mail: mailOf(mails, booked) };
    const runnable = comparison.plans.filter((plan): plan is RunnablePlan => plan.canRun);
    const nextBest = runnable.find((plan) => plan.offer.id !== best?.offer.id);
    return {
      ...shared, state: "waiting", since: truck.status.since, loads: runnable.length, best, mail: mailOf(mails, best),
      emptyTripCost: -comparison.empty.ledger.result, lead: best && nextBest ? best.gain - nextBest.gain : null,
    };
  });

  const inbound = trucks.flatMap((truck): BoardRow[] => {
    if (truck.status.kind !== "inbound") return [];
    const { near, carrying } = truck.status;
    const driver = driverOf(truck, drivers);
    const { miles, homeAt, nights, timeline } = arrivalFor(near, clockOf(driver), costs.rates);
    return [{
      state: "inbound", truckId: truck.id, driver: driver.name, place: near, past: driver.log, segments: inboundSegments(timeline, carrying !== null),
      homeAt, nights, nextOut: truck.nextOut, isLate: isLateFor(truck.nextOut, homeAt, costs.rates), drivingLeft: driverDay(driver, now()).drivingLeft,
      miles, carrying,
    }];
  });

  // A truck with a load from an email comes first, because the broker is waiting for a reply.
  const rank = (row: BoardRow) => (row.state !== "waiting" ? 2 : row.mail ? 0 : 1);
  const sumGains = (plans: (RunnablePlan | null | undefined)[]) => plans.reduce((sum, plan) => sum + (plan?.gain ?? 0), 0);
  return {
    trucksOut: trucks.filter((t) => t.status.kind !== "yard").length,
    trucksTotal: trucks.length,
    rows: [...away, ...inbound].sort((a, b) => rank(a) - rank(b) || a.homeAt - b.homeAt),
    openGain: sumGains([...assigned.values()]),
    bookedGain: sumGains(compared.map((row) => row.booked)),
  };
}

/** Trucks that still need a load, for the menu. */
export async function countWaiting() {
  const { trucks, bookings } = await snapshot();
  return trucks.filter((t) => t.status.kind === "empty" && !bookings.some((b) => b.truckId === t.id)).length;
}

export const hasEmptyTruck = async () => emptyTrucks(await snapshot()).length > 0;

/* ---------- Return loads ---------- */

export type LoadsView = {
  truckId: string;
  trailer: Trailer;
  driver: string;
  at: PlaceId;
  since: Instant;
  day: DriverDay;
  nextOut: NextOut | null;
  comparison: Comparison;
  /** Loads that came in an email, saved or not. */
  mails: MailLoad[];
  booking: { id: string; offerId: string } | null;
  /** Every truck away and empty, by number, for the switch at the top. */
  trucks: { id: string; at: PlaceId; isBooked: boolean }[];
};

/** Without a truck number it opens the first truck that still needs a load. */
export async function loadsView(truckId?: string): Promise<LoadsView> {
  const { data, mails } = await snapshotWithInbox();
  const rows = emptyTrucks(data);
  const isBooked = (id: string) => data.bookings.some((b) => b.truckId === id);
  const row = truckId ? rows.find((r) => r.truck.id === truckId) : (rows.find((r) => !isBooked(r.truck.id)) ?? rows[0]);
  if (!row) throw new RequestError(404, "This truck is not waiting for a load.");
  const { truck, driver } = row;
  const booking = data.bookings.find((b) => b.truckId === truck.id);
  return {
    truckId: truck.id,
    trailer: truck.trailer,
    driver: driver.name,
    at: truck.status.at,
    since: truck.status.since,
    day: driverDay(driver, now()),
    nextOut: truck.nextOut,
    comparison: compareFor(row, data),
    mails,
    booking: booking ? { id: booking.id, offerId: booking.offerId } : null,
    trucks: rows.map((r) => ({ id: r.truck.id, at: r.truck.status.at, isBooked: isBooked(r.truck.id) })).sort((a, b) => a.id.localeCompare(b.id)),
  };
}

/** One way home for one truck. `plan` is null for driving home empty. `debt` is what the broker still owes us. */
export type LoadView = { loads: LoadsView; plan: RunnablePlan | null; mail: MailLoad | null; debt: Debt | null };

export async function loadView(loadId: string, truckId?: string): Promise<LoadView> {
  const loads = await loadsView(truckId);
  if (loadId === EMPTY_WAY) return { loads, plan: null, mail: null, debt: null };
  // A load from an email gets a new number when it is saved. Its old address keeps working.
  const offerId = loads.mails.find((mail) => mail.id === loadId)?.offer.id ?? loadId;
  const plan = planOf(loads.comparison, offerId);
  if (!plan) throw new RequestError(404, "This truck cannot take this load.");
  return { loads, plan, mail: mailOf(loads.mails, plan), debt: await debtOf(plan.offer.broker) };
}

/* ---------- Drivers ---------- */

export type DriverRow = {
  id: string;
  name: string;
  truckId: string;
  place: PlaceId;
  log: DutyEntry[];
  day: DriverDay;
  /** Null for drivers who work around the yard. */
  home: { homeAt: Instant; miles: number; driveMinutes: number; needsRest: boolean } | null;
};

/** The driver with the least driving time left comes first. */
export async function driversView(): Promise<DriverRow[]> {
  const { trucks, drivers, costs } = await snapshot();
  return trucks
    .filter((truck) => truck.driverId)
    .map((truck) => {
      const driver = driverOf(truck, drivers);
      const { status } = truck;
      const place = status.kind === "inbound" ? status.near : status.kind === "empty" ? status.at : "columbus";
      const arrival = status.kind === "yard" ? null : arrivalFor(place, clockOf(driver), costs.rates);
      return {
        id: driver.id, name: driver.name, truckId: truck.id, place, log: driver.log, day: driverDay(driver, now()),
        home: arrival && { homeAt: arrival.homeAt, miles: arrival.miles, driveMinutes: arrival.driveMinutes, needsRest: arrival.nights > 0 },
      };
    })
    .sort((a, b) => a.day.drivingLeft - b.day.drivingLeft);
}

/* ---------- Lanes ---------- */

export type LaneMonth = { month: string; lanes: Lane[] };

/** The newest month first. */
export async function lanesView(): Promise<LaneMonth[]> {
  const trips = await getStore().pastTrips();
  const months = [...new Set([...trips].sort((a, b) => b.closedAt - a.closedAt).map((t) => monthOf(t.closedAt)))];
  return months.map((month) => ({ month, lanes: summarizeLanes(trips.filter((t) => monthOf(t.closedAt) === month)) }));
}

/* ---------- Costs ---------- */

/** The open loads and trucks behind today's plan, so the costs screen can show what a change does before it is saved. */
export type OpenWork = { offers: Offer[]; trucks: { truckId: string; truck: EmptyTruck }[] };

export async function openWork(): Promise<OpenWork> {
  const { data } = await snapshotWithInbox();
  const { offers, bookings } = data;
  return {
    offers: offers.filter((offer) => !bookings.some((b) => b.offerId === offer.id)),
    trucks: emptyTrucks(data)
      .filter(({ truck }) => !bookings.some((b) => b.truckId === truck.id))
      .map(({ truck, clock }) => ({ truckId: truck.id, truck: { at: truck.status.at, trailer: truck.trailer, clock, nextOut: truck.nextOut } })),
  };
}

/* ---------- A driver's own trip ---------- */

export type MyTripView = {
  truckId: string;
  at: PlaceId;
  day: DriverDay;
  /** The way home, with the booked load on it or empty. There is no money in it. */
  way: { legs: Leg[]; stops: Stop[]; miles: number; timeline: TimedEntry[] };
  load: { broker: string; pounds: number; from: PlaceId; to: PlaceId } | null;
  /** The last load this driver delivered, to send its signed paper. */
  delivery: MyDelivery | null;
};

/** Null while the driver's truck does not stand empty away from home. */
export async function myTripView(person: Person): Promise<MyTripView | null> {
  const data = await snapshot();
  const row = emptyTrucks(data).find((r) => r.driver.id === person.driverId);
  if (!row) return null;
  const booking = data.bookings.find((b) => b.truckId === row.truck.id);
  const comparison = compareFor(row, data);
  const plan = booking && planOf(comparison, booking.offerId);
  // Picked field by field, because a trip also holds the ledger.
  const { legs, stops, miles, timeline } = plan?.trip ?? comparison.empty;
  return {
    truckId: row.truck.id,
    at: row.truck.status.at,
    day: driverDay(row.driver, now()),
    way: { legs, stops, miles, timeline },
    load: plan ? { broker: plan.offer.broker, pounds: plan.offer.pounds, from: plan.offer.from, to: plan.offer.to } : null,
    delivery: await myDelivery(person),
  };
}
