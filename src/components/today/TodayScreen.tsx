"use client";

import { ArrowRightLeft, HandCoins, Truck } from "lucide-react";
import dynamic from "next/dynamic";
import { useState, type ReactNode } from "react";
import { when } from "@/lib/clock";
import { dollars } from "@/lib/money";
import { placeName } from "@/lib/places";
import type { BoardRow, TodayView } from "@/server/views";
import { LoadCard } from "./LoadCard";
import { SpareTime } from "./SpareTime";
import { TripTiles } from "./TripTiles";
import { TruckStrip } from "./TruckStrip";

// The map library needs a browser.
const FleetMap = dynamic(() => import("./FleetMap").then((m) => m.FleetMap), { ssr: false });

/** Which truck is about to drive home empty, and what should it carry instead? */
export function TodayScreen({ rows, trucksOut, trucksTotal, openGain }: TodayView) {
  const [chosen, setChosen] = useState(rows[0].truckId);
  const row = rows.find((r) => r.truckId === chosen) ?? rows[0];
  const { title, note } = headline(row);
  const waiting = rows.filter((r) => r.state === "waiting");
  const nextWaiting = waiting.find((r) => r !== row);

  return (
    <div className="today">
      <header className="today-head">
        <div>
          <h1>{title}</h1>
          <p>{note}</p>
        </div>
        <dl className="today-stats">
          <Stat icon={<Truck />} name="Trucks out" value={trucksOut} of={trucksTotal} />
          <Stat icon={<ArrowRightLeft />} name="Need a load" value={waiting.length} />
          <Stat icon={<HandCoins />} name="Still to earn" value={dollars(openGain)} />
        </dl>
      </header>
      <div className="stage">
        <FleetMap rows={rows} chosen={row} onChoose={setChosen} />
        <LoadCard key={row.truckId} row={row} nextTruck={nextWaiting?.truckId ?? null} onChoose={setChosen} />
      </div>
      <TruckStrip rows={rows} chosen={row} onChoose={setChosen} />
      <div className="today-foot">
        <TripTiles row={row} />
        <SpareTime row={row} />
      </div>
    </div>
  );
}

function Stat({ icon, name, value, of }: { icon: ReactNode; name: string; value: ReactNode; of?: number }) {
  return (
    <div>
      <i>{icon}</i>
      <dt>{name}</dt>
      <dd>{value}{of !== undefined && <small>/{of}</small>}</dd>
    </div>
  );
}

function headline(row: BoardRow) {
  const { truckId, driver, place } = row;
  if (row.state === "booked") return { title: `Truck ${truckId} has a load home`, note: `${driver} will be back ${when(row.homeAt)}.` };
  if (row.state === "inbound") return { title: `Truck ${truckId} is on its way home`, note: `${driver} is near ${placeName(place)}, ${row.miles} miles from the yard.` };
  return {
    title: `Truck ${truckId} is about to go home empty`,
    note: `${driver} has been empty in ${placeName(place)} since ${when(row.since)}.`,
  };
}
