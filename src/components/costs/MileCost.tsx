import { useState, type CSSProperties } from "react";
import { perMile } from "@/lib/money";
import { FUEL_AREAS } from "@/lib/places";
import type { CostBook } from "@/lib/trip";

/** Whole cents, each part rounded once, so the parts always add up to the mile. */
function centsOfMile({ diesel, rates }: CostBook, isLoaded: boolean) {
  const averageDiesel = FUEL_AREAS.reduce((sum, area) => sum + diesel[area], 0) / FUEL_AREAS.length;
  const cents = (amount: number) => Math.round(amount * 100);
  const parts = {
    diesel: cents(averageDiesel / (isLoaded ? rates.mpgLoaded : rates.mpgEmpty)),
    driver: cents(rates.driverPerMile),
    wear: cents(rates.wearPerMile),
  };
  return { ...parts, total: parts.diesel + parts.driver + parts.wear };
}

const PARTS = [["driver", "Driver"], ["diesel", "Diesel"], ["wear", "Truck wear"]] as const;

/** One mile, cent by cent: a stroke is a cent. */
export function MileCost({ saved, draft }: { saved: CostBook; draft: CostBook }) {
  const [isLoaded, setLoaded] = useState(true);
  const mile = centsOfMile(draft, isLoaded);
  const before = centsOfMile(saved, isLoaded);
  return (
    <section>
      <div className="mile-head">
        <p><b className="figure">{perMile(mile.total / 100)}</b> <span className="quiet">{mile.total === before.total ? "a mile" : `a mile, now ${perMile(before.total / 100)}`}</span></p>
        <div className="tabs">
          <button type="button" aria-pressed={isLoaded} onClick={() => setLoaded(true)}>Loaded</button>
          <button type="button" aria-pressed={!isLoaded} onClick={() => setLoaded(false)}>Empty</button>
        </div>
      </div>
      <div className="mile-cents" style={{ "--cents": mile.total } as CSSProperties} aria-hidden="true">
        {PARTS.map(([part]) => <i key={part} data-part={part} style={{ flexGrow: mile[part] }} />)}
      </div>
      <dl className="mile-parts">
        {PARTS.map(([part, name]) => <div key={part} style={{ "--part": mile[part] } as CSSProperties}><dt data-part={part}>{name}</dt><dd>{perMile(mile[part] / 100)}</dd></div>)}
      </dl>
    </section>
  );
}
