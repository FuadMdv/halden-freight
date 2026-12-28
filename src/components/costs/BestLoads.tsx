import { HandCoins } from "lucide-react";
import { assignLoads, compareLoads } from "@/lib/compare";
import { signed } from "@/lib/money";
import { placeName } from "@/lib/places";
import type { CostBook } from "@/lib/trip";
import type { OpenWork } from "@/server/views";
import { TruckMark } from "../marks";
import { Tile } from "../ui";

const bestLoads = ({ trucks, offers }: OpenWork, book: CostBook) =>
  assignLoads(trucks.map(({ truckId, truck }) => ({ truckId, comparison: compareLoads(truck, offers, book) })));

/** The best load of each waiting truck, worked out with the figures in the form and with the saved ones. */
export function BestLoads({ work, saved, draft, isChanged }: { work: OpenWork; saved: CostBook; draft: CostBook; isChanged: boolean }) {
  const before = bestLoads(work, saved);
  const after = bestLoads(work, draft);
  if (!work.trucks.length) return <Tile icon={<HandCoins />} title="Best loads"><p className="quiet">Every truck has a load.</p></Tile>;

  return (
    <Tile icon={<HandCoins />} title={isChanged ? "If you save, the best loads earn" : "What the best loads earn today"}>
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
    </Tile>
  );
}
