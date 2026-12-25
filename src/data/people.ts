import type { Person } from "@/server/store";

export const people: Person[] = [
  { id: "dana", name: "Dana Whitlock", role: "manager", driverId: null },
  { id: "eli", name: "Eli Brandt", role: "dispatcher", driverId: null },
  { id: "ray", name: "Ray Kowalczyk", role: "driver", driverId: "ray" },
];
