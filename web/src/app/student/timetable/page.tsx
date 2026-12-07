"use client";

import { api, labelSection, TODAY } from "@/lib/data";
import { useData } from "@/lib/hooks";
import { dayIndex } from "@/lib/labels";
import { useStudentSelf } from "@/lib/student";
import { TimetableGrid } from "@/components/app/timetable-grid";
import { PageHeader } from "@/components/ui/blocks";
import { Skeleton } from "@/components/ui/primitives";

export default function StudentTimetable() {
  const s = useStudentSelf();
  const tt = useData(["timetable", "section", s?.sectionId], () => api.timetable.section(s!.sectionId), { enabled: !!s });
  return (
    <>
      <PageHeader title="Timetable" description={s ? `${labelSection(s.sectionId)} · Friday ends after period 5` : ""} />
      <div className="card p-4">{tt.isLoading || !tt.data ? <Skeleton className="h-[480px]" /> : <TimetableGrid slots={tt.data} perspective="section" highlightDay={dayIndex(TODAY) + 1} />}</div>
    </>
  );
}
