import { Map as LiveMap, setWorkerUrl } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useRef, useState } from "react";
import { PLACES, type PlaceId } from "@/lib/places";
import { MAP_STYLE } from "./mapStyle";
import type { PlaceOnMap } from "./RoadMap";

// The library reads map tiles in a worker, and the bundler has to be told where that file is.
setWorkerUrl(new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).href);

/** A quiet map of the region in `box`. `map` is null until its style is there. */
export function useLiveMap() {
  const box = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<LiveMap | null>(null);
  const [, redraw] = useState(0);

  useEffect(() => {
    const live = new LiveMap({ container: box.current!, style: MAP_STYLE, center: [-84.6, 39.6], zoom: 5.6, minZoom: 3.5, maxZoom: 11, attributionControl: { compact: false } });
    live.scrollZoom.disable();
    live.dragRotate.disable();
    live.touchZoomRotate.disableRotation();
    live.on("move", () => redraw((n) => n + 1));
    live.on("style.load", () => setMap(live));
    // The library does not notice the first change of its box, so the map follows the box here.
    const watch = new ResizeObserver(() => live.resize());
    watch.observe(box.current!);
    return () => {
      watch.disconnect();
      live.remove();
    };
  }, []);

  const place: PlaceOnMap = (id: PlaceId) => {
    const { x, y } = map!.project([PLACES[id].lon, PLACES[id].lat]);
    return { transform: `translate(${x}px, ${y}px)` };
  };
  return { box, map, place };
}
