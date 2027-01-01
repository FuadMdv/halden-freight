import { now } from "@/lib/clock";
import { compareLoads, type Comparison } from "@/lib/compare";
import { arrivalFor, type Driver, type Truck } from "@/lib/fleet";
import { clockFromLog, type DriverClock } from "@/lib/hours";
import type { CostBook, Offer, RunnablePlan } from "@/lib/trip";
import { getStore, type Booking } from "./store";

export type EmptyTruckRow = { truck: Truck & { status: { kind: "empty" } }; driver: Driver; clock: DriverClock };

export type Snapshot = { trucks: Truck[]; drivers: Driver[]; offers: Offer[]; bookings: Booking[]; costs: CostBook };

export async function snapshot(): Promise<Snapshot> {
  const store = getStore();
  const [trucks, drivers, offers, bookings, costs] = await Promise.all([
    store.trucks(), store.drivers(), store.offers(), store.bookings(), store.costs(),
  ]);
  return { trucks, drivers, offers, bookings, costs };
}

export const clockOf = (driver: Driver) => clockFromLog(driver.log, driver.weekBefore, now());
export const driverOf = (truck: Truck, drivers: Driver[]) => drivers.find((d) => d.id === truck.driverId)!;

/** When a truck on its way back reaches the yard. Null for any other truck. */
export const arrivalOf = ({ status }: Truck, driver: Driver, { rates }: CostBook) =>
  status.kind === "inbound" ? arrivalFor(status.near, clockOf(driver), rates) : null;

export function emptyTrucks({ trucks, drivers }: Snapshot): EmptyTruckRow[] {
  return trucks
    .filter((truck): truck is EmptyTruckRow["truck"] => truck.status.kind === "empty")
    .map((truck) => {
      const driver = driverOf(truck, drivers);
      return { truck, driver, clock: clockOf(driver) };
    });
}

/** A truck sees the loads nobody has booked, plus the one booked for it. */
export function compareFor({ truck, clock }: EmptyTruckRow, { offers, bookings, costs }: Snapshot): Comparison {
  const booked = new Map(bookings.map((b) => [b.offerId, b.truckId]));
  const visible = offers.filter((offer) => (booked.get(offer.id) ?? truck.id) === truck.id);
  return compareLoads({ at: truck.status.at, trailer: truck.trailer, clock, nextOut: truck.nextOut }, visible, costs);
}

export const planOf = (comparison: Comparison, offerId: string) =>
  comparison.plans.find((plan): plan is RunnablePlan => plan.canRun && plan.offer.id === offerId);
