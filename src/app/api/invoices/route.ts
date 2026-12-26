import { invoiceRequest } from "@/lib/requests";
import { invoicesView } from "@/server/haulViews";
import { createInvoice } from "@/server/hauls";
import { OFFICE, readBody, route } from "@/server/http";

export const GET = route(OFFICE, invoicesView);

export const POST = route(OFFICE, async ({ request, person }) => {
  const body = await readBody(request, invoiceRequest);
  return createInvoice(person, body.haulId, body);
});
