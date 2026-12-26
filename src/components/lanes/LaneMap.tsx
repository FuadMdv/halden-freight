"use client";

import type { Leg, Stop } from "@/lib/trip";
import { RoadMap, type ClearSpace } from "../map/RoadMap";

const CLEAR: ClearSpace = { top: 80, right: 80, bottom: 100, left: 80 };

/** One lane from dock to dock. No truck: nobody is on it right now. */
export const LaneMap = ({ legs, stops }: { legs: Leg[]; stops: Stop[] }) => <RoadMap legs={legs} stops={stops} clear={CLEAR} isLane />;
