import type { Instant } from "./clock";
import type { EmailResult } from "./draft";

/** An email from a broker with what was found in it. The facts were checked against its words on the day it came. */
export type Mail = Pick<EmailResult, "isLoadOffer" | "draft" | "sources" | "questions"> & {
  id: string;
  sender: string;
  receivedAt: Instant;
  text: string;
  /** Somebody has dealt with it, or it holds no load. It is kept for a month, so the same email does not come back. */
  isDone: boolean;
};
