import { OFFICE, RequestError, route } from "@/server/http";
import { getStore } from "@/server/store";

/** Takes an email off the list: its load was typed in, or it is not for us. */
export const DELETE = route<{ id: string }>(OFFICE, async ({ params }) => {
  if (!(await getStore().closeMail(decodeURIComponent(params.id)))) throw new RequestError(404, "Somebody has already dealt with this email.");
  return { ok: true };
});
