"use client";

import { useState } from "react";
import { TODAY, labelSection } from "@/lib/data";
import { useTeacher } from "@/lib/teacher";
import { AttendanceMarker } from "@/components/app/attendance-marker";
import { PageHeader } from "@/components/ui/blocks";
import { Select, Skeleton } from "@/components/ui/primitives";

export default function TeacherAttendance() {
  const { classSection, sections, slots } = useTeacher();
  const [picked, setPicked] = useState<string | null>(null);
  const section = picked ?? classSection ?? sections[0];
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Roll call"
        description="Tap only the children who are absent, late or on leave."
        actions={
          sections.length > 1 && (
            <Select value={section ?? ""} onChange={(e) => setPicked(e.target.value)} className="w-32">
              {[...new Set([classSection, ...sections].filter(Boolean) as string[])].map((s) => (
                <option key={s} value={s}>
                  {labelSection(s)}
                  {s === classSection ? " (class)" : ""}
                </option>
              ))}
            </Select>
          )
        }
      />
      {slots.isLoading || !section ? <Skeleton className="h-96" /> : <AttendanceMarker key={section} sectionId={section} date={TODAY} />}
    </div>
  );
}
