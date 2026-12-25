import type { Metadata } from "next";
import { CostsScreen } from "@/components/costs/CostsScreen";
import { getStore } from "@/server/store";
import { requireOffice } from "@/server/viewer";
import { openWork } from "@/server/views";

export const metadata: Metadata = { title: "Costs" };

export default async function CostsPage() {
  const viewer = await requireOffice();
  const [costs, work] = await Promise.all([getStore().costs(), openWork()]);
  return <CostsScreen costs={costs} work={work} canChange={viewer.role === "manager"} />;
}
