import { Banknote, HandCoins, Mail, Package } from "lucide-react";
import Link from "next/link";
import { dollars, signed } from "@/lib/money";
import { placeName } from "@/lib/places";
import type { LoadsView } from "@/server/views";
import { TruckMark } from "../marks";
import { PageHead } from "../ui";
import { OffersBoard } from "./OffersBoard";

/** Which load should this truck take? */
export function LoadsScreen({ view }: { view: LoadsView }) {
  const { truckId, comparison, booking, mails, trucks } = view;
  const fitting = comparison.plans.filter((plan) => plan.canRun);
  const best = Math.max(0, ...fitting.map((plan) => plan.gain));
  const topPay = Math.max(0, ...fitting.map((plan) => plan.offer.pays));
  return (
    <>
      <PageHead
        title={`${fitting.length} ${fitting.length === 1 ? "load fits" : "loads fit"} truck ${truckId}`}
        note="Each one compared with going home empty."
        figures={[
          { icon: <Package />, name: "Offers nearby", value: comparison.plans.length },
          { icon: <Banknote />, name: "Highest pay", value: dollars(topPay) },
          { icon: <HandCoins />, name: "Best one earns", value: signed(best) },
        ]}
      >
        <Link className="btn btn-primary" href={`/loads/email?truck=${truckId}`}><Mail /> Read an email</Link>
      </PageHead>
      {comparison.plans.length > 0 ? <OffersBoard key={truckId} truckId={truckId} plans={comparison.plans} empty={comparison.empty} bookedId={booking?.offerId ?? null} mailIds={mails.map((mail) => mail.offer.id)} /> : <p className="quiet">No broker offers a load near this truck right now.</p>}
      <nav className="truck-strip" aria-label="Trucks that need a load">
        {trucks.map(({ id, at }) => (
          <Link key={id} href={`/loads?truck=${id}`} aria-current={id === truckId || undefined} scroll={false}>
            <span><b>Truck {id}</b><small>{placeName(at)}</small></span>
            <TruckMark />
          </Link>
        ))}
      </nav>
    </>
  );
}
