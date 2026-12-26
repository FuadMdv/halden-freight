import { HOUR, localTime, NOW } from "@/lib/clock";
import { waitingPay, type Haul, type Invoice } from "@/lib/haul";
import type { PastTrip } from "@/lib/lanes";
import type { PlaceId } from "@/lib/places";
import { hauls } from "./hauls";
import { pastTrips } from "./pastTrips";

const DAY = 24 * HOUR;

/** Who gave us the return loads of a lane. */
const BROKERS: Record<string, string> = {
  "chicago-columbus": "Carden and Low",
  "stLouis-columbus": "Carden and Low",
  "nashville-dayton": "Bluestem Freight",
  "stLouis-pittsburgh": "Tri-Rivers Logistics",
  "milwaukee-cleveland": "Fairlane Brokerage",
  "nashville-toledo": "Tri-Rivers Logistics",
  "detroit-columbus": "Fairlane Brokerage",
  "evansville-indianapolis": "Bluestem Freight",
  "indianapolis-akron": "Prairie Line",
};

/** Old invoices that were never paid. Every other customer pays 18 to 26 days after the invoice. */
const UNPAID = ["T-1023-indianapolis", "T-1103-indianapolis", "T-1106-stLouis", "T-1109-evansville"];
const REMINDED: Record<string, string> = { "T-1023-indianapolis": "2026-12-02" };

type Draft = Omit<Invoice, "number">;

/** Sent the morning after the truck came home. */
function fromPastTrip({ id, from, to, closedAt, pays }: PastTrip, i: number): Draft {
  const sentAt = closedAt + 17 * HOUR;
  const wouldPay = sentAt + (18 + (i % 9)) * DAY;
  return {
    haulId: null, customer: BROKERS[`${from}-${to}`], from, to, deliveredAt: closedAt, pays, waiting: 0, takenOff: 0, sentAt,
    paidAt: UNPAID.includes(id) || wouldPay > NOW ? null : wouldPay,
    remindedAt: REMINDED[id] ? localTime(REMINDED[id], "10:00") : null,
  };
}

/** Loads out of the yard for our own customers in the first days of December. */
const outbound: [customer: string, day: string, to: PlaceId, pays: number][] = [
  ["Harrow Mill Paper", "02", "nashville", 1390],
  ["Penfold Dairy", "03", "louisville", 720],
  ["Tarleton Castings", "04", "detroit", 790],
  ["Harrow Mill Paper", "08", "stLouis", 1480],
  ["Tarleton Castings", "09", "cleveland", 640],
  ["Penfold Dairy", "10", "chicago", 1340],
];
const fromOutbound = ([customer, day, to, pays]: (typeof outbound)[number]): Draft => {
  const deliveredAt = localTime(`2026-12-${day}`, "11:00");
  return { haulId: null, customer, from: "columbus", to, deliveredAt, pays, waiting: 0, takenOff: 0, sentAt: deliveredAt + 23 * HOUR, paidAt: null, remindedAt: null };
};

/** The first three trips of this week are invoiced already. */
const fromHaul = ({ id, customer, from, to, dock, pays }: Haul): Draft => ({
  haulId: id, customer, from, to, deliveredAt: dock!.left, pays, waiting: waitingPay(dock), takenOff: 0,
  sentAt: localTime("2026-12-15", "09:20"), paidAt: null, remindedAt: null,
});

export const invoices: Invoice[] = [...pastTrips.map(fromPastTrip), ...outbound.map(fromOutbound), ...hauls.slice(0, 3).map(fromHaul)]
  .sort((a, b) => a.sentAt - b.sentAt)
  .map((draft, i) => ({ number: String(2101 + i), ...draft }));
