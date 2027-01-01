"use client";

import { ArrowLeft, Banknote, Building2, CalendarDays, Check, Copy, Hourglass, Mail, MailCheck, Route, Undo2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { now, shortDate } from "@/lib/clock";
import { plural, reminderText } from "@/lib/haul";
import { dollars } from "@/lib/money";
import { placeName, placeWithState } from "@/lib/places";
import type { InvoiceChange } from "@/lib/requests";
import type { InvoiceRow, InvoiceView } from "@/server/haulViews";
import { LaneMap } from "../lanes/LaneMap";
import { Facts, PageHead, Tile } from "../ui";
import { useSend } from "../useSend";
import { DueLine } from "./DueLine";
import { InvoiceLines } from "./InvoiceLines";

/** One invoice: the load it is for, and next to it how long we wait for the money and what to write. */
export function InvoiceScreen({ invoice, debt, legs, stops, isManager }: InvoiceView & { isManager: boolean }) {
  const router = useRouter();
  const { send, error, isSending } = useSend();
  const { number, customer, from, to, haulId, deliveredAt, paidAt, daysLate } = invoice;

  async function save(change: InvoiceChange["change"]) {
    if (await send(`/api/invoices/${number}`, "PATCH", { change })) router.refresh();
  }

  return (
    <>
      <PageHead title={stateOf(invoice)} note={`Invoice ${number}, sent ${shortDate(invoice.sentAt)}`} figures={[
        { icon: <Hourglass />, name: "Due", value: shortDate(invoice.dueAt) },
        { icon: <Banknote />, name: "To pay", value: dollars(invoice.total) },
      ]}>
        <Link className="btn" href="/invoices"><ArrowLeft /> All invoices</Link>
        {isManager && (paidAt
          ? <button className="btn" onClick={() => save("unpaid")} disabled={isSending}><Undo2 /> Not paid after all</button>
          : <button className="btn btn-primary" onClick={() => save("paid")} disabled={isSending}><Check /> Mark as paid</button>)}
      </PageHead>
      {error && <p className="bad" role="alert">{error}</p>}
      <div className="invoice">
        <Tile icon={<Route />} title={`${placeWithState(from)} to ${placeWithState(to)}`} className="invoice-sheet" isFlush side={haulId ? <Link href={`/trips/${haulId}`}>Open the trip</Link> : `Delivered ${shortDate(deliveredAt)}`}>
          <div className="stage"><LaneMap legs={legs} stops={stops} /></div>
          <InvoiceLines {...invoice} />
        </Tile>
        <div className="stack">
          <Tile icon={<CalendarDays />} title={paidAt ? "How long it took" : "The 30 days to pay"}><DueLine invoice={invoice} /></Tile>
          {daysLate > 0 ? <Reminder invoice={invoice} onSent={() => save("reminded")} isSending={isSending} /> : <CustomerDebt customer={customer} debt={debt} />}
        </div>
      </div>
    </>
  );
}

function stateOf({ customer, paidAt, daysLate, dueAt }: InvoiceRow) {
  if (paidAt) return `${customer} paid on ${shortDate(paidAt)}`;
  return daysLate > 0 ? `${customer} is ${plural(daysLate, "day")} late` : `${customer} has until ${shortDate(dueAt)}`;
}

function CustomerDebt({ customer, debt }: { customer: string; debt: InvoiceView["debt"] }) {
  return (
    <Tile icon={<Building2 />} title={`${customer} today`}>
      <Facts rows={[["Owes us", dollars(debt?.owed ?? 0)], ["Late", debt?.late ? <span key="late" className="bad">{dollars(debt.late)}</span> : "Nothing"]]} />
    </Tile>
  );
}

type ReminderProps = { invoice: InvoiceRow; onSent: () => void; isSending: boolean };

/** The app writes the letter. A person sends it from their own mail and then says so here. */
function Reminder({ invoice, onSent, isSending }: ReminderProps) {
  const [isCopied, setCopied] = useState(false);
  const text = reminderText(invoice, `${placeName(invoice.from)} to ${placeName(invoice.to)}`, now());
  const isSentToday = invoice.remindedAt !== null && shortDate(invoice.remindedAt) === shortDate(now());

  async function copy() {
    await navigator.clipboard.writeText(text);
    setCopied(true);
  }

  return (
    <Tile icon={<Mail />} title={isSentToday ? "Reminder sent today" : invoice.remindedAt ? "Second reminder" : "First reminder"}>
      <p className="reminder">{text}</p>
      <div className="actions">
        <button className="btn" onClick={copy}><Copy /> {isCopied ? "Copied" : "Copy the letter"}</button>
        <button className="btn" onClick={onSent} disabled={isSending || isSentToday}><MailCheck /> I sent it</button>
      </div>
    </Tile>
  );
}
