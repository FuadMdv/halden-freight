import type { Metadata } from "next";
import { HaulScreen } from "@/components/hauls/HaulScreen";
import { haulView } from "@/server/haulViews";
import { orNotFound, requireOffice } from "@/server/viewer";

export const metadata: Metadata = { title: "Trip" };

export default async function TripPage({ params }: { params: Promise<{ id: string }> }) {
  const viewer = await requireOffice();
  return <HaulScreen view={await orNotFound(haulView((await params).id))} isManager={viewer.role === "manager"} />;
}
