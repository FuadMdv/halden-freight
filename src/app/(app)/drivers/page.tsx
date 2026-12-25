import type { Metadata } from "next";
import { DriversScreen } from "@/components/drivers/DriversScreen";
import { requireOffice } from "@/server/viewer";
import { driversView } from "@/server/views";

export const metadata: Metadata = { title: "Drivers" };

export default async function DriversPage() {
  await requireOffice();
  return <DriversScreen drivers={await driversView()} />;
}
