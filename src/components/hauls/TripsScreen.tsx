"use client";

import { ArrowRight } from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useMemo, useState } from "react";
import { fullDate, NOW, when } from "@/lib/clock";
import { plural } from "@/lib/haul";
import { dollars } from "@/lib/money";
import { placeName } from "@/lib/places";
import { oneWay } from "@/lib/route";
import type { HaulRow } from "@/server/haulViews";
import { PageHead } from "../ui";

// The map library needs a browser.
const TripMap = dynamic(() => import("../map/TripMap").then((m) => m.TripMap), { ssr: false });

const STATUS: Record<HaulRow["state"], string> = {
  booked: "Booked", road: "On the road", noPaper: "No signed paper", problem: "Damage reported", ready: "Ready to invoice", invoiced: "Invoiced", paid: "Paid",
};
const TODO: HaulRow["state"][] = ["noPaper", "problem", "ready"];
const toneOf = (state: HaulRow["state"]) => (state === "problem" ? "bad" : TODO.includes(state) ? undefined : "quiet");

const FILTERS = [
  { name: "All", fits: () => true },
  { name: "No paper", fits: ({ state }: HaulRow) => state === "noPaper" },
  { name: "To invoice", fits: ({ state }: HaulRow) => state === "ready" || state === "problem" },
];

/** What did every truck carry this week, and what keeps us from getting paid for it? The chosen trip is on the map. */
export function TripsScreen({ trips }: { trips: HaulRow[] }) {
  const [filter, setFilter] = useState(FILTERS[0]);
  const [chosenId, setChosenId] = useState<string | null>(null);
  const [, noPaper, toInvoice] = FILTERS;
  const missing = trips.filter(noPaper.fits).length;
  const ready = trips.filter(toInvoice.fits);
  const shown = trips.filter(filter.fits);
  const chosen = shown.find((trip) => trip.id === chosenId) ?? shown[0];

  return (
    <>
      <PageHead
        title={ready.length ? `${plural(ready.length, "trip")} ready to invoice, ${dollars(ready.reduce((sum, t) => sum + t.pays, 0))}` : "Every trip with a signed paper is invoiced"}
        note={missing ? `${plural(missing, "delivered trip")} still ${missing === 1 ? "has" : "have"} no signed paper.` : "All signed papers are here."}
      >
        <div className="tabs">
          {FILTERS.map((f) => <button key={f.name} aria-pressed={f === filter} onClick={() => setFilter(f)}>{f.name} {trips.filter(f.fits).length}</button>)}
        </div>
      </PageHead>
      {chosen ? (
        <div className="trips">
          <div className="trips-list">
            {[...Map.groupBy(shown, dayOf)].map(([day, rows]) => (
              <section key={day}>
                <h2>{day}</h2>
                <ul>{rows.map((trip) => <TripRow key={trip.id} trip={trip} isChosen={trip === chosen} onChoose={() => setChosenId(trip.id)} />)}</ul>
              </section>
            ))}
          </div>
          <ChosenTrip trip={chosen} />
        </div>
      ) : <p className="quiet">Nothing is waiting here.</p>}
    </>
  );
}

function dayOf({ state, at }: HaulRow) {
  if (state === "road" || state === "booked") return "Not delivered yet";
  return fullDate(at) === fullDate(NOW) ? "Today" : fullDate(at);
}

/** A row puts its trip on the map. On a phone there is no map here, and the row opens the trip. */
function TripRow({ trip, isChosen, onChoose }: { trip: HaulRow; isChosen: boolean; onChoose: () => void }) {
  const { href, driver, from, to, pays, state } = trip;
  const words = (
    <>
      <b>{placeName(from)} to {placeName(to)}</b><b>{dollars(pays)}</b>
      <span>{driver}</span><span className={toneOf(state)}>{STATUS[state]}</span>
    </>
  );
  return (
    <li>
      <button className="trips-row trips-wide" aria-pressed={isChosen} onClick={onChoose}>{words}</button>
      <Link className="trips-row trips-phone" href={href}>{words}</Link>
    </li>
  );
}

function ChosenTrip({ trip }: { trip: HaulRow }) {
  const { href, truckId, customer, from, to, state, at, truckAt } = trip;
  const isAhead = state === "road" || state === "booked";
  // The map redraws its line when the way changes, not on every render.
  const way = useMemo(() => oneWay(from, to, at), [from, to, at]);
  return (
    <div className="trips-chosen">
      <div className="stage"><TripMap truckId={truckId} legs={way.legs} stops={way.stops} truckAt={truckAt} /></div>
      <div className="trips-card">
        <div><b>{customer}</b><small>{isAhead ? "Expected" : "Delivered"} {when(at)}, {way.legs[0].route.miles} miles</small></div>
        <Link className="btn btn-primary" href={href}>Open trip <ArrowRight /></Link>
      </div>
    </div>
  );
}
