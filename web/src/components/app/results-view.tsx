"use client";

import { useMemo, useState } from "react";
import { Lock, Printer } from "lucide-react";
import { api } from "@/lib/data";
import type { Student } from "@/lib/data/types";
import { useData } from "@/lib/hooks";
import { subjectName } from "@/lib/labels";
import { Button, Skeleton } from "@/components/ui/primitives";
import { ColumnChart, SERIES } from "@/components/ui/charts";
import { ReportCard } from "@/components/app/report-card";
import { cn } from "@/lib/utils";

/** Published results for one student: exam switcher, subject chart and the printable report card. */
export function ResultsView({ student }: { student: Student }) {
  const profile = useData(["student-profile", student.id], () => api.students.profile(student.id));
  const results = useMemo(() => (profile.data?.results ?? []).filter((r) => r.published), [profile.data]);
  const pendingExam = profile.data?.results.find((r) => !r.published);
  const [idx, setIdx] = useState<number | null>(null);
  const cur = results[idx ?? results.length - 1];
  // Class position comes from the section tabulation (competition ranking), same source as the office gazette.
  const tab = useData(["tabulate", cur?.exam.id, student.sectionId], () => api.academics.tabulate(cur!.exam.id, student.sectionId), { enabled: !!cur });
  const mine = tab.data?.rows.find((r) => r.student.id === student.id);

  if (profile.isLoading) return <Skeleton className="h-96" />;
  if (!cur)
    return (
      <div className="card flex flex-col items-center gap-2 py-16 text-sm text-muted">
        <Lock className="size-6" /> No results published yet.
      </div>
    );

  return (
    <>
      <div className="no-print mb-4 flex flex-wrap items-center gap-2">
        {results.map((r, i) => (
          <button key={r.exam.id} onClick={() => setIdx(i)} className={cn("rounded-xl border px-3 py-1.5 text-sm font-semibold", r === cur ? "border-brand bg-brand-soft text-brand" : "border-line")}>
            {r.exam.name}
          </button>
        ))}
        {pendingExam && (
          <span className="flex items-center gap-1 text-xs text-muted">
            <Lock className="size-3.5" /> {pendingExam.exam.name} — being checked
          </span>
        )}
        <Button size="sm" variant="secondary" className="ml-auto" onClick={() => window.print()}>
          <Printer className="size-4" /> Print
        </Button>
      </div>
      <div className="no-print card mb-6 p-5">
        <ColumnChart height={190} data={cur.per.map((p) => ({ label: p.subject, sub: subjectName(p.subject), values: [typeof p.value === "number" ? Math.round((p.value / p.max) * 100) : 0] }))} series={[{ label: "Score %", color: SERIES[0] }]} format={(n) => `${n}%`} />
      </div>
      <div className="print-area">
        <ReportCard data={{ student, examName: cur.exam.name, per: cur.per, total: cur.total, max: cur.max, percent: cur.percent, grade: cur.grade, attendance: profile.data?.attendance.percent, position: mine?.position ?? null, classSize: tab.data?.rows.length }} />
      </div>
    </>
  );
}
