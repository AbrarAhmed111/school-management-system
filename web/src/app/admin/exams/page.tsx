"use client";

import Link from "next/link";
import { useState } from "react";
import { CalendarDays, ClipboardList, FileSpreadsheet, Printer, Sparkles } from "lucide-react";
import toast from "react-hot-toast";
import { api, staffName } from "@/lib/data";
import { CLASSES } from "@/lib/data/seed";
import type { Exam } from "@/lib/data/types";
import { useData } from "@/lib/hooks";
import { subjectColor, subjectName } from "@/lib/labels";
import { PageHeader, Section } from "@/components/ui/blocks";
import { Badge, Button, Select, Skeleton } from "@/components/ui/primitives";
import { cn, formatDate } from "@/lib/utils";

const STATUS_TONE: Record<Exam["status"], "info" | "warning" | "success" | "ink" | undefined> = { planning: undefined, scheduled: "info", in_progress: "warning", marking: "warning", published: "success" };

export default function ExamsPage() {
  const exams = useData(["exams"], api.academics.exams);
  const [examId, setExamId] = useState("ex-mid");
  const [classId, setClassId] = useState("g7");
  const sheet = useData(["datesheet", examId, classId], () => api.academics.dateSheet(examId, classId));
  const exam = exams.data?.find((e) => e.id === examId);

  return (
    <>
      <PageHeader
        title="Examinations"
        description="Exam calendar, date sheets with rooms and invigilators, and admit cards. Fees never block admit cards."
        actions={
          <Button variant="secondary" size="sm" onClick={() => toast.success("Draft exam created — add classes and dates")}>
            <Sparkles className="size-4" /> New exam
          </Button>
        }
      />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {exams.isLoading
          ? Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-36 rounded-2xl" />)
          : exams.data!.map((e) => (
              <button key={e.id} onClick={() => setExamId(e.id)} className={cn("card p-4 text-left transition hover:-translate-y-0.5 hover:shadow-lift", examId === e.id && "ring-2 ring-brand")}>
                <div className="mb-3 flex items-center justify-between">
                  <Badge tone={STATUS_TONE[e.status]}>{e.status.replace("_", " ")}</Badge>
                  <span className="text-xs text-muted">{e.weightage}% weight</span>
                </div>
                <p className="font-display text-[17px] leading-tight">{e.name}</p>
                <p className="mt-1 flex items-center gap-1.5 text-xs text-muted">
                  <CalendarDays className="size-3.5" /> {formatDate(e.startDate)} – {formatDate(e.endDate)}
                </p>
                <p className="mt-1 text-xs text-muted">{e.classIds.length} classes</p>
              </button>
            ))}
      </div>

      <div className="mb-6 grid gap-3 sm:grid-cols-2">
        <Link href={`/admin/exams/marks?exam=${examId}`} className="card flex items-center gap-4 p-4 transition hover:shadow-lift">
          <span className="grid size-11 place-items-center rounded-xl bg-brand-soft text-brand">
            <FileSpreadsheet className="size-5" />
          </span>
          <div>
            <p className="font-semibold">Award sheets</p>
            <p className="text-xs text-muted">Entry progress and approvals for every section</p>
          </div>
        </Link>
        <Link href={`/admin/exams/results?exam=${examId}`} className="card flex items-center gap-4 p-4 transition hover:shadow-lift">
          <span className="grid size-11 place-items-center rounded-xl bg-success/10 text-success">
            <ClipboardList className="size-5" />
          </span>
          <div>
            <p className="font-semibold">Results & report cards</p>
            <p className="text-xs text-muted">Tabulation, positions and printable report cards</p>
          </div>
        </Link>
      </div>

      <Section
        title={`Date sheet · ${exam?.name ?? ""}`}
        description="Rooms and invigilators are assigned automatically; no teacher invigilates their own subject"
        action={
          <div className="flex gap-2">
            <Select value={classId} onChange={(e) => setClassId(e.target.value)} className="h-8 w-32 text-xs">
              {CLASSES.filter((c) => exam?.classIds.includes(c.id) ?? true).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
            <Button size="sm" variant="secondary" onClick={() => window.print()}>
              <Printer className="size-4" /> Print
            </Button>
            <Button size="sm" onClick={() => toast.success(`Admit cards ready for ${CLASSES.find((c) => c.id === classId)?.name} — class teachers notified`)}>
              Admit cards
            </Button>
          </div>
        }
      >
        {sheet.data ? (
          <div className="print-area overflow-x-auto">
            <table className="w-full min-w-[640px] text-[13px]">
              <thead>
                <tr className="border-b border-line text-left text-[11.5px] uppercase tracking-wide text-muted">
                  <th className="py-2 font-semibold">Date</th>
                  <th className="font-semibold">Subject</th>
                  <th className="font-semibold">Time</th>
                  <th className="font-semibold">Marks</th>
                  <th className="font-semibold">Room</th>
                  <th className="font-semibold">Invigilator</th>
                </tr>
              </thead>
              <tbody>
                {sheet.data.map((p) => (
                  <tr key={p.id} className="border-b border-line/60 last:border-0">
                    <td className="py-2.5 font-semibold">{formatDate(p.date)}</td>
                    <td>
                      <span className="mr-2 inline-block size-2 rounded-full" style={{ background: subjectColor(p.subject) }} />
                      {subjectName(p.subject)}
                    </td>
                    <td className="tabular text-muted">
                      {p.start}–{p.end}
                    </td>
                    <td className="tabular">
                      {p.maxMarks} <span className="text-muted">(pass {p.passMarks})</span>
                    </td>
                    <td>{p.room}</td>
                    <td className="text-muted">{staffName(p.invigilatorId)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Skeleton className="h-72" />
        )}
      </Section>
    </>
  );
}
