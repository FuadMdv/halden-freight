"use client";

import { useRouter } from "next/navigation";
import type { Offer } from "@/lib/trip";
import type { MailLoad } from "@/server/inbox";
import { useSend } from "./useSend";

/** Books a load or takes the booking back, then shows the fresh numbers. */
export function useBooking() {
  const router = useRouter();
  const { send, error, isSending } = useSend();

  async function book(truckId: string, offerId: string, mail: MailLoad | null) {
    let id = offerId;
    // A load from an email joins the list first. The server checks its facts again.
    if (mail && !mail.isOnList) {
      const added = await send<{ offer: Offer }>("/api/offers", "POST", mail.facts);
      if (!added) return;
      id = added.offer.id;
    }
    await send("/api/bookings", "POST", { truckId, offerId: id });
    router.refresh();
  }

  async function cancel(bookingId: string) {
    if (await send(`/api/bookings/${bookingId}`, "DELETE")) router.refresh();
  }

  return { book, cancel, error, isSending };
}
