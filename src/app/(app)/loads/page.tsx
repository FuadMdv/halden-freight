import type { Metadata } from "next";
import { LoadsScreen } from "@/components/loads/LoadsScreen";
import { orNotFound, requireOffice } from "@/server/viewer";
import { loadsView } from "@/server/views";

export const metadata: Metadata = { title: "Return loads" };

export default async function LoadsPage({ searchParams }: { searchParams: Promise<{ truck?: string }> }) {
  await requireOffice();
  const { truck } = await searchParams;
  return <LoadsScreen view={await orNotFound(loadsView(truck))} />;
}
