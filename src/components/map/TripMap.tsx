"use client";

import type { PlaceId } from "@/lib/places";
import type { Leg, Stop } from "@/lib/trip";
import { TruckMark } from "../marks";
import { RoadMap, type ClearSpace } from "./RoadMap";

const CLEAR: ClearSpace = { top: 110, right: 110, bottom: 150, left: 110 };
/** A card lies on the left. */
const CLEAR_OF_CARD: ClearSpace = { ...CLEAR, left: 440 };

/** The map of one truck and one trip. */
export function TripMap({ truckId, legs, stops, truckAt = legs[0].from, hasCard }: { truckId: string; legs: Leg[]; stops: Stop[]; truckAt?: PlaceId; hasCard?: boolean }) {
  return (
    <RoadMap legs={legs} stops={stops} clear={hasCard ? CLEAR_OF_CARD : CLEAR} truckAt={truckAt}>
      {(place) => <span className="pin pin-truck" data-chosen style={place(truckAt)}><TruckMark /><span className="pin-name">Truck {truckId}</span></span>}
    </RoadMap>
  );
}
