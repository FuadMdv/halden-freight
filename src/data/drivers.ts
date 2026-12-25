import { localTime, MINUTE, NOW } from "@/lib/clock";
import type { Driver } from "@/lib/fleet";
import type { DutyEntry } from "@/lib/hours";

type Part = [kind: DutyEntry["kind"], minutes: number | "now"];

/** Today's logbook: parts follow each other from the start of the shift. */
function driver(id: string, name: string, weekHoursBefore: number, start: string, ...parts: Part[]): Driver {
  let at = localTime("2026-12-16", start);
  const log = parts.map(([kind, minutes]) => {
    const from = at;
    at = minutes === "now" ? NOW : from + minutes * MINUTE;
    return { kind, from, to: at };
  });
  return { id, name, log, weekBefore: weekHoursBefore * 60 };
}

export const drivers: Driver[] = [
  // Empty and away from home
  driver("ray", "Ray Kowalczyk", 38, "07:15", ["drive", 165], ["work", 75], ["off", "now"]),
  driver("denise", "Denise Walton", 41, "06:30", ["drive", 230], ["work", 100], ["off", "now"]),
  driver("marcus", "Marcus Hill", 33, "07:45", ["drive", 120], ["work", 80], ["off", "now"]),
  // On the way back
  driver("carla", "Carla Reyes", 44, "06:00", ["drive", 200], ["work", 60], ["off", 30], ["drive", "now"]),
  driver("luis", "Luis Ortega", 40, "05:45", ["work", 30], ["drive", 185], ["work", 70], ["drive", "now"]),
  driver("janet", "Janet Cole", 36, "08:00", ["drive", 150], ["work", 60], ["drive", "now"]),
  driver("aaron", "Aaron Pike", 47, "06:45", ["work", 45], ["drive", 180], ["off", 40], ["drive", "now"]),
  driver("sheila", "Sheila Grant", 39, "07:00", ["drive", 140], ["work", 90], ["drive", "now"]),
  driver("victor", "Victor Nunn", 45, "03:15", ["drive", 270], ["off", 35], ["drive", "now"]),
  // Working from the yard
  driver("owen", "Owen Strand", 28, "10:30", ["work", 45], ["drive", 80], ["work", "now"]),
  driver("gail", "Gail Norwood", 31, "09:00", ["drive", 110], ["work", 50], ["drive", 100], ["work", "now"]),
  driver("pete", "Pete Lindqvist", 25, "12:00", ["work", "now"]),
];
