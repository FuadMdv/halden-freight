import { House } from "lucide-react";
import Link from "next/link";
import { PageHead } from "@/components/ui";

export default function NotFound() {
  return (
    <PageHead title="Nothing here" note="This truck is not waiting for a load, or the page has moved.">
      <Link className="btn btn-primary" href="/"><House /> Back to today</Link>
    </PageHead>
  );
}
