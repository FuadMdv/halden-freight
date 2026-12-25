import { beforeEach, describe, expect, it } from "vitest";
import { DELETE as cancelBooking } from "@/app/api/bookings/[id]/route";
import { POST as book } from "@/app/api/bookings/route";
import { GET as getCosts, PATCH as saveCosts } from "@/app/api/costs/route";
import { GET as getDrivers } from "@/app/api/drivers/route";
import { POST as readEmail } from "@/app/api/emails/read/route";
import { GET as getLanes } from "@/app/api/lanes/route";
import { GET as getLoads } from "@/app/api/loads/[truckId]/route";
import { GET as getMyTrip } from "@/app/api/my-trip/route";
import { POST as addOffer } from "@/app/api/offers/route";
import { POST as signIn } from "@/app/api/session/route";
import { GET as getToday } from "@/app/api/today/route";
import { costBook } from "@/data/costs";
import { resetStore } from "@/server/store";

type Handler<P> = (request: Request, context: { params: Promise<P> }) => Promise<Response>;

/** Calls a route the way the browser would, as one of the made-up people. */
async function call<P extends object = Record<string, never>>(handler: Handler<P>, { as = "eli", body, params }: { as?: string; body?: unknown; params?: P } = {}) {
  const request = new Request("http://localhost/api", {
    method: body === undefined ? "GET" : "POST",
    headers: { cookie: `halden-person=${as}` },
    body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body),
  });
  const response = await handler(request, { params: Promise.resolve(params ?? ({} as P)) });
  return { status: response.status, json: await response.json() };
}

const load = {
  broker: "Millrace Freight", from: "louisville", to: "columbus", pays: 1150, trailer: "dry van", pounds: 28_400,
  pickupDate: "2026-12-16", pickupOpens: "17:00", pickupCloses: "21:00",
  deliveryDate: "2026-12-17", deliveryOpens: "07:00", deliveryCloses: "11:00",
};
const costs = { diesel: costBook.diesel, driverPerMile: 0.62, wearPerMile: 0.21, nightOut: 75 };

beforeEach(resetStore);

describe("roles", () => {
  it("keeps drivers away from everything with money in it", async () => {
    const calls = [
      call(getToday, { as: "ray" }), call(getDrivers, { as: "ray" }), call(getLanes, { as: "ray" }), call(getCosts, { as: "ray" }),
      call(getLoads, { as: "ray", params: { truckId: "214" } }),
      call(book, { as: "ray", body: { truckId: "214", offerId: "L-4102" } }),
      call(addOffer, { as: "ray", body: load }), call(readEmail, { as: "ray", body: { email: "x".repeat(40) } }),
      call(cancelBooking, { as: "ray", params: { id: "B-1" } }),
    ];
    expect((await Promise.all(calls)).map((c) => c.status)).toEqual(Array(9).fill(403));
  });

  it("gives a driver the trip without a single dollar figure", async () => {
    await call(book, { body: { truckId: "214", offerId: "L-4102" } });
    const { status, json } = await call(getMyTrip, { as: "ray" });
    expect(status).toBe(200);
    expect(json.load).toMatchObject({ broker: "Bluestem Freight", from: "nashville", to: "dayton" });
    expect(JSON.stringify(json)).not.toMatch(/pays|gain|ledger|cost|earns/);
  });

  it("lets only the operations manager change costs", async () => {
    expect((await call(getCosts)).status).toBe(200);
    expect((await call(saveCosts, { as: "eli", body: costs })).status).toBe(403);
    expect((await call(saveCosts, { as: "dana", body: costs })).status).toBe(200);
  });

  it("signs in only people who exist", async () => {
    const send = (body: unknown) => signIn(new Request("http://localhost", { method: "POST", body: JSON.stringify(body) }));
    const ok = await send({ personId: "eli" });
    expect(ok.headers.get("set-cookie")).toContain("halden-person=eli");
    expect((await send({ personId: "nobody" })).status).toBe(404);
    expect((await send({})).status).toBe(400);
  });
});

type Row = { truckId: string; state: string; homeAt: number; isLate: boolean; best?: { gain: number } };

describe("today", () => {
  it("puts trucks without a load first and adds up their best loads", async () => {
    const { json } = await call(getToday);
    expect(json).toMatchObject({ trucksOut: 9, trucksTotal: 28, bookedGain: 0 });
    const rows: Row[] = json.rows;
    expect(rows).toHaveLength(9);
    expect(rows.slice(0, 3).map((r) => r.state)).toEqual(["waiting", "waiting", "waiting"]);
    expect(json.openGain).toBe(rows.reduce((sum, r) => sum + (r.best?.gain ?? 0), 0));
    expect(rows.find((r) => r.truckId === "222")?.isLate).toBe(true);
  });

  it("moves the gain from open to booked, and shows the same time home on both screens", async () => {
    const before = (await call(getToday)).json;
    const { bestEarner } = (await call(getLoads, { params: { truckId: "231" } })).json.comparison;
    await call(book, { body: { truckId: "231", offerId: bestEarner.offer.id } });
    const after = (await call(getToday)).json;
    expect(after.bookedGain).toBe(bestEarner.gain);
    expect(after.openGain + after.bookedGain).toBe(before.openGain);
    expect(after.rows.find((r: Row) => r.truckId === "231")).toMatchObject({ state: "booked", homeAt: bestEarner.trip.homeAt });
  });
});

describe("the email on today's screen", () => {
  type MailRow = { truckId: string; lead: number; best: { gain: number; offer: { id: string } }; mail: { quotes: string[]; text: string; facts: typeof load; isOnList: boolean } };
  const firstRow = async (): Promise<MailRow> => (await call(getToday)).json.rows[0];

  it("suggests the load from the email because it earns more than the list", async () => {
    const { truckId, best, lead, mail } = await firstRow();
    expect(truckId).toBe("214");
    expect(mail).toMatchObject({ isOnList: false, facts: { broker: "Marlin Gate Freight", pickupOpens: "14:00", pickupCloses: "17:00" } });
    expect(mail.quotes).toHaveLength(8);
    expect(mail.quotes.every((quote) => mail.text.includes(quote))).toBe(true);
    const { bestEarner } = (await call(getLoads, { params: { truckId } })).json.comparison;
    expect(bestEarner.offer.id).toBe(best.offer.id);
    expect(bestEarner.gain).toBe(best.gain);
    expect(lead).toBeGreaterThan(0);
  });

  it("can be added to the list and booked for the same gain", async () => {
    const { best, mail } = await firstRow();
    const { offer } = (await call(addOffer, { body: mail.facts })).json;
    // The email now points at the saved load, so a second try does not add it twice.
    expect(await firstRow()).toMatchObject({ mail: { isOnList: true }, best: { gain: best.gain, offer: { id: offer.id } } });
    expect((await call(book, { body: { truckId: "214", offerId: offer.id } })).status).toBe(200);
    expect((await call(getToday)).json.bookedGain).toBe(best.gain);
  });
});

describe("booking", () => {
  it("refuses what cannot work and says why", async () => {
    const tries = [
      [{ truckId: "214" }, 400],
      ["not json", 400],
      [{ truckId: "999", offerId: "L-4102" }, 404],
      [{ truckId: "203", offerId: "L-4102" }, 404],
      [{ truckId: "214", offerId: "L-0000" }, 404],
      [{ truckId: "214", offerId: "L-4104" }, 409],
      [{ truckId: "214", offerId: "L-4112" }, 409],
    ] as const;
    for (const [body, status] of tries) expect((await call(book, { body })).status, JSON.stringify(body)).toBe(status);
    expect((await call(book, { body: { truckId: "214", offerId: "L-4104" } })).json.error).toBe("Truck 214 cannot run this load. Needs a reefer.");
  });

  it("allows one load per truck and one truck per load", async () => {
    // Both dry vans can reach this pickup.
    const answers = await Promise.all([
      call(book, { body: { truckId: "214", offerId: "L-4103" } }),
      call(book, { body: { truckId: "231", offerId: "L-4103" } }),
    ]);
    expect(answers.map((a) => a.status).sort()).toEqual([200, 409]);
    expect((await call(book, { body: { truckId: "214", offerId: "L-4102" } })).status).toBe(409);
  });

  it("can be canceled once", async () => {
    const { json } = await call(book, { body: { truckId: "214", offerId: "L-4102" } });
    expect((await call(cancelBooking, { params: { id: json.id } })).status).toBe(200);
    expect((await call(cancelBooking, { params: { id: json.id } })).status).toBe(404);
    expect((await call(getLoads, { params: { truckId: "214" } })).json.booking).toBeNull();
  });
});

describe("adding a load", () => {
  it("puts a checked load on the list of every truck in reach", async () => {
    const { status, json } = await call(addOffer, { body: load });
    expect(status).toBe(200);
    expect(json.trucksInReach).toEqual(["214"]);
    const loads = await call(getLoads, { params: { truckId: "214" } });
    expect(loads.json.comparison.plans.map((p: { offer: { id: string } }) => p.offer.id)).toContain(json.offer.id);
    expect((await call(addOffer, { body: load })).status).toBe(409);
  });

  it.each([
    [{ pays: 0 }, "too low"], [{ from: "atlanta" }, "pickup city"], [{ to: "louisville" }, "same city"],
    [{ pickupCloses: "16:00" }, "before it opens"], [{ pickupOpens: "08:00", pickupCloses: "09:00" }, "already passed"],
    [{ deliveryDate: "2026-12-15" }, "before pickup"], [{ pickupOpens: "25:00" }, "Enter a time"],
  ])("refuses %j", async (change, message) => {
    const { status, json } = await call(addOffer, { body: { ...load, ...change } });
    expect(status).toBe(400);
    expect(json.error).toContain(message);
  });
});

describe("costs", () => {
  it("change every trip that is worked out after them", async () => {
    const gain = async () => (await call(getLoads, { params: { truckId: "231" } })).json.comparison.bestEarner.gain;
    const before = await gain();
    const dear = Object.fromEntries(Object.keys(costs.diesel).map((area) => [area, 6]));
    await call(saveCosts, { as: "dana", body: { ...costs, diesel: dear } });
    expect(await gain()).toBeLessThan(before);
  });

  it("must be sensible and complete", async () => {
    expect((await call(saveCosts, { as: "dana", body: { ...costs, diesel: { Ohio: 3.7 } } })).status).toBe(400);
    expect((await call(saveCosts, { as: "dana", body: { ...costs, nightOut: -5 } })).status).toBe(400);
  });
});

it("says when a truck is not waiting for a load", async () => {
  expect((await call(getLoads, { params: { truckId: "203" } })).status).toBe(404);
});
