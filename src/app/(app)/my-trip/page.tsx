import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { MyTripScreen } from "@/components/mytrip/MyTripScreen";
import { getViewer } from "@/server/viewer";
import { myTripView } from "@/server/views";

export const metadata: Metadata = { title: "My trip" };

export default async function MyTripPage() {
  const viewer = await getViewer();
  // Only drivers have a trip of their own.
  if (viewer.role !== "driver") redirect("/");
  return <MyTripScreen trip={await myTripView(viewer)} />;
}
