import { describe, expect, it } from "vitest";
import { costBook } from "@/data/costs";
import { tripSegments } from "@/lib/board";
import { HOUR, localTime, NOW, when } from "@/lib/clock";
import { assignLoads, compareLoads } from "@/lib/compare";
import type { DriverClock } from "@/lib/hours";
import { summarizeLanes } from "@/lib/lanes";
import { findRoute } from "@/lib/route";
import { ROADS } from "@/lib/roads";
import { planEmptyTrip, planLoad, type EmptyTruck, type LoadPlan, type Offer } from "@/lib/trip";

const clock: DriverClock = { at: NOW, shiftStart: NOW - 6 * HOUR, driven: 180, sinceBreak: 0, week: 2000 };
const noon = localTime("2026-12-17", "12:00");
const truck: EmptyTruck = { at: "nashville", trailer: "dry van", clock, nextOut: { to: "pittsburgh", leavesAt: noon, earns: 540 } };
const offer: Offer = {
  id: "A", broker: "Bluestem Freight", from: "nashville", to: "dayton", pays: 1420, trailer: "dry van", pounds: 30_000,
  pickup: { opens: NOW, closes: NOW + 3 * HOUR },
  delivery: { opens: localTime("2026-12-17", "05:00"), closes: localTime("2026-12-17", "11:00") },
};
const plan = (changes: Partial<Offer> = {}, forTruck = truck) => planLoad(forTruck, { ...offer, ...changes }, planEmptyTrip(forTruck, costBook), costBook);

function runnable(result: LoadPlan) {
  if (!result.canRun) throw new Error(result.reason);
  return result;
}

describe("the way home", () => {
  it("takes the shortest road and names the cities on it", () => {
    expect(findRoute("nashville", "columbus")).toMatchObject({ miles: 382, places: ["nashville", "louisville", "cincinnati", "columbus"] });
    expect(findRoute("columbus", "columbus").miles).toBe(0);
  });

  it("says so when there is no road", () => {
    expect(() => findRoute("nashville", "columbus", ROADS.slice(0, 1))).toThrow("No road");
  });
});

describe("what a load earns", () => {
  it("adds up to the last dollar", () => {
    const { ledger } = runnable(plan()).trip;
    const { result, ...lines } = ledger;
    expect(Object.values(lines).reduce((a, b) => a + b, 0)).toBe(result);
    expect(ledger).toMatchObject({ pays: 1420, nights: -75, missedLoad: 0 });
  });

  it("is measured against driving home empty, which also costs money", () => {
    const empty = planEmptyTrip(truck, costBook);
    expect(empty.ledger.result).toBe(-494);
    expect(empty.ledger).toMatchObject({ driver: Math.round(-382 * 0.62), wear: Math.round(-382 * 0.21) });
    const { gain, trip } = runnable(plan());
    expect(gain).toBe(trip.ledger.result + 494);
  });

  it("burns more diesel per mile when loaded", () => {
    const home = runnable(plan({ to: "columbus" })).trip;
    expect(home.miles).toBe(382);
    expect(home.emptyMiles).toBe(0);
    expect(home.ledger.fuel).toBeLessThan(planEmptyTrip(truck, costBook).ledger.fuel);
  });

  it("charges the missed load only when the truck is home too late to turn around", () => {
    const { homeAt } = runnable(plan()).trip;
    const leavesAt = (at: number) => ({ ...truck, nextOut: { to: "akron", leavesAt: at, earns: 540 } as const });
    expect(runnable(plan({}, leavesAt(homeAt + HOUR))).trip.missesNextOut).toBe(false);
    const late = runnable(plan({}, leavesAt(homeAt + HOUR - 1))).trip;
    expect(late.missesNextOut).toBe(true);
    expect(late.ledger.missedLoad).toBe(-540);
  });

  it("charges nothing when no load is planned out of the yard", () => {
    expect(runnable(plan({}, { ...truck, nextOut: null })).trip.ledger.missedLoad).toBe(0);
  });
});

describe("loads a truck cannot run", () => {
  it.each([
    ["the wrong trailer", { trailer: "reefer" }, "Needs a reefer"],
    ["too much weight", { pounds: 46_000 }, "Too heavy for this truck"],
    ["a pickup that has closed", { from: "louisville", pickup: { opens: NOW, closes: NOW + 2 * HOUR } }, "Pickup closes 4:00 PM, truck gets there 5:11 PM"],
    ["a delivery nobody can make", { delivery: { opens: NOW, closes: NOW + 5 * HOUR } }, "Must be delivered by 7:00 PM"],
  ] as [string, Partial<Offer>, string][])("stops at %s", (_, changes, reason) => {
    const result = plan(changes);
    expect(result.canRun).toBe(false);
    expect(!result.canRun && result.reason).toContain(reason);
  });

  it("stops at the 70-hour week", () => {
    const tired = { ...truck, clock: { ...clock, week: 70 * 60 - 120 } };
    expect(plan({}, tired)).toMatchObject({ canRun: false, reason: "Driver would pass 70 hours this week" });
  });
});

describe("rest at a dock", () => {
  // Reaching Dayton at 9:30 PM and only waiting until 5 AM would use up the shift and force a rest after the drop.
  it("rests the full ten hours before the drop when that gets the truck home sooner", () => {
    const { trip } = runnable(plan());
    expect(trip.nights).toBe(1);
    expect(trip.timeline.map((e) => e.kind)).toEqual(["work", "drive", "rest", "work", "drive"]);
    expect(when(trip.homeAt)).toBe("Thu 10:19 AM");
  });

  it("does not rest when the dock would close in the meantime", () => {
    const { trip } = runnable(plan({ delivery: { opens: offer.delivery.opens, closes: localTime("2026-12-17", "06:00") } }));
    expect(trip.stops[1].leaves).toBe(localTime("2026-12-17", "06:30"));
  });
});

describe("comparing loads", () => {
  const highRate: Offer = { ...offer, id: "B", to: "toledo", pays: 1700, delivery: { opens: localTime("2026-12-17", "09:00"), closes: localTime("2026-12-17", "15:00") } };

  it("keeps the highest rate and the best earner apart", () => {
    const result = compareLoads(truck, [highRate, offer], costBook);
    expect(result.highestRate?.offer.id).toBe("B");
    expect(result.bestEarner?.offer.id).toBe("A");
    expect(result.plans.map((p) => p.offer.id)).toEqual(["A", "B"]);
  });

  it("recommends going home empty when every load loses money", () => {
    const result = compareLoads(truck, [{ ...highRate, pays: 300 }], costBook);
    expect(result.highestRate?.offer.id).toBe("B");
    expect(result.bestEarner).toBeNull();
  });

  it("never calls a load it cannot run the highest rate", () => {
    const result = compareLoads(truck, [offer, { ...highRate, pays: 9000, trailer: "flatbed" }], costBook);
    expect(result.highestRate?.offer.id).toBe("A");
    expect(result.plans[1].canRun).toBe(false);
  });

  it("leaves out pickups that are too far away, and copes with no loads at all", () => {
    expect(compareLoads(truck, [{ ...offer, from: "chicago" }], costBook)).toMatchObject({ plans: [], highestRate: null, bestEarner: null });
  });

  it("never gives one load to two trucks", () => {
    const first = compareLoads(truck, [offer, highRate], costBook);
    const chosen = assignLoads([{ truckId: "1", comparison: first }, { truckId: "2", comparison: first }]);
    expect([...chosen.values()].map((p) => p.offer.id).sort()).toEqual(["A", "B"]);
  });
});

describe("lanes", () => {
  it("averages trips by the load carried and puts the best lane first", () => {
    const trip = { closedAt: NOW, nights: 0 };
    const lanes = summarizeLanes([
      { ...trip, id: "1", from: "detroit", to: "columbus", pays: 500, gain: -50 },
      { ...trip, id: "2", from: "chicago", to: "columbus", pays: 1200, gain: 900 },
      { ...trip, id: "3", from: "chicago", to: "columbus", pays: 1400, gain: 1101 },
    ]);
    expect(lanes.map((l) => [l.from, l.averageGain, l.averagePay])).toEqual([["chicago", 1001, 1300], ["detroit", -50, 500]]);
  });
});

it("cuts a trip into loaded miles, docks and rests for the board", () => {
  const { trip } = runnable(plan());
  expect(tripSegments(trip).map((s) => [s.kind, s.place])).toEqual([
    ["dock", "nashville"], ["loaded", null], ["rest", "dayton"], ["dock", "dayton"], ["empty", null],
  ]);
});
