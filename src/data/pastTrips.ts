import { localTime } from "@/lib/clock";
import type { PastTrip } from "@/lib/lanes";
import { YARD, type PlaceId } from "@/lib/places";
import { findRoute } from "@/lib/route";
import { buildLedger, type CostBook, type Leg } from "@/lib/trip";
import { costBook } from "./costs";

/** What one lane did: where trucks were emptied, and pay per trip by day of the month. */
type History = {
  emptied: PlaceId;
  from: PlaceId;
  to: PlaceId;
  october: [day: number, pays: number][];
  november: [day: number, pays: number][];
  nights: number;
  /** Trips that came home too late, and what the missed load would have earned. */
  late?: { days: number[]; missed: number };
};

const history: History[] = [
  { emptied: "chicago", from: "chicago", to: "columbus", nights: 0, october: [[6, 1180], [14, 1240], [22, 1210], [29, 1260]], november: [[3, 1290], [9, 1240], [12, 1330], [18, 1360], [24, 1310]] },
  { emptied: "stLouis", from: "stLouis", to: "columbus", nights: 1, october: [[7, 1320], [20, 1280]], november: [[4, 1350], [11, 1290], [19, 1420], [25, 1340]] },
  { emptied: "nashville", from: "nashville", to: "dayton", nights: 1, october: [[8, 1140], [15, 1190], [27, 1160]], november: [[5, 1210], [13, 1180], [20, 1260]] },
  { emptied: "stLouis", from: "stLouis", to: "pittsburgh", nights: 1, october: [[13, 1840], [28, 1790]], november: [[6, 1890], [17, 1820], [23, 1930]], late: { days: [6, 23, 28], missed: 460 } },
  { emptied: "chicago", from: "milwaukee", to: "cleveland", nights: 1, october: [[9, 1610], [21, 1580]], november: [[10, 1640], [19, 1690]], late: { days: [10, 21], missed: 420 } },
  { emptied: "nashville", from: "nashville", to: "toledo", nights: 1, october: [[12, 1490], [26, 1530]], november: [[2, 1540], [12, 1510], [24, 1580]], late: { days: [2, 12, 26], missed: 480 } },
  { emptied: "detroit", from: "detroit", to: "columbus", nights: 0, october: [[5, 520], [16, 560], [30, 540]], november: [[4, 590], [10, 540], [18, 610], [25, 570]] },
  { emptied: "nashville", from: "evansville", to: "indianapolis", nights: 1, october: [[19, 640]], november: [[9, 610], [16, 650]], late: { days: [9], missed: 390 } },
  { emptied: "indianapolis", from: "indianapolis", to: "akron", nights: 1, october: [[14, 680], [23, 720]], november: [[3, 660], [17, 700]], late: { days: [3, 17, 23], missed: 510 } },
];

// Diesel was a little cheaper in autumn. Closed trips keep the cost of their own month.
const cheaperDiesel = (by: number): CostBook => ({
  ...costBook,
  diesel: Object.fromEntries(Object.entries(costBook.diesel).map(([area, price]) => [area, price - by])) as CostBook["diesel"],
});
const months = [
  { key: "october", number: "10", book: cheaperDiesel(0.14) },
  { key: "november", number: "11", book: cheaperDiesel(0.06) },
] as const;

const leg = (from: PlaceId, to: PlaceId, loaded: boolean): Leg => ({ from, to, loaded, route: findRoute(from, to) });
const nightsHomeEmpty = (from: PlaceId) => (from === "stLouis" ? 1 : 0);

export const pastTrips: PastTrip[] = history.flatMap(({ emptied, from, to, nights, late, ...lane }) =>
  months.flatMap(({ key, number, book }) =>
    lane[key].map(([day, pays]) => {
      const legs = [leg(emptied, from, false), leg(from, to, true), leg(to, YARD, false)].filter((l) => l.route.miles > 0);
      const missed = late?.days.includes(day) ? late.missed : 0;
      const loaded = buildLedger(legs, pays, nights, missed, book).result;
      const empty = buildLedger([leg(emptied, YARD, false)], 0, nightsHomeEmpty(emptied), 0, book).result;
      const date = `2026-${number}-${String(day).padStart(2, "0")}`;
      return { id: `T-${number}${String(day).padStart(2, "0")}-${from}`, from, to, closedAt: localTime(date, "17:00"), pays, gain: loaded - empty, nights };
    }),
  ),
);
