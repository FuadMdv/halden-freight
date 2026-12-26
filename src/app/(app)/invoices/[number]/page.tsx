import type { Metadata } from "next";
import { InvoiceScreen } from "@/components/invoices/InvoiceScreen";
import { invoiceView } from "@/server/haulViews";
import { orNotFound, requireOffice } from "@/server/viewer";

export const metadata: Metadata = { title: "Invoice" };

export default async function InvoicePage({ params }: { params: Promise<{ number: string }> }) {
  const viewer = await requireOffice();
  return <InvoiceScreen {...await orNotFound(invoiceView((await params).number))} isManager={viewer.role === "manager"} />;
}
