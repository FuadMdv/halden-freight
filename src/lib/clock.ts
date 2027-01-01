import { hasRealClock } from "@/company/clock";

/** Instants are epoch milliseconds, so they travel through JSON unchanged. */
export type Instant = number;

export const MINUTE = 60_000;
export const HOUR = 60 * MINUTE;

export type Zone = "ET" | "CT";
const ZONE_NAMES: Record<Zone, string> = { ET: "America/New_York", CT: "America/Chicago" };
const YARD_ZONE = ZONE_NAMES.ET;

/** How far a zone is from UTC at an instant, in milliseconds. */
function offsetAt(instant: Instant, zone: Zone) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: ZONE_NAMES[zone], hourCycle: "h23",
    year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric",
  }).formatToParts(instant);
  const read = (type: string) => Number(parts.find((p) => p.type === type)!.value);
  return Date.UTC(read("year"), read("month") - 1, read("day"), read("hour"), read("minute")) - instant;
}

/** Local wall time ("2026-12-16", "14:30") to an instant. */
export function localTime(date: string, time: string, zone: Zone = "ET"): Instant {
  const wall = Date.parse(`${date}T${time}:00Z`);
  // The offset is read twice because the first guess can fall on the other side of a clock change.
  const guess = wall - offsetAt(wall, zone);
  return wall - offsetAt(guess, zone);
}

/** The demo stands still at this moment, so every figure can be checked again later. */
export const NOW: Instant = localTime("2026-12-16", "14:00");

/** Whole minutes, so the server and the browser draw the same page. */
export const now = (): Instant => (hasRealClock() ? Math.floor(Date.now() / MINUTE) * MINUTE : NOW);

const show = (options: Intl.DateTimeFormatOptions) => {
  const format = new Intl.DateTimeFormat("en-US", { timeZone: YARD_ZONE, ...options });
  return (instant: Instant) => format.format(instant).replace("\u202f", " ");
};

export const timeOfDay = show({ hour: "numeric", minute: "2-digit" });
export const hourOfDay = show({ hour: "numeric" });
export const weekday = show({ weekday: "short" });
export const fullDate = show({ weekday: "long", month: "long", day: "numeric" });
export const monthOf = show({ month: "long" });
export const yearOf = show({ year: "numeric" });
export const shortDate = show({ month: "short", day: "numeric" });

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/** The Monday of the same week, at the same hour. */
export const mondayOf = (instant: Instant): Instant => instant - WEEKDAYS.indexOf(weekday(instant)) * 24 * HOUR;

/** "9:10 PM" today, "Thu 10:52 AM" on any other day. */
export function when(instant: Instant) {
  return shortDate(instant) === shortDate(now()) ? timeOfDay(instant) : `${weekday(instant)} ${timeOfDay(instant)}`;
}

/** 510 minutes as "8 h 30 min". */
export function duration(minutes: number) {
  const whole = Math.max(0, Math.round(minutes));
  const hours = Math.floor(whole / 60);
  const rest = whole % 60;
  if (!hours) return `${rest} min`;
  return rest ? `${hours} h ${rest} min` : `${hours} h`;
}
