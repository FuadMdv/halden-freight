import type { Metadata } from "next";
import { DriversScreen } from "@/components/drivers/DriversScreen";
import { PageHead } from "@/components/ui";
import { requireOffice } from "@/server/viewer";
import { driversView } from "@/server/views";

export const metadata: Metadata = { title: "Drivers" };

export default async function DriversPage() {
  await requireOffice();
  const drivers = await driversView();
  if (!drivers.length) return <PageHead title="No driver has a truck today" note="Drivers show up here with the hours they may still drive." />;
  return <DriversScreen drivers={drivers} />;
}
