import type { Metadata } from "next";
import { LoadScreen } from "@/components/loads/LoadScreen";
import { orNotFound, requireOffice } from "@/server/viewer";
import { loadView } from "@/server/views";

export const metadata: Metadata = { title: "Load" };

type LoadPageProps = { params: Promise<{ loadId: string }>; searchParams: Promise<{ truck?: string }> };

export default async function LoadPage({ params, searchParams }: LoadPageProps) {
  await requireOffice();
  const [{ loadId }, { truck }] = await Promise.all([params, searchParams]);
  return <LoadScreen {...await orNotFound(loadView(loadId, truck))} />;
}
