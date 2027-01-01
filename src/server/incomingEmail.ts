import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";

/*
 * Emails that another program hands over: a Gmail script (docs/gmail.gs), n8n, Zapier or a mail service. That program has
 * no account here. It signs every request with a secret both sides know.
 */

const MAX_AGE_SECONDS = 5 * 60;
const MAX_TEXT = 8_000;

const incomingEmail = z.object({
  /** The Message-ID of the email. The same email sent twice is taken once. */
  messageId: z.string().trim().min(3).max(500),
  from: z.email(),
  name: z.string().trim().max(120).optional(),
  subject: z.string().trim().max(300).default(""),
  text: z.string().trim().min(10).transform((text) => text.slice(0, MAX_TEXT)),
});
export type IncomingEmail = z.infer<typeof incomingEmail>;

export const signatureOf = (secret: string, timestamp: string, body: string) =>
  `sha256=${createHmac("sha256", secret).update(`${timestamp}.${body}`).digest("hex")}`;

/** Needs `x-timestamp` in seconds and `x-signature` over the time and the body. An old request may be a recording played again. */
function isSigned(headers: Headers, body: string, secret: string) {
  const timestamp = headers.get("x-timestamp") ?? "";
  const given = Buffer.from(headers.get("x-signature") ?? "");
  const expected = Buffer.from(signatureOf(secret, timestamp, body));
  const age = Math.abs(Date.now() / 1000 - Number(timestamp));
  return /^\d+$/.test(timestamp) && age <= MAX_AGE_SECONDS && given.length === expected.length && timingSafeEqual(given, expected);
}

/** The email, or the answer that refuses it. */
export async function readIncomingEmail(request: Request): Promise<IncomingEmail | Response> {
  const secret = process.env.INCOMING_EMAIL_SECRET;
  if (!secret) return Response.json({ error: "Incoming email is not set up" }, { status: 404 });
  const body = await request.text();
  if (!isSigned(request.headers, body, secret)) return Response.json({ error: "The signature is wrong or too old" }, { status: 401 });
  try {
    return incomingEmail.parse(JSON.parse(body));
  } catch {
    return Response.json({ error: "Send messageId, from, subject and text as JSON" }, { status: 400 });
  }
}
