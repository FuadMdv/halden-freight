import { Mail } from "lucide-react";
import Link from "next/link";
import { placeName } from "@/lib/places";
import type { LoadsView } from "@/server/views";
import { TruckMark } from "../marks";
import { PageHead } from "../ui";
import { OffersBoard } from "./OffersBoard";

/** Which load should this truck take? */
export function LoadsScreen({ view }: { view: LoadsView }) {
  const { truckId, comparison, booking, mails, trucks } = view;
  const fitting = comparison.plans.filter((plan) => plan.canRun).length;
  return (
    <>
      <PageHead title={`${fitting} ${fitting === 1 ? "load fits" : "loads fit"} truck ${truckId}`}>
        <nav className="truck-switch" aria-label="Truck">
          {trucks.map(({ id, at }) => (
            <Link key={id} href={`/loads?truck=${id}`} aria-current={id === truckId || undefined} scroll={false}>
              <TruckMark />
              <span><b>{id}</b><small>{placeName(at)}</small></span>
            </Link>
          ))}
        </nav>
        <Link className="btn btn-primary" href={`/loads/email?truck=${truckId}`}><Mail /> Read an email</Link>
      </PageHead>
      {comparison.plans.length > 0 ? <OffersBoard key={truckId} truckId={truckId} plans={comparison.plans} empty={comparison.empty} bookedId={booking?.offerId ?? null} mailIds={mails.map((mail) => mail.offer.id)} /> : <p className="quiet">No broker offers a load near this truck right now.</p>}
    </>
  );
}
