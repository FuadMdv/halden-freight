import { offerRequest } from "@/lib/requests";
import { OFFICE, readBody, route } from "@/server/http";
import { addOffer } from "@/server/offers";

export const POST = route(OFFICE, async ({ request }) => addOffer(await readBody(request, offerRequest)));
