import { TodayScreen } from "@/components/today/TodayScreen";
import { PageHead } from "@/components/ui";
import { requireOffice } from "@/server/viewer";
import { todayView } from "@/server/views";

export default async function TodayPage() {
  await requireOffice();
  const view = await todayView();
  if (!view.rows.length) return <PageHead title="No trucks are out" note="A truck shows up here when it is away from the yard." />;
  return <TodayScreen {...view} />;
}
