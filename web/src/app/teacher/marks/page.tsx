"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { ArrowLeft, ChevronRight } from "lucide-react";
import { api } from "@/lib/data";
import { seed } from "@/lib/data/seed";
import { useData } from "@/lib/hooks";
import { useTeacher } from "@/lib/teacher";
import { subjectName } from "@/lib/labels";
import { MarksSheet } from "@/components/app/marks-sheet";
import { PageHeader } from "@/components/ui/blocks";
import { Badge, Button, Select, Skeleton } from "@/components/ui/primitives";

function Marks() {
  const params = useSearchParams();
  const { sections, slots } = useTeacher();
  const exams = useData(["exams"], api.academics.exams);
  const [examId, setExamId] = useState(() => {
    const q = params.get("exam");
    return q && seed().exams.some((e) => e.id === q) ? q : "ex-m2";
  });
  const [open, setOpen] = useState<{ sectionId: string; subject: string } | null>(params.get("section") && params.get("subject") ? { sectionId: params.get("section")!, subject: params.get("subject")! } : null);
  const overview = useData(["sections-overview", examId], () => api.academics.sectionsOverview(examId));
  const mine = (slots.data ?? []).map((s) => `${s.sectionId}|${s.subject}`);
  const rows = (overview.data ?? []).filter((r) => mine.includes(`${r.sectionId}|${r.subject}`));

  // A teacher may only open sheets for the section + subject they actually teach (links can be edited by hand).
  if (open && slots.isLoading) return <Skeleton className="mx-auto h-96 max-w-3xl rounded-2xl" />;
  if (open && !mine.includes(`${open.sectionId}|${open.subject}`))
    return (
      <div className="card mx-auto grid max-w-xl place-items-center gap-3 p-10 text-center">
        <p className="font-display text-xl">This award sheet isn&apos;t assigned to you</p>
        <p className="text-sm text-muted">You can only enter marks for the subjects you teach. Ask the exam office if this looks wrong.</p>
        <Button variant="secondary" onClick={() => setOpen(null)}>
          <ArrowLeft className="size-4" /> My award sheets
        </Button>
      </div>
    );
  if (open)
    return (
      <div className="mx-auto max-w-3xl">
        <PageHeader
          title="Award sheet"
          actions={
            <Button variant="ghost" size="sm" onClick={() => setOpen(null)}>
              <ArrowLeft className="size-4" /> My sheets
            </Button>
          }
        />
        <MarksSheet examId={examId} {...open} />
      </div>
    );

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Marks"
        description={`${sections.length} sections · your subjects only`}
        actions={
          <Select value={examId} onChange={(e) => setExamId(e.target.value)} className="w-60">
            {exams.data?.map((e) => (
              <option key={e.id} value={e.id}>
                {e.name}
              </option>
            ))}
          </Select>
        }
      />
      {overview.isLoading || slots.isLoading ? (
        <Skeleton className="h-72" />
      ) : (
        <ul className="card divide-y divide-line">
          {rows.map((r) => (
            <li key={r.sectionId + r.subject}>
              <button onClick={() => setOpen({ sectionId: r.sectionId, subject: r.subject })} className="flex w-full items-center gap-3 px-4 py-3.5 text-left hover:bg-surface-2/60">
                <span className="w-16 font-display">{r.label}</span>
                <span className="flex-1 text-[14px] font-semibold">{subjectName(r.subject)}</span>
                <span className="text-xs tabular text-muted">
                  {r.entered}/{r.total}
                </span>
                <Badge tone={r.state === "open" ? "warning" : r.state === "published" ? "success" : "info"}>{r.state}</Badge>
                <ChevronRight className="size-4 text-muted" />
              </button>
            </li>
          ))}
          {!rows.length && <li className="py-10 text-center text-sm text-muted">No award sheets for this exam.</li>}
        </ul>
      )}
    </div>
  );
}

export default function Page() {
  return (
    <Suspense>
      <Marks />
    </Suspense>
  );
}
