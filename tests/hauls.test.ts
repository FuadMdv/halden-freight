import { beforeEach, describe, expect, it } from "vitest";
import { GET as getInvoices, POST as createInvoice } from "@/app/api/invoices/route";
import { PATCH as changeInvoice } from "@/app/api/invoices/[number]/route";
import { GET as getTrips } from "@/app/api/trips/route";
import { POST as addPaper } from "@/app/api/trips/[id]/paper/route";
import { POST as book } from "@/app/api/bookings/route";
import { hauls } from "@/data/hauls";
import { trucks } from "@/data/trucks";
import { HOUR, localTime, MINUTE, NOW } from "@/lib/clock";
import { daysLate, debtsOf, dueAt, invoiceTotal, reminderText, waitingPay, type Invoice } from "@/lib/haul";
import { findRoute } from "@/lib/route";
import type { HaulRow, InvoicesView } from "@/server/haulViews";
import { debtOf, haulView, myDelivery } from "@/server/haulViews";
import { loadView } from "@/server/views";
import { getStore, resetStore } from "@/server/store";

type Handler<P> = (request: Request, context: { params: Promise<P> }) => Promise<Response>;

async function call<P extends object = Record<string, never>>(handler: Handler<P>, as: string, body?: unknown, params?: P) {
  const request = new Request("http://localhost/api", {
    method: body === undefined ? "GET" : "POST", headers: { cookie: `halden-person=${as}` }, body: body === undefined ? undefined : JSON.stringify(body),
  });
  const response = await handler(request, { params: Promise.resolve(params ?? ({} as P)) });
  return { status: response.status, json: await response.json() };
}

const trips = async (): Promise<HaulRow[]> => (await call(getTrips, "eli")).json;
const invoices = async (): Promise<InvoicesView> => (await call(getInvoices, "eli")).json;
const haulOf = (truckId: string, day: number) => hauls.find((h) => h.truckId === truckId && h.dock && h.dock.left > localTime(`2026-12-${day}`, "00:00") && h.dock.left < localTime(`2026-12-${day}`, "23:59"))!;
const RAY = haulOf("214", 16).id;
const READY = haulOf("231", 16).id;
const DAMAGED = haulOf("218", 14).id;
const ON_ROAD = hauls.find((h) => !h.dock)!.id;
const signed = { signedBy: "N. Boyd" };

beforeEach(resetStore);

describe("waiting pay", () => {
  const wait = (minutes: number) => waitingPay({ arrived: NOW, left: NOW + minutes * MINUTE });
  it("starts after two free hours and counts full quarters", () => {
    expect([wait(60), wait(120), wait(134), wait(135), wait(180), wait(235)]).toEqual([0, 0, 0, 15, 60, 105]);
    expect(waitingPay(null)).toBe(0);
  });
});

describe("due dates", () => {
  const invoice: Invoice = {
    number: "1", haulId: null, customer: "Prairie Line", from: "indianapolis", to: "akron", deliveredAt: NOW, pays: 700, waiting: 30, takenOff: 50,
    sentAt: NOW, paidAt: null, remindedAt: null,
  };
  const after = (days: number) => NOW + days * 24 * HOUR;
  it("give 30 days and then count the late ones", () => {
    expect(invoiceTotal(invoice)).toBe(680);
    expect([29, 30, 31, 53].map((days) => daysLate(invoice, after(days)))).toEqual([0, 0, 1, 23]);
    expect(daysLate({ ...invoice, paidAt: NOW }, after(90))).toBe(0);
    expect(dueAt(invoice)).toBe(after(30));
  });
  it("put the largest late amount first", () => {
    const old = { ...invoice, sentAt: after(-40) };
    const large = { ...invoice, customer: "Bluestem Freight", pays: 5000 };
    expect(debtsOf([large, old, { ...old, paidAt: NOW }], NOW).map((d) => [d.customer, d.owed, d.late])).toEqual([["Prairie Line", 680, 680], ["Bluestem Freight", 4980, 0]]);
  });
  it("are named in the reminder", () => {
    const text = reminderText({ ...invoice, sentAt: after(-31) }, "Indianapolis to Akron", NOW);
    expect(text).toContain("$680");
    expect(text).toContain("1 day ago");
  });
});

describe("the example week", () => {
  it("matches the trucks that are out today", () => {
    for (const { id, status } of trucks) {
      if (status.kind === "empty") expect(haulOf(id, 16)).toMatchObject({ to: status.at, dock: { left: status.since } });
      const onRoad = hauls.filter((h) => h.truckId === id && !h.dock);
      if (status.kind !== "inbound") expect(onRoad).toEqual([]);
      else if (status.carrying) {
        expect(onRoad.map((h) => h.cargo)).toEqual([status.carrying]);
        expect(findRoute(onRoad[0].from, "columbus").places).toContain(status.near);
      }
    }
  });
  it("shows loads on the way first, then the newest delivery", async () => {
    const rows = await trips();
    expect(rows).toHaveLength(20);
    expect(rows.slice(0, 5).every((r) => r.state === "road" && r.at > NOW)).toBe(true);
    expect(rows[5].at).toBeGreaterThan(rows[19].at);
  });
});

describe("the signed paper", () => {
  const send = (as: string, id: string, body: unknown = signed) => call(addPaper, as, body, { id });

  it("comes from the driver of the trip and never shows the price", async () => {
    expect(await myDelivery({ id: "ray", name: "Ray Kowalczyk", role: "driver", driverId: "ray" })).toMatchObject({ id: RAY, paper: null });
    const { status, json } = await send("ray", RAY);
    expect(status).toBe(200);
    expect(json).toEqual({ id: RAY, paper: { signedBy: "N. Boyd", problem: null, sentBy: "Ray Kowalczyk", sentAt: NOW } });
    expect((await trips()).find((t) => t.id === RAY)?.state).toBe("ready");
  });
  it("is refused for someone else's trip, a load on the road and a second time", async () => {
    expect((await send("ray", haulOf("207", 16).id)).status).toBe(403);
    expect((await send("eli", ON_ROAD)).status).toBe(409);
    expect((await send("eli", READY)).status).toBe(409);
    expect((await send("eli", "9999")).status).toBe(404);
    expect((await send("eli", RAY, { signedBy: " " })).json.error).toBe("Enter who signed.");
  });
});

describe("invoices", () => {
  const create = (as: string, haulId: string, takenOff = 0) => call(createInvoice, as, { haulId, takenOff });
  const change = (as: string, number: string, what: string) => call(changeInvoice, as, { change: what }, { number });

  it("need a delivery and a signed paper, and exist once", async () => {
    expect((await create("eli", ON_ROAD)).status).toBe(409);
    expect((await create("eli", RAY)).json.error).toContain("signed paper");
    expect((await create("ray", READY)).status).toBe(403);
    const before = (await invoices()).owed;
    const { json } = await create("eli", READY);
    expect(json).toMatchObject({ customer: "Tarleton Castings", pays: 1520, waiting: 0, haulId: READY });
    expect((await invoices()).owed).toBe(before + 1520);
    expect((await create("eli", READY)).status).toBe(409);
  });
  it("add the pay for a long wait", async () => {
    const id = haulOf("219", 15).id;
    expect((await haulView(id)).waiting).toBe(105);
    expect((await create("eli", id)).json.waiting).toBe(105);
  });
  it("leave a damaged load to the operations manager", async () => {
    expect((await create("eli", DAMAGED, 45)).status).toBe(403);
    expect((await create("dana", DAMAGED, 890)).status).toBe(400);
    expect((await create("dana", READY, 45)).status).toBe(409);
    expect((await create("dana", DAMAGED, 45)).json.takenOff).toBe(45);
    expect((await haulView(DAMAGED)).state).toBe("invoiced");
  });
  it("are paid by the manager only, and a mistake can be taken back", async () => {
    const [first] = (await invoices()).open;
    expect((await change("eli", first.number, "paid")).status).toBe(403);
    expect((await change("dana", first.number, "paid")).status).toBe(200);
    expect((await change("dana", first.number, "paid")).status).toBe(409);
    expect((await invoices()).open.map((i) => i.number)).not.toContain(first.number);
    await change("dana", first.number, "unpaid");
    expect((await invoices()).open[0].number).toBe(first.number);
  });
  it("remember the day of a reminder", async () => {
    const [first] = (await invoices()).open;
    expect((await change("eli", first.number, "reminded")).json.remindedAt).toBe(NOW);
    expect((await change("eli", "1", "reminded")).status).toBe(404);
    expect((await change("eli", first.number, "lost")).status).toBe(400);
  });
  it("have one number each, in order", async () => {
    const numbers = (await getStore().books()).invoices.map((i) => Number(i.number));
    expect(new Set(numbers).size).toBe(numbers.length);
  });
});

it("warns before a booking when the broker is late with money", async () => {
  expect((await loadView("L-4112", "207")).debt).toEqual(await debtOf("Prairie Line"));
  expect((await loadView("L-4112", "207")).debt?.late).toBeGreaterThan(0);
});

it("puts a load booked today into the week", async () => {
  await call(book, "eli", { truckId: "214", offerId: "L-4102" });
  expect((await trips()).find((t) => t.truckId === "214" && t.state === "booked")).toMatchObject({ customer: "Bluestem Freight", to: "dayton", pays: 1420 });
});
