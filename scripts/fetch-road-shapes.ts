import { writeFileSync } from "node:fs";
import { PLACES } from "../src/lib/places";
import { ROADS } from "../src/lib/roads";

// Asks the public OSRM server once for the true line of every road, so the app itself never has to.
// Run again only when a road is added: npx tsx scripts/fetch-road-shapes.ts

const spot = (id: keyof typeof PLACES) => `${PLACES[id].lon},${PLACES[id].lat}`;
const shapes: Record<string, [number, number][]> = {};

for (let i = 0; i < ROADS.length; i += 3) {
  await Promise.all(ROADS.slice(i, i + 3).map(async ({ from, to, miles }) => {
    const answer = await fetch(`https://router.project-osrm.org/route/v1/driving/${spot(from)};${spot(to)}?overview=simplified&geometries=geojson`);
    if (!answer.ok) throw new Error(`${from} to ${to}: ${answer.status}`);
    const [route] = (await answer.json()).routes;
    shapes[`${from}-${to}`] = route.geometry.coordinates.map(([lon, lat]: [number, number]) => [Number(lon.toFixed(3)), Number(lat.toFixed(3))]);
    console.log(`${from} to ${to}: ${miles} mi here, ${Math.round(route.distance / 1609)} mi on the map`);
  }));
}
writeFileSync("src/data/roadShapes.json", JSON.stringify(shapes) + "\n");
