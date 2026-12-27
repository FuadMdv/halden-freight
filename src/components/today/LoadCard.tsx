"use client";

import { ArrowDown, ArrowRight, ArrowUp, Banknote, Check, List, Mail, Package, Truck, Undo2, Warehouse, X } from "lucide-react";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { when } from "@/lib/clock";
import { dollars, signed } from "@/lib/money";
import { placeName } from "@/lib/places";
import type { BoardRow } from "@/server/views";
import { MailText } from "../MailText";
import { useBooking } from "../useBooking";

type LoadCardProps = { row: BoardRow; nextTruck: string | null; onChoose: (truckId: string) => void };

/** The load we suggest for the chosen truck: what it adds, four facts and one button. It lies over the map. */
export function LoadCard({ row, nextTruck, onChoose }: LoadCardProps) {
  const [isMailOpen, setMailOpen] = useState(false);
  const plan = planOf(row);
  const mail = row.state === "inbound" ? null : row.mail;

  return (
    <aside className="load-card" aria-label={`Truck ${row.truckId}`}>
      <header>
        <i>{plan ? <Package /> : <Truck />}</i>
        <b>{plan ? plan.offer.broker : row.state === "inbound" ? (row.carrying ?? "Nothing on board") : "No load worth taking"}</b>
        {mail && <button onClick={() => setMailOpen(!isMailOpen)} aria-pressed={isMailOpen} aria-label={isMailOpen ? "Close the email" : "Read the email"} title={isMailOpen ? "Close the email" : "Read the email"}>{isMailOpen ? <X /> : <Mail />}</button>}
      </header>
      {mail && isMailOpen ? <div className="load-card-mail"><MailText text={mail.text} quotes={mail.quotes} isSample /></div> : (
        <>
          {plan && <p className="gain"><strong>{signed(plan.gain)}</strong>more than going home empty</p>}
          <dl>{factsOf(row).map(([icon, name, value]) => <div key={name}>{icon}<dt>{name}</dt><dd>{value}</dd></div>)}</dl>
        </>
      )}
      <Decision row={row} nextTruck={nextTruck} onChoose={onChoose} />
    </aside>
  );
}

const planOf = (row: BoardRow) => (row.state === "booked" ? row.plan : row.state === "waiting" ? row.best : null);

type Fact = [icon: ReactNode, name: string, value: string];

function factsOf(row: BoardRow): Fact[] {
  const home: Fact = [<Warehouse key="home" />, "Back at the yard", when(row.homeAt)];
  const plan = planOf(row);
  if (!plan) return [[<Truck key="at" />, row.state === "inbound" ? "Near" : "Stands in", placeName(row.place)], home];
  const drop = plan.trip.stops.find((stop) => stop.kind === "drop")!;
  return [
    [<Banknote key="pays" />, "Pays", dollars(plan.offer.pays)],
    [<ArrowUp key="from" />, "Pick up", placeName(plan.offer.from)],
    [<ArrowDown key="to" />, "Deliver", `${placeName(plan.offer.to)}, ${when(drop.arrives)}`],
    home,
  ];
}

function Decision({ row, nextTruck, onChoose }: LoadCardProps) {
  const { book, cancel, error, isSending } = useBooking();
  const goNext = nextTruck && <button className="btn btn-primary" onClick={() => onChoose(nextTruck)}>Next, truck {nextTruck} <ArrowRight /></button>;
  return (
    <footer>
      {error && <p className="bad" role="alert">{error}</p>}
      {row.state === "waiting" && row.best && <button className="btn btn-primary" onClick={() => book(row.truckId, row.best!.offer.id, row.mail)} disabled={isSending}><Check /> {isSending ? "Booking" : "Book this load"}</button>}
      {row.state === "waiting" && <Link className="btn" href={`/loads?truck=${row.truckId}`} aria-label="Other loads for this truck" title="Other loads for this truck"><List /></Link>}
      {row.state !== "waiting" && goNext}
      {row.state === "booked" && <button className="btn" onClick={() => cancel(row.bookingId)} disabled={isSending} aria-label="Cancel booking" title="Cancel booking"><Undo2 /></button>}
    </footer>
  );
}
