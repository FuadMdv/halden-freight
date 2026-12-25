import Link from "next/link";
import type { CSSProperties } from "react";
import { when } from "@/lib/clock";
import { EMPTY_WAY } from "@/lib/compare";
import { dollars, signed } from "@/lib/money";
import { placeName } from "@/lib/places";
import type { LoadPlan, Offer, RunnablePlan, Trip } from "@/lib/trip";

type OffersTableProps = { truckId: string; plans: LoadPlan[]; empty: Trip; bookedId: string | null; mailIds: string[] };

/** Every load in reach, best first, and going home empty to compare with. A row opens it. The loads the truck cannot take say why. */
export function OffersTable({ truckId, plans, empty, bookedId, mailIds }: OffersTableProps) {
  if (!plans.length) return <p className="loads-none">No broker offers a load near this truck right now.</p>;

  const fitting = plans.filter((plan) => plan.canRun);
  const bestGain = Math.max(0, ...fitting.map((plan) => plan.gain));
  const source = ({ id, broker }: Offer) => `${broker}${id === bookedId ? ", booked" : mailIds.includes(id) ? ", from an email" : ""}`;
  return (
    <table className="table loads-table">
      <thead>
        <tr><th>Load</th><th className="num">Pays</th><th className="num">Trip costs</th><th className="num">Home</th><th className="num">Profit over empty</th></tr>
      </thead>
      <tbody>
        {fitting.map((plan) => (
          <FittingLoad key={plan.offer.id} plan={plan} bestGain={bestGain} href={`/loads/${plan.offer.id}?truck=${truckId}`} source={source(plan.offer)} />
        ))}
        <tr className="loads-row">
          <td><Link href={`/loads/${EMPTY_WAY}?truck=${truckId}`}>Go home empty</Link></td>
          <td className="num" data-label="Pays">{dollars(0)}</td>
          <td className="num" data-label="Trip costs">{dollars(-empty.ledger.result)}</td>
          <td className="num" data-label="Home">{when(empty.homeAt)}</td>
          <td className="num quiet"><b>{dollars(0)}</b></td>
        </tr>
        {plans.map((plan) =>
          !plan.canRun && (
            <tr key={plan.offer.id} className="quiet">
              <td>{route(plan.offer)}<small>{source(plan.offer)}</small></td>
              <td className="num" data-label="Pays">{dollars(plan.offer.pays)}</td>
              <td className="num loads-reason" colSpan={3}>{plan.reason}</td>
            </tr>
          ),
        )}
      </tbody>
    </table>
  );
}

const route = ({ from, to }: Offer) => `${placeName(from)} to ${placeName(to)}`;

function FittingLoad({ plan: { offer, trip, gain }, bestGain, href, source }: { plan: RunnablePlan; bestGain: number; href: string; source: string }) {
  const { pays, result } = trip.ledger;
  return (
    <tr className="loads-row">
      <td><Link href={href}>{route(offer)}</Link><small>{source}</small></td>
      <td className="num" data-label="Pays">{dollars(pays)}</td>
      <td className="num" data-label="Trip costs">{dollars(pays - result)}</td>
      <td className="num" data-label="Home">{when(trip.homeAt)}{trip.missesNextOut && <small className="bad">Too late</small>}</td>
      <td className={gain > 0 ? "num good" : "num bad"} style={{ "--share": Math.max(0, gain) / bestGain } as CSSProperties}><i className="loads-share" /><b>{signed(gain)}</b></td>
    </tr>
  );
}
