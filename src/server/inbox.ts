import { mayCallClaude } from "@/lib/claude-limit";
import { now, type Instant } from "@/lib/clock";
import type { Mail } from "@/lib/mail";
import { offerRequest, type OfferRequest } from "@/lib/requests";
import type { Offer, RunnablePlan } from "@/lib/trip";
import { checkReading } from "./ai/checkReading";
import { askModel } from "./ai/readBrokerEmail";
import { RequestError } from "./http";
import type { IncomingEmail } from "./incomingEmail";
import { isSameLoad, offerFrom } from "./offers";
import { snapshot, type Snapshot } from "./snapshot";
import { getStore } from "./store";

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

/** The load in an email with every fact found. Null when a person has to look, or when the pickup is over. */
function loadIn({ draft }: Mail) {
  const facts = offerRequest.safeParse(draft);
  if (!facts.success) return null;
  try {
    return { facts: facts.data, load: offerFrom(facts.data) };
  } catch (error) {
    if (error instanceof RequestError) return null;
    throw error;
  }
}

const inOrderOf = (text: string, sources: Mail["sources"]) => Object.values(sources).sort((a, b) => text.indexOf(a) - text.indexOf(b));

const openMails = (mails: Mail[]) => mails.filter((mail) => mail.isLoadOffer && !mail.isDone);

/** Emails that can compete with the list as they are. */
export function readInbox(mails: Mail[], offers: Offer[]): MailLoad[] {
  return openMails(mails).flatMap((mail) => {
    const found = loadIn(mail);
    if (!found) return [];
    const onList = offers.find((offer) => isSameLoad(offer, found.load));
    const { id, sender, receivedAt, text, sources } = mail;
    return [{ id, sender, receivedAt, text, quotes: inOrderOf(text, sources), facts: found.facts, offer: onList ?? { ...found.load, id }, isOnList: onList !== undefined }];
  });
}

/** Emails with a load in them that need an answer from a person first, the newest on top. */
export async function mailsWithQuestions(): Promise<Mail[]> {
  return openMails(await getStore().mails()).filter((mail) => mail.questions.length > 0).sort((a, b) => b.receivedAt - a.receivedAt);
}

/** An email from the company's mailbox. The sender tries again after an error, so nothing is lost while Claude is away. */
export async function takeEmail({ messageId, from, name, text }: IncomingEmail) {
  const store = getStore();
  if ((await store.mails()).some(({ id }) => id === messageId)) return "already here";
  if (!(await mayCallClaude())) throw new RequestError(409, "Reading new emails is off.");
  const found = checkReading(await askModel(text), text);
  const isAdded = await store.addMail({ id: messageId, sender: name || from, receivedAt: now(), text, ...found, isDone: !found.isLoadOffer });
  if (!isAdded) return "already here";
  return found.isLoadOffer ? "added" : "no load in it";
}

/** Everything we know right now. A load from an email competes with the list before anyone has saved it. */
export async function snapshotWithInbox(): Promise<{ data: Snapshot; mails: MailLoad[] }> {
  const [saved, emails] = await Promise.all([snapshot(), getStore().mails()]);
  const mails = readInbox(emails, saved.offers);
  const unsaved = mails.filter((mail) => !mail.isOnList).map((mail) => mail.offer);
  return { data: { ...saved, offers: [...saved.offers, ...unsaved] }, mails };
}

export const mailOf = (mails: MailLoad[], plan: RunnablePlan | null) => mails.find((mail) => mail.offer.id === plan?.offer.id) ?? null;
