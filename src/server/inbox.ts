import { inbox } from "@/data/inbox";
import type { Instant } from "@/lib/clock";
import { offerRequest, type OfferRequest } from "@/lib/requests";
import type { Offer, RunnablePlan } from "@/lib/trip";
import { checkReading } from "./ai/checkReading";
import { isSameLoad, offerFrom } from "./offers";
import { snapshot, type Snapshot } from "./snapshot";

/** A broker email that the AI has read and our code has checked. */
export type MailLoad = {
  id: string;
  sender: string;
  receivedAt: Instant;
  text: string;
  /** The words in the email that the facts were read from. */
  quotes: string[];
  /** The checked facts, ready to be added to the list of loads. */
  facts: OfferRequest;
  offer: Offer;
  /** False until a person takes the load. */
  isOnList: boolean;
};

/** Emails with every fact found. One with an open question is left for a person to fill in by hand. */
export function readInbox(offers: Offer[]): MailLoad[] {
  return inbox.flatMap(({ id, sender, receivedAt, text, reading }) => {
    const { isLoadOffer, draft, sources } = checkReading(reading, text);
    const facts = offerRequest.safeParse(draft);
    if (!isLoadOffer || !facts.success) return [];
    const load = offerFrom(facts.data);
    const onList = offers.find((offer) => isSameLoad(offer, load));
    return [{ id, sender, receivedAt, text, quotes: Object.values(sources), facts: facts.data, offer: onList ?? { ...load, id }, isOnList: onList !== undefined }];
  });
}

/** Everything we know right now. A load from an email competes with the list before anyone has saved it. */
export async function snapshotWithInbox(): Promise<{ data: Snapshot; mails: MailLoad[] }> {
  const saved = await snapshot();
  const mails = readInbox(saved.offers);
  const unsaved = mails.filter((mail) => !mail.isOnList).map((mail) => mail.offer);
  return { data: { ...saved, offers: [...saved.offers, ...unsaved] }, mails };
}

export const mailOf = (mails: MailLoad[], plan: RunnablePlan | null) => mails.find((mail) => mail.offer.id === plan?.offer.id) ?? null;
