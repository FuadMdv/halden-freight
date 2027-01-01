import { localTime, now } from "@/lib/clock";
import type { DraftFact, DraftLoad, EmailResult } from "@/lib/draft";
import { PLACES } from "@/lib/places";
import type { Trailer } from "@/lib/trip";
import type { EmailReading, Visit } from "./reading";

const QUESTIONS: Record<DraftFact, string> = {
  broker: "Which broker sent this?",
  from: "Where is the pickup?",
  to: "Where does the load go?",
  pays: "What does the load pay?",
  trailer: "Which trailer does it need?",
  pounds: "How heavy is the load?",
  pickup: "On what day and between what hours is the pickup?",
  delivery: "On what day and between what hours is the delivery?",
};

const TRAILER_WORDS: Record<Trailer, RegExp> = { "dry van": /\bvan\b/, reefer: /reefer|refrigerated/, flatbed: /flat ?bed/ };

const plain = (text: string) => text.toLowerCase().replace(/\s+/g, " ");

/** Numbers in a text, with "1,450", "1450" and "38k" read the same way. */
function numbersIn(text: string) {
  return [...text.matchAll(/(\d[\d,]*(?:\.\d+)?)\s?(k\b)?/gi)].map(([, digits, thousand]) => Number(digits.replaceAll(",", "")) * (thousand ? 1000 : 1));
}

const amountsIn = (email: string) => {
  const amounts = [...email.matchAll(/\$\s?(\d[\d,]*(?:\.\d+)?\s?k?\b)/gi)].flatMap(([, amount]) => numbersIn(amount));
  // Small amounts are per-hour or per-mile terms, not the pay for a load.
  return [...new Set(amounts.filter((n) => n >= 200))];
};

const weekdayName = (date: string, length: "long" | "short") =>
  new Intl.DateTimeFormat("en-US", { weekday: length, timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`)).toLowerCase();

const dayAfterNow = (days: number) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(now() + days * 86_400_000);

function namesDate(quote: string, date: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date))) return false;
  if (/\btoday\b/.test(quote) && date === dayAfterNow(0)) return true;
  if (/\btomorrow\b/.test(quote) && date === dayAfterNow(1)) return true;
  const names = [weekdayName(date, "long"), weekdayName(date, "short")];
  return names.some((name) => new RegExp(`\\b${name}\\b`).test(quote)) || new RegExp(`\\b0?${Number(date.slice(8))}(st|nd|rd|th)?\\b`).test(quote);
}

function namesTime(quote: string, time: string) {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(time);
  if (!match) return false;
  const hour = Number(match[1]);
  if (hour === 12 && quote.includes("noon")) return true;
  // "8a", "8:00", "0800" and "14:00" all name an hour.
  const hours = [hour, hour % 12 || 12].flatMap((h) => [String(h), String(h).padStart(2, "0")]);
  return hours.some((h) => new RegExp(`(^|\\D)${h}(:?\\d\\d)?(?!\\d)`).test(quote));
}

const clockFormat = new Intl.DateTimeFormat("en-GB", { timeZone: "America/New_York", hour: "2-digit", minute: "2-digit" });
const dateFormat = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" });

/**
 * Turns the model's answer into a draft. A fact stays only if its quote is really in the email
 * and the quote really says it. Everything else becomes a question for the person.
 */
export function checkReading(reading: EmailReading, email: string): Pick<EmailResult, "isLoadOffer" | "draft" | "sources" | "questions"> {
  const emailText = plain(email);
  const sources: EmailResult["sources"] = {};
  const questions: EmailResult["questions"] = [];

  /** Returns the value if it holds, and notes a question if it does not. */
  function keep<T>(about: DraftFact, found: { value: T; quote: string } | null, isSaid: (quote: string, value: T) => boolean): T | null {
    const quote = found && plain(found.quote).trim();
    if (!found || !quote || !emailText.includes(quote) || !isSaid(quote, found.value)) {
      questions.push({ about, text: QUESTIONS[about] });
      return null;
    }
    sources[about] = found.quote.trim();
    return found.value;
  }

  const namesNumber = (quote: string, value: number) => numbersIn(quote).includes(value);
  const namesPlace = (quote: string, value: keyof typeof PLACES) =>
    plain(PLACES[value].name).replace("st. ", "").split(" ").every((word) => quote.includes(word));

  const draft: DraftLoad = {
    broker: keep("broker", reading.broker, (quote, value) => quote.includes(plain(value))),
    from: keep("from", reading.from, namesPlace),
    to: keep("to", reading.to, namesPlace),
    pays: keep("pays", reading.pays, namesNumber),
    trailer: keep("trailer", reading.trailer, (quote, value) => TRAILER_WORDS[value].test(quote)),
    pounds: keep("pounds", reading.pounds, namesNumber),
    pickupDate: null, pickupOpens: null, pickupCloses: null,
    deliveryDate: null, deliveryOpens: null, deliveryCloses: null,
  };

  const visitIsSaid = (quote: string, visit: Visit["value"]) =>
    namesDate(quote, visit.date) && namesTime(quote, visit.opens) && namesTime(quote, visit.closes) && visit.closes >= visit.opens;

  for (const [about, place] of [["pickup", draft.from], ["delivery", draft.to]] as const) {
    const visit = keep(about, reading[about], visitIsSaid);
    if (!visit) continue;
    // Brokers write local time. The app keeps Columbus time everywhere.
    const zone = visit.zone ?? (place ? PLACES[place].zone : "ET");
    const opens = localTime(visit.date, visit.opens, zone);
    const closes = localTime(visit.date, visit.closes, zone);
    draft[`${about}Date`] = dateFormat.format(opens);
    draft[`${about}Opens`] = clockFormat.format(opens);
    draft[`${about}Closes`] = clockFormat.format(closes);
  }

  const amounts = amountsIn(email);
  if (draft.pays !== null && amounts.length > 1) {
    draft.pays = null;
    delete sources.pays;
    questions.push({ about: "pays", text: `The email names ${amounts.map((n) => `$${n.toLocaleString("en-US")}`).join(" and ")}. Which one is the pay?` });
  }

  return { isLoadOffer: reading.isLoadOffer, draft, sources, questions: reading.isLoadOffer ? questions : [] };
}
