"use client";

import { ArrowRight, Check, List, Mail, Truck, Undo2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { timeOfDay, when } from "@/lib/clock";
import { dollars, signed } from "@/lib/money";
import { placeName } from "@/lib/places";
import { legsAhead, stopsAhead } from "@/lib/roadLine";
import type { BoardRow } from "@/server/views";
import { TripSteps } from "../TripSteps";
import { MailText } from "../MailText";
import { useBooking } from "../useBooking";

type TripCardProps = { row: BoardRow; nextTruck: string | null; onChoose: (truckId: string) => void };

/** The chosen truck: the load we suggest, what it adds, and one button. */
export function TripCard({ row, nextTruck, onChoose }: TripCardProps) {
  const [isMailOpen, setMailOpen] = useState(false);
  const plan = row.state === "booked" ? row.plan : row.state === "waiting" ? row.best : null;
  const mail = row.state === "inbound" ? null : row.mail;

  return (
    <aside className="trip-card" aria-label={`Truck ${row.truckId}`}>
      <CardFrom row={row} />
      {plan && (
        <div className="gain">
          <b>{signed(plan.gain)}</b>
          compared with driving home empty
        </div>
      )}
      {mail && (
        <div className="card-tabs">
          <button aria-pressed={!isMailOpen} onClick={() => setMailOpen(false)}>Trip</button>
          <button aria-pressed={isMailOpen} onClick={() => setMailOpen(true)}>Email</button>
        </div>
      )}
      {mail && isMailOpen ? <MailText text={mail.text} quotes={mail.quotes} isSample /> : <><p className="why">{reason(row)}</p><WayHome row={row} /></>}
      <Decision row={row} nextTruck={nextTruck} onChoose={onChoose} />
    </aside>
  );
}

/** Who offers the load, and how it reached us. */
function CardFrom({ row }: { row: BoardRow }) {
  if (row.state === "inbound") {
    return <div className="card-from"><i><Truck /></i><div><b>{row.carrying ?? "Nothing on board"}</b><small>Truck {row.truckId}, {row.driver}</small></div></div>;
  }
  const plan = row.state === "booked" ? row.plan : row.best;
  if (!plan) return <div className="card-from"><i><Truck /></i><div><b>No load worth taking</b><small>Truck {row.truckId}</small></div></div>;
  return (
    <div className="card-from">
      <i>{row.mail ? <Mail /> : <List />}</i>
      <div>
        <b>{plan.offer.broker}</b>
        <small>{row.mail ? `Email from ${timeOfDay(row.mail.receivedAt)}, read by AI` : "From the list of loads"}</small>
      </div>
      <div className="card-pay"><b>{dollars(plan.offer.pays)}</b><small>pays</small></div>
    </div>
  );
}

/** One or two sentences on why this is the load to take. */
function reason(row: BoardRow) {
  const { nextOut, isLate } = row;
  const nextLoad = nextOut && `the ${placeName(nextOut.to)} load, ${when(nextOut.leavesAt)}`;
  const next = nextLoad ? (isLate ? `Too late for ${nextLoad}.` : `Back in time for ${nextLoad}.`) : "";
  if (row.state === "inbound") return next;
  if (row.state === "booked") return `Booked. Call ${row.mail ? `${row.mail.sender} at ` : ""}${row.plan.offer.broker} to confirm.`;
  if (!row.best) return "No load we know of beats driving home empty.";
  const lead = row.lead ? `${dollars(row.lead)} more than the next best load.` : "The only load that works.";
  return `${lead} ${isLate ? `${next} That loss is already taken off.` : next}`;
}

function WayHome({ row }: { row: BoardRow }) {
  const legs = legsAhead(row);
  const startsAtDock = row.state !== "inbound" && legs[0].loaded;
  const start = { title: `${row.state === "inbound" ? "Near" : "In"} ${placeName(row.place)}`, time: "Now" };
  return <TripSteps start={startsAtDock ? undefined : start} legs={legs} stops={stopsAhead(row)} homeAt={row.homeAt} isLate={row.isLate} />;
}

function Decision({ row, nextTruck, onChoose }: TripCardProps) {
  const { book, cancel, error, isSending } = useBooking();
  const goNext = nextTruck && <button onClick={() => onChoose(nextTruck)}>Next, truck {nextTruck} <ArrowRight /></button>;
  return (
    <div className="decide">
      {error && <p className="bad" role="alert">{error}</p>}
      {row.state === "waiting" && row.best && <button onClick={() => book(row.truckId, row.best!.offer.id, row.mail)} disabled={isSending}><Check /> {isSending ? "Booking" : "Book this load"}</button>}
      {row.state === "waiting" && <Link className="second" href={`/loads?truck=${row.truckId}`}>Other loads for this truck</Link>}
      {row.state !== "waiting" && goNext}
      {row.state === "booked" && <button className="second" onClick={() => cancel(row.bookingId)} disabled={isSending}><Undo2 /> Cancel booking</button>}
    </div>
  );
}
