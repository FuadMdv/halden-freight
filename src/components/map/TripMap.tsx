"use client";

import type { Leg, Stop } from "@/lib/trip";
import { TruckMark } from "../marks";
import { RoadMap, type ClearSpace } from "./RoadMap";

const CLEAR: ClearSpace = { top: 110, right: 110, bottom: 150, left: 110 };

/** The map of one truck and one trip. */
export function TripMap({ truckId, legs, stops }: { truckId: string; legs: Leg[]; stops: Stop[] }) {
  return (
    <RoadMap legs={legs} stops={stops} clear={CLEAR}>
      {(place) => <span className="pin pin-truck" data-chosen style={place(legs[0].from)}><TruckMark /><span className="pin-name">Truck {truckId}</span></span>}
    </RoadMap>
  );
}
