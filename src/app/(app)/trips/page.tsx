import type { Metadata } from "next";
import { TripsScreen } from "@/components/hauls/TripsScreen";
import { tripsView } from "@/server/haulViews";
import { requireOffice } from "@/server/viewer";

export const metadata: Metadata = { title: "Trips" };

export default async function TripsPage() {
  await requireOffice();
  return <TripsScreen trips={await tripsView()} />;
}
