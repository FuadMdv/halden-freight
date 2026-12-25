import type { Instant } from "./clock";
import type { TimedEntry } from "./hours";
import { placeName } from "./places";
import type { Stop } from "./trip";

export type ScheduleStep = { kind: TimedEntry["kind"] | "home"; title: string; from: Instant; to: Instant };

/** The planned trip as a list of things to do, in the words a driver would use. */
export function scheduleOf(timeline: TimedEntry[], stops: Stop[]): ScheduleStep[] {
  const nameOf = ({ kind, from, to }: TimedEntry) => {
    if (kind === "rest") return "Rest";
    if (kind === "break") return "Break";
    if (kind === "wait") return "Wait for the dock";
    if (kind === "work") {
      const stop = stops.find((s) => from >= s.arrives && to <= s.leaves);
      return stop ? `${stop.kind === "pickup" ? "Load" : "Unload"} in ${placeName(stop.place)}` : "Work";
    }
    const next = stops.find((s) => s.arrives >= to);
    return next ? `Drive to ${placeName(next.place)}` : "Drive";
  };
  const steps = timeline.map((entry): ScheduleStep => ({ ...entry, title: nameOf(entry) }));
  const home = stops.find((s) => s.kind === "home");
  return home ? [...steps, { kind: "home", title: "Home", from: home.arrives, to: home.arrives }] : steps;
}
