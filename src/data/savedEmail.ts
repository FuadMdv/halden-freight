import type { EmailReading } from "@/server/ai/reading";

/** A made-up broker email and the answer saved for it. Shown when no AI key is set. */
export const savedExample: { email: string; reading: EmailReading } = {
  email: `Hi Eli,

Got a van load out of Louisville that could work for your truck in Nashville.

Pickup: Louisville KY, today 5pm to 9pm ET
Delivery: Columbus OH, tomorrow Thu 7am to 11am
Appliance parts, 28,400 lbs, 53 ft dry van
All in $1,150

Let me know, it will go fast.

Nora Finch
Millrace Freight`,
  reading: {
    isLoadOffer: true,
    broker: { value: "Millrace Freight", quote: "Millrace Freight" },
    from: { value: "louisville", quote: "Pickup: Louisville KY" },
    to: { value: "columbus", quote: "Delivery: Columbus OH" },
    pays: { value: 1150, quote: "All in $1,150" },
    trailer: { value: "dry van", quote: "53 ft dry van" },
    pounds: { value: 28400, quote: "28,400 lbs" },
    pickup: { value: { date: "2026-12-16", opens: "17:00", closes: "21:00", zone: "ET" }, quote: "today 5pm to 9pm ET" },
    delivery: { value: { date: "2026-12-17", opens: "07:00", closes: "11:00", zone: null }, quote: "tomorrow Thu 7am to 11am" },
  },
};
