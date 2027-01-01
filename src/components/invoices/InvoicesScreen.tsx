"use client";

import { Banknote, Files, Hourglass } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { mondayOf, now, shortDate, type Instant } from "@/lib/clock";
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
      <PageHead title={late ? `${dollars(late)} is late` : "Nobody is late"} note="Customers have 30 days to pay." figures={[
        { icon: <Files />, name: "Unpaid", value: open.length },
        { icon: <Hourglass />, name: "Past the 30 days", value: open.filter(isLate).length },
        { icon: <Banknote />, name: "Owed to us", value: dollars(owed) },
      ]} />
      <div className="invoices-bar">
        <div className="tabs">
          <button aria-pressed={!isPaidOpen} onClick={() => setPaidOpen(false)}>Unpaid</button>
          <button aria-pressed={isPaidOpen} onClick={() => { setPaidOpen(true); setCustomer(null); }}>Paid {paid.length}</button>
        </div>
        {!isPaidOpen && <CustomerPicker debts={debts} chosen={customer} onChoose={setCustomer} />}
      </div>
      {isPaidOpen ? (
        <Piles piles={pilesOf(ofCustomer(paid), (i) => i.paidAt!, "Paid ")} />
      ) : (
        <Piles piles={[{ title: "Late", rows: ofCustomer(open).filter(isLate) }, ...pilesOf(ofCustomer(open).filter((i) => !isLate(i)), (i) => i.dueAt, "Due ")]} />
      )}
    </>
  );
}

const isLate = ({ daysLate }: InvoiceRow) => daysLate > 0;

const TOP_OF_PILE = 3;

type Pile = { title: string; rows: InvoiceRow[] };

/** One pile for each week, in the order the invoices came. */
function pilesOf(rows: InvoiceRow[], dayOf: (invoice: InvoiceRow) => Instant, word: string): Pile[] {
  const weeks = Map.groupBy(rows, (invoice) => shortDate(mondayOf(dayOf(invoice))));
  return [...weeks].map(([monday, ofWeek]) => {
    const isThisWeek = monday === shortDate(mondayOf(now()));
    return { title: isThisWeek ? `${word}this week` : `${word}week of ${monday}`, rows: ofWeek };
  });
}

/** Invoices as papers, piled by the week the money comes. Only the top of each pile lies open. */
function Piles({ piles }: { piles: Pile[] }) {
  const [showsAll, setShowsAll] = useState(false);
  const hidden = piles.reduce((sum, { rows }) => sum + Math.max(0, rows.length - TOP_OF_PILE), 0);
  return (
    <>
      <div className="piles">
        {piles.filter(({ rows }) => rows.length > 0).map(({ title, rows }) => (
          <section key={title} className="pile">
            <header><h2>{title}</h2><strong className={title === "Late" ? "bad" : undefined}>{dollars(rows.reduce((sum, i) => sum + i.total, 0))}</strong></header>
            <ul>{(showsAll ? rows : rows.slice(0, TOP_OF_PILE)).map((invoice) => <li key={invoice.number}><Paper invoice={invoice} /></li>)}</ul>
          </section>
        ))}
      </div>
      {hidden > 0 && !showsAll && <button className="btn piles-more" onClick={() => setShowsAll(true)}>Show {hidden} more</button>}
    </>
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

/** What each customer owes. The choice leaves only their invoices. */
function CustomerPicker({ debts, chosen, onChoose }: { debts: Debt[]; chosen: string | null; onChoose: (customer: string | null) => void }) {
  if (!debts.length) return <p className="quiet">Everything is paid.</p>;
  return (
    <select className="field debts" aria-label="Customer" value={chosen ?? ""} onChange={(event) => onChoose(event.target.value || null)}>
      <option value="">All customers</option>
      {debts.map(({ customer, owed }) => <option key={customer} value={customer}>{customer}, {dollars(owed)}</option>)}
    </select>
  );
}
