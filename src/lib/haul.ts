import { HOUR, MINUTE, shortDate, type Instant } from "./clock";
import { dollars, type Dollars } from "./money";
import type { PlaceId } from "./places";

/* From a delivered load to money in the bank: signed paper, invoice, payment. */

/** The delivery paper the receiver signs. Nobody pays an invoice without it. */
export type Paper = { signedBy: string; problem: string | null; sentBy: string; sentAt: Instant };

/** One loaded trip of a truck, out of the yard or back to it. */
export type Haul = {
  id: string;
  truckId: string;
  driverId: string;
  customer: string;
  cargo: string;
  from: PlaceId;
  to: PlaceId;
  pays: Dollars;
  /** When the truck came to the dock and when it left. Null while the load is on the road. */
  dock: { arrived: Instant; left: Instant } | null;
  paper: Paper | null;
};

export type Invoice = {
  number: string;
  /** Null for trips that are older than this week's list. */
  haulId: string | null;
  customer: string;
  from: PlaceId;
  to: PlaceId;
  deliveredAt: Instant;
  pays: Dollars;
  waiting: Dollars;
  takenOff: Dollars;
  sentAt: Instant;
  paidAt: Instant | null;
  remindedAt: Instant | null;
};

/** What every rate confirmation of ours says. */
export const TERMS = { freeWaitMinutes: 120, waitPerHour: 60, daysToPay: 30 } as const;

export const dockMinutes = ({ arrived, left }: NonNullable<Haul["dock"]>) => (left - arrived) / MINUTE;

/** The first two hours at a dock are free. After that every full quarter of an hour is paid. */
export function waitingPay(dock: Haul["dock"]): Dollars {
  if (!dock) return 0;
  const quarters = Math.floor((dockMinutes(dock) - TERMS.freeWaitMinutes) / 15);
  return Math.max(0, quarters) * (TERMS.waitPerHour / 4);
}

export type HaulState = "road" | "noPaper" | "problem" | "ready" | "invoiced" | "paid";

export function haulState({ dock, paper }: Haul, invoice: Invoice | null): HaulState {
  if (invoice) return invoice.paidAt ? "paid" : "invoiced";
  if (!dock) return "road";
  if (!paper) return "noPaper";
  return paper.problem ? "problem" : "ready";
}

export const invoiceTotal = ({ pays, waiting, takenOff }: Pick<Invoice, "pays" | "waiting" | "takenOff">): Dollars => pays + waiting - takenOff;

const DAY = 24 * HOUR;
export const dueAt = ({ sentAt }: Invoice): Instant => sentAt + TERMS.daysToPay * DAY;

/** Full days past the due date. Zero for a paid invoice and for one that still has time. */
export const daysLate = (invoice: Invoice, now: Instant) => (invoice.paidAt ? 0 : Math.max(0, Math.floor((now - dueAt(invoice)) / DAY)));

/** Who owes how much. The largest late amount comes first, then the largest debt. */
export type Debt = { customer: string; owed: Dollars; late: Dollars; daysLate: number };

export function debtsOf(invoices: Invoice[], now: Instant): Debt[] {
  const debts = new Map<string, Debt>();
  for (const invoice of invoices) {
    if (invoice.paidAt) continue;
    const debt = debts.get(invoice.customer) ?? { customer: invoice.customer, owed: 0, late: 0, daysLate: 0 };
    const days = daysLate(invoice, now);
    debt.owed += invoiceTotal(invoice);
    if (days > 0) debt.late += invoiceTotal(invoice);
    debt.daysLate = Math.max(debt.daysLate, days);
    debts.set(invoice.customer, debt);
  }
  return [...debts.values()].sort((a, b) => b.late - a.late || b.owed - a.owed);
}

export const plural = (count: number, one: string, many = `${one}s`) => `${count} ${count === 1 ? one : many}`;

/** A short letter about a late invoice. A person reads it and sends it from their own mail. */
export function reminderText(invoice: Invoice, route: string, now: Instant) {
  const isSecond = invoice.remindedAt !== null && shortDate(invoice.remindedAt) !== shortDate(now);
  return [
    `Hello,`,
    `Invoice ${invoice.number} for ${dollars(invoiceTotal(invoice))} was due on ${shortDate(dueAt(invoice))}, ${plural(daysLate(invoice, now), "day")} ago. It covers the load ${route}, delivered on ${shortDate(invoice.deliveredAt)}.${isSecond ? ` We wrote to you about it on ${shortDate(invoice.remindedAt!)}.` : ""}`,
    `Could you tell us which day it will be paid? If you need the signed delivery paper again, write back and we will send it.`,
    `Halden Freight, Columbus, Ohio`,
  ].join("\n\n");
}
