import { invoiceChange } from "@/lib/requests";
import { changeInvoice } from "@/server/hauls";
import { OFFICE, readBody, route } from "@/server/http";

export const PATCH = route<{ number: string }>(OFFICE, async ({ request, person, params }) =>
  changeInvoice(person, params.number, await readBody(request, invoiceChange)));
