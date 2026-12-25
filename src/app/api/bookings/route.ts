import { bookingRequest } from "@/lib/requests";
import { bookLoad } from "@/server/bookings";
import { OFFICE, readBody, route } from "@/server/http";

export const POST = route(OFFICE, async ({ request, person }) => {
  const { truckId, offerId } = await readBody(request, bookingRequest);
  return bookLoad(person, truckId, offerId);
});
