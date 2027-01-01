import { localTime, type Instant } from "@/lib/clock";
import type { EmailReading } from "@/server/ai/reading";

export type InboxEmail = { id: string; sender: string; receivedAt: Instant; text: string; reading: EmailReading };

/** Made-up broker emails that are waiting this afternoon, with the answers saved for them. The second one names no pay. */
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
  {
    id: "mail-2",
    sender: "Owen Castell",
    receivedAt: localTime("2026-12-16", "13:20"),
    text: `Hello, do you have a reefer near Milwaukee tomorrow?

Pickup Milwaukee WI, Thu 12/17, 8am to noon CT
Delivery Toledo OH, Fri 12/18, 7am to 11am ET
Butter and cream, 34,000 lbs, reefer at 36 degrees
What would you need on this one?

Owen Castell
Bayline Cold Freight`,
    reading: {
      isLoadOffer: true,
      broker: { value: "Bayline Cold Freight", quote: "Bayline Cold Freight" },
      from: { value: "milwaukee", quote: "Milwaukee WI" },
      to: { value: "toledo", quote: "Toledo OH" },
      pays: null,
      trailer: { value: "reefer", quote: "reefer at 36 degrees" },
      pounds: { value: 34000, quote: "34,000 lbs" },
      pickup: { value: { date: "2026-12-17", opens: "08:00", closes: "12:00", zone: "CT" }, quote: "Thu 12/17, 8am to noon CT" },
      delivery: { value: { date: "2026-12-18", opens: "07:00", closes: "11:00", zone: "ET" }, quote: "Fri 12/18, 7am to 11am ET" },
    },
  },
];
