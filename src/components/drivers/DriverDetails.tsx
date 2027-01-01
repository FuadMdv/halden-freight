import { Clock, Gauge, ListOrdered, Route, Warehouse } from "lucide-react";
import dynamic from "next/dynamic";
import { useMemo } from "react";
import { duration, MINUTE, now, timeOfDay, when } from "@/lib/clock";
import { YARD } from "@/lib/places";
import { oneWay } from "@/lib/route";
import type { DriverRow } from "@/server/views";
import { TruckMark } from "../marks";
import { FigureTiles, Tile } from "../ui";

// The map library needs a browser.
const TripMap = dynamic(() => import("../map/TripMap").then((m) => m.TripMap), { ssr: false });

const DUTY = { drive: "Driving", work: "At a dock or in the yard", off: "Break" } as const;

/** The way home of one driver on the map, what is left of the day, and what the day was so far. */
export function DriverDetails({ driver: { name, truckId, place, log, day, home } }: { driver: DriverRow }) {
  // The map redraws its line when the way changes, not on every render.
  const way = useMemo(() => oneWay(place, YARD, now()), [place]);
  return (
    <section className="driver stack" aria-label={name}>
      <Tile icon={<TruckMark />} title={name} side={`Truck ${truckId}`} isFlush={home !== null}>
        {home ? <div className="stage"><TripMap truckId={truckId} legs={way.legs} stops={[]} /></div> : <p className="quiet">Has the truck at the yard.</p>}
        {home?.needsRest && <p className="driver-rest bad">The law asks for 10 hours of rest on the way.</p>}
      </Tile>
      <FigureTiles
        figures={[
          home
            ? { icon: <Warehouse />, name: "Home", value: when(home.homeAt) }
            : { icon: <Clock />, name: "Day ends", value: day.windowEndsAt ? when(day.windowEndsAt) : "Not started" },
          home
            ? { icon: <Route />, name: "Still to drive", value: home.miles, rest: " mi" }
            : { icon: <Gauge />, name: "Driving left", value: (day.drivingLeft / 60).toFixed(1), rest: " h" },
        ]}
      />
      <Tile icon={<ListOrdered />} title="Today so far" side={`${duration(day.weekLeft)} left this week`}>
        <ul>
          {log.map(({ kind, from, to }) => (
            <li key={from}><span>{timeOfDay(from)}</span><span>{DUTY[kind]}</span><span>{duration((Math.min(to, now()) - from) / MINUTE)}</span></li>
          ))}
          {!log.length && <li className="quiet">Nothing yet</li>}
        </ul>
      </Tile>
    </section>
  );
}
