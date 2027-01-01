import { localTime, now } from "@/lib/clock";
import type { OfferRequest } from "@/lib/requests";
import { findRoute } from "@/lib/route";
import type { Offer } from "@/lib/trip";
import { RequestError } from "./http";
import { emptyTrucks, snapshot } from "./snapshot";
import { getStore } from "./store";

type NewOffer = Omit<Offer, "id">;

/** Turns checked facts into a load. Refuses times and cities that cannot be right. */
export function offerFrom({ pickupDate, pickupOpens, pickupCloses, deliveryDate, deliveryOpens, deliveryCloses, ...facts }: OfferRequest): NewOffer {
  const pickup = { opens: localTime(pickupDate, pickupOpens), closes: localTime(pickupDate, pickupCloses) };
  const delivery = { opens: localTime(deliveryDate, deliveryOpens), closes: localTime(deliveryDate, deliveryCloses) };
  if (facts.from === facts.to) throw new RequestError(400, "Pickup and delivery are in the same city.");
  if (pickup.closes < pickup.opens) throw new RequestError(400, "Pickup closes before it opens.");
  if (delivery.closes < delivery.opens) throw new RequestError(400, "Delivery closes before it opens.");
  if (pickup.closes <= now()) throw new RequestError(400, "The pickup time has already passed.");
  if (delivery.closes <= pickup.opens) throw new RequestError(400, "Delivery is before pickup.");
  return { ...facts, pickup, delivery };
}

export const isSameLoad = (a: NewOffer, b: NewOffer) =>
  a.broker === b.broker && a.from === b.from && a.to === b.to && a.pickup.opens === b.pickup.opens;

/** Saves a load a person has checked, for example one read from an email. */
export async function addOffer(facts: OfferRequest) {
  const load = offerFrom(facts);
  const store = getStore();
  if ((await store.offers()).some((known) => isSameLoad(known, load))) throw new RequestError(409, "This load is already on the list.");
  const offer = await store.addOffer(load);

  const data = await snapshot();
  const trucksInReach = emptyTrucks(data)
    .filter(({ truck }) => findRoute(truck.status.at, offer.from).miles <= data.costs.rates.searchMiles)
    .map(({ truck }) => truck.id);
  return { offer, trucksInReach };
}
