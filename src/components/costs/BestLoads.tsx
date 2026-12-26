import { assignLoads, compareLoads } from "@/lib/compare";
import { signed } from "@/lib/money";
import { placeName } from "@/lib/places";
import type { CostBook } from "@/lib/trip";
import type { OpenWork } from "@/server/views";
import { TruckMark } from "../marks";

const bestLoads = ({ trucks, offers }: OpenWork, book: CostBook) =>
  assignLoads(trucks.map(({ truckId, truck }) => ({ truckId, comparison: compareLoads(truck, offers, book) })));

/** The best load of each waiting truck, worked out with the figures in the form and with the saved ones. */
export function BestLoads({ work, saved, draft, isChanged }: { work: OpenWork; saved: CostBook; draft: CostBook; isChanged: boolean }) {
  const before = bestLoads(work, saved);
  const after = bestLoads(work, draft);
  if (!work.trucks.length) return <p className="quiet">Every truck has a load.</p>;

  return (
    <section>
      <h2>{isChanged ? "If you save, the best loads earn" : "What the best loads earn today"}</h2>
      <ul className="best-loads">
        {work.trucks.map(({ truckId }) => {
          const plan = after.get(truckId);
          const change = (plan?.gain ?? 0) - (before.get(truckId)?.gain ?? 0);
          return (
            <li key={truckId}>
              <TruckMark />
              <span>{plan ? `${placeName(plan.offer.from)} to ${placeName(plan.offer.to)}` : "Home empty"}<small>Truck {truckId}</small></span>
              <b>{signed(plan?.gain ?? 0)}{change !== 0 && <small className={change < 0 ? "bad" : "good"}>{signed(change)}</small>}</b>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
