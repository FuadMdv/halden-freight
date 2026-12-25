import { TodayScreen } from "@/components/today/TodayScreen";
import { requireOffice } from "@/server/viewer";
import { todayView } from "@/server/views";

export default async function TodayPage() {
  await requireOffice();
  return <TodayScreen {...await todayView()} />;
}
