"use client";

import { Save } from "lucide-react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { FUEL_AREAS, type FuelArea } from "@/lib/places";
import type { CostBook } from "@/lib/trip";
import type { OpenWork } from "@/server/views";
import { PageHead } from "../ui";
import { useSend } from "../useSend";
import { BestLoads } from "./BestLoads";
import { MileCost } from "./MileCost";

// The map library needs a browser.
const FuelMap = dynamic(() => import("./FuelMap").then((m) => m.FuelMap), { ssr: false, loading: () => <div className="stage fuel-map" /> });

type Draft = Record<FuelArea | "driverPerMile" | "wearPerMile" | "nightOut", string>;

const RATES = [
  ["driverPerMile", "Driver pay, a mile"],
  ["wearPerMile", "Truck wear, a mile"],
  ["nightOut", "A night out"],
] as const;

const draftOf = ({ diesel, rates }: CostBook): Draft => ({
  ...(Object.fromEntries(FUEL_AREAS.map((area) => [area, diesel[area].toFixed(2)])) as Record<FuelArea, string>),
  driverPerMile: rates.driverPerMile.toFixed(2),
  wearPerMile: rates.wearPerMile.toFixed(2),
  nightOut: String(rates.nightOut),
});

/** Half-typed or empty figures keep the saved value in the preview. The server checks the real ones. */
function bookOf(draft: Draft, saved: CostBook): CostBook {
  const read = (key: keyof Draft, before: number) => (Number(draft[key]) > 0 ? Number(draft[key]) : before);
  return {
    diesel: Object.fromEntries(FUEL_AREAS.map((area) => [area, read(area, saved.diesel[area])])) as CostBook["diesel"],
    rates: {
      ...saved.rates,
      driverPerMile: read("driverPerMile", saved.rates.driverPerMile),
      wearPerMile: read("wearPerMile", saved.rates.wearPerMile),
      nightOut: read("nightOut", saved.rates.nightOut),
    },
  };
}

type CostsScreenProps = { costs: CostBook; work: OpenWork; canChange: boolean };

/** What does a mile cost us, and what does a change of price do to today's loads? */
export function CostsScreen({ costs, work, canChange }: CostsScreenProps) {
  const router = useRouter();
  const { send, error, isSending } = useSend();
  const [draft, setDraft] = useState(draftOf(costs));
  const saved = draftOf(costs);
  const isChanged = Object.keys(saved).some((key) => Number(draft[key as keyof Draft]) !== Number(saved[key as keyof Draft]));
  const preview = bookOf(draft, costs);

  async function save() {
    const body = {
      diesel: Object.fromEntries(FUEL_AREAS.map((area) => [area, Number(draft[area])])),
      driverPerMile: Number(draft.driverPerMile),
      wearPerMile: Number(draft.wearPerMile),
      nightOut: Number(draft.nightOut),
    };
    if (await send("/api/costs", "PATCH", body)) router.refresh();
  }

  const input = (key: keyof Draft, label: string) => (
    <label className="field-label" key={key}>
      {label}
      <span className="price"><input className="field" inputMode="decimal" disabled={!canChange} value={draft[key]} onChange={(e) => setDraft({ ...draft, [key]: e.target.value })} /></span>
    </label>
  );

  return (
    <form action={save} className="costs">
      <PageHead title="What a mile costs" note={canChange ? undefined : "Only the operations manager can change these."}>
        {canChange && <button className="btn btn-primary" disabled={!isChanged || isSending}><Save /> Save costs</button>}
      </PageHead>
      {error && <p className="bad" role="alert">{error}</p>}
      <div className="costs-map">
        <h2>Diesel, a gallon</h2>
        <FuelMap>{(area) => input(area, area)}</FuelMap>
      </div>
      <div className="costs-mile">
        <MileCost saved={costs} draft={preview} />
        <div className="price-list">{RATES.map(([key, label]) => input(key, label))}</div>
        <BestLoads work={work} saved={costs} draft={preview} isChanged={isChanged} />
      </div>
    </form>
  );
}
