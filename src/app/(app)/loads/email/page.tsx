import type { Metadata } from "next";
import { EmailScreen } from "@/components/loads/EmailScreen";
import { savedExample } from "@/data/savedEmail";
import { mailsWithQuestions } from "@/server/inbox";
import { orNotFound, requireOffice } from "@/server/viewer";
import { loadsView } from "@/server/views";

export const metadata: Metadata = { title: "Read an email" };

export default async function EmailPage({ searchParams }: { searchParams: Promise<{ truck?: string }> }) {
  await requireOffice();
  const { truckId } = await orNotFound(loadsView((await searchParams).truck));
  return <EmailScreen truckId={truckId} sampleEmail={savedExample.email} waiting={await mailsWithQuestions()} />;
}
