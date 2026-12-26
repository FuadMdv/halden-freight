"use client";

import { ArrowRight } from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useMemo, useState } from "react";
import { when } from "@/lib/clock";
import { EMPTY_WAY } from "@/lib/compare";
import { dollars, signed } from "@/lib/money";
import { placeName } from "@/lib/places";
import type { LoadPlan, Offer, Trip } from "@/lib/trip";

// The map library needs a browser.
const LoadsMap = dynamic(() => import("./LoadsMap").then((m) => m.LoadsMap), { ssr: false });

type OffersBoardProps = { truckId: string; plans: LoadPlan[]; empty: Trip; bookedId: string | null; mailIds: string[] };

/** Every load in reach on one map, best first, and going home empty to compare with. The loads the truck cannot take say why. */
export function OffersBoard({ truckId, plans, empty, bookedId, mailIds }: OffersBoardProps) {
  const fitting = useMemo(() => plans.filter((plan) => plan.canRun), [plans]);
  const blocked = plans.filter((plan) => !plan.canRun);
  const [chosenId, setChosenId] = useState(fitting[0]?.offer.id ?? EMPTY_WAY);
  const chosen = fitting.find((plan) => plan.offer.id === chosenId);

  const source = ({ id, broker }: Offer) => `${broker}${id === bookedId ? ", booked" : mailIds.includes(id) ? ", from an email" : ""}`;
  const way = (id: string) => ({ isChosen: id === chosenId, onChoose: () => setChosenId(id), href: `/loads/${id}?truck=${truckId}` });
  return (
    <div className="offers">
      <div className="stage"><LoadsMap truckId={truckId} chosen={chosen?.trip ?? empty} plans={fitting} /></div>
      <ul>
        {fitting.map(({ offer, trip, gain }) => <WayHome key={offer.id} {...way(offer.id)} name={route(offer)} source={source(offer)} trip={trip} gain={gain} />)}
        <WayHome {...way(EMPTY_WAY)} name="Go home empty" source="No load" trip={empty} gain={0} />
        {blocked.map((plan) => <li key={plan.offer.id} className="offer-blocked"><span>{route(plan.offer)}, {dollars(plan.offer.pays)}</span><b>{plan.reason}</b></li>)}
      </ul>
    </div>
  );
}

const route = ({ from, to }: Offer) => `${placeName(from)} to ${placeName(to)}`;

type WayHomeProps = { name: string; source: string; trip: Trip; gain: number; isChosen: boolean; onChoose: () => void; href: string };

/** One way home. The chosen one tells its money and leads to the full account. */
function WayHome({ name, source, trip, gain, isChosen, onChoose, href }: WayHomeProps) {
  const { pays, result } = trip.ledger;
  return (
    <li className="offer" data-chosen={isChosen || undefined}>
      <button aria-pressed={isChosen} onClick={onChoose}>
        <b>{name}</b><strong className={gain > 0 ? "good" : gain < 0 ? "bad" : undefined}>{gain ? signed(gain) : dollars(0)}</strong>
        <small>{source}</small><small>Home {when(trip.homeAt)}{trip.missesNextOut && <span className="bad">, too late</span>}</small>
      </button>
      {isChosen && (
        <div>
          <p>Pays {dollars(pays)}, costs {dollars(pays - result)}<small>Compared with going home empty</small></p>
          <Link className="btn btn-primary" href={href}>Open <ArrowRight /></Link>
        </div>
      )}
    </li>
  );
}
