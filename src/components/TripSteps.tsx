import { when, type Instant } from "@/lib/clock";
import { placeName, YARD } from "@/lib/places";
import { docks } from "@/lib/roadLine";
import type { Leg, Stop } from "@/lib/trip";

type Step = { title: string; time: string; miles?: number; loaded?: boolean; isLate?: boolean };

type TripStepsProps = {
  /** Where the truck stands. Left out when the first load is picked up right there. */
  start?: { title: string; time: string };
  legs: Leg[];
  stops: Stop[];
  homeAt: Instant;
  isLate?: boolean;
};

/** The way home from top to bottom. The line between two stops shows whether the truck is loaded. */
export function TripSteps({ start, legs, stops, homeAt, isLate }: TripStepsProps) {
  const middle: Step[] = docks(stops).map(({ kind, place, leaves }) => ({
    title: `${kind === "pickup" ? "Load" : "Unload"} in ${placeName(place)}`,
    time: `Done ${when(leaves)}`,
  }));
  const home: Step = { title: `Home, ${placeName(YARD)}`, time: when(homeAt), isLate };
  const steps = [...(start ? [start] : []), ...middle, home].map((step: Step, i, all): Step =>
    i < all.length - 1 && legs[i] ? { ...step, miles: legs[i].route.miles, loaded: legs[i].loaded } : step);

  return (
    <ol className="steps">
      {steps.map(({ title, time, miles, loaded, isLate }) => (
        <li key={title} data-loaded={loaded || undefined}>
          <b>{title}</b>
          <span className={isLate ? "bad" : undefined}>{time}</span>
          {miles !== undefined && <small>{miles} mi {loaded ? "loaded" : "empty"}</small>}
        </li>
      ))}
    </ol>
  );
}
