"use client";

import { ArrowLeft, Check, Clock, HandCoins, Map, Route, Undo2, Wallet, Warehouse } from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { timeOfDay, when } from "@/lib/clock";
import { plural } from "@/lib/haul";
import { dollars, signed } from "@/lib/money";
import { placeName } from "@/lib/places";
import type { Offer, TimeWindow } from "@/lib/trip";
import type { LoadView } from "@/server/views";
import { Facts, PageHead, Tile } from "../ui";
import { useBooking } from "../useBooking";
import { ledgerColumns, TripLedger } from "./TripLedger";

// The map library needs a browser.
const TripMap = dynamic(() => import("../map/TripMap").then((m) => m.TripMap), { ssr: false });

/** One way home: what it really earns next to the other choices, and where it goes. */
export function LoadScreen({ loads, plan, mail, debt }: LoadView) {
  const { truckId, comparison, booking } = loads;
  const { book, cancel, error, isSending } = useBooking();
  const trip = plan?.trip ?? comparison.empty;
  const isBooked = booking !== null && booking.offerId === plan?.offer.id;

  return (
    <>
      <PageHead title={plan ? routeOf(plan.offer) : `${placeName(loads.at)} to Columbus, empty`} note={noteFor(loads, plan?.offer ?? null)} figures={[
        { icon: <Route />, name: "The way home", value: trip.miles, rest: " mi" },
        { icon: <HandCoins />, name: "Over empty", value: signed(plan?.gain ?? 0) },
        { icon: <Warehouse />, name: "Back at the yard", value: when(trip.homeAt) },
      ]}>
        <Link className="btn" href={`/loads?truck=${truckId}`}><ArrowLeft /> All loads</Link>
        {booking && <button className="btn" onClick={() => cancel(booking.id)} disabled={isSending}><Undo2 /> Cancel booking</button>}
        {!booking && plan && <button className="btn btn-primary" onClick={() => book(truckId, plan.offer.id, mail)} disabled={isSending}><Check /> Book this load</button>}
      </PageHead>
      {error && <p className="bad" role="alert">{error}</p>}
      {debt && debt.late > 0 && (
        <p>
          <span className="bad">{debt.customer} is late with {dollars(debt.late)}, the oldest invoice by {plural(debt.daysLate, "day")}.</span>{" "}
          <Link href="/invoices">See the invoices</Link>
        </p>
      )}
      <div className="load">
        <Tile icon={<Wallet />} title="What each way home earns">
          <TripLedger truckId={truckId} columns={ledgerColumns(comparison, plan)} chosen={plan?.offer.id ?? null} />
        </Tile>
        <div className="stack">
          <Tile icon={<Map />} title="The way" className="load-way" isFlush>
            <div className="stage"><TripMap truckId={truckId} legs={trip.legs} stops={trip.stops} /></div>
          </Tile>
          {plan && (
            <Tile icon={<Clock />} title="At the docks">
              <Facts
                rows={[
                  ["Pickup", hours(plan.offer.pickup)],
                  ["Delivery", hours(plan.offer.delivery)],
                  ["Weight", `${plan.offer.pounds.toLocaleString("en-US")} pounds`],
                ]}
              />
            </Tile>
          )}
        </div>
      </div>
      {isBooked && <p className="load-booked" role="status">Booked for truck {truckId}. Call {mail ? `${mail.sender} at ` : ""}{plan.offer.broker} to confirm.</p>}
    </>
  );
}

const routeOf = ({ from, to }: Offer) => `${placeName(from)} to ${placeName(to)}`;
const hours = ({ opens, closes }: TimeWindow) => `${when(opens)} to ${timeOfDay(closes)}`;

function noteFor({ truckId, booking, comparison }: LoadView["loads"], offer: Offer | null) {
  if (booking && booking.offerId !== offer?.id) {
    const taken = comparison.plans.find((plan) => plan.offer.id === booking.offerId);
    return `Truck ${truckId} already has a load${taken ? `, ${routeOf(taken.offer)}` : ""}.`;
  }
  return offer ? `${offer.broker}, for truck ${truckId}` : `Truck ${truckId} without a load`;
}
