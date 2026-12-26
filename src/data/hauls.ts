import { localTime, MINUTE } from "@/lib/clock";
import type { Haul, Paper } from "@/lib/haul";
import type { PlaceId } from "@/lib/places";
import { drivers } from "./drivers";

/* Every loaded trip of this week. The trucks that are out today match `trucks.ts` and the logbooks in `drivers.ts`. */

type Load = [customer: string, cargo: string, from: PlaceId, to: PlaceId, pays: number];
type Dock = [day: 14 | 15 | 16, arrived: string, minutes: number];

const nameOf = (driverId: string) => drivers.find((d) => d.id === driverId)!.name;

let lastId = 3040;
function haul(truckId: string, driverId: string, [customer, cargo, from, to, pays]: Load, at?: Dock, signedBy?: string, problem?: string): Haul {
  lastId += 1;
  const arrived = at && localTime(`2026-12-${at[0]}`, at[1]);
  const dock = arrived ? { arrived, left: arrived + at[2] * MINUTE } : null;
  const paper: Paper | null = dock && signedBy ? { signedBy, problem: problem ?? null, sentBy: nameOf(driverId), sentAt: dock.left + 10 * MINUTE } : null;
  return { id: String(lastId), truckId, driverId, customer, cargo, from, to, pays, dock, paper };
}

export const hauls: Haul[] = [
  haul("222", "victor", ["Tarleton Castings", "Pump housings", "columbus", "akron", 610], [14, "08:40", 70], "M. Reese"),
  haul("202", "owen", ["Harrow Mill Paper", "Paper rolls", "columbus", "cincinnati", 540], [14, "10:15", 85], "T. Albright"),
  haul("203", "carla", ["Harrow Mill Paper", "Paper rolls", "columbus", "toledo", 680], [14, "11:05", 95], "C. Dorsey"),
  haul("218", "pete", ["Penfold Dairy", "Cheese", "columbus", "pittsburgh", 890], [14, "13:20", 80], "R. Yates", "Two cases of 40 were crushed. The receiver kept the rest."),
  haul("210", "gail", ["Tarleton Castings", "Pump housings", "columbus", "cleveland", 640], [14, "14:30", 60], "J. Nowak"),

  haul("209", "sheila", ["Penfold Dairy", "Butter", "columbus", "lexington", 760], [15, "09:10", 75], "D. Maddox"),
  haul("202", "owen", ["Harrow Mill Paper", "Paper rolls", "columbus", "dayton", 430], [15, "09:30", 65]),
  haul("219", "janet", ["Tarleton Castings", "Brake drums", "columbus", "detroit", 790], [15, "10:20", 235], "P. Lindgren"),
  haul("211", "luis", ["Tarleton Castings", "Machine bases", "columbus", "fortWayne", 720], [15, "11:40", 90], "A. Fields"),
  haul("218", "pete", ["Fairlane Brokerage", "Frozen dough", "pittsburgh", "columbus", 870], [15, "12:50", 180], "S. Whitcomb"),
  haul("210", "gail", ["Bluestem Freight", "Store shelving", "cleveland", "columbus", 520], [15, "13:15", 70]),

  // The four trucks that were unloaded today
  haul("226", "aaron", ["Harrow Mill Paper", "Paper rolls", "columbus", "stLouis", 1480], [16, "06:20", 70], "K. Osborne"),
  haul("231", "marcus", ["Tarleton Castings", "Brake drums", "columbus", "stLouis", 1520], [16, "09:45", 80], "L. Farrow"),
  haul("214", "ray", ["Harrow Mill Paper", "Paper rolls", "columbus", "nashville", 1390], [16, "10:00", 75]),
  haul("207", "denise", ["Penfold Dairy", "Cheese", "columbus", "chicago", 1340], [16, "10:20", 100]),

  // On the way to the yard now
  haul("203", "carla", ["Carden and Low", "Auto parts", "indianapolis", "columbus", 620]),
  haul("211", "luis", ["Bluestem Freight", "Steel coil", "grandRapids", "columbus", 980]),
  haul("219", "janet", ["Fairlane Brokerage", "Paper goods", "detroit", "columbus", 560]),
  haul("209", "sheila", ["Tri-Rivers Logistics", "Dairy", "nashville", "columbus", 1310]),
  haul("222", "victor", ["Carden and Low", "Packaging", "pittsburgh", "columbus", 590]),
];
