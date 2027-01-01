import shapes from "@/data/roadShapes.json";
import { YARD } from "./places";
import { findRoute, type Route } from "./route";
import type { Leg, Stop } from "./trip";
import type { BoardRow } from "@/server/views";

export type LonLat = [lon: number, lat: number];

const SHAPES = shapes as unknown as Record<string, LonLat[]>;

/** Every road we know, for the map under the routes. */
export const allRoads = Object.values(SHAPES);

/** The true line of a route on the map, road by road. */
export function roadLine({ stretches }: Route): LonLat[] {
  return stretches.flatMap(({ road, reversed }) => {
    const line = SHAPES[`${road.from}-${road.to}`];
    return reversed ? [...line].reverse() : line;
  });
}

const planOf = (row: BoardRow) => (row.state === "booked" ? row.plan : row.state === "waiting" ? row.best : null);

/** The docks on the way. A load for the yard is unloaded at home, so that is not a stop of its own. */
export const docks = (stops: Stop[]) => stops.filter((stop) => stop.kind !== "home" && stop.place !== YARD);

export const stopsAhead = (row: BoardRow): Stop[] => planOf(row)?.trip.stops ?? [];

/** Where a truck goes next: its booked load, the suggested one, or straight home. */
export function legsAhead(row: BoardRow): Leg[] {
  const plan = planOf(row);
  if (plan) return plan.trip.legs;
  return [{ from: row.place, to: YARD, loaded: row.state === "inbound" && row.carrying !== null, route: findRoute(row.place, YARD) }];
}
