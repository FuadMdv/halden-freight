"use client";

import { ArrowDown, ArrowUp, Minus, Plus, Warehouse } from "lucide-react";
import { LngLatBounds, Map as LiveMap, setWorkerUrl, type GeoJSONSource } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { PLACES, placeName, YARD, type PlaceId } from "@/lib/places";
import { docks, roadLine } from "@/lib/roadLine";
import type { Leg, Stop } from "@/lib/trip";
import { cityNames, MAP_STYLE } from "./mapStyle";

// The library reads map tiles in a worker, and the bundler has to be told where that file is.
setWorkerUrl(new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).href);

/** Room to keep free around the route, for the panels that float over the map. */
export type ClearSpace = { top: number; right: number; bottom: number; left: number };
const PHONE_SPACE: ClearSpace = { top: 52, right: 60, bottom: 120, left: 60 };

/** Puts a pin on a place. Pins are ordinary elements over the map, so they are drawn again when it moves. */
export type PlaceOnMap = (id: PlaceId) => CSSProperties;

type RoadMapProps = { legs: Leg[]; stops: Stop[]; clear: ClearSpace; canZoom?: boolean; /** Where the truck is drawn. The start of the way if left out. */ truckAt?: PlaceId; children: (place: PlaceOnMap) => ReactNode };

/** One way on a real map: blue with a load, dashed without, with its docks and the yard. */
export function RoadMap({ legs, stops, clear, canZoom, truckAt, children }: RoadMapProps) {
  const box = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<LiveMap | null>(null);
  const [, redraw] = useState(0);

  useEffect(() => {
    const live = new LiveMap({ container: box.current!, style: MAP_STYLE, center: [-84.6, 39.6], zoom: 5.6, minZoom: 3.5, maxZoom: 11, attributionControl: { compact: false } });
    live.scrollZoom.disable();
    live.dragRotate.disable();
    live.touchZoomRotate.disableRotation();
    live.on("move", () => redraw((n) => n + 1));
    live.on("style.load", () => {
      live.addSource("way", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
      const rounded = { "line-cap": "round", "line-join": "round" } as const;
      live.addLayer({ id: "way-edge", type: "line", source: "way", layout: rounded, paint: { "line-color": "#ffffff", "line-width": 11 } }, "city-names");
      live.addLayer({ id: "way-empty", type: "line", source: "way", filter: ["!", ["get", "loaded"]], paint: { "line-color": "#17181a", "line-width": 3, "line-dasharray": [2, 1.6] } }, "city-names");
      live.addLayer({ id: "way-loaded", type: "line", source: "way", filter: ["get", "loaded"], layout: rounded, paint: { "line-color": "#1f7af0", "line-width": 5 } }, "city-names");
      setMap(live);
    });
    return () => live.remove();
  }, []);

  useEffect(() => {
    if (!map) return;
    const lines = legs.map(({ loaded, route }) => ({ type: "Feature" as const, properties: { loaded }, geometry: { type: "LineString" as const, coordinates: roadLine(route) } }));
    map.getSource<GeoJSONSource>("way")!.setData({ type: "FeatureCollection", features: lines });
    const area = new LngLatBounds();
    lines.forEach((line) => line.geometry.coordinates.forEach((at) => area.extend(at)));
    const isStill = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isPhone = matchMedia("(max-width: 860px)").matches;
    // The stops have labels of their own, and a name under the route would be hard to read.
    map.setFilter("city-names", cityNames(legs.flatMap((leg) => leg.route.places).map(placeName)));
    map.fitBounds(area, { padding: isPhone ? PHONE_SPACE : clear, maxZoom: 7.2, duration: isStill ? 0 : 700 });
  }, [map, legs, clear]);

  const place: PlaceOnMap = (id) => {
    const { x, y } = map!.project([PLACES[id].lon, PLACES[id].lat]);
    return { transform: `translate(${x}px, ${y}px)` };
  };
  const start = truckAt ?? legs[0].from;
  // The words of a stop stand on the side away from the truck, so the truck never covers them.
  const isAboveTruck = (id: PlaceId) => PLACES[id].lat > PLACES[start].lat && Math.abs(PLACES[id].lon - PLACES[start].lon) < 5;
  // A stop right next to the yard has its words below, because the yard has them above.
  const isBesideYard = (id: PlaceId) => id !== YARD && Math.abs(PLACES[id].lat - PLACES[YARD].lat) < 1 && Math.abs(PLACES[id].lon - PLACES[YARD].lon) < 2;
  const label = (id: PlaceId, what: string, icon: ReactNode) => (
    <span key={what} className="pin pin-stop" data-above={(isAboveTruck(id) && !isBesideYard(id)) || undefined} data-under-truck={id === start || undefined} style={place(id)}>
      <i />
      <span className="pin-label"><i>{icon}</i><span><b>{placeName(id)}</b><small>{what}</small></span></span>
    </span>
  );

  return (
    <div className="road-map">
      <div className="road-map-canvas" ref={box} />
      {map && (
        <>
          {label(YARD, "Home", <Warehouse />)}
          {docks(stops).map(({ kind, place: at }) => label(at, kind === "pickup" ? "Pickup" : "Delivery", kind === "pickup" ? <ArrowUp /> : <ArrowDown />))}
          {children(place)}
          {canZoom && <div className="map-zoom">
            <button type="button" onClick={() => map.zoomIn()} aria-label="Zoom in"><Plus /></button>
            <button type="button" onClick={() => map.zoomOut()} aria-label="Zoom out"><Minus /></button>
          </div>}
        </>
      )}
    </div>
  );
}
