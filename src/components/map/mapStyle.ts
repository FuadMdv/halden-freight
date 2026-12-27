import type { ExpressionSpecification, FilterSpecification, StyleSpecification } from "maplibre-gl";

/* Our own quiet drawing of OpenStreetMap data. The tiles are free and need no key. */

const HIGHWAY = "#d8d8d8";
const byZoom = (...stops: number[]): ExpressionSpecification => ["interpolate", ["linear"], ["zoom"], ...stops];

/** Large cities, without the ones that already have a label of ours. The map writes "Saint Louis". */
export const cityNames = (labeled: string[]): FilterSpecification =>
  ["all", ["==", ["get", "class"], "city"], ["<=", ["get", "rank"], 5], ["!", ["in", ["get", "name:en"], ["literal", labeled.map((name) => name.replace("St. ", "Saint "))]]]];

export const MAP_STYLE: StyleSpecification = {
  version: 8,
  glyphs: "https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf",
  sources: { map: { type: "vector", url: "https://tiles.openfreemap.org/planet" } },
  layers: [
    { id: "land", type: "background", paint: { "background-color": "#f1f1f0" } },
    { id: "parks", type: "fill", source: "map", "source-layer": "park", paint: { "fill-color": "#e4eae3", "fill-opacity": 0.55 } },
    { id: "towns", type: "fill", source: "map", "source-layer": "landuse", filter: ["==", ["get", "class"], "residential"], paint: { "fill-color": "#ebebea" } },
    { id: "water", type: "fill", source: "map", "source-layer": "water", paint: { "fill-color": "#dbe3e7" } },
    { id: "rivers", type: "line", source: "map", "source-layer": "waterway", filter: ["==", ["get", "class"], "river"], layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": "#dbe3e7", "line-width": byZoom(4, 1, 6, 1.7, 8, 3.5) } },
    { id: "states", type: "line", source: "map", "source-layer": "boundary", filter: ["all", ["==", ["get", "admin_level"], 4], ["!=", ["get", "maritime"], 1]], paint: { "line-color": "#cdcdcd", "line-width": 1, "line-dasharray": [4, 3] } },
    { id: "roads", type: "line", source: "map", "source-layer": "transportation", filter: ["in", ["get", "class"], ["literal", ["trunk", "primary"]]], paint: { "line-color": "#e5e5e4", "line-width": byZoom(5, 1.1, 7, 1.8, 9, 3) } },
    { id: "highways", type: "line", source: "map", "source-layer": "transportation", filter: ["==", ["get", "class"], "motorway"], layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": HIGHWAY, "line-width": byZoom(4, 1.3, 6, 2.8, 8, 4.5, 10, 6) } },
    {
      id: "city-names", type: "symbol", source: "map", "source-layer": "place", filter: cityNames([]),
      layout: { "text-field": ["get", "name:en"], "text-font": ["Noto Sans Regular"], "text-size": 14, "text-anchor": "top", "text-offset": [0, 0.5] },
      paint: { "text-color": "#77777a", "text-halo-color": "#f1f1f0", "text-halo-width": 1.5 },
    },
  ],
};
