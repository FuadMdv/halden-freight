import { Fuel, Gauge, MoonStar, Route, Scale, Wallet } from "lucide-react";
import type { ReactNode } from "react";
import { dollars } from "@/lib/money";
import type { BoardRow } from "@/server/views";

type Tile = { name: string; icon: ReactNode; value: string; rest?: string };

/** The trip of the chosen truck in four figures. */
export function TripTiles({ row }: { row: BoardRow }) {
  return (
    <dl className="tiles">
      {tilesOf(row).map(({ name, icon, value, rest }) => (
        <div key={name}>
          <dt>{name}</dt>
          <i>{icon}</i>
          <dd>{value}{rest && <small>{rest}</small>}</dd>
        </div>
      ))}
    </dl>
  );
}

function tilesOf(row: BoardRow): Tile[] {
  const driving: Tile = { name: "Driving left today", icon: <Gauge />, value: (row.drivingLeft / 60).toFixed(1), rest: " h" };
  const nights: Tile = { name: "Nights on the road", icon: <MoonStar />, value: String(row.nights) };
  if (row.state === "inbound") return [{ name: "Miles to the yard", icon: <Route />, value: String(row.miles), rest: " mi" }, driving, nights];

  const plan = row.state === "booked" ? row.plan : row.best;
  if (!plan) return [{ name: "Going home empty", icon: <Wallet />, value: dollars(row.state === "waiting" ? -row.emptyTripCost : 0) }, driving, nights];
  const { trip, offer } = plan;
  return [
    { name: "Miles with a load", icon: <Route />, value: String(trip.miles - trip.emptyMiles), rest: `/${trip.miles} mi` },
    { name: "Weight", icon: <Scale />, value: offer.pounds.toLocaleString("en-US"), rest: " lb" },
    { name: "Fuel for the trip", icon: <Fuel />, value: dollars(Math.abs(trip.ledger.fuel)) },
    driving,
  ];
}
