"use client";

import { useState } from "react";

/** Sends JSON to one of our API routes. Returns null when it failed and keeps the message to show. */
export function useSend() {
  const [error, setError] = useState<string | null>(null);
  const [isSending, setSending] = useState(false);

  async function send<T>(path: string, method: "POST" | "PATCH" | "DELETE", body?: unknown): Promise<T | null> {
    setSending(true);
    setError(null);
    try {
      const response = await fetch(path, { method, headers: { "Content-Type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) });
      const answer = await response.json();
      if (response.ok) return answer;
      setError(answer.error);
    } catch {
      setError("No connection. Try again.");
    } finally {
      setSending(false);
    }
    return null;
  }

  return { send, error, isSending };
}
