"use client";

import { ArrowLeft, Clock, DollarSign, Eraser, ListChecks, Mail, MapPin, Package, Pencil, ScanText, Truck } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import type { DraftFact, EmailResult } from "@/lib/draft";
import { MailText } from "../MailText";
import { PageHead, Tile } from "../ui";
import { useSend } from "../useSend";
import { LoadForm } from "./LoadForm";

const LOOKS_FOR = [
  { Icon: MapPin, what: "Pickup and delivery", why: "To draw the way on our map" },
  { Icon: Clock, what: "Hours at both docks", why: "To see if the driver gets there in time" },
  { Icon: Truck, what: "Trailer and weight", why: "To see if the load fits the truck" },
  { Icon: DollarSign, what: "What it pays", why: "To compare it with going home empty" },
];

/** A broker email becomes a load in two steps: the AI reads it, then a person checks each fact against its words. */
export function EmailScreen({ truckId, sampleEmail }: { truckId: string; sampleEmail: string }) {
  const { send, error, isSending } = useSend();
  const [email, setEmail] = useState(sampleEmail);
  const [result, setResult] = useState<EmailResult | null>(null);
  const [isByHand, setByHand] = useState(false);
  const [openFact, setOpenFact] = useState<DraftFact | null>(null);

  async function read() {
    setResult(await send<EmailResult>("/api/emails/read", "POST", { email }));
  }
  function startAgain() {
    setResult(null);
    setByHand(false);
    setOpenFact(null);
  }

  return (
    <>
      <PageHead title={isByHand ? "Type in a load" : result ? readTitle(result) : "Read a broker email"} note={email === sampleEmail && !result && !isByHand ? "This one is a sample. Clear it and paste your own." : undefined}>
        {(result || isByHand) && <button className="btn" onClick={startAgain}><ScanText /> {result ? "Read another email" : "Read an email"}</button>}
        <Link className="btn" href={`/loads?truck=${truckId}`}><ArrowLeft /> All loads</Link>
      </PageHead>
      {result && (
        <div className="email">
          <Tile icon={<Mail />} title="The email" className="email-text"><MailText text={result.email} quotes={Object.values(result.sources)} openQuote={openFact ? result.sources[openFact] : undefined} isSample={result.isSavedExample} /></Tile>
          <Tile icon={<Package />} title="The load in it"><LoadForm truckId={truckId} result={result} onOpenFact={setOpenFact} /></Tile>
        </div>
      )}
      {isByHand && <Tile icon={<Package />} title="The load"><LoadForm truckId={truckId} result={null} /></Tile>}
      {!result && !isByHand && (
        <form action={read} className="email-paste">
          <Tile icon={<Mail />} title="The email" side={email && <button type="button" className="btn" onClick={() => setEmail("")}><Eraser /> Clear</button>}>
            <textarea aria-label="Email from the broker" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Paste the email here" />
            {error && <p className="bad" role="alert">{error}</p>}
            <div className="actions">
              <button className="btn btn-primary" disabled={isSending || !email.trim()}><ScanText /> {isSending ? "Reading" : "Read the email"}</button>
              <button type="button" className="btn" onClick={() => setByHand(true)}><Pencil /> Type it in</button>
            </div>
          </Tile>
          <Tile icon={<ListChecks />} title="What the AI looks for" className="email-looks">
            <ul>{LOOKS_FOR.map(({ Icon, what, why }) => <li key={what}><Icon /><b>{what}</b><span>{why}</span></li>)}</ul>
            <p className="quiet">You check every fact before the load is saved.</p>
          </Tile>
        </form>
      )}
    </>
  );
}

function readTitle(result: EmailResult) {
  if (!result.isLoadOffer) return "This email does not offer a load";
  const open = result.questions.length;
  if (!open) return "Every fact was found";
  return open === 1 ? "One question is left" : `${open} questions are left`;
}
