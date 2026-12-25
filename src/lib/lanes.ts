import type { Instant } from "./clock";
import type { Dollars } from "./money";
import type { PlaceId } from "./places";
import { findRoute } from "./route";

/** A finished return trip. `gain` was fixed when the trip closed, at that week's costs. */
export type PastTrip = { id: string; from: PlaceId; to: PlaceId; closedAt: Instant; pays: Dollars; gain: Dollars; nights: number };

export type Lane = {
  from: PlaceId;
  to: PlaceId;
  trips: PastTrip[];
  averageGain: Dollars;
  averagePay: Dollars;
  perLoadedMile: number;
};

const average = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length;

/** Groups trips by the load that was carried, best average gain first. */
export function summarizeLanes(trips: PastTrip[]): Lane[] {
  const groups = new Map<string, PastTrip[]>();
  for (const trip of trips) {
    const key = `${trip.from}>${trip.to}`;
    groups.set(key, [...(groups.get(key) ?? []), trip]);
  }
  return [...groups.values()]
    .map((group) => {
      const { from, to } = group[0];
      const averagePay = average(group.map((t) => t.pays));
      return {
        from,
        to,
        trips: group,
        averageGain: Math.round(average(group.map((t) => t.gain))),
        averagePay: Math.round(averagePay),
        perLoadedMile: averagePay / findRoute(from, to).miles,
      };
    })
    .sort((a, b) => b.averageGain - a.averageGain);
}
