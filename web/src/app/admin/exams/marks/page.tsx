"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { api } from "@/lib/data";
import { seed } from "@/lib/data/seed";
import { useData } from "@/lib/hooks";
import type { MarkState } from "@/lib/domain/grading";
import { subjectName } from "@/lib/labels";
import { PageHeader, StatCard } from "@/components/ui/blocks";
import { Button, Segmented, Select, Skeleton } from "@/components/ui/primitives";
import { MarksSheet } from "@/components/app/marks-sheet";
import { cn } from "@/lib/utils";

const TONE: Record<MarkState, string> = { open: "bg-surface-2 text-muted", submitted: "bg-info/15 text-info", verified: "bg-marigold-400/25 text-foreground", locked: "bg-ink-800 text-white", published: "bg-success text-white" };

function Marks() {
  const params = useSearchParams();
  const exams = useData(["exams"], api.academics.exams);
  const [examId, setExamId] = useState(() => {
    const q = params.get("exam");
    return q && seed().exams.some((e) => e.id === q) ? q : "ex-m2";
  });
  const overview = useData(["sections-overview", examId], () => api.academics.sectionsOverview(examId));
  const [open, setOpen] = useState<{ sectionId: string; subject: string } | null>(null);
  const [filter, setFilter] = useState<"all" | MarkState>("all");

  const rows = useMemo(() => overview.data ?? [], [overview.data]);
  const bySection = useMemo(() => {
    const m = new Map<string, typeof rows>();
    rows.forEach((r) => m.set(r.sectionId, [...(m.get(r.sectionId) ?? []), r]));
    return [...m.entries()].filter(([, l]) => filter === "all" || l.some((x) => x.state === filter));
  }, [rows, filter]);
  const count = (s: MarkState) => rows.filter((r) => r.state === s).length;

  if (open)
    return (
      <>
        <PageHeader
          title="Award sheet"
          actions={
            <Button variant="ghost" size="sm" onClick={() => setOpen(null)}>
              <ArrowLeft className="size-4" /> All sheets
            </Button>
          }
        />
        <div className="mx-auto max-w-3xl">
          <MarksSheet examId={examId} {...open} />
        </div>
      </>
    );

  return (
    <>
      <PageHeader
        title="Award sheets"
        description="Every subject in every section, from entry to publication. Click a cell to open the sheet."
        actions={
          <Select value={examId} onChange={(e) => setExamId(e.target.value)} className="w-64">
            {exams.data?.map((e) => (
              <option key={e.id} value={e.id}>
                {e.name}
              </option>
            ))}
          </Select>
        }
      />
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-5">
        {(["open", "submitted", "verified", "locked", "published"] as MarkState[]).map((s) => (
          <StatCard key={s} label={s[0].toUpperCase() + s.slice(1)} value={count(s)} loading={overview.isLoading} hint={rows.length ? `${Math.round((count(s) / rows.length) * 100)}% of sheets` : ""} />
        ))}
      </div>
      <div className="mb-3 flex items-center gap-3">
        <Segmented size="sm" value={filter} onChange={setFilter} options={[{ value: "all", label: "All" }, { value: "open", label: "Open" }, { value: "submitted", label: "Awaiting verify" }, { value: "verified", label: "Awaiting lock" }]} />
        <div className="ml-auto hidden items-center gap-2 text-[11px] text-muted md:flex">
          {(Object.keys(TONE) as MarkState[]).map((s) => (
            <span key={s} className="flex items-center gap-1">
              <span className={cn("size-3 rounded", TONE[s])} /> {s}
            </span>
          ))}
        </div>
      </div>
      {overview.isLoading ? (
        <Skeleton className="h-[480px]" />
      ) : (
        <div className="card divide-y divide-line">
          {bySection.map(([sec, list]) => (
            <div key={sec} className="flex flex-wrap items-center gap-2 px-4 py-2.5">
              <span className="w-24 whitespace-nowrap font-display text-sm">{list[0].label}</span>
              <div className="flex flex-1 flex-wrap gap-1.5">
                {list.map((r) => (
                  <button key={r.subject} onClick={() => setOpen({ sectionId: r.sectionId, subject: r.subject })} title={`${subjectName(r.subject)} · ${r.entered}/${r.total} entered · ${r.state}`} className={cn("relative h-8 min-w-14 overflow-hidden rounded-lg px-2 text-[11px] font-semibold transition hover:ring-2 hover:ring-brand/40", TONE[r.state])}>
                    {r.subject}
                    {r.state === "open" && r.total > 0 && <span className="absolute inset-x-0 bottom-0 h-0.5 bg-brand" style={{ width: `${(r.entered / r.total) * 100}%` }} />}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}

export default function Page() {
  return (
    <Suspense>
      <Marks />
    </Suspense>
  );
}
