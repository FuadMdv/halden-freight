import { OFFICE, route } from "@/server/http";
import { loadsView } from "@/server/views";

export const GET = route<{ truckId: string }>(OFFICE, ({ params }) => loadsView(params.truckId));
