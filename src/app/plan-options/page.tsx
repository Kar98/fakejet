import { Suspense } from "react";
import PlanOptions from "@/components/PlanOptions";

export default function PlanOptionsPage() {
  return (
    <Suspense fallback={<p id="quote-loading">Loading your quote…</p>}>
      <PlanOptions />
    </Suspense>
  );
}
