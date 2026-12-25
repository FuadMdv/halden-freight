import { expect, it } from "vitest";
import { duration, fullDate, HOUR, localTime, NOW, when } from "@/lib/clock";
import { dollars, signed } from "@/lib/money";

it("is Wednesday afternoon in Columbus", () => {
  expect(fullDate(NOW)).toBe("Wednesday, December 16");
  expect(when(NOW)).toBe("2:00 PM");
  expect(when(NOW + 20 * HOUR)).toBe("Thu 10:00 AM");
});

it("reads Central time as one hour later in Columbus, in winter and in summer", () => {
  expect(when(localTime("2026-12-16", "15:00", "CT"))).toBe("4:00 PM");
  expect(localTime("2026-07-01", "12:00")).toBe(Date.parse("2026-07-01T16:00:00Z"));
});

it("writes money and time the way people read them", () => {
  expect([dollars(-1214), signed(891), signed(0), duration(435), duration(50)]).toEqual(["−$1,214", "+$891", "$0", "7 h 15 min", "50 min"]);
});
