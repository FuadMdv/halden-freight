import { now, type Instant } from "@/lib/clock";
import { daysLate, debtsOf, dueAt, haulState, invoiceTotal, waitingPay, type Debt, type Haul, type HaulState, type Invoice } from "@/lib/haul";
import type { Dollars } from "@/lib/money";
import type { PlaceId } from "@/lib/places";
import { oneWay } from "@/lib/route";
import type { Leg, Stop } from "@/lib/trip";
import { RequestError } from "./http";
import { snapshotWithInbox } from "./inbox";
import { arrivalOf, compareFor, driverOf, emptyTrucks, planOf, type Snapshot } from "./snapshot";
import { getStore, type Person } from "./store";

/* ---------- Trips ---------- */

export type HaulRow = {
  id: string;
  /** A booked load opens on the return loads screen, every other trip on its own page. */
  href: string;
  truckId: string;
  driver: string;
  customer: string;
  from: PlaceId;
  to: PlaceId;
  pays: Dollars;
  state: HaulState | "booked";
  /** When the truck left the dock, or when it should be there. */
  at: Instant;
  /** Where the truck is drawn: at the delivery, or where it is now. */
  truckAt: PlaceId;
};

/** Loads that are not delivered come first, then the newest delivery. */
export async function tripsView(): Promise<HaulRow[]> {
  const { data } = await snapshotWithInbox();
  const { hauls, invoices } = await getStore().books();
  const delivered = hauls.map((haul): HaulRow => ({ ...rowOf(haul, data), state: haulState(haul, invoiceFor(haul, invoices)) }));
  const rows = [...delivered, ...bookedRows(data)];
  return rows.sort((a, b) => Number(isAhead(b)) - Number(isAhead(a)) || (isAhead(a) ? a.at - b.at : b.at - a.at));
}

const isAhead = ({ state }: HaulRow) => state === "road" || state === "booked";
const invoiceFor = (haul: Haul, invoices: Invoice[]) => invoices.find((i) => i.haulId === haul.id) ?? null;

function rowOf({ id, truckId, driverId, customer, from, to, pays, dock }: Haul, data: Snapshot) {
  const truck = data.trucks.find((t) => t.id === truckId)!;
  const driver = data.drivers.find((d) => d.id === driverId)!;
  const at = dock?.left ?? arrivalOf(truck, driver, data.costs)!.homeAt;
  const truckAt = !dock && truck.status.kind === "inbound" ? truck.status.near : to;
  return { id, href: `/trips/${id}`, truckId, driver: driver.name, customer, from, to, pays, at, truckAt };
}

/** Loads booked this afternoon. They join the week as soon as they are booked. */
function bookedRows(data: Snapshot): HaulRow[] {
  return emptyTrucks(data).flatMap((row) => {
    const booking = data.bookings.find((b) => b.truckId === row.truck.id);
    const plan = booking && planOf(compareFor(row, data), booking.offerId);
    if (!booking || !plan) return [];
    const { offer, trip } = plan;
    return [{
      id: booking.id, href: `/loads/${offer.id}?truck=${row.truck.id}`, truckId: row.truck.id, driver: driverOf(row.truck, data.drivers).name,
      customer: offer.broker, from: offer.from, to: offer.to, pays: offer.pays, state: "booked" as const,
      at: trip.stops.find((s) => s.kind === "drop")!.arrives, truckAt: offer.from,
    }];
  });
}

export type HaulView = {
  haul: Haul;
  driver: string;
  state: HaulState;
  at: Instant;
  waiting: Dollars;
  invoice: Invoice | null;
  /** Where the truck is drawn: at the delivery, or where it is now. */
  truckAt: PlaceId;
  legs: Leg[];
  stops: Stop[];
};

export async function haulView(id: string): Promise<HaulView> {
  const { data } = await snapshotWithInbox();
  const { hauls, invoices } = await getStore().books();
  const haul = hauls.find((h) => h.id === id);
  if (!haul) throw new RequestError(404, "This trip does not exist.");
  const { driver, at, truckAt } = rowOf(haul, data);
  const { from, to, dock } = haul;
  const invoice = invoiceFor(haul, invoices);
  return {
    haul, driver, at, invoice, state: haulState(haul, invoice), waiting: waitingPay(dock),
    truckAt, ...oneWay(from, to, at),
  };
}

/** The driver's delivery of today, without the price. */
export type MyDelivery = Pick<Haul, "id" | "customer" | "from" | "to" | "paper"> & { deliveredAt: Instant };

export async function myDelivery(person: Person): Promise<MyDelivery | null> {
  const { hauls } = await getStore().books();
  const haul = hauls.filter((h) => h.driverId === person.driverId && h.dock).sort((a, b) => b.dock!.left - a.dock!.left)[0];
  if (!haul) return null;
  const { id, customer, from, to, paper, dock } = haul;
  return { id, customer, from, to, paper, deliveredAt: dock!.left };
}

/* ---------- Invoices ---------- */

export type InvoiceRow = Invoice & { total: Dollars; dueAt: Instant; daysLate: number };
const invoiceRow = (invoice: Invoice): InvoiceRow => ({ ...invoice, total: invoiceTotal(invoice), dueAt: dueAt(invoice), daysLate: daysLate(invoice, now()) });

export type InvoicesView = { open: InvoiceRow[]; paid: InvoiceRow[]; debts: Debt[]; owed: Dollars; late: Dollars };

/** Unpaid invoices by due date, paid ones with the newest payment first. */
export async function invoicesView(): Promise<InvoicesView> {
  const { invoices } = await getStore().books();
  const rows = invoices.map(invoiceRow);
  const debts = debtsOf(invoices, now());
  return {
    open: rows.filter((i) => !i.paidAt).sort((a, b) => a.dueAt - b.dueAt),
    paid: rows.filter((i) => i.paidAt).sort((a, b) => b.paidAt! - a.paidAt!),
    debts,
    owed: debts.reduce((sum, d) => sum + d.owed, 0),
    late: debts.reduce((sum, d) => sum + d.late, 0),
  };
}

export type InvoiceView = { invoice: InvoiceRow; debt: Debt | null; legs: Leg[]; stops: Stop[] };

export async function invoiceView(number: string): Promise<InvoiceView> {
  const { invoices } = await getStore().books();
  const invoice = invoices.find((i) => i.number === number);
  if (!invoice) throw new RequestError(404, "This invoice does not exist.");
  return { invoice: invoiceRow(invoice), debt: await debtOf(invoice.customer), ...oneWay(invoice.from, invoice.to, invoice.deliveredAt) };
}

/** What one customer owes us today. Null when everything is paid. */
export async function debtOf(customer: string): Promise<Debt | null> {
  const { invoices } = await getStore().books();
  return debtsOf(invoices, now()).find((d) => d.customer === customer) ?? null;
}
