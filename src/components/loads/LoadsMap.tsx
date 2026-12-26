"use client";

import { useMemo } from "react";
import type { RunnablePlan, Trip } from "@/lib/trip";
import { TruckMark } from "../marks";
import { RoadMap, type ClearSpace } from "../map/RoadMap";

const CLEAR: ClearSpace = { top: 110, right: 90, bottom: 130, left: 90 };

/** Every way home for one truck. The chosen one is blue, the others stay gray under it. */
export function LoadsMap({ truckId, chosen, plans }: { truckId: string; chosen: Trip; plans: RunnablePlan[] }) {
  const others = useMemo(() => plans.flatMap((plan) => plan.trip.legs), [plans]);
  return (
    <RoadMap legs={chosen.legs} stops={chosen.stops} others={others} clear={CLEAR} canZoom>
      {(place) => <span className="pin pin-truck" data-chosen style={place(chosen.legs[0].from)}><TruckMark /><span className="pin-name">Truck {truckId}</span></span>}
    </RoadMap>
  );
}
