"use client";

import { LngLatBounds } from "maplibre-gl";
import { useEffect, type ReactNode } from "react";
import { FUEL_AREAS, PLACES, type FuelArea, type PlaceId } from "@/lib/places";
import { cityNames } from "../map/mapStyle";
import { useLiveMap } from "../map/useLiveMap";

/** One of our cities in each area, picked so that the prices do not cover each other. */
const AREA_CITY = {
  Ohio: "cleveland", "Indiana and Illinois": "indianapolis", "Kentucky and Tennessee": "nashville",
  "Michigan and Wisconsin": "grandRapids", "Missouri and Iowa": "stLouis", "Pennsylvania and West Virginia": "charleston",
} satisfies Record<FuelArea, PlaceId>;

/** What diesel costs where we drive. The prices are typed right on the map. */
export function FuelMap({ children }: { children: (area: FuelArea) => ReactNode }) {
  const { box, map, place } = useLiveMap();

  useEffect(() => {
    if (!map) return;
    const area = new LngLatBounds();
    Object.values(AREA_CITY).forEach((id) => area.extend([PLACES[id].lon, PLACES[id].lat]));
    map.setFilter("city-names", cityNames([]));
    map.fitBounds(area, { padding: matchMedia("(max-width: 1240px)").matches ? { top: 52, right: 90, bottom: 62, left: 500 } : { top: 52, right: 160, bottom: 62, left: 520 }, duration: 0 });
  }, [map]);

  return (
    <div className="road-map">
      <div className="road-map-canvas" ref={box} />
      {FUEL_AREAS.map((area) => <div key={area} className="fuel-price" style={map ? place(AREA_CITY[area]) : { visibility: "hidden" }}>{children(area)}</div>)}
    </div>
  );
}
