import { localTime, type Instant } from "@/lib/clock";
import type { EmailReading } from "@/server/ai/reading";

export type InboxEmail = { id: string; sender: string; receivedAt: Instant; text: string; reading: EmailReading };

/** A made-up broker email that is waiting this afternoon, with the answer saved for it. */
export const inbox: InboxEmail[] = [
  {
    id: "mail-1",
    sender: "Tess Varga",
    receivedAt: localTime("2026-12-16", "13:46"),
    text: `Hi Eli, saw your van is empty in Nashville. I have one going straight to Columbus.

Pickup: Nashville TN, today 1pm to 4pm CT
Delivery: Columbus OH, tomorrow 6am to 1pm ET
Kitchenware on pallets, 26,400 lbs, 53 ft dry van
$1,580 all in

Tess Varga
Marlin Gate Freight`,
    reading: {
      isLoadOffer: true,
      broker: { value: "Marlin Gate Freight", quote: "Marlin Gate Freight" },
      from: { value: "nashville", quote: "Nashville TN" },
      to: { value: "columbus", quote: "Columbus OH" },
      pays: { value: 1580, quote: "$1,580 all in" },
      trailer: { value: "dry van", quote: "53 ft dry van" },
      pounds: { value: 26400, quote: "26,400 lbs" },
      pickup: { value: { date: "2026-12-16", opens: "13:00", closes: "16:00", zone: "CT" }, quote: "today 1pm to 4pm CT" },
      delivery: { value: { date: "2026-12-17", opens: "06:00", closes: "13:00", zone: "ET" }, quote: "tomorrow 6am to 1pm ET" },
    },
  },
];
