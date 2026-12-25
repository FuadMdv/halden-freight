import { OFFICE, route } from "@/server/http";
import { todayView } from "@/server/views";

export const GET = route(OFFICE, todayView);
