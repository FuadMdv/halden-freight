import { Route } from "lucide-react";
import { useState } from "react";
import { perMile } from "@/lib/money";
import { FUEL_AREAS } from "@/lib/places";
import type { CostBook } from "@/lib/trip";

export const averageDiesel = ({ diesel }: CostBook) => FUEL_AREAS.reduce((sum, area) => sum + diesel[area], 0) / FUEL_AREAS.length;

/** Whole cents, each part rounded once, so the parts always add up to the mile. */
export function centsOfMile(book: CostBook, isLoaded: boolean) {
  const { rates } = book;
  const cents = (amount: number) => Math.round(amount * 100);
  const parts = {
    diesel: cents(averageDiesel(book) / (isLoaded ? rates.mpgLoaded : rates.mpgEmpty)),
    driver: cents(rates.driverPerMile),
    wear: cents(rates.wearPerMile),
  };
  return { ...parts, total: parts.diesel + parts.driver + parts.wear };
}

const PARTS = [["driver", "Driver"], ["diesel", "Diesel"], ["wear", "Truck wear"]] as const;

/** One mile, cut by what it is spent on. The card lies over the map of diesel prices. */
export function MileCost({ saved, draft }: { saved: CostBook; draft: CostBook }) {
  const [isLoaded, setLoaded] = useState(true);
  const mile = centsOfMile(draft, isLoaded);
  const before = centsOfMile(saved, isLoaded);
  return (
    <section className="float mile" aria-label="One mile">
      <header>
        <i><Route /></i><b>One mile</b>
        <div className="tabs">
          <button type="button" aria-pressed={isLoaded} onClick={() => setLoaded(true)}>Loaded</button>
          <button type="button" aria-pressed={!isLoaded} onClick={() => setLoaded(false)}>Empty</button>
        </div>
      </header>
      <p className="gain"><strong>{perMile(mile.total / 100)}</strong>{mile.total === before.total ? "for the driver, diesel and the truck" : `now ${perMile(before.total / 100)}`}</p>
      <div className="mile-cents" aria-hidden="true">
        {PARTS.map(([part]) => <i key={part} data-part={part} style={{ flexGrow: mile[part] }} />)}
      </div>
      <dl>
        {PARTS.map(([part, name]) => <div key={part}><dt data-part={part}>{name}</dt><dd>{perMile(mile[part] / 100)}</dd></div>)}
      </dl>
    </section>
  );
}
