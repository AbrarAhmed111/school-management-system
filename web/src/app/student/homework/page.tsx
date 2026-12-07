"use client";

import { PageHeader } from "@/components/ui/blocks";
import { HomeworkFeed } from "@/components/app/homework-feed";
import { useStudentSelf } from "@/lib/student";

export default function StudentHomework() {
  const s = useStudentSelf();
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Homework" description="Tick things off as you finish them. Only you can see your ticks." />
      {s && <HomeworkFeed sectionId={s.sectionId} storageKey={`smis.done.self.${s.id}`} />}
    </div>
  );
}
