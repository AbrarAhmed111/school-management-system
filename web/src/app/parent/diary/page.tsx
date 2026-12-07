"use client";

import { labelSection } from "@/lib/data";
import { PageHeader } from "@/components/ui/blocks";
import { ChildPicker, NoChildren, useChildren } from "@/components/app/child-picker";
import { HomeworkFeed } from "@/components/app/homework-feed";

export default function ParentDiary() {
  const { kids, child, select } = useChildren();
  if (!child) return <NoChildren title="Diary & homework" />;
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Diary" description={child ? `What ${child.name.split(" ")[0]}'s teachers posted for ${labelSection(child.sectionId)}` : ""} />
      <ChildPicker kids={kids} child={child} onSelect={select} />
      {child && <HomeworkFeed key={child.id} sectionId={child.sectionId} storageKey={`smis.done.${child.id}`} />}
    </div>
  );
}
