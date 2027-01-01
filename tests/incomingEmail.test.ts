import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DELETE } from "@/app/api/emails/[id]/route";
import { POST } from "@/app/api/incoming-email/route";
import type { EmailReading } from "@/server/ai/reading";
import { mailsWithQuestions } from "@/server/inbox";
import { signatureOf } from "@/server/incomingEmail";
import { getStore, resetStore } from "@/server/store";
import { loadsView } from "@/server/views";

const SECRET = "a secret for this test";
beforeEach(() => {
  resetStore();
  vi.stubEnv("INCOMING_EMAIL_SECRET", SECRET).stubEnv("ANTHROPIC_API_KEY", "a key for this test");
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

/** What the API would send back. The SDK, the schema and our checks are the real ones. */
const claudeAnswers = (answer: unknown) =>
  vi.spyOn(globalThis, "fetch").mockImplementation(async () =>
    Response.json({ id: "msg_1", type: "message", role: "assistant", model: "claude-opus-5-6", stop_reason: "end_turn", content: [{ type: "text", text: JSON.stringify(answer) }], usage: { input_tokens: 1, output_tokens: 1 } }),
  );

function incoming(email: object, { timestamp = Math.floor(Date.now() / 1000), secret = SECRET } = {}) {
  const body = JSON.stringify(email);
  return new Request("http://localhost/api/incoming-email", { method: "POST", body, headers: { "x-timestamp": String(timestamp), "x-signature": signatureOf(secret, String(timestamp), body) } });
}
const statusOf = async (email: object) => (await (await POST(incoming(email))).json()).status;

const EMAIL = {
  messageId: "<77@fernhill.example>", from: "lena@fernhill.example", name: "Lena Moss", subject: "Nashville to Dayton",
  text: "Dry van, Nashville TN to Dayton OH, 20,000 lbs, $1,450. Pickup today 4pm to 8pm CT, delivery tomorrow 9am to 3pm ET. Fernhill Freight",
};
const READING: EmailReading = {
  isLoadOffer: true,
  broker: { value: "Fernhill Freight", quote: "Fernhill Freight" },
  from: { value: "nashville", quote: "Nashville TN" },
  to: { value: "dayton", quote: "Dayton OH" },
  pays: { value: 1450, quote: "$1,450" },
  trailer: { value: "dry van", quote: "Dry van" },
  pounds: { value: 20000, quote: "20,000 lbs" },
  pickup: { value: { date: "2026-12-16", opens: "16:00", closes: "20:00", zone: "CT" }, quote: "today 4pm to 8pm CT" },
  delivery: { value: { date: "2026-12-17", opens: "09:00", closes: "15:00", zone: "ET" }, quote: "tomorrow 9am to 3pm ET" },
};
const NO_LOAD: EmailReading = { isLoadOffer: false, broker: null, from: null, to: null, pays: null, trailer: null, pounds: null, pickup: null, delivery: null };

describe("an email from a broker", () => {
  it("competes with the other loads at once, and is taken only once", async () => {
    const claude = claudeAnswers(READING);
    expect(await statusOf(EMAIL)).toBe("added");
    claude.mockClear();
    expect(await statusOf(EMAIL)).toBe("already here");
    expect(claude).not.toHaveBeenCalled();

    const truck = (await getStore().trucks()).find(({ status }) => status.kind === "empty" && status.at === "nashville")!;
    const { comparison, mails } = await loadsView(truck.id);
    expect(comparison.plans.some(({ offer }) => offer.broker === "Fernhill Freight")).toBe(true);
    expect(mails.find(({ id }) => id === EMAIL.messageId)).toMatchObject({ sender: "Lena Moss", isOnList: false });
    // Nothing is saved as a load before a person takes it.
    expect((await getStore().offers()).some(({ broker }) => broker === "Fernhill Freight")).toBe(false);
  });

  it("waits for an answer when a fact is missing, until somebody deals with it", async () => {
    claudeAnswers({ ...READING, pays: null });
    expect(await statusOf(EMAIL)).toBe("added");
    expect((await mailsWithQuestions()).find(({ id }) => id === EMAIL.messageId)?.questions.map(({ about }) => about)).toEqual(["pays"]);

    const close = () => DELETE(new Request("http://localhost/"), { params: Promise.resolve({ id: encodeURIComponent(EMAIL.messageId) }) });
    expect((await close()).status).toBe(200);
    expect((await close()).status).toBe(404);
    expect((await mailsWithQuestions()).some(({ id }) => id === EMAIL.messageId)).toBe(false);
  });

  it("without a load stays off every screen", async () => {
    claudeAnswers(NO_LOAD);
    const before = await mailsWithQuestions();
    expect(await statusOf({ ...EMAIL, text: "Happy holidays from all of us at Fernhill Freight." })).toBe("no load in it");
    expect(await mailsWithQuestions()).toEqual(before);
  });

  it("is not lost when Claude is off: the sender hears about it and tries again", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    expect((await POST(incoming(EMAIL))).status).toBe(409);
    expect((await getStore().mails()).some(({ id }) => id === EMAIL.messageId)).toBe(false);
  });
});

describe("the address the mailbox calls", () => {
  it("takes only fresh requests signed with the secret", async () => {
    expect((await POST(incoming(EMAIL, { secret: "another secret" }))).status).toBe(401);
    expect((await POST(incoming(EMAIL, { timestamp: Math.floor(Date.now() / 1000) - 301 }))).status).toBe(401);
    expect((await POST(new Request("http://localhost/", { method: "POST", body: "{}" }))).status).toBe(401);
    expect((await POST(incoming({ from: "somebody" }))).status).toBe(400);
    vi.stubEnv("INCOMING_EMAIL_SECRET", "");
    expect((await POST(incoming(EMAIL))).status).toBe(404);
  });
});
