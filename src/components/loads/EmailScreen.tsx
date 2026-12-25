"use client";

import { ArrowLeft, FileText, Pencil, ScanText } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import type { DraftFact, EmailResult } from "@/lib/draft";
import { MailText } from "../MailText";
import { PageHead } from "../ui";
import { useSend } from "../useSend";
import { LoadForm } from "./LoadForm";

/** A broker email becomes a load in two steps: the AI reads it, then a person checks each fact against its words. */
export function EmailScreen({ truckId, sampleEmail }: { truckId: string; sampleEmail: string }) {
  const { send, error, isSending } = useSend();
  const [email, setEmail] = useState("");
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
      <PageHead title={isByHand ? "Type in a load" : result ? readTitle(result) : "Read a broker email"}>
        {(result || isByHand) && <button className="btn" onClick={startAgain}><ScanText /> {result ? "Read another email" : "Read an email"}</button>}
        <Link className="btn" href={`/loads?truck=${truckId}`}><ArrowLeft /> All loads</Link>
      </PageHead>
      {result && (
        <div className="email">
          <div className="email-text"><MailText text={result.email} quotes={Object.values(result.sources)} openQuote={openFact ? result.sources[openFact] : undefined} isSample={result.isSavedExample} /></div>
          <LoadForm truckId={truckId} result={result} onOpenFact={setOpenFact} />
        </div>
      )}
      {isByHand && <LoadForm truckId={truckId} result={null} />}
      {!result && !isByHand && (
        <form action={read} className="email-paste">
          <textarea className="field" aria-label="Email from the broker" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Paste the email here" />
          {error && <p className="bad" role="alert">{error}</p>}
          <div className="actions">
            <button className="btn btn-primary" disabled={isSending || !email.trim()}><ScanText /> {isSending ? "Reading" : "Read the email"}</button>
            <button type="button" className="btn" onClick={() => setEmail(sampleEmail)}><FileText /> Use a sample</button>
            <button type="button" className="btn" onClick={() => setByHand(true)}><Pencil /> Type it in</button>
          </div>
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
