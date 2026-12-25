import type { PlaceId } from "./places";

export type LatLon = readonly [lat: number, lon: number];

/** One stretch of interstate. `bends` only shape the line on the map; `miles` is what is paid for. */
export type Road = { from: PlaceId; to: PlaceId; miles: number; bends: LatLon[] };

const road = (from: PlaceId, to: PlaceId, miles: number, ...bends: LatLon[]): Road => ({ from, to, miles, bends });

export const ROADS: Road[] = [
  road("columbus", "dayton", 72, [39.94, -83.45], [39.89, -83.82]),
  road("columbus", "cincinnati", 107, [39.62, -83.4], [39.42, -83.85]),
  road("columbus", "cleveland", 143, [40.35, -82.8], [40.78, -82.42], [41.06, -81.98]),
  road("columbus", "akron", 125, [40.35, -82.8], [40.76, -82.42], [41.03, -81.9]),
  road("columbus", "toledo", 143, [40.3, -83.1], [40.75, -83.3], [41.25, -83.62]),
  road("columbus", "fortWayne", 160, [40.24, -83.36], [40.6, -84.1], [40.87, -84.6]),
  road("columbus", "pittsburgh", 185, [39.95, -82.0], [40.07, -80.9], [40.18, -80.4]),
  road("columbus", "charleston", 162, [39.33, -82.98], [38.84, -82.2]),
  road("dayton", "cincinnati", 55, [39.45, -84.33]),
  road("dayton", "indianapolis", 117, [39.85, -84.6], [39.83, -85.4]),
  road("dayton", "toledo", 150, [40.3, -84.18], [40.74, -84.08], [41.2, -83.66]),
  road("cincinnati", "louisville", 100, [38.8, -84.62], [38.66, -85.1], [38.38, -85.5]),
  road("cincinnati", "lexington", 83, [38.6, -84.58]),
  road("cincinnati", "indianapolis", 112, [39.32, -85.0], [39.52, -85.7]),
  road("louisville", "lexington", 78, [38.2, -85.2]),
  road("louisville", "indianapolis", 115, [38.68, -85.78], [39.2, -85.95]),
  road("louisville", "nashville", 175, [37.7, -85.88], [37.0, -86.35], [36.6, -86.55]),
  road("louisville", "evansville", 120, [38.28, -86.4], [38.2, -87.2]),
  road("louisville", "stLouis", 260, [38.28, -86.4], [38.22, -87.4], [38.3, -88.9]),
  road("evansville", "nashville", 152, [37.3, -87.48], [36.65, -87.2]),
  road("evansville", "stLouis", 170, [38.2, -87.9], [38.32, -88.9]),
  road("evansville", "indianapolis", 175, [38.68, -87.4], [39.2, -86.7]),
  road("indianapolis", "chicago", 183, [40.42, -86.8], [41.0, -87.2], [41.5, -87.35]),
  road("indianapolis", "fortWayne", 126, [40.1, -85.7], [40.6, -85.5]),
  road("indianapolis", "stLouis", 243, [39.47, -87.35], [39.12, -88.5], [38.8, -89.6]),
  road("chicago", "milwaukee", 92, [42.3, -87.95], [42.7, -87.96]),
  road("chicago", "southBend", 95, [41.57, -87.3], [41.7, -86.8]),
  road("chicago", "springfield", 202, [41.35, -88.3], [40.5, -88.97]),
  road("chicago", "desMoines", 333, [41.52, -88.5], [41.5, -90.4], [41.68, -92.0]),
  road("springfield", "stLouis", 97, [39.2, -89.65]),
  road("desMoines", "stLouis", 350, [40.6, -92.6], [39.2, -91.6]),
  road("southBend", "fortWayne", 90, [41.35, -85.8]),
  road("southBend", "toledo", 155, [41.74, -85.4], [41.62, -84.3]),
  road("southBend", "grandRapids", 110, [42.2, -85.9]),
  road("fortWayne", "toledo", 105, [41.3, -84.5]),
  road("grandRapids", "detroit", 158, [42.75, -84.6], [42.5, -83.7]),
  road("detroit", "toledo", 60, [41.95, -83.35]),
  road("toledo", "cleveland", 115, [41.42, -82.9], [41.35, -82.2]),
  road("cleveland", "akron", 39),
  road("cleveland", "pittsburgh", 133, [41.12, -80.9], [40.75, -80.3]),
  road("akron", "pittsburgh", 105, [41.05, -80.85], [40.75, -80.3]),
  road("nashville", "knoxville", 180, [36.15, -85.5], [35.9, -84.7]),
  road("knoxville", "lexington", 172, [36.6, -84.1], [37.4, -84.3]),
  road("lexington", "charleston", 177, [38.2, -83.4], [38.4, -82.4]),
];
