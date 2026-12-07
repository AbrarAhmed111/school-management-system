"use client";

import { TODAY } from "@/lib/data";
import { useTeacher } from "@/lib/teacher";
import { dayIndex } from "@/lib/labels";
import { TimetableGrid } from "@/components/app/timetable-grid";
import { PageHeader } from "@/components/ui/blocks";
import { Skeleton } from "@/components/ui/primitives";

export default function TeacherTimetable() {
  const { slots } = useTeacher();
  return (
    <>
      <PageHeader title="My timetable" description={`${slots.data?.length ?? 0} periods a week. Substitutions show up here and on your phone.`} />
      <div className="card p-4">{slots.isLoading ? <Skeleton className="h-[480px]" /> : <TimetableGrid slots={slots.data ?? []} perspective="teacher" highlightDay={dayIndex(TODAY) + 1} />}</div>
    </>
  );
}
