import { MINUTE, type Instant } from "./clock";

/** Federal hours-of-service limits for drivers who carry freight, in minutes. */
export const LIMITS = {
  driving: 11 * 60,
  window: 14 * 60,
  rest: 10 * 60,
  drivingBeforeBreak: 8 * 60,
  break: 30,
  week: 70 * 60,
} as const;

/** `week` is time on duty in the last 8 days, today included. `shiftStart` is null after a full rest. */
export type DriverClock = { at: Instant; shiftStart: Instant | null; driven: number; sinceBreak: number; week: number };

export type DutyEntry = { kind: "drive" | "work" | "off"; from: Instant; to: Instant };

/** Reads the clock out of today's logbook. An open entry is cut at `now`. */
export function clockFromLog(log: DutyEntry[], weekBefore: number, now: Instant): DriverClock {
  const clock: DriverClock = { at: now, shiftStart: null, driven: 0, sinceBreak: 0, week: weekBefore };
  for (const entry of log) {
    const minutes = (Math.min(entry.to, now) - entry.from) / MINUTE;
    if (entry.kind === "off" && minutes >= LIMITS.rest) {
      Object.assign(clock, { shiftStart: null, driven: 0, sinceBreak: 0 });
      continue;
    }
    if (entry.kind !== "off") {
      clock.shiftStart ??= entry.from;
      clock.week += minutes;
    }
    if (entry.kind === "drive") {
      clock.driven += minutes;
      clock.sinceBreak += minutes;
    } else if (minutes >= LIMITS.break) {
      clock.sinceBreak = 0;
    }
  }
  return clock;
}

const windowLeft = (clock: DriverClock) =>
  clock.shiftStart === null ? LIMITS.window : LIMITS.window - (clock.at - clock.shiftStart) / MINUTE;

/** Minutes the driver may still drive before a 10-hour rest. */
export const drivingLeft = (clock: DriverClock) =>
  Math.max(0, Math.min(LIMITS.driving - clock.driven, windowLeft(clock), LIMITS.week - clock.week));

export type Step =
  | { kind: "drive"; minutes: number }
  | { kind: "work"; minutes: number }
  | { kind: "wait"; until: Instant }
  | { kind: "rest" };

export type TimedEntry = { kind: "drive" | "work" | "wait" | "break" | "rest"; from: Instant; to: Instant };

/**
 * Plays a trip forward under the limits. The driver drives as far as the law allows, then rests 10 hours.
 * Time at a dock may go past the 14-hour window; driving may not.
 */
export class TripTimer {
  readonly entries: TimedEntry[] = [];
  nights = 0;
  private clock: DriverClock;

  constructor(start: DriverClock) {
    this.clock = { ...start };
  }

  get at() {
    return this.clock.at;
  }

  /** True once the trip needs more on-duty time than the 70-hour week has left. */
  get overWeek() {
    return this.clock.week > LIMITS.week;
  }

  run(step: Step) {
    if (step.kind === "drive") this.drive(step.minutes);
    else if (step.kind === "work") this.work(step.minutes);
    else if (step.kind === "wait") this.wait((step.until - this.clock.at) / MINUTE);
    else this.rest(LIMITS.rest);
    return this;
  }

  private pass(kind: TimedEntry["kind"], minutes: number) {
    const from = this.clock.at;
    this.clock.at += minutes * MINUTE;
    this.entries.push({ kind, from, to: this.clock.at });
  }

  private drive(minutes: number) {
    const { clock } = this;
    let left = minutes;
    while (left > 0) {
      const legal = Math.min(LIMITS.driving - clock.driven, windowLeft(clock));
      const untilBreak = LIMITS.drivingBeforeBreak - clock.sinceBreak;
      // A 30-minute break is pointless when almost nothing may be driven after it.
      if (legal <= 0 || (untilBreak <= 0 && legal <= LIMITS.break)) {
        this.rest(LIMITS.rest);
        continue;
      }
      if (untilBreak <= 0) {
        this.pass("break", LIMITS.break);
        clock.sinceBreak = 0;
        continue;
      }
      const stretch = Math.min(left, legal, untilBreak);
      clock.shiftStart ??= clock.at;
      this.pass("drive", stretch);
      clock.driven += stretch;
      clock.sinceBreak += stretch;
      clock.week += stretch;
      left -= stretch;
    }
  }

  private work(minutes: number) {
    if (minutes <= 0) return;
    this.clock.shiftStart ??= this.clock.at;
    this.pass("work", minutes);
    this.clock.week += minutes;
    if (minutes >= LIMITS.break) this.clock.sinceBreak = 0;
  }

  private wait(minutes: number) {
    if (minutes <= 0) return;
    if (minutes >= LIMITS.rest) {
      this.rest(minutes);
      return;
    }
    this.pass("wait", minutes);
    if (minutes >= LIMITS.break) this.clock.sinceBreak = 0;
  }

  private rest(minutes: number) {
    this.pass("rest", minutes);
    this.nights += 1;
    Object.assign(this.clock, { shiftStart: null, driven: 0, sinceBreak: 0 });
  }
}
