import type { Metadata } from "next";
import { InvoicesScreen } from "@/components/invoices/InvoicesScreen";
import { invoicesView } from "@/server/haulViews";
import { requireOffice } from "@/server/viewer";

export const metadata: Metadata = { title: "Invoices" };

export default async function InvoicesPage() {
  await requireOffice();
  return <InvoicesScreen view={await invoicesView()} />;
}
