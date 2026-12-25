import { OFFICE, route } from "@/server/http";
import { driversView } from "@/server/views";

export const GET = route(OFFICE, driversView);
