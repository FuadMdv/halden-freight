"use client";

import Link from "next/link";
import { useState } from "react";
import { mondayOf, NOW, shortDate, type Instant } from "@/lib/clock";
import { plural, type Debt } from "@/lib/haul";
import { dollars } from "@/lib/money";
import { placeName } from "@/lib/places";
import type { InvoiceRow, InvoicesView } from "@/server/haulViews";
import { PageHead } from "../ui";

/** Who owes us, and who is late? */
export function InvoicesScreen({ view: { open, paid, debts, owed, late } }: { view: InvoicesView }) {
  const [isPaidOpen, setPaidOpen] = useState(false);
  const [customer, setCustomer] = useState<string | null>(null);
  const ofCustomer = (rows: InvoiceRow[]) => rows.filter((i) => !customer || i.customer === customer);

  return (
    <>
      <PageHead title={late ? `${dollars(late)} is late` : "Nobody is late"} note={`${dollars(owed)} is owed to us in total. Customers have 30 days to pay.`}>
        <div className="tabs">
          <button aria-pressed={!isPaidOpen} onClick={() => setPaidOpen(false)}>Unpaid {open.length}</button>
          <button aria-pressed={isPaidOpen} onClick={() => { setPaidOpen(true); setCustomer(null); }}>Paid {paid.length}</button>
        </div>
      </PageHead>
      {isPaidOpen ? (
        <Piles piles={pilesOf(ofCustomer(paid), (i) => i.paidAt!, "Paid ")} />
      ) : (
        <>
          <Debts debts={debts} chosen={customer} onChoose={(name) => setCustomer(name === customer ? null : name)} />
          <Piles piles={[{ title: "Late", rows: ofCustomer(open).filter(isLate) }, ...pilesOf(ofCustomer(open).filter((i) => !isLate(i)), (i) => i.dueAt, "Due ")]} />
        </>
      )}
    </>
  );
}

const isLate = ({ daysLate }: InvoiceRow) => daysLate > 0;

type Pile = { title: string; rows: InvoiceRow[] };

/** One pile for each week, in the order the invoices came. */
function pilesOf(rows: InvoiceRow[], dayOf: (invoice: InvoiceRow) => Instant, word: string): Pile[] {
  const weeks = Map.groupBy(rows, (invoice) => shortDate(mondayOf(dayOf(invoice))));
  return [...weeks].map(([monday, ofWeek]) => {
    const isThisWeek = monday === shortDate(mondayOf(NOW));
    return { title: isThisWeek ? `${word}this week` : `${word}week of ${monday}`, rows: ofWeek };
  });
}

/** Invoices as papers, piled by the week the money comes. */
function Piles({ piles }: { piles: Pile[] }) {
  return (
    <div className="piles">
      {piles.filter(({ rows }) => rows.length > 0).map(({ title, rows }) => (
        <section key={title}>
          <h2 className={title === "Late" ? "bad" : undefined}>{title}<span>{dollars(rows.reduce((sum, i) => sum + i.total, 0))}</span></h2>
          <ul>{rows.map((invoice) => <li key={invoice.number}><Paper invoice={invoice} /></li>)}</ul>
        </section>
      ))}
    </div>
  );
}

function Paper({ invoice: { number, customer, from, to, total, dueAt, paidAt, daysLate, remindedAt } }: { invoice: InvoiceRow }) {
  return (
    <Link className="paper" href={`/invoices/${number}`}>
      <small>{number}</small><small>{shortDate(paidAt ?? dueAt)}</small>
      <b>{customer}</b>
      <span>{placeName(from)} to {placeName(to)}</span>
      <strong>{dollars(total)}</strong>
      {daysLate > 0 && <em className="bad">{plural(daysLate, "day")}{remindedAt && ", reminded"}</em>}
    </Link>
  );
}

/** What each customer owes. A click leaves only their invoices. */
function Debts({ debts, chosen, onChoose }: { debts: Debt[]; chosen: string | null; onChoose: (customer: string) => void }) {
  if (!debts.length) return <p className="quiet">Everything is paid.</p>;
  return (
    <div className="debts" role="group" aria-label="Customers who owe us">
      {debts.map(({ customer, owed, late }) => (
        <button key={customer} aria-pressed={customer === chosen} onClick={() => onChoose(customer)}>
          <span>{customer}</span><b>{dollars(owed)}</b><small className={late ? "bad" : undefined}>{late ? `${dollars(late)} late` : "On time"}</small>
        </button>
      ))}
    </div>
  );
}
