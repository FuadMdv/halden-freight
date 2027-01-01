"use client";

import { ArrowLeft, Clock, DollarSign, Eraser, ListChecks, Mail, MailQuestionMark, MailX, MapPin, Package, Pencil, ScanText, Truck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { when } from "@/lib/clock";
import type { DraftFact, EmailResult } from "@/lib/draft";
import type { Mail as BrokerMail } from "@/lib/mail";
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
export function EmailScreen({ truckId, sampleEmail, waiting }: { truckId: string; sampleEmail: string; /** Emails that came in and need an answer. */ waiting: BrokerMail[] }) {
  const router = useRouter();
  const { send, error, isSending } = useSend();
  const [email, setEmail] = useState(sampleEmail);
  const [result, setResult] = useState<EmailResult | null>(null);
  const [openMail, setOpenMail] = useState<BrokerMail | null>(null);
  const [isByHand, setByHand] = useState(false);
  const [openFact, setOpenFact] = useState<DraftFact | null>(null);

  async function read() {
    setResult(await send<EmailResult>("/api/emails/read", "POST", { email }));
  }
  function open(mail: BrokerMail) {
    setOpenMail(mail);
    setResult({ ...mail, email: mail.text, isSavedExample: false });
  }
  /** Once its load is saved, or is not for us, the email leaves the list. */
  async function finishMail() {
    if (openMail && (await send(`/api/emails/${encodeURIComponent(openMail.id)}`, "DELETE"))) router.refresh();
  }
  async function setAside() {
    await finishMail();
    startAgain();
  }
  function startAgain() {
    setResult(null);
    setOpenMail(null);
    setByHand(false);
    setOpenFact(null);
  }

  return (
    <>
      <PageHead title={isByHand ? "Type in a load" : result ? readTitle(result) : "Read a broker email"} note={email === sampleEmail && !result && !isByHand ? "This one is a sample. Clear it and paste your own." : undefined}>
        {openMail && <button className="btn" onClick={setAside} disabled={isSending}><MailX /> Not for us</button>}
        {(result || isByHand) && <button className="btn" onClick={startAgain}><ScanText /> {result ? "Read another email" : "Read an email"}</button>}
        <Link className="btn" href={`/loads?truck=${truckId}`}><ArrowLeft /> All loads</Link>
      </PageHead>
      {result && (
        <div className="email">
          <Tile icon={<Mail />} title="The email" className="email-text"><MailText text={result.email} quotes={Object.values(result.sources)} openQuote={openFact ? result.sources[openFact] : undefined} isSample={result.isSavedExample} /></Tile>
          <Tile icon={<Package />} title="The load in it"><LoadForm truckId={truckId} result={result} onOpenFact={setOpenFact} onSaved={finishMail} /></Tile>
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
          <div className="email-side">
            {waiting.length > 0 && (
              <Tile icon={<MailQuestionMark />} title="Came in, with a question left" className="email-waiting">
                <ul>
                  {waiting.map((mail) => (
                    <li key={mail.id}>
                      <button type="button" onClick={() => open(mail)}>
                        <b>{mail.draft.broker ?? mail.sender}</b>
                        <span className="quiet">{when(mail.receivedAt)}</span>
                        <span>{mail.questions.map(({ text }) => text).join(" ")}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </Tile>
            )}
            <Tile icon={<ListChecks />} title="What the AI looks for" className="email-looks">
              <ul>{LOOKS_FOR.map(({ Icon, what, why }) => <li key={what}><Icon /><b>{what}</b><span>{why}</span></li>)}</ul>
              <p className="quiet">You check every fact before the load is saved.</p>
            </Tile>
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
