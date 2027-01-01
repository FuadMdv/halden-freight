"use client";

import { ArrowDown, ArrowRight, ArrowUp, Clock, FileQuestion, Package, Receipt, Route, Truck, UserRound } from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useMemo, useState } from "react";
import { fullDate, now, when } from "@/lib/clock";
import { plural } from "@/lib/haul";
import { dollars } from "@/lib/money";
import { placeName } from "@/lib/places";
import { oneWay } from "@/lib/route";
import type { HaulRow } from "@/server/haulViews";
import { CardFacts, PageHead } from "../ui";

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
        title={ready.length ? `${dollars(ready.reduce((sum, t) => sum + t.pays, 0))} is ready to invoice` : "Every trip with a signed paper is invoiced"}
        note={missing ? `${plural(missing, "delivered trip")} still ${missing === 1 ? "has" : "have"} no signed paper.` : "All signed papers are here."}
        figures={[
          { icon: <Truck />, name: "On the road", value: trips.filter(({ state }) => state === "road").length },
          { icon: <FileQuestion />, name: "No paper", value: missing },
          { icon: <Receipt />, name: "To invoice", value: ready.length },
        ]}
      />
      <div className="trips">
        <section className="tile" aria-label="Trips">
          <div className="tabs">
            {FILTERS.map((f) => <button key={f.name} aria-pressed={f === filter} onClick={() => setFilter(f)}>{f.name}</button>)}
          </div>
          <div className="tile-body">
            <div className="trips-list">
              {!chosen && <p className="quiet">Nothing is waiting here.</p>}
              {[...Map.groupBy(shown, dayOf)].map(([day, rows]) => (
                <section key={day}>
                  <h2>{day}</h2>
                  <ul>{rows.map((trip) => <TripRow key={trip.id} trip={trip} isChosen={trip === chosen} onChoose={() => setChosenId(trip.id)} />)}</ul>
                </section>
              ))}
            </div>
          </div>
        </section>
        {chosen && <ChosenTrip trip={chosen} />}
      </div>
    </>
  );
}

function dayOf({ state, at }: HaulRow) {
  if (state === "road" || state === "booked") return "Not delivered yet";
  return fullDate(at) === fullDate(now()) ? "Today" : fullDate(at);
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
  const { href, truckId, driver, customer, from, to, pays, state, at, truckAt } = trip;
  const isAhead = state === "road" || state === "booked";
  // The map redraws its line when the way changes, not on every render.
  const way = useMemo(() => oneWay(from, to, at), [from, to, at]);
  return (
    <div className="stage trips-chosen">
      <TripMap truckId={truckId} legs={way.legs} stops={way.stops} truckAt={truckAt} hasCard />
      <aside className="float" aria-label={`Trip for ${customer}`}>
        <header><i><Package /></i><b>{customer}</b></header>
        <p className="gain"><strong>{dollars(pays)}</strong>{STATUS[state].toLowerCase()}</p>
        <CardFacts
          rows={[
            [<UserRound key="driver" />, "Driver", driver],
            [<ArrowUp key="from" />, "Pick up", placeName(from)],
            [<ArrowDown key="to" />, "Deliver", placeName(to)],
            [<Clock key="at" />, isAhead ? "Expected" : "Delivered", when(at)],
            [<Route key="miles" />, "Miles", way.legs[0].route.miles],
          ]}
        />
        <footer><Link className="btn btn-primary" href={href}>Open trip <ArrowRight /></Link></footer>
      </aside>
    </div>
  );
}
