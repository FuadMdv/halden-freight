import { Mail } from "lucide-react";
import type { CSSProperties } from "react";
import { HOUR, NOW, shortDate, type Instant } from "@/lib/clock";
import { plural } from "@/lib/haul";
import type { InvoiceRow } from "@/server/haulViews";

const isSameDay = (a: Instant, b: Instant) => shortDate(a) === shortDate(b);
/** Two labels closer than this, as a share of the line, would touch. */
const LABEL = 0.18;

/** The 30 days a customer has, drawn day by day. What runs past them is red. */
export function DueLine({ invoice: { sentAt, dueAt, paidAt, remindedAt, daysLate } }: { invoice: InvoiceRow }) {
  const end = paidAt ?? NOW;
  const span = Math.max(end, dueAt) - sentAt;
  const at = (instant: Instant) => (instant - sentAt) / span;
  const left = (share: number) => `${(share * 100).toFixed(2)}%`;
  const lateDays = paidAt ? Math.floor((paidAt - dueAt) / (24 * HOUR)) : daysLate;
  const late = `${plural(lateDays, "day")} late`;
  const isLateShort = 1 - at(dueAt) < LABEL;
  const wasRemindedToday = remindedAt !== null && isSameDay(remindedAt, end);
  const reminder = remindedAt !== null && !wasRemindedToday ? at(remindedAt) : null;
  const isEndClear = at(end) > LABEL && Math.abs(at(end) - at(dueAt)) > LABEL;
  const nearest = reminder === null ? 1 : Math.min(...[0, at(dueAt), at(end)].map((label) => Math.abs(label - reminder)));

  return (
    <section className="due-line" aria-label="Days since the invoice was sent">
      <div className="due-track" style={{ "--due": left(at(dueAt)), "--now": left(at(end)) } as CSSProperties}>
        <span className="due-used" data-paid={paidAt ? true : undefined}>{lateDays > 0 ? isLateShort && late : paidAt && `Paid ${shortDate(paidAt)}`}</span>
        {lateDays > 0 && <span className="due-late">{!isLateShort && late}</span>}
        {!paidAt && dueAt - end > LABEL * span && <span className="due-left">{plural(Math.ceil((dueAt - end) / (24 * HOUR)), "day")} left</span>}
        {reminder !== null && <i style={{ left: left(reminder) }}><Mail /></i>}
      </div>
      <ol>
        <li style={{ left: 0 }}><b>Sent</b><time>{shortDate(sentAt)}</time></li>
        <li style={{ left: left(at(dueAt)) }} data-end={at(dueAt) > 1 - LABEL || undefined}><b>Due</b><time>{shortDate(dueAt)}</time></li>
        {/* On a phone the envelope alone has to do when the labels next to it are close. */}
        {reminder !== null && nearest > 0.08 && <li style={{ left: left(reminder) }} data-tight={nearest < 0.22 || undefined}><b>Reminded</b><time>{shortDate(remindedAt!)}</time></li>}
        {isEndClear && (!paidAt || lateDays > 0) && <li style={{ left: left(at(end)) }} data-end={at(end) > 1 - LABEL || undefined}><b>{paidAt ? "Paid" : wasRemindedToday ? "Reminded today" : "Today"}</b><time>{shortDate(end)}</time></li>}
      </ol>
    </section>
  );
}
