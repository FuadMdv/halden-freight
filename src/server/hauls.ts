import { now } from "@/lib/clock";
import { waitingPay, type Haul, type Invoice } from "@/lib/haul";
import type { InvoiceChange, InvoiceRequest, PaperRequest } from "@/lib/requests";
import { RequestError } from "./http";
import { getStore, type Books, type Person } from "./store";

/** Our own numbers go on from here. */
const LAST_OLD_INVOICE = 2100;

function findHaul({ hauls }: Books, id: string): Haul {
  const haul = hauls.find((h) => h.id === id);
  if (!haul) throw new RequestError(404, "This trip does not exist.");
  return haul;
}

/** The driver sends the signed paper from the road. The office can do it for a driver who called in. */
export const addPaper = (person: Person, haulId: string, { signedBy, problem }: PaperRequest) =>
  getStore().changeBooks((books): Haul => {
    const haul = findHaul(books, haulId);
    if (person.role === "driver" && haul.driverId !== person.driverId) throw new RequestError(403, "This is not your trip.");
    if (!haul.dock) throw new RequestError(409, "This load is not delivered yet.");
    if (haul.paper) throw new RequestError(409, "The signed paper is already here.");
    haul.paper = { signedBy, problem: problem || null, sentBy: person.name, sentAt: now() };
    return haul;
  });

export const createInvoice = (person: Person, haulId: string, { takenOff }: InvoiceRequest) =>
  getStore().changeBooks((books): Invoice => {
    const haul = findHaul(books, haulId);
    if (books.invoices.some((i) => i.haulId === haulId)) throw new RequestError(409, "This trip already has an invoice.");
    if (!haul.dock) throw new RequestError(409, "This load is not delivered yet.");
    if (!haul.paper) throw new RequestError(409, "The customer will not pay without the signed paper. Get it first.");
    if (haul.paper.problem && person.role !== "manager") throw new RequestError(403, "The operations manager decides on trips with a problem.");
    if (takenOff && !haul.paper.problem) throw new RequestError(409, "Nothing was wrong with this load, so nothing comes off the price.");
    if (takenOff >= haul.pays) throw new RequestError(400, "This takes off more than the load pays.");

    const { customer, from, to, dock, pays } = haul;
    const number = String(Math.max(LAST_OLD_INVOICE, ...books.invoices.map((i) => Number(i.number))) + 1);
    const invoice: Invoice = {
      number, haulId, customer, from, to, deliveredAt: dock.left, pays, waiting: waitingPay(dock), takenOff,
      sentAt: now(), paidAt: null, remindedAt: null,
    };
    books.invoices.push(invoice);
    return invoice;
  });

export const changeInvoice = (person: Person, number: string, { change }: InvoiceChange) =>
  getStore().changeBooks((books): Invoice => {
    const invoice = books.invoices.find((i) => i.number === number);
    if (!invoice) throw new RequestError(404, "This invoice does not exist.");
    if (change === "reminded") {
      if (invoice.paidAt) throw new RequestError(409, "This invoice is already paid.");
      invoice.remindedAt = now();
      return invoice;
    }
    if (person.role !== "manager") throw new RequestError(403, "Only the operations manager marks payments.");
    if (change === "paid" && invoice.paidAt) throw new RequestError(409, "This invoice is already paid.");
    invoice.paidAt = change === "paid" ? now() : null;
    return invoice;
  });
