import type { Metadata } from "next";
import { TripsScreen } from "@/components/hauls/TripsScreen";
import { PageHead } from "@/components/ui";
import { tripsView } from "@/server/haulViews";
import { requireOffice } from "@/server/viewer";

export const metadata: Metadata = { title: "Trips" };

export default async function TripsPage() {
  await requireOffice();
  const trips = await tripsView();
  if (!trips.length) return <PageHead title="No trips yet" note="Each load shows up here, from the road to the paid invoice." />;
  return <TripsScreen trips={trips} />;
}
