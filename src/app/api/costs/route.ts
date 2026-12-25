import { costsRequest } from "@/lib/requests";
import { OFFICE, readBody, route } from "@/server/http";
import { getStore } from "@/server/store";

export const GET = route(OFFICE, () => getStore().costs());

/** Only the operations manager sets costs. Every trip is worked out again from them. */
export const PATCH = route(["manager"], async ({ request }) => {
  const { diesel, ...rates } = await readBody(request, costsRequest);
  const store = getStore();
  const current = await store.costs();
  const costs = { diesel, rates: { ...current.rates, ...rates } };
  await store.saveCosts(costs);
  return costs;
});
