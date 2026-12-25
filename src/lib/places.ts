import type { Zone } from "./clock";

/** Diesel is priced per area. The weekly figures live in the store. */
export const FUEL_AREAS = ["Ohio", "Indiana and Illinois", "Kentucky and Tennessee", "Michigan and Wisconsin", "Missouri and Iowa", "Pennsylvania and West Virginia"] as const;
export type FuelArea = (typeof FUEL_AREAS)[number];

export type Place = { name: string; state: string; area: FuelArea; zone: Zone; lat: number; lon: number };

const place = (name: string, state: string, area: FuelArea, zone: Zone, lat: number, lon: number): Place => ({ name, state, area, zone, lat, lon });

export const PLACES = {
  columbus: place("Columbus", "OH", "Ohio", "ET", 39.96, -83.0),
  dayton: place("Dayton", "OH", "Ohio", "ET", 39.76, -84.19),
  cincinnati: place("Cincinnati", "OH", "Ohio", "ET", 39.1, -84.51),
  toledo: place("Toledo", "OH", "Ohio", "ET", 41.65, -83.54),
  cleveland: place("Cleveland", "OH", "Ohio", "ET", 41.45, -81.69),
  akron: place("Akron", "OH", "Ohio", "ET", 41.08, -81.52),
  pittsburgh: place("Pittsburgh", "PA", "Pennsylvania and West Virginia", "ET", 40.44, -80.0),
  charleston: place("Charleston", "WV", "Pennsylvania and West Virginia", "ET", 38.35, -81.63),
  detroit: place("Detroit", "MI", "Michigan and Wisconsin", "ET", 42.33, -83.1),
  grandRapids: place("Grand Rapids", "MI", "Michigan and Wisconsin", "ET", 42.96, -85.67),
  milwaukee: place("Milwaukee", "WI", "Michigan and Wisconsin", "CT", 43.04, -87.95),
  fortWayne: place("Fort Wayne", "IN", "Indiana and Illinois", "ET", 41.08, -85.14),
  southBend: place("South Bend", "IN", "Indiana and Illinois", "ET", 41.68, -86.25),
  indianapolis: place("Indianapolis", "IN", "Indiana and Illinois", "ET", 39.77, -86.16),
  evansville: place("Evansville", "IN", "Indiana and Illinois", "CT", 37.97, -87.56),
  chicago: place("Chicago", "IL", "Indiana and Illinois", "CT", 41.85, -87.68),
  springfield: place("Springfield", "IL", "Indiana and Illinois", "CT", 39.78, -89.65),
  stLouis: place("St. Louis", "MO", "Missouri and Iowa", "CT", 38.63, -90.24),
  desMoines: place("Des Moines", "IA", "Missouri and Iowa", "CT", 41.59, -93.62),
  louisville: place("Louisville", "KY", "Kentucky and Tennessee", "ET", 38.23, -85.74),
  lexington: place("Lexington", "KY", "Kentucky and Tennessee", "ET", 38.04, -84.5),
  nashville: place("Nashville", "TN", "Kentucky and Tennessee", "CT", 36.16, -86.78),
  knoxville: place("Knoxville", "TN", "Kentucky and Tennessee", "ET", 35.96, -83.92),
} as const satisfies Record<string, Place>;

export type PlaceId = keyof typeof PLACES;
export const PLACE_IDS = Object.keys(PLACES) as [PlaceId, ...PlaceId[]];
export const YARD: PlaceId = "columbus";

export const placeName = (id: PlaceId) => PLACES[id].name;
export const placeWithState = (id: PlaceId) => `${PLACES[id].name}, ${PLACES[id].state}`;
