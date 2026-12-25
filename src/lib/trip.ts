import { MINUTE, timeOfDay, weekday, when, type Instant } from "./clock";
import { TripTimer, type DriverClock, type Step, type TimedEntry } from "./hours";
import type { Dollars } from "./money";
import { PLACES, YARD, type FuelArea, type PlaceId } from "./places";
import { findRoute, type Route } from "./route";

export const TRAILERS = ["dry van", "reefer", "flatbed"] as const;
export type Trailer = (typeof TRAILERS)[number];

export type TimeWindow = { opens: Instant; closes: Instant };

/** A load offered by a broker. */
export type Offer = {
  id: string;
  broker: string;
  from: PlaceId;
  to: PlaceId;
  pays: Dollars;
  trailer: Trailer;
  pounds: number;
  pickup: TimeWindow;
  delivery: TimeWindow;
};

/** The load already promised out of the yard, and what it earns after its own costs. */
export type NextOut = { to: PlaceId; leavesAt: Instant; earns: Dollars };

/** What the planner has to know about one truck that stands empty away from home. */
export type EmptyTruck = { at: PlaceId; trailer: Trailer; clock: DriverClock; nextOut: NextOut | null };

export type CostRates = {
  milesPerHour: number;
  mpgLoaded: number;
  mpgEmpty: number;
  driverPerMile: number;
  wearPerMile: number;
  nightOut: Dollars;
  dockMinutes: number;
  turnaroundMinutes: number;
  searchMiles: number;
  maxPounds: number;
};

export type DieselPrices = Record<FuelArea, number>;
export type CostBook = { rates: CostRates; diesel: DieselPrices };

export type Leg = { from: PlaceId; to: PlaceId; loaded: boolean; route: Route };

export type Ledger = {
  pays: Dollars;
  fuel: Dollars;
  driver: Dollars;
  wear: Dollars;
  nights: Dollars;
  missedLoad: Dollars;
  /** Pay minus every cost above. Negative when the truck only burns money. */
  result: Dollars;
};

/** A place where the truck stops on the way, with the time at the dock. */
export type Stop = { kind: "pickup" | "drop" | "home"; place: PlaceId; arrives: Instant; leaves: Instant };

export type Trip = {
  legs: Leg[];
  stops: Stop[];
  miles: number;
  emptyMiles: number;
  nights: number;
  homeAt: Instant;
  missesNextOut: boolean;
  ledger: Ledger;
  timeline: TimedEntry[];
};

export type LoadPlan =
  | { offer: Offer; canRun: true; trip: Trip; gain: Dollars; perLoadedMile: number }
  | { offer: Offer; canRun: false; reason: string };

export type RunnablePlan = Extract<LoadPlan, { canRun: true }>;

const leg = (from: PlaceId, to: PlaceId, loaded: boolean): Leg => ({ from, to, loaded, route: findRoute(from, to) });

export const driveMinutes = (miles: number, rates: CostRates) => Math.round((miles / rates.milesPerHour) * 60);

/** Each stretch is bought at the average diesel price of its two ends. */
function fuelCost(legs: Leg[], { rates, diesel }: CostBook) {
  let cost = 0;
  for (const { loaded, route } of legs) {
    const mpg = loaded ? rates.mpgLoaded : rates.mpgEmpty;
    for (const { road } of route.stretches) {
      const price = (diesel[PLACES[road.from].area] + diesel[PLACES[road.to].area]) / 2;
      cost += (road.miles / mpg) * price;
    }
  }
  return cost;
}

const milesOf = (legs: Leg[]) => legs.reduce((sum, { route }) => sum + route.miles, 0);

/** Every cost is a negative figure, rounded once. */
export function buildLedger(legs: Leg[], pays: Dollars, nights: number, missedLoad: Dollars, book: CostBook): Ledger {
  const miles = milesOf(legs);
  const cost = (n: number) => 0 - Math.round(n);
  const lines = {
    fuel: cost(fuelCost(legs, book)),
    driver: cost(miles * book.rates.driverPerMile),
    wear: cost(miles * book.rates.wearPerMile),
    nights: cost(nights * book.rates.nightOut),
    missedLoad: cost(missedLoad),
  };
  const result = Object.values(lines).reduce((sum, line) => sum + line, pays);
  return { pays, ...lines, result };
}

function finishTrip(truck: EmptyTruck, legs: Leg[], stops: Stop[], timer: TripTimer, pays: Dollars, book: CostBook): Trip {
  const readyAgain = timer.at + book.rates.turnaroundMinutes * MINUTE;
  const missesNextOut = truck.nextOut !== null && readyAgain > truck.nextOut.leavesAt;
  return {
    legs,
    stops: [...stops, { kind: "home", place: YARD, arrives: timer.at, leaves: timer.at }],
    miles: milesOf(legs),
    emptyMiles: milesOf(legs.filter((l) => !l.loaded)),
    nights: timer.nights,
    homeAt: timer.at,
    missesNextOut,
    ledger: buildLedger(legs, pays, timer.nights, missesNextOut ? truck.nextOut!.earns : 0, book),
    timeline: timer.entries,
  };
}

/** The trip every load is measured against: straight back to the yard with nothing on. */
export function planEmptyTrip(truck: EmptyTruck, book: CostBook): Trip {
  const home = leg(truck.at, YARD, false);
  const timer = new TripTimer(truck.clock).run({ kind: "drive", minutes: driveMinutes(home.route.miles, book.rates) });
  return finishTrip(truck, [home], [], timer, 0, book);
}

/** Whether the driver takes the 10-hour rest at a dock before the visit, instead of only waiting for it to open. */
type RestPlan = { atPickup: boolean; atDrop: boolean };

const REST_PLANS: RestPlan[] = [
  { atPickup: false, atDrop: false },
  { atPickup: false, atDrop: true },
  { atPickup: true, atDrop: false },
  { atPickup: true, atDrop: true },
];

type Schedule = { canRun: true; timer: TripTimer; stops: Stop[] } | { canRun: false; reason: string };

function schedule(truck: EmptyTruck, offer: Offer, legs: Leg[], rates: CostRates, rest: RestPlan): Schedule {
  const [toPickup, loaded, home] = legs.map((l) => ({ kind: "drive", minutes: driveMinutes(l.route.miles, rates) }) as const);
  const timer = new TripTimer(truck.clock);

  /** Drives to a dock and works there. Returns null when the dock has closed. */
  const visit = (drive: Step, kind: "pickup" | "drop", place: PlaceId, { opens, closes }: TimeWindow, restsFirst: boolean): Stop | null => {
    const arrives = timer.run(drive).at;
    if (restsFirst) timer.run({ kind: "rest" });
    if (timer.at > closes) return null;
    timer.run({ kind: "wait", until: opens }).run({ kind: "work", minutes: rates.dockMinutes });
    return { kind, place, arrives, leaves: timer.at };
  };

  const pickup = visit(toPickup, "pickup", offer.from, offer.pickup, rest.atPickup);
  if (!pickup) {
    return { canRun: false, reason: `Pickup closes ${when(offer.pickup.closes)}, truck gets there ${sameDayTime(timer.at, offer.pickup.closes)}` };
  }
  const drop = visit(loaded, "drop", offer.to, offer.delivery, rest.atDrop);
  if (!drop) {
    return { canRun: false, reason: `Must be delivered by ${when(offer.delivery.closes)}, truck gets there ${sameDayTime(timer.at, offer.delivery.closes)}` };
  }
  timer.run(home);
  if (timer.overWeek) return { canRun: false, reason: "Driver would pass 70 hours this week" };
  return { canRun: true, timer, stops: [pickup, drop] };
}

/**
 * The quickest legal way to run the load. A full rest at a dock often beats a short wait,
 * because a wait uses up the 14-hour window and the driver then has to rest anyway.
 */
function bestSchedule(truck: EmptyTruck, offer: Offer, legs: Leg[], rates: CostRates): Schedule {
  return REST_PLANS.map((rest) => schedule(truck, offer, legs, rates, rest)).reduce((best, other) => {
    if (!other.canRun) return best;
    return !best.canRun || other.timer.at < best.timer.at ? other : best;
  });
}

export function planLoad(truck: EmptyTruck, offer: Offer, emptyTrip: Trip, book: CostBook): LoadPlan {
  if (offer.trailer !== truck.trailer) return { offer, canRun: false, reason: `Needs a ${offer.trailer}` };
  if (offer.pounds > book.rates.maxPounds) return { offer, canRun: false, reason: "Too heavy for this truck" };

  const allLegs = [leg(truck.at, offer.from, false), leg(offer.from, offer.to, true), leg(offer.to, YARD, false)];
  const best = bestSchedule(truck, offer, allLegs, book.rates);
  if (!best.canRun) return { offer, ...best };

  // A leg of zero miles (pickup where the truck stands, drop at the yard) is not a leg.
  const legs = allLegs.filter((l) => l.route.miles > 0);
  const trip = finishTrip(truck, legs, best.stops, best.timer, offer.pays, book);
  return {
    offer,
    canRun: true,
    trip,
    gain: trip.ledger.result - emptyTrip.ledger.result,
    perLoadedMile: offer.pays / allLegs[1].route.miles,
  };
}

/** Leaves the weekday out when the sentence has already named it. */
const sameDayTime = (instant: Instant, other: Instant) =>
  weekday(instant) === weekday(other) ? timeOfDay(instant) : when(instant);
