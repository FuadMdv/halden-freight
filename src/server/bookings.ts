import { now } from "@/lib/clock";
import { RequestError } from "./http";
import { compareFor, emptyTrucks, snapshot } from "./snapshot";
import { getStore, type Person } from "./store";

export async function bookLoad(person: Person, truckId: string, offerId: string) {
  const data = await snapshot();
  const row = emptyTrucks(data).find((r) => r.truck.id === truckId);
  if (!row) throw new RequestError(404, "This truck is not waiting for a load.");
  if (!data.offers.some((o) => o.id === offerId)) throw new RequestError(404, "This load is no longer offered.");
  if (data.bookings.some((b) => b.truckId === truckId)) throw new RequestError(409, `Truck ${truckId} already has a load.`);
  if (data.bookings.some((b) => b.offerId === offerId)) throw new RequestError(409, "This load is booked for another truck.");

  // The screen may be old, so the plan is checked again before it is saved.
  const plan = compareFor(row, data).plans.find((p) => p.offer.id === offerId);
  if (!plan) throw new RequestError(409, `The pickup is too far away for truck ${truckId}.`);
  if (!plan.canRun) throw new RequestError(409, `Truck ${truckId} cannot run this load. ${plan.reason}.`);

  const booking = await getStore().addBooking({ truckId, offerId, bookedBy: person.id, bookedAt: now() });
  if (!booking) throw new RequestError(409, "Someone booked this load a moment ago.");
  return booking;
}
