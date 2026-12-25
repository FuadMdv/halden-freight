import { localTime } from "@/lib/clock";
import type { Truck, TruckStatus } from "@/lib/fleet";
import type { PlaceId } from "@/lib/places";
import type { NextOut, Trailer } from "@/lib/trip";

const today = (time: string) => localTime("2026-12-16", time);
const tomorrow = (time: string) => localTime("2026-12-17", time);

const next = (to: PlaceId, leavesAt: number, earns: number): NextOut => ({ to, leavesAt, earns });
const empty = (at: PlaceId, since: string): TruckStatus => ({ kind: "empty", at, since: today(since) });
const inbound = (near: PlaceId, carrying: string | null): TruckStatus => ({ kind: "inbound", near, carrying });
const truck = (id: string, trailer: Trailer, driverId: string | null, nextOut: NextOut | null, status: TruckStatus): Truck =>
  ({ id, trailer, driverId, nextOut, status });

const away: Truck[] = [
  truck("214", "dry van", "ray", next("pittsburgh", tomorrow("12:00"), 540), empty("nashville", "11:15")),
  truck("207", "reefer", "denise", next("louisville", tomorrow("10:00"), 460), empty("chicago", "12:00")),
  truck("231", "dry van", "marcus", next("cleveland", tomorrow("15:00"), 380), empty("stLouis", "11:05")),
  truck("203", "dry van", "carla", next("akron", tomorrow("06:00"), 290), inbound("dayton", "Auto parts")),
  truck("211", "flatbed", "luis", next("indianapolis", tomorrow("07:30"), 330), inbound("fortWayne", "Steel coil")),
  truck("219", "dry van", "janet", next("detroit", tomorrow("05:30"), 350), inbound("toledo", "Paper goods")),
  truck("226", "dry van", "aaron", next("charleston", tomorrow("08:00"), 310), inbound("indianapolis", null)),
  truck("209", "reefer", "sheila", next("chicago", tomorrow("06:30"), 420), inbound("louisville", "Dairy")),
  truck("222", "dry van", "victor", next("toledo", tomorrow("04:00"), 280), inbound("pittsburgh", "Packaging")),
];

// The other 19 trucks stand in the yard. Three of them have a driver on shift.
const inYard: Truck[] = [
  ["201", "dry van"], ["202", "dry van"], ["204", "reefer"], ["205", "dry van"], ["206", "flatbed"],
  ["208", "dry van"], ["210", "dry van"], ["212", "reefer"], ["213", "dry van"], ["215", "flatbed"],
  ["216", "dry van"], ["217", "dry van"], ["218", "reefer"], ["220", "dry van"], ["221", "dry van"],
  ["223", "flatbed"], ["224", "dry van"], ["225", "reefer"], ["227", "dry van"],
].map(([id, trailer]) => {
  const onShift: Record<string, string> = { "202": "owen", "210": "gail", "218": "pete" };
  return truck(id, trailer as Trailer, onShift[id] ?? null, null, { kind: "yard" });
});

export const trucks: Truck[] = [...away, ...inYard];
