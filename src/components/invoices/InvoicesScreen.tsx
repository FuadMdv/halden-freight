"use client";

import Link from "next/link";
import { useState, type CSSProperties } from "react";
import { shortDate } from "@/lib/clock";
import { plural, type Debt } from "@/lib/haul";
import { dollars } from "@/lib/money";
import { placeName } from "@/lib/places";
import type { InvoiceRow, InvoicesView } from "@/server/haulViews";
import { PageHead } from "../ui";

/** Who owes us, and who is late? */
export function InvoicesScreen({ view: { open, paid, debts, owed, late } }: { view: InvoicesView }) {
  const [isPaidOpen, setPaidOpen] = useState(false);
  const [customer, setCustomer] = useState<string | null>(null);
  const rows = (isPaidOpen ? paid : open).filter((i) => !customer || i.customer === customer);

  return (
    <>
      <PageHead title={late ? `${dollars(late)} is late` : "Nobody is late"} note={`${dollars(owed)} is owed to us in total. Customers have 30 days to pay.`}>
        <div className="tabs">
          <button aria-pressed={!isPaidOpen} onClick={() => setPaidOpen(false)}>Unpaid {open.length}</button>
          <button aria-pressed={isPaidOpen} onClick={() => setPaidOpen(true)}>Paid {paid.length}</button>
        </div>
      </PageHead>
      <div className="invoices">
        <section>
          <div className="invoices-title">
            <h2>{customer ?? "All customers"}</h2>
            {customer && <button className="text-button" onClick={() => setCustomer(null)}>Show all</button>}
          </div>
          {rows.length ? (
            <table className="table invoices-table">
              <thead><tr><th>Invoice</th><th>Load</th><th>{isPaidOpen ? "Paid" : "Due"}</th><th className="num">Total</th></tr></thead>
              <tbody>{rows.map((invoice) => <Row key={invoice.number} invoice={invoice} />)}</tbody>
            </table>
          ) : <p className="quiet">Nothing here.</p>}
        </section>
        <Debts debts={debts} chosen={customer} onChoose={(name) => setCustomer(name === customer ? null : name)} />
      </div>
    </>
  );
}

function Row({ invoice: { number, customer, from, to, total, dueAt, paidAt, daysLate, remindedAt } }: { invoice: InvoiceRow }) {
  return (
    <tr className="loads-row">
      <td><Link href={`/invoices/${number}`}>{number}</Link><small>{customer}</small></td>
      <td data-label="Load">{placeName(from)} to {placeName(to)}</td>
      <td data-label={paidAt ? "Paid" : "Due"}>
        {shortDate(paidAt ?? dueAt)}
        {daysLate > 0 && <small className="bad">{plural(daysLate, "day")} late{remindedAt && ", reminded"}</small>}
      </td>
      <td className="num">{dollars(total)}</td>
    </tr>
  );
}

/** One bar for each customer. The red part should have been paid by now. */
function Debts({ debts, chosen, onChoose }: { debts: Debt[]; chosen: string | null; onChoose: (customer: string) => void }) {
  const most = Math.max(...debts.map((d) => d.owed));
  const width = (amount: number) => ({ "--size": `${(amount / most) * 100}%` }) as CSSProperties;
  return (
    <section className="debts">
      <h2>Who owes us</h2>
      <p className="debts-legend"><span data-kind="late">Late</span><span data-kind="open">Not due yet</span></p>
      {debts.map(({ customer, owed, late }) => (
        <button key={customer} aria-pressed={customer === chosen} onClick={() => onChoose(customer)}>
          <span>{customer}</span><b>{dollars(owed)}</b>
          <span className="debts-bar">{late > 0 && <i data-kind="late" style={width(late)} />}{owed > late && <i data-kind="open" style={width(owed - late)} />}</span>
        </button>
      ))}
      {!debts.length && <p className="quiet">Everything is paid.</p>}
    </section>
  );
}
