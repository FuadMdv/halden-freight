import { invoiceTotal, type Invoice } from "@/lib/haul";
import { dollars } from "@/lib/money";
import { Facts } from "../ui";

/** What the customer pays for. A bill for the load alone needs no lines, only the total. */
export function InvoiceLines({ pays, waiting, takenOff }: Pick<Invoice, "pays" | "waiting" | "takenOff">) {
  const lines: [string, string][] = [["The load", dollars(pays)]];
  if (waiting) lines.push(["Waiting at the dock", dollars(waiting)]);
  if (takenOff) lines.push(["Taken off for damage", dollars(-takenOff)]);
  return (
    <div className="invoice-lines">
      {lines.length > 1 && <Facts rows={lines} />}
      <p><span>Total</span><b>{dollars(invoiceTotal({ pays, waiting, takenOff }))}</b></p>
    </div>
  );
}
