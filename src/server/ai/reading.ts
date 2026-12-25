import { z } from "zod";
import { PLACE_IDS } from "@/lib/places";
import { TRAILERS } from "@/lib/trip";

/** Every fact comes with the words it was read from, so code can look them up in the email. */
const fact = <T extends z.ZodType>(value: T) => z.object({ value, quote: z.string() }).nullable();

const visit = fact(z.object({
  date: z.string().describe("YYYY-MM-DD"),
  opens: z.string().describe("HH:MM, 24-hour clock, as written in the email"),
  closes: z.string().describe("HH:MM, 24-hour clock. The same as opens for a fixed appointment"),
  zone: z.enum(["ET", "CT"]).nullable().describe("Only when the email names a time zone"),
}));

/** What the model may answer. There is no field for profit, ranking or booking. */
export const emailReading = z.object({
  isLoadOffer: z.boolean(),
  broker: fact(z.string()),
  from: fact(z.enum(PLACE_IDS)),
  to: fact(z.enum(PLACE_IDS)),
  pays: fact(z.number()),
  trailer: fact(z.enum(TRAILERS)),
  pounds: fact(z.number()),
  pickup: visit,
  delivery: visit,
});
export type EmailReading = z.infer<typeof emailReading>;
export type Visit = NonNullable<EmailReading["pickup"]>;
