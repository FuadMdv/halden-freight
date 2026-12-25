import type { PlaceId } from "./places";
import type { Trailer } from "./trip";

/** A load as read from an email. Empty fields are for the person to fill in. */
export type DraftLoad = {
  broker: string | null;
  from: PlaceId | null;
  to: PlaceId | null;
  pays: number | null;
  trailer: Trailer | null;
  pounds: number | null;
  pickupDate: string | null;
  pickupOpens: string | null;
  pickupCloses: string | null;
  deliveryDate: string | null;
  deliveryOpens: string | null;
  deliveryCloses: string | null;
};

export type DraftFact = "broker" | "from" | "to" | "pays" | "trailer" | "pounds" | "pickup" | "delivery";

export type EmailResult = {
  /** Differs from the email that was sent only when a saved example is shown. */
  email: string;
  isSavedExample: boolean;
  isLoadOffer: boolean;
  draft: DraftLoad;
  /** The words each fact was read from. */
  sources: Partial<Record<DraftFact, string>>;
  questions: { about: DraftFact; text: string }[];
};
