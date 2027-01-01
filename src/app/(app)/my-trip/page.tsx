import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { MyTripScreen } from "@/components/mytrip/MyTripScreen";
import { PageHead } from "@/components/ui";
import { getViewer } from "@/server/viewer";
import { myTripView } from "@/server/views";

export const metadata: Metadata = { title: "My trip" };

export default async function MyTripPage() {
  const viewer = await getViewer();
  // Only drivers have a trip of their own.
  if (viewer.role !== "driver") redirect("/");
  const trip = await myTripView(viewer);
  if (!trip) return <PageHead title="No trip home to plan" note="Your trip shows up here when your truck is empty away from the yard." />;
  return <MyTripScreen trip={trip} />;
}
