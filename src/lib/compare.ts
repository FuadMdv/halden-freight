import { findRoute } from "./route";
import { planEmptyTrip, planLoad, type CostBook, type EmptyTruck, type LoadPlan, type Offer, type RunnablePlan, type Trip } from "./trip";

export type Comparison = {
  empty: Trip;
  /** Loads the truck can run, best earner first, then the ones it cannot. */
  plans: LoadPlan[];
  highestRate: RunnablePlan | null;
  /** Null when no load beats driving home empty. */
  bestEarner: RunnablePlan | null;
};

/** Stands for driving home empty where a load number is expected. */
export const EMPTY_WAY = "empty";

const isRunnable = (plan: LoadPlan): plan is RunnablePlan => plan.canRun;

export function compareLoads(truck: EmptyTruck, offers: Offer[], book: CostBook): Comparison {
  const empty = planEmptyTrip(truck, book);
  const nearby = offers.filter((offer) => findRoute(truck.at, offer.from).miles <= book.rates.searchMiles);
  const plans = nearby.map((offer) => planLoad(truck, offer, empty, book));

  const runnable = plans.filter(isRunnable).sort((a, b) => b.gain - a.gain || a.trip.homeAt - b.trip.homeAt);
  const [top] = runnable;
  return {
    empty,
    plans: [...runnable, ...plans.filter((plan) => !plan.canRun)],
    // The list is sorted by gain, so of two equal rates the better earner wins.
    highestRate: runnable.reduce<RunnablePlan | null>((best, plan) => (best && best.offer.pays >= plan.offer.pays ? best : plan), null),
    bestEarner: top && top.gain > 0 ? top : null,
  };
}

/** One load for each truck, never the same load twice. The largest gains choose first. */
export function assignLoads(comparisons: { truckId: string; comparison: Comparison }[]): Map<string, RunnablePlan> {
  const choices = comparisons
    .flatMap(({ truckId, comparison }) => comparison.plans.filter(isRunnable).map((plan) => ({ truckId, plan })))
    .filter(({ plan }) => plan.gain > 0)
    .sort((a, b) => b.plan.gain - a.plan.gain);
  const chosen = new Map<string, RunnablePlan>();
  const taken = new Set<string>();
  for (const { truckId, plan } of choices) {
    if (chosen.has(truckId) || taken.has(plan.offer.id)) continue;
    chosen.set(truckId, plan);
    taken.add(plan.offer.id);
  }
  return chosen;
}
