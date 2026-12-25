import { OFFICE, route } from "@/server/http";
import { lanesView } from "@/server/views";

export const GET = route(OFFICE, lanesView);
