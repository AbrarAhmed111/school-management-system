"use client";

import { PageHeader } from "@/components/ui/blocks";
import { ChildPicker, NoChildren, useChildren } from "@/components/app/child-picker";
import { ResultsView } from "@/components/app/results-view";

export default function ParentResults() {
  const { kids, child, select } = useChildren();
  if (!child) return <NoChildren title="Results" />;
  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title="Results" description="Report cards appear here the moment the school publishes them." />
      <ChildPicker kids={kids} child={child} onSelect={select} />
      {child && <ResultsView key={child.id} student={child} />}
    </div>
  );
}
