import type { Metadata } from "next";
import { LoadsScreen } from "@/components/loads/LoadsScreen";
import { PageHead } from "@/components/ui";
import { orNotFound, requireOffice } from "@/server/viewer";
import { hasEmptyTruck, loadsView } from "@/server/views";

export const metadata: Metadata = { title: "Return loads" };

export default async function LoadsPage({ searchParams }: { searchParams: Promise<{ truck?: string }> }) {
  await requireOffice();
  const { truck } = await searchParams;
  if (!truck && !(await hasEmptyTruck())) return <PageHead title="No truck needs a load home" note="Return loads show up here when a truck is empty away from the yard." />;
  return <LoadsScreen view={await orNotFound(loadsView(truck))} />;
}
