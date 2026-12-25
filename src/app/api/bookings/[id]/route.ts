import { OFFICE, RequestError, route } from "@/server/http";
import { getStore } from "@/server/store";

export const DELETE = route<{ id: string }>(OFFICE, async ({ params }) => {
  const isRemoved = await getStore().removeBooking(params.id);
  if (!isRemoved) throw new RequestError(404, "This booking no longer exists.");
  return { removed: params.id };
});
