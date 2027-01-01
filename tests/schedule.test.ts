import { beforeEach, expect, it } from "vitest";
import { scheduleOf } from "@/lib/schedule";
import { people } from "@/data/people";
import { bookLoad } from "@/server/bookings";
import { resetStore } from "@/server/store";
import { myTripView } from "@/server/views";

const [, dispatcher, ray] = people;
beforeEach(resetStore);

it("tells the driver every step of a booked load, without gaps", async () => {
  await bookLoad(dispatcher, "214", "L-4102");
  const { way } = (await myTripView(ray))!;
  const plan = scheduleOf(way.timeline, way.stops);
  expect(plan.map((step) => step.title)).toEqual(["Load in Nashville", "Drive to Dayton", "Rest", "Drive to Dayton", "Unload in Dayton", "Drive to Columbus", "Home"]);
  plan.slice(1).forEach((step, i) => expect(step.from).toBe(plan[i].to));
});

it("sends the driver straight home when nothing is booked", async () => {
  const { way } = (await myTripView(ray))!;
  expect(scheduleOf(way.timeline, way.stops).map((step) => step.title)).toEqual(["Drive to Columbus", "Home"]);
});
