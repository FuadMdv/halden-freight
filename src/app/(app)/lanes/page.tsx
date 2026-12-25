import type { Metadata } from "next";
import { LanesScreen } from "@/components/lanes/LanesScreen";
import { requireOffice } from "@/server/viewer";
import { lanesView } from "@/server/views";

export const metadata: Metadata = { title: "Lanes" };

export default async function LanesPage() {
  await requireOffice();
  return <LanesScreen months={await lanesView()} />;
}
