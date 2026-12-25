"use client";

import { Check } from "lucide-react";
import dynamic from "next/dynamic";
import { useState } from "react";
import { when } from "@/lib/clock";
import { dollars } from "@/lib/money";
import { placeName } from "@/lib/places";
import type { BoardRow, TodayView } from "@/server/views";
import { TruckMark } from "../marks";
import { TripCard } from "./TripCard";

// The map library needs a browser.
const FleetMap = dynamic(() => import("./FleetMap").then((m) => m.FleetMap), { ssr: false });

/** Which truck is about to drive home empty, and what should it carry instead? */
export function TodayScreen({ rows }: TodayView) {
  const [chosen, setChosen] = useState(rows[0].truckId);
  const row = rows.find((r) => r.truckId === chosen) ?? rows[0];
  const { title, note } = headline(row);
  // The trucks that stopped somewhere empty. They keep their place in the switch after a booking.
  const stopped = rows.filter((r) => r.state !== "inbound").sort((a, b) => a.truckId.localeCompare(b.truckId));
  const nextWaiting = rows.find((r) => r.state === "waiting" && r !== row);

  return (
    <div className="today">
      <header className="today-head">
        <div>
          <h1>{title}</h1>
          <p>{note}</p>
        </div>
        <div className="truck-switch" role="group" aria-label="Trucks that stopped empty">
          {stopped.map((r) => (
            <button key={r.truckId} aria-pressed={r === row} onClick={() => setChosen(r.truckId)}>
              {r.state === "booked" ? <Check aria-label="Booked" /> : <TruckMark />}
              <span><b>{r.truckId}</b><small>{placeName(r.place)}</small></span>
            </button>
          ))}
        </div>
      </header>
      <div className="stage">
        <FleetMap rows={rows} chosen={row} onChoose={setChosen} />
        <TripCard key={row.truckId} row={row} nextTruck={nextWaiting?.truckId ?? null} onChoose={setChosen} />
      </div>
    </div>
  );
}

function headline(row: BoardRow) {
  const { truckId, driver, place } = row;
  if (row.state === "booked") return { title: `Truck ${truckId} has a load home`, note: `${driver} will be back ${when(row.homeAt)}.` };
  if (row.state === "inbound") return { title: `Truck ${truckId} is on its way home`, note: `${driver} is near ${placeName(place)}, ${row.miles} miles from the yard.` };
  return {
    title: `Truck ${truckId} is about to drive home empty`,
    note: `${driver} has been empty in ${placeName(place)} since ${when(row.since)}. Going home like this costs ${dollars(row.emptyTripCost)}.`,
  };
}
