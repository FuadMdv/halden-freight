import type { Instant } from "./clock";
import type { TimedEntry } from "./hours";
import type { PlaceId } from "./places";
import type { Trip } from "./trip";

/** One piece of a truck's row on the board. */
export type Segment = { kind: "loaded" | "empty" | "dock" | "rest" | "wait"; from: Instant; to: Instant; place: PlaceId | null };

/** Splits a trip into pieces to draw: which miles are loaded, and where the truck stands still. */
export function tripSegments({ timeline, stops }: Pick<Trip, "timeline" | "stops">): Segment[] {
  const pickup = stops.find((s) => s.kind === "pickup");
  const drop = stops.find((s) => s.kind === "drop");
  return timeline.map(({ kind, from, to }) => {
    const isLoaded = pickup !== undefined && drop !== undefined && from >= pickup.leaves && to <= drop.arrives;
    const place = stops.find((s) => from >= s.arrives && to <= s.leaves)?.place ?? null;
    return { kind: drawnAs(kind, isLoaded), from, to, place };
  });
}

/** The same for a truck already on its way home. It has no stops left. */
export const inboundSegments = (timeline: TimedEntry[], isLoaded: boolean): Segment[] =>
  timeline.map(({ kind, from, to }) => ({ kind: drawnAs(kind, isLoaded), from, to, place: null }));

function drawnAs(kind: TimedEntry["kind"], isLoaded: boolean): Segment["kind"] {
  if (kind === "drive") return isLoaded ? "loaded" : "empty";
  if (kind === "work") return "dock";
  return kind === "rest" ? "rest" : "wait";
}
