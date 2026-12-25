"use client";

import { useMemo } from "react";
import { placeName } from "@/lib/places";
import { legsAhead, stopsAhead } from "@/lib/roadLine";
import type { BoardRow } from "@/server/views";
import { RoadMap, type ClearSpace } from "../map/RoadMap";
import { TruckMark } from "../marks";

/** The trip card stands on the left. */
const CLEAR: ClearSpace = { top: 120, right: 150, bottom: 150, left: 540 };

type FleetMapProps = { rows: BoardRow[]; chosen: BoardRow; onChoose: (truckId: string) => void };

/** Every truck that is out. Yellow ones have no load home, the chosen one shows its way. */
export function FleetMap({ rows, chosen, onChoose }: FleetMapProps) {
  const legs = useMemo(() => legsAhead(chosen), [chosen]);
  const stops = useMemo(() => stopsAhead(chosen), [chosen]);
  return (
    <RoadMap legs={legs} stops={stops} clear={CLEAR} canZoom>
      {(place) => rows.map((row) => (
        <button
          key={row.truckId} className="pin pin-truck" data-state={row.state} data-chosen={row === chosen || undefined} style={place(row.place)}
          onClick={() => onChoose(row.truckId)} aria-pressed={row === chosen} aria-label={`Truck ${row.truckId}, ${placeName(row.place)}`}
        >
          <TruckMark />
          {row !== chosen && <span className="pin-name">Truck {row.truckId}, {row.driver}</span>}
        </button>
      ))}
    </RoadMap>
  );
}
