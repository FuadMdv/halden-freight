import { tripsView } from "@/server/haulViews";
import { OFFICE, route } from "@/server/http";

export const GET = route(OFFICE, tripsView);
