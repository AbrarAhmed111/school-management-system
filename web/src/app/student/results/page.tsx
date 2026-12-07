"use client";

import { PageHeader } from "@/components/ui/blocks";
import { ResultsView } from "@/components/app/results-view";
import { useStudentSelf } from "@/lib/student";

export default function StudentResults() {
  const s = useStudentSelf();
  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title="My results" />
      {s && <ResultsView student={s} />}
    </div>
  );
}
