import { Mail } from "lucide-react";
import type { CSSProperties } from "react";
import { now, shortDate, type Instant } from "@/lib/clock";
import type { InvoiceRow } from "@/server/haulViews";

/** Two labels closer than this, as a share of the line, would touch. */
const LABEL = 0.18;

/** The days since the invoice was sent. What runs past the 30 a customer has is red. */
export function DueLine({ invoice: { sentAt, dueAt, paidAt, remindedAt } }: { invoice: InvoiceRow }) {
  const end = paidAt ?? now();
  const span = Math.max(end, dueAt) - sentAt;
  const at = (instant: Instant) => (instant - sentAt) / span;
  const left = (share: number) => `${(share * 100).toFixed(2)}%`;
  const wasRemindedAtEnd = remindedAt !== null && shortDate(remindedAt) === shortDate(end);
  const reminder = remindedAt === null ? null : at(Math.min(remindedAt, end));
  const isEndClear = at(end) > LABEL && Math.abs(at(end) - at(dueAt)) > LABEL;
  const nearest = reminder === null ? 1 : Math.min(...[0, at(dueAt), at(end)].map((label) => Math.abs(label - reminder)));

  return (
    <div className="due-line" role="group" aria-label="Days since the invoice was sent">
      <div className="due-track" style={{ "--due": left(at(dueAt)), "--now": left(at(end)) } as CSSProperties}>
        <span className="due-used" data-paid={paidAt ? true : undefined} />
        {end > dueAt && <span className="due-late" />}
        {reminder !== null && <i style={{ left: left(reminder) }} data-end={wasRemindedAtEnd || undefined}><Mail /></i>}
      </div>
      <ol>
        <li style={{ left: 0 }}><b>Sent</b><time>{shortDate(sentAt)}</time></li>
        <li style={{ left: left(at(dueAt)) }} data-end={at(dueAt) > 1 - LABEL || undefined}><b>Due</b><time>{shortDate(dueAt)}</time></li>
        {/* On a narrow screen the envelope alone has to do when the labels next to it are close. */}
        {reminder !== null && !wasRemindedAtEnd && nearest > 0.08 && <li style={{ left: left(reminder) }} data-tight={nearest < 0.3 || undefined}><b>Reminded</b><time>{shortDate(remindedAt!)}</time></li>}
        {isEndClear && <li style={{ left: left(at(end)) }} data-end={at(end) > 2 * LABEL || undefined}><b>{paidAt ? "Paid" : "Today"}</b><time>{shortDate(end)}</time></li>}
      </ol>
    </div>
  );
}
