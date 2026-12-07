"use client";

import { useTeacher } from "@/lib/teacher";
import { DiaryBoard } from "@/components/app/diary-board";
import { PageHeader } from "@/components/ui/blocks";
import { Skeleton } from "@/components/ui/primitives";

export default function TeacherDiary() {
  const { staffId, sections, slots } = useTeacher();
  return (
    <>
      <PageHeader title="Diary & homework" description="Post once to several sections. Parents get a single digest at 4 PM." />
      {slots.isLoading ? <Skeleton className="h-96" /> : <DiaryBoard teacherId={staffId} sections={sections} />}
    </>
  );
}
