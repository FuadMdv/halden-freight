import { z } from "zod";
import { FUEL_AREAS, PLACE_IDS } from "./places";
import { TRAILERS } from "./trip";

/* What the API accepts. The messages are shown to the person as they are. */

export const bookingRequest = z.object({ truckId: z.string().min(1), offerId: z.string().min(1) }, "Choose a truck and a load.");

const date = z.iso.date("Enter a date.");
const time = z.string("Enter a time.").regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Enter a time.");

/** Times are Columbus time. */
export const offerRequest = z.object({
  broker: z.string("Enter the broker.").trim().min(2, "Enter the broker.").max(80, "The broker name is too long."),
  from: z.enum(PLACE_IDS, "Choose the pickup city."),
  to: z.enum(PLACE_IDS, "Choose the delivery city."),
  pays: z.int("Enter what the load pays, in whole dollars.").min(100, "The pay looks too low.").max(20_000, "The pay looks too high."),
  trailer: z.enum(TRAILERS, "Choose the trailer."),
  pounds: z.int("Enter the weight in pounds.").min(1, "Enter the weight in pounds.").max(80_000, "The weight looks too high."),
  pickupDate: date, pickupOpens: time, pickupCloses: time,
  deliveryDate: date, deliveryOpens: time, deliveryCloses: time,
});
export type OfferRequest = z.infer<typeof offerRequest>;

export const emailRequest = z.object({
  email: z.string("Paste the email first.").trim().min(20, "Paste the whole email.").max(8_000, "This email is too long. Paste only the part about the load."),
});

const price = z.number("Enter a price.").min(1, "Diesel cannot cost less than $1.").max(12, "Diesel cannot cost more than $12.");
export const costsRequest = z.object({
  diesel: z.record(z.enum(FUEL_AREAS), price),
  driverPerMile: z.number("Enter the driver pay.").min(0.1, "Driver pay looks too low.").max(5, "Driver pay looks too high."),
  wearPerMile: z.number("Enter the truck wear.").min(0, "Truck wear cannot be negative.").max(5, "Truck wear looks too high."),
  nightOut: z.int("Enter a night out in whole dollars.").min(0, "A night out cannot be negative.").max(1_000, "A night out looks too high."),
});
export type CostsRequest = z.infer<typeof costsRequest>;

export const paperRequest = z.object({
  signedBy: z.string("Enter who signed.").trim().min(2, "Enter who signed.").max(60, "The name is too long."),
  problem: z.string().trim().max(300, "Keep it under 300 characters.").default(""),
});
export type PaperRequest = z.infer<typeof paperRequest>;

export const invoiceRequest = z.object({
  haulId: z.string().min(1, "Choose a trip."),
  takenOff: z.int("Enter whole dollars.").min(0, "This cannot be negative.").default(0),
});
export type InvoiceRequest = z.infer<typeof invoiceRequest>;

export const invoiceChange = z.object({ change: z.enum(["paid", "unpaid", "reminded"], "Choose what changed.") });
export type InvoiceChange = z.infer<typeof invoiceChange>;

export const sessionRequest = z.object({ personId: z.string() });
