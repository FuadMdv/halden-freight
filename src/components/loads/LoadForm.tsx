"use client";

import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import type { DraftFact, DraftLoad, EmailResult } from "@/lib/draft";
import { PLACE_IDS, placeWithState } from "@/lib/places";
import { TRAILERS, type Offer } from "@/lib/trip";
import { useSend } from "../useSend";

const EMPTY_DRAFT: DraftLoad = {
  broker: null, from: null, to: null, pays: null, trailer: null, pounds: null,
  pickupDate: null, pickupOpens: null, pickupCloses: null, deliveryDate: null, deliveryOpens: null, deliveryCloses: null,
};

type LoadFormProps = {
  truckId: string;
  result: EmailResult | null;
  /** Tells which fact the person is checking, so its words can be lit in the email. */
  onOpenFact?: (fact: DraftFact) => void;
  onSaved?: () => Promise<void>;
};

/** The facts of one load. Nothing is saved before the person adds it, and the server checks it again. */
export function LoadForm({ truckId, result, onOpenFact, onSaved }: LoadFormProps) {
  const router = useRouter();
  const { send, error, isSending } = useSend();
  const [draft, setDraft] = useState(result?.draft ?? EMPTY_DRAFT);
  const [isOutOfReach, setOutOfReach] = useState(false);

  const change = (key: keyof DraftLoad, value: string | number | null) => setDraft({ ...draft, [key]: value });
  const text = (key: keyof DraftLoad, type = "text") => (
    <input className="field" type={type} aria-label={LABELS[key]} value={draft[key] ?? ""} onChange={(e) => change(key, e.target.value || null)} />
  );
  const number = (key: "pays" | "pounds") => (
    <input className="field" inputMode="numeric" aria-label={LABELS[key]} value={draft[key]?.toLocaleString("en-US") ?? ""} onChange={(e) => change(key, Number(e.target.value.replace(/\D/g, "")) || null)} />
  );
  const choice = (key: "from" | "to" | "trailer", options: readonly { value: string; name: string }[]) => (
    <select className="field" aria-label={LABELS[key]} value={draft[key] ?? ""} onChange={(e) => change(key, e.target.value || null)}>
      <option value="">Choose</option>
      {options.map(({ value, name }) => <option key={value} value={value}>{name}</option>)}
    </select>
  );
  const visit = (about: "pickup" | "delivery") => (
    <div className="visit">{text(`${about}Date`, "date")}{text(`${about}Opens`, "time")}{text(`${about}Closes`, "time")}</div>
  );
  const fact = (about: DraftFact, label: string, input: ReactNode) => {
    const question = result?.isLoadOffer && result.questions.find((q) => q.about === about)?.text;
    return <div className="field-label" onFocus={() => onOpenFact?.(about)}>{label}{input}{question && <small className="bad">{question}</small>}</div>;
  };

  async function add() {
    const added = await send<{ offer: Offer; trucksInReach: string[] }>("/api/offers", "POST", draft);
    if (!added) return;
    await onSaved?.();
    router.refresh();
    if (added.trucksInReach.includes(truckId)) router.push(`/loads/${added.offer.id}?truck=${truckId}`);
    else setOutOfReach(true);
  }

  if (isOutOfReach) return <p className="load-form">The load is saved. Its pickup is too far from truck {truckId}, so it is not on this list.</p>;

  return (
    <form action={add} className="load-form">
      {fact("broker", "Broker", text("broker"))}
      {fact("trailer", "Trailer", choice("trailer", KINDS))}
      {fact("from", "Pickup city", choice("from", CITIES))}
      {fact("to", "Delivery city", choice("to", CITIES))}
      {fact("pickup", "Pickup, Columbus time", visit("pickup"))}
      {fact("delivery", "Delivery, Columbus time", visit("delivery"))}
      {fact("pays", "Pays, dollars", number("pays"))}
      {fact("pounds", "Weight, pounds", number("pounds"))}
      {error && <p className="bad" role="alert">{error}</p>}
      <button className="btn btn-primary" disabled={isSending || !draft.broker}><Plus /> Add to the list</button>
    </form>
  );
}

const CITIES = PLACE_IDS.map((id) => ({ value: id, name: placeWithState(id) }));
const KINDS = TRAILERS.map((kind) => ({ value: kind, name: kind[0].toUpperCase() + kind.slice(1) }));

const LABELS: Record<keyof DraftLoad, string> = {
  broker: "Broker", from: "Pickup city", to: "Delivery city", pays: "Pay in dollars", trailer: "Trailer", pounds: "Weight in pounds",
  pickupDate: "Pickup date", pickupOpens: "Pickup opens", pickupCloses: "Pickup closes",
  deliveryDate: "Delivery date", deliveryOpens: "Delivery opens", deliveryCloses: "Delivery closes",
};
