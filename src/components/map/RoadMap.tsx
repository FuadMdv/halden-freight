"use client";

import { ArrowDown, ArrowUp, Minus, Plus, Warehouse } from "lucide-react";
import { LngLatBounds, type GeoJSONSource } from "maplibre-gl";
import { useEffect, type CSSProperties, type ReactNode } from "react";
import { PLACES, placeName, YARD, type PlaceId } from "@/lib/places";
import { docks, roadLine } from "@/lib/roadLine";
import type { Leg, Stop } from "@/lib/trip";
import { cityNames } from "./mapStyle";
import { useLiveMap } from "./useLiveMap";

/** Room to keep free around the route, for the panels that float over the map. */
export type ClearSpace = { top: number; right: number; bottom: number; left: number };
const PHONE_SPACE: ClearSpace = { top: 52, right: 60, bottom: 120, left: 60 };
const PHONE_LANE_SPACE: ClearSpace = { top: 60, right: 72, bottom: 90, left: 72 };

/** On a small map the same free space would leave no room for the route, so it takes at most this share of each side. */
const MOST_CLEAR = 0.6;
function clearIn({ clientWidth, clientHeight }: HTMLElement, { top, right, bottom, left }: ClearSpace): ClearSpace {
  const across = Math.min(1, (clientWidth * MOST_CLEAR) / (left + right));
  const down = Math.min(1, (clientHeight * MOST_CLEAR) / (top + bottom));
  return { top: top * down, right: right * across, bottom: bottom * down, left: left * across };
}

/** Puts a pin on a place. Pins are ordinary elements over the map, so they are drawn again when it moves. */
export type PlaceOnMap = (id: PlaceId) => CSSProperties;

type RoadMapProps = { legs: Leg[]; stops: Stop[]; /** Other ways to compare with, in gray. The map stays wide enough for all of them. */ others?: Leg[]; clear: ClearSpace; canZoom?: boolean; /** Where the truck is drawn. The start of the way if left out. */ truckAt?: PlaceId; /** Only a way between two docks, without the yard and without a truck on it. */ isLane?: boolean; children?: (place: PlaceOnMap) => ReactNode };

const NONE: Leg[] = [];

/** One way on a real map: blue with a load, dashed without, with its docks and the yard. */
export function RoadMap({ legs, stops, others = NONE, clear, canZoom, truckAt, isLane, children }: RoadMapProps) {
  const { box, map, place } = useLiveMap();

  useEffect(() => {
    if (!map) return;
    for (const id of ["others", "way"]) map.addSource(id, { type: "geojson", data: { type: "FeatureCollection", features: [] } });
    const rounded = { "line-cap": "round", "line-join": "round" } as const;
    map.addLayer({ id: "way-others", type: "line", source: "others", layout: rounded, paint: { "line-color": "#98989c", "line-width": 4 } }, "city-names");
    map.addLayer({ id: "way-edge", type: "line", source: "way", layout: rounded, paint: { "line-color": "#ffffff", "line-width": 11 } }, "city-names");
    map.addLayer({ id: "way-empty", type: "line", source: "way", filter: ["!", ["get", "loaded"]], paint: { "line-color": "#111112", "line-width": 3, "line-dasharray": [2, 1.6] } }, "city-names");
    map.addLayer({ id: "way-loaded", type: "line", source: "way", filter: ["get", "loaded"], layout: rounded, paint: { "line-color": "#f95200", "line-width": 5 } }, "city-names");
  }, [map]);

  useEffect(() => {
    if (!map) return;
    const linesOf = (ways: Leg[]) => ways.map(({ loaded, route }) => ({ type: "Feature" as const, properties: { loaded }, geometry: { type: "LineString" as const, coordinates: roadLine(route) } }));
    const lines = [...linesOf(legs), ...linesOf(others)];
    map.getSource<GeoJSONSource>("way")!.setData({ type: "FeatureCollection", features: linesOf(legs) });
    map.getSource<GeoJSONSource>("others")!.setData({ type: "FeatureCollection", features: linesOf(others) });
    const area = new LngLatBounds();
    lines.forEach((line) => line.geometry.coordinates.forEach((at) => area.extend(at)));
    const isStill = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isPhone = matchMedia("(max-width: 860px)").matches;
    // The stops have labels of their own, and a name under the route would be hard to read.
    map.setFilter("city-names", cityNames(legs.flatMap((leg) => leg.route.places).map(placeName)));
    const fit = (duration: number) => map.fitBounds(area, { padding: clearIn(map.getContainer(), isPhone ? (isLane ? PHONE_LANE_SPACE : PHONE_SPACE) : clear), maxZoom: 7.2, duration });
    const refit = () => fit(0);
    fit(isStill ? 0 : 700);
    map.on("resize", refit);
    return () => void map.off("resize", refit);
  }, [map, legs, others, clear, isLane]);

  const start = truckAt ?? legs[0].from;
  // The words of a stop stand on the side away from the truck, so the truck never covers them.
  const isAboveTruck = (id: PlaceId) => PLACES[id].lat > PLACES[start].lat && Math.abs(PLACES[id].lon - PLACES[start].lon) < 5;
  // A stop right next to the yard has its words below, because the yard has them above.
  const isBesideYard = (id: PlaceId) => id !== YARD && Math.abs(PLACES[id].lat - PLACES[YARD].lat) < 1 && Math.abs(PLACES[id].lon - PLACES[YARD].lon) < 2;
  const label = (id: PlaceId, what: string, icon: ReactNode) => (
    <span key={what} className="pin pin-stop" data-above={(isAboveTruck(id) && !isBesideYard(id)) || undefined} data-under-truck={(id === start && !isLane) || undefined} style={place(id)}>
      <i />
      <span className="pin-label"><i>{icon}</i><span><b>{placeName(id)}</b><small>{what}</small></span></span>
    </span>
  );

  return (
    <div className="road-map">
      <div className="road-map-canvas" ref={box} />
      {map && (
        <>
          {!isLane && label(YARD, "Home", <Warehouse />)}
          {(isLane ? stops.filter(({ kind }) => kind !== "home") : docks(stops)).map(({ kind, place: at }) => label(at, kind === "pickup" ? "Pickup" : "Delivery", kind === "pickup" ? <ArrowUp /> : <ArrowDown />))}
          {children?.(place)}
          {canZoom && <div className="map-zoom">
            <button type="button" onClick={() => map.zoomIn()} aria-label="Zoom in"><Plus /></button>
            <button type="button" onClick={() => map.zoomOut()} aria-label="Zoom out"><Minus /></button>
          </div>}
        </>
      )}
    </div>
  );
}
