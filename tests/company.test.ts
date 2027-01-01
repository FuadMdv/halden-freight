import { beforeAll, describe, expect, it } from "vitest";
import { endSession, saveAccount, signIn, staffOf } from "@/company/accounts";
import { uuidOf } from "@/company/ids";
import { tableState } from "@/company/table-state";
import { addExample, companyTables } from "@/company/tables";
import { people } from "@/data/people";
import { NOW } from "@/lib/clock";
import { PLACES } from "@/lib/places";
import { sharedStore, type Db } from "@/lib/shared-state";
import { bookLoad } from "@/server/bookings";
import { tripsView } from "@/server/haulViews";
import { addPaper, createInvoice } from "@/server/hauls";
import { createMemoryStore, getStore, READS, resetStore, seed, type Person, type Store } from "@/server/store";
import { driversView, lanesView, todayView } from "@/server/views";
import { openEmptyDatabase } from "./empty-database";

let db: Db;
/** The server's functions find their store on the global object. */
const useStore = (store: Store) => Object.assign(globalThis, { haldenStore: store });
const openStore = () => sharedStore(tableState(db, companyTables), createMemoryStore, READS);
const person = (id: string): Person => ({ ...people.find((one) => one.id === id)!, id: uuidOf(id) });

beforeAll(async () => {
  db = await openEmptyDatabase();
  await addExample(db);
  useStore(openStore());
});

/** The same screens without the ids of drivers, which are uuids in the tables and short words in the demo. */
const withoutIds = (value: unknown) => JSON.parse(JSON.stringify(value, (key, item) => (/^(id|.*Id)$/.test(key) ? undefined : item)));
const screens = async () => withoutIds([await todayView(), await driversView(), await tripsView(), await lanesView(), await getStore().books(), await getStore().costs()]);

describe("the company's own tables", () => {
  it("show the same screens as the demo", async () => {
    // The emails are not part of the example. Here they come in the way a real one does.
    for (const mail of seed().mails) expect(await getStore().addMail(mail)).toBe(true);
    const tables = await screens();
    resetStore();
    const memory = await screens();
    useStore(openStore());
    expect(tables).toEqual(memory);
  });

  it("know every city the app knows", async () => {
    const rows = await db.query("select id, name, state::text as state, time_zone as zone from places");
    expect(new Map(rows.map(({ id, ...place }) => [id, place]))).toEqual(new Map(Object.entries(PLACES).map(([id, { name, state, zone }]) => [id, { name, state, zone }])));
  });

  it("book a truck for one of two people who press at once", async () => {
    const { rows } = await todayView();
    const waiting = rows.find((row) => row.state === "waiting" && row.best && !row.mail)!;
    const load = waiting.state === "waiting" ? waiting.best!.offer.id : "";
    const answers = await Promise.allSettled(["dana", "eli"].map((id) => bookLoad(person(id), waiting.truckId, load)));
    expect(answers.map(({ status }) => status).sort()).toEqual(["fulfilled", "rejected"]);
    expect(await db.query("select truck_number, offer_id::int as offer from bookings")).toEqual([{ truck_number: waiting.truckId, offer: Number(load.slice(2)) }]);
  });

  it("carry a delivered load from the signed paper to an invoice", async () => {
    const haul = (await getStore().books()).hauls.find((h) => h.dock && !h.paper)!;
    await addPaper(person("eli"), haul.id, { signedBy: "N. Boyd", problem: "" });
    const { number } = await createInvoice(person("eli"), haul.id, { haulId: haul.id, takenOff: 0 });
    const [saved] = await db.query("select haul_id, pays, sent_at from invoices where number = $1", [Number(number)]);
    expect(saved).toMatchObject({ haul_id: haul.id, pays: haul.pays });
    expect(new Date(saved.sent_at as string).getTime()).toBe(NOW);
    await expect(createInvoice(person("eli"), haul.id, { haulId: haul.id, takenOff: 0 })).rejects.toThrow("already has an invoice");
  });

  it("keep new costs", async () => {
    const costs = await getStore().costs();
    await getStore().saveCosts({ rates: { ...costs.rates, nightOut: 90 }, diesel: { ...costs.diesel, Ohio: 3.99 } });
    expect(await db.query("select night_out, (select price::float from diesel_prices where area = 'Ohio') as ohio from cost_rates")).toEqual([{ night_out: 90, ohio: 3.99 }]);
  });

  it("refuse a second truck status and a paper without a delivery", async () => {
    await expect(db.query("update trucks set inbound_near = 'dayton' where empty_at is not null")).rejects.toThrow(/one_place_at_a_time/);
    await expect(db.query("update hauls set signed_by = 'N. Boyd', paper_sent_by = 'x', paper_sent_at = now() where dock_left is null")).rejects.toThrow(/check/);
  });
});

describe("sign-in", () => {
  const PASSWORD = "a long test password";
  const EMAIL = "somebody@company.example";
  let staffId: string;
  beforeAll(async () => {
    staffId = String((await db.query("select id from people order by name limit 1"))[0].id);
    await saveAccount(db, staffId, "Somebody@Company.example", PASSWORD);
  });

  it("opens a session, keeps only its hash and ends it", async () => {
    const token = await signIn(db, EMAIL, PASSWORD);
    expect((await staffOf(db, token))?.id).toBe(staffId);
    expect(await db.query("select 1 from sessions where token_hash = $1", [token])).toEqual([]);
    await endSession(db, token);
    expect(await staffOf(db, token)).toBeNull();
  });

  it("answers the same to a wrong password and an unknown email, and refuses a short password", async () => {
    for (const email of [EMAIL, "nobody@company.example"]) await expect(signIn(db, email, "wrong")).rejects.toThrow("The email or the password is wrong.");
    await expect(saveAccount(db, staffId, EMAIL, "short")).rejects.toThrow(/12 characters/);
  });

  it("locks the account after five wrong tries, and a new password opens it and ends old sessions", async () => {
    const token = await signIn(db, EMAIL, PASSWORD);
    await Promise.allSettled(Array.from({ length: 8 }, () => signIn(db, EMAIL, "wrong")));
    await expect(signIn(db, EMAIL, PASSWORD)).rejects.toThrow(/Too many tries/);
    await saveAccount(db, staffId, EMAIL, PASSWORD);
    expect(await staffOf(db, token)).toBeNull();
    await signIn(db, EMAIL, PASSWORD);
  });
});
