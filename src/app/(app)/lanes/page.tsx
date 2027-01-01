import type { Metadata } from "next";
import { LanesScreen } from "@/components/lanes/LanesScreen";
import { PageHead } from "@/components/ui";
import { requireOffice } from "@/server/viewer";
import { lanesView } from "@/server/views";

export const metadata: Metadata = { title: "Lanes" };

export default async function LanesPage() {
  await requireOffice();
  const months = await lanesView();
  if (!months.length) return <PageHead title="No finished trips yet" note="Each lane shows up here with what it earned." />;
  return <LanesScreen months={months} />;
}
