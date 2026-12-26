"use client";

import { ArrowLeft, Receipt } from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { duration, when } from "@/lib/clock";
import { dockMinutes, TERMS, type Invoice, type Paper } from "@/lib/haul";
import { dollars } from "@/lib/money";
import { placeName } from "@/lib/places";
import type { HaulView } from "@/server/haulViews";
import { InvoiceLines } from "../invoices/InvoiceLines";
import { Facts, PageHead } from "../ui";
import { useSend } from "../useSend";
import { PaperForm } from "./PaperForm";

// The map library needs a browser.
const TripMap = dynamic(() => import("../map/TripMap").then((m) => m.TripMap), { ssr: false });

/** One trip from the dock to the invoice. */
export function HaulScreen({ view, isManager }: { view: HaulView; isManager: boolean }) {
  const { haul, driver, at, truckAt, legs, stops } = view;
  const { dock, paper } = haul;
  return (
    <>
      <PageHead title={`${placeName(haul.from)} to ${placeName(haul.to)}`} note={`${haul.cargo} for ${haul.customer}`}>
        <Link className="btn" href="/trips"><ArrowLeft /> All trips</Link>
      </PageHead>
      <div className="haul">
        <div className="haul-steps">
          <section>
            <h2>{dock ? "Delivered" : "On the road"}</h2>
            <Facts
              rows={[
                ["Truck", `${haul.truckId}, ${driver}`],
                ...(dock
                  ? ([["Arrived", when(dock.arrived)], ["Left", when(dock.left)], ["Time at the dock", duration(dockMinutes(dock))]] as [string, string][])
                  : ([["Expected", when(at)]] as [string, string][])),
              ]}
            />
          </section>
          {dock && (
            <section>
              <h2>Signed paper</h2>
              {paper ? <PaperFacts paper={paper} /> : <PaperForm haulId={haul.id} />}
            </section>
          )}
          {paper && <InvoiceStep view={view} isManager={isManager} />}
        </div>
        <div className="stage"><TripMap truckId={haul.truckId} legs={legs} stops={stops} truckAt={truckAt} /></div>
      </div>
    </>
  );
}

function PaperFacts({ paper: { signedBy, sentBy, sentAt, problem } }: { paper: Paper }) {
  return (
    <>
      <Facts rows={[["Signed by", signedBy], ["Sent by", `${sentBy}, ${when(sentAt)}`]]} />
      {problem && <p className="bad">{problem}</p>}
    </>
  );
}

function InvoiceStep({ view: { haul, waiting, invoice }, isManager }: { view: HaulView; isManager: boolean }) {
  const router = useRouter();
  const { send, error, isSending } = useSend();
  const [takenOff, setTakenOff] = useState(0);
  const hasProblem = haul.paper?.problem != null;
  const canInvoice = isManager || !hasProblem;

  async function create() {
    const created = await send<Invoice>("/api/invoices", "POST", { haulId: haul.id, takenOff });
    if (created) router.refresh();
  }

  if (invoice) {
    return (
      <section>
        <h2>Invoice {invoice.number}</h2>
        <InvoiceLines {...invoice} />
        <Link className="btn" href={`/invoices/${invoice.number}`}><Receipt /> Open the invoice</Link>
      </section>
    );
  }
  return (
    <section>
      <h2>Invoice</h2>
      <InvoiceLines pays={haul.pays} waiting={waiting} takenOff={takenOff} />
      {waiting > 0 && <p className="quiet">The first {TERMS.freeWaitMinutes / 60} hours at a dock are free, then {dollars(TERMS.waitPerHour)} an hour.</p>}
      {hasProblem && canInvoice && (
        <label className="field-label">Take off for the damage, dollars
          <input className="field" inputMode="numeric" value={takenOff || ""} onChange={(e) => setTakenOff(Number(e.target.value.replace(/\D/g, "")))} />
        </label>
      )}
      {error && <p className="bad" role="alert">{error}</p>}
      {canInvoice
        ? <button className="btn btn-primary" onClick={create} disabled={isSending}><Receipt /> Create invoice</button>
        : <p className="quiet">The operations manager decides on trips with a problem.</p>}
    </section>
  );
}
