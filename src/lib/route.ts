import type { Instant } from "./clock";
import type { PlaceId } from "./places";
import { ROADS, type Road } from "./roads";
import type { Leg, Stop } from "./trip";

/** `reversed` means the road is driven from its `to` end. */
export type Stretch = { road: Road; reversed: boolean };
export type Route = { places: PlaceId[]; miles: number; stretches: Stretch[] };

/** Shortest way over the interstate links (Dijkstra). */
export function findRoute(from: PlaceId, to: PlaceId, roads: Road[] = ROADS): Route {
  const best = new Map<PlaceId, { miles: number; previous?: PlaceId; stretch?: Stretch }>([[from, { miles: 0 }]]);
  const open = new Set<PlaceId>([from]);

  while (open.size) {
    const here = [...open].reduce((a, b) => (best.get(b)!.miles < best.get(a)!.miles ? b : a));
    if (here === to) break;
    open.delete(here);
    for (const road of roads) {
      if (road.from !== here && road.to !== here) continue;
      const reversed = road.to === here;
      const next = reversed ? road.from : road.to;
      const miles = best.get(here)!.miles + road.miles;
      if (miles >= (best.get(next)?.miles ?? Infinity)) continue;
      best.set(next, { miles, previous: here, stretch: { road, reversed } });
      open.add(next);
    }
  }

  const end = best.get(to);
  if (!end) throw new Error(`No road from ${from} to ${to}`);
  const places: PlaceId[] = [to];
  const stretches: Stretch[] = [];
  for (let step = end; step.previous; step = best.get(step.previous)!) {
    places.unshift(step.previous);
    stretches.unshift(step.stretch!);
  }
  return { places, miles: end.miles, stretches };
}

/** One loaded way with a dock at each end, ready for the map. */
export function oneWay(from: PlaceId, to: PlaceId, at: Instant): { legs: Leg[]; stops: Stop[] } {
  return {
    legs: [{ from, to, loaded: true, route: findRoute(from, to) }],
    stops: [{ kind: "pickup", place: from, arrives: at, leaves: at }, { kind: "drop", place: to, arrives: at, leaves: at }],
  };
}
