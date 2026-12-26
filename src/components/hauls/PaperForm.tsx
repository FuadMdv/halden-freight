"use client";

import { Send } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useSend } from "../useSend";

/** The signed delivery paper of one trip. The driver fills it in on the phone, the office can do it too. */
export function PaperForm({ haulId }: { haulId: string }) {
  const router = useRouter();
  const { send, error, isSending } = useSend();
  const [signedBy, setSignedBy] = useState("");
  const [hasProblem, setHasProblem] = useState(false);
  const [problem, setProblem] = useState("");

  async function submit() {
    if (await send(`/api/trips/${haulId}/paper`, "POST", { signedBy, problem: hasProblem ? problem : "" })) router.refresh();
  }

  return (
    <form action={submit} className="paper-form">
      <label className="field-label">Who signed for the load?<input className="field" value={signedBy} onChange={(e) => setSignedBy(e.target.value)} autoComplete="off" /></label>
      <label className="paper-check"><input type="checkbox" checked={hasProblem} onChange={(e) => setHasProblem(e.target.checked)} /> Something was short or damaged</label>
      {hasProblem && <label className="field-label">What was wrong?<textarea className="field" rows={3} value={problem} onChange={(e) => setProblem(e.target.value)} /></label>}
      {error && <p className="bad" role="alert">{error}</p>}
      <button className="btn btn-primary" disabled={isSending || !signedBy.trim() || (hasProblem && !problem.trim())}><Send /> Save signed paper</button>
    </form>
  );
}
