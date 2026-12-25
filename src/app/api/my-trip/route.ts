import { route } from "@/server/http";
import { myTripView } from "@/server/views";

export const GET = route(["driver"], ({ person }) => myTripView(person));
