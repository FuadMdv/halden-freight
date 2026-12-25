import { emailRequest } from "@/lib/requests";
import { readBrokerEmail } from "@/server/ai/readBrokerEmail";
import { OFFICE, readBody, route } from "@/server/http";

/** Reads only. Nothing is saved until a person sends the checked load to /api/offers. */
export const POST = route(OFFICE, async ({ request }) => {
  const { email } = await readBody(request, emailRequest);
  return readBrokerEmail(email);
});
