import { paperRequest } from "@/lib/requests";
import { addPaper } from "@/server/hauls";
import { OFFICE, readBody, route } from "@/server/http";

export const POST = route<{ id: string }>([...OFFICE, "driver"], async ({ request, person, params }) => {
  const { id, paper } = await addPaper(person, params.id, await readBody(request, paperRequest));
  // The price of the trip is not sent back, because a driver may be asking.
  return { id, paper };
});
