import { describe, expect, it } from "vitest";
import { HOUR, localTime, MINUTE } from "@/lib/clock";
import { clockFromLog, drivingLeft, TripTimer, type DriverClock } from "@/lib/hours";

const eight = localTime("2026-12-16", "08:00");
const rested: DriverClock = { at: eight, shiftStart: null, driven: 0, sinceBreak: 0, week: 0 };

describe("the driver's clock", () => {
  it("adds up driving and work from the logbook and cuts an open entry at now", () => {
    const log = [
      { kind: "drive", from: eight, to: eight + 3 * HOUR },
      { kind: "work", from: eight + 3 * HOUR, to: eight + 4 * HOUR },
      { kind: "drive", from: eight + 4 * HOUR, to: eight + 9 * HOUR },
    ] as const;
    const clock = clockFromLog([...log], 600, eight + 6 * HOUR);
    expect(clock).toEqual({ at: eight + 6 * HOUR, shiftStart: eight, driven: 300, sinceBreak: 120, week: 960 });
    expect(drivingLeft(clock)).toBe(360);
  });

  it("starts a new shift after ten hours off", () => {
    const log = [
      { kind: "drive", from: eight, to: eight + 2 * HOUR },
      { kind: "off", from: eight + 2 * HOUR, to: eight + 12 * HOUR },
    ] as const;
    expect(clockFromLog([...log], 0, eight + 12 * HOUR).shiftStart).toBeNull();
  });

  it("is limited by the 14-hour window even when little was driven", () => {
    expect(drivingLeft({ ...rested, at: eight + 13 * HOUR, shiftStart: eight, driven: 60 })).toBe(60);
  });

  it("is limited by the 70-hour week", () => {
    expect(drivingLeft({ ...rested, week: 70 * 60 - 45 })).toBe(45);
  });
});

describe("a trip under the limits", () => {
  it("takes a 30-minute break after eight hours of driving", () => {
    const timer = new TripTimer(rested).run({ kind: "drive", minutes: 9 * 60 });
    expect(timer.entries.map((e) => e.kind)).toEqual(["drive", "break", "drive"]);
    expect(timer.at).toBe(eight + 9 * HOUR + 30 * MINUTE);
    expect(timer.nights).toBe(0);
  });

  it("drives exactly 11 hours without a night out, and one minute more costs a night", () => {
    expect(new TripTimer(rested).run({ kind: "drive", minutes: 660 }).nights).toBe(0);
    expect(new TripTimer(rested).run({ kind: "drive", minutes: 661 }).nights).toBe(1);
  });

  it("allows dock work past the window but no driving", () => {
    const timer = new TripTimer({ ...rested, at: eight + 13.5 * HOUR, shiftStart: eight })
      .run({ kind: "work", minutes: 90 })
      .run({ kind: "drive", minutes: 30 });
    expect(timer.entries.map((e) => e.kind)).toEqual(["work", "rest", "drive"]);
  });

  it("counts a long wait at a dock as the night's rest", () => {
    const timer = new TripTimer({ ...rested, shiftStart: eight - 5 * HOUR, driven: 300 }).run({ kind: "wait", until: eight + 11 * HOUR });
    expect(timer.nights).toBe(1);
    expect(timer.run({ kind: "drive", minutes: 660 }).nights).toBe(1);
  });

  it("skips the break when the driver has to rest right after it anyway", () => {
    const timer = new TripTimer({ ...rested, at: eight + 13.75 * HOUR, shiftStart: eight, driven: 480, sinceBreak: 480 }).run({ kind: "drive", minutes: 60 });
    expect(timer.entries.map((e) => e.kind)).toEqual(["rest", "drive"]);
  });
});
