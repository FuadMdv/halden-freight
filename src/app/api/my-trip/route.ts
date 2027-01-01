import { RequestError, route } from "@/server/http";
import { myTripView } from "@/server/views";

export const GET = route(["driver"], async ({ person }) => {
  const trip = await myTripView(person);
  if (!trip) throw new RequestError(404, "You have no truck today.");
  return trip;
});
