import dynamic from "next/dynamic";
import { useMemo } from "react";
import { duration, MINUTE, NOW, timeOfDay, when } from "@/lib/clock";
import { YARD } from "@/lib/places";
import { oneWay } from "@/lib/route";
import type { DriverRow } from "@/server/views";

// The map library needs a browser.
const TripMap = dynamic(() => import("../map/TripMap").then((m) => m.TripMap), { ssr: false });

const DUTY = { drive: "Driving", work: "At a dock or in the yard", off: "Break" } as const;

/** The way home of one driver on the map, what is left of the day, and what the day was so far. */
export function DriverDetails({ driver: { name, truckId, place, log, day, home } }: { driver: DriverRow }) {
  // The map redraws its line when the way changes, not on every render.
  const way = useMemo(() => oneWay(place, YARD, NOW), [place]);
  return (
    <section className="driver" aria-label={name}>
      {home && <div className="stage"><TripMap truckId={truckId} legs={way.legs} stops={[]} /></div>}
      <dl>
        <div><dt>{home ? "Home" : "Day ends"}</dt><dd>{home ? when(home.homeAt) : day.windowEndsAt ? when(day.windowEndsAt) : "Not started"}</dd></div>
        <div><dt>{home ? "Still to drive" : "Driving left"}</dt><dd>{home ? `${home.miles} miles` : duration(day.drivingLeft)}</dd></div>
        <div><dt>Left this week</dt><dd>{duration(day.weekLeft)}</dd></div>
      </dl>
      {home?.needsRest && <p className="bad">The law asks for 10 hours of rest on the way.</p>}
      <h2>Today so far</h2>
      <ul>
        {log.map(({ kind, from, to }) => (
          <li key={from}><span>{timeOfDay(from)}</span><span>{DUTY[kind]}</span><span>{duration((Math.min(to, NOW) - from) / MINUTE)}</span></li>
        ))}
        {!log.length && <li className="quiet">Nothing yet</li>}
      </ul>
    </section>
  );
}
