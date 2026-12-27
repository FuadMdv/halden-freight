import { placeName } from "@/lib/places";
import type { BoardRow } from "@/server/views";
import { TruckMark } from "../marks";

function where({ state, place }: BoardRow) {
  if (state === "inbound") return `Near ${placeName(place)}`;
  return `${placeName(place)}, ${state === "booked" ? "booked" : "needs a load"}`;
}

type TruckStripProps = { rows: BoardRow[]; chosen: BoardRow; onChoose: (truckId: string) => void };

/** Every truck that is out. Pick one, and the whole screen is about it. */
export function TruckStrip({ rows, chosen, onChoose }: TruckStripProps) {
  return (
    <div className="truck-strip" role="group" aria-label="Trucks that are out">
      {rows.map((row) => (
        <button key={row.truckId} aria-pressed={row === chosen} onClick={() => onChoose(row.truckId)}>
          <span><b>Truck {row.truckId}</b><small>{where(row)}</small></span>
          <TruckMark />
        </button>
      ))}
    </div>
  );
}
