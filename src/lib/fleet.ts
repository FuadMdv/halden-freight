import { MINUTE, type Instant } from "./clock";
import { clockFromLog, drivingLeft, LIMITS, TripTimer, type DriverClock, type DutyEntry } from "./hours";
import { YARD, type PlaceId } from "./places";
import { findRoute } from "./route";
import { driveMinutes, type CostRates, type NextOut, type Trailer } from "./trip";

export type Driver = { id: string; name: string; log: DutyEntry[]; weekBefore: number };

export type TruckStatus =
  | { kind: "yard" }
  | { kind: "empty"; at: PlaceId; since: Instant }
  | { kind: "inbound"; near: PlaceId; carrying: string | null };

export type Truck = { id: string; trailer: Trailer; driverId: string | null; nextOut: NextOut | null; status: TruckStatus };

/** When a truck already on its way back reaches the yard, rests included. */
export function arrivalFor(near: PlaceId, clock: DriverClock, rates: CostRates) {
  const { miles } = findRoute(near, YARD);
  const timer = new TripTimer(clock).run({ kind: "drive", minutes: driveMinutes(miles, rates) });
  return { miles, driveMinutes: driveMinutes(miles, rates), homeAt: timer.at, nights: timer.nights, timeline: timer.entries };
}

/** The yard needs time to fuel, check and hook up before the truck can leave again. */
export const isLateFor = (nextOut: NextOut | null, homeAt: Instant, rates: CostRates) =>
  nextOut !== null && homeAt + rates.turnaroundMinutes * MINUTE > nextOut.leavesAt;

export type DriverDay = {
  startedAt: Instant | null;
  driven: number;
  drivingLeft: number;
  /** The end of the 14-hour window. */
  windowEndsAt: Instant | null;
  weekLeft: number;
};

export function driverDay(driver: Driver, now: Instant): DriverDay {
  const clock = clockFromLog(driver.log, driver.weekBefore, now);
  return {
    startedAt: clock.shiftStart,
    driven: clock.driven,
    drivingLeft: drivingLeft(clock),
    windowEndsAt: clock.shiftStart === null ? null : clock.shiftStart + LIMITS.window * MINUTE,
    weekLeft: Math.max(0, LIMITS.week - clock.week),
  };
}
