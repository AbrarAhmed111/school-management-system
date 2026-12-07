"use client";

import { labelSection, SCHOOL, staffName } from "@/lib/data";
import { seed } from "@/lib/data/seed";
import type { Student } from "@/lib/data/types";
import { descriptiveGrade, gradeTone, letterGrade, PASS_PERCENT, type Letter } from "@/lib/domain/grading";
import { subjectName } from "@/lib/labels";
import { Crest } from "@/components/site/site-chrome";
import { QrMark } from "@/components/app/qr";
import { cn } from "@/lib/utils";

export interface ReportCardData {
  student: Student;
  examName: string;
  per: { subject: string; value: number | "A" | null; max: number }[];
  total: number;
  max: number;
  percent: number | null;
  grade: string;
  position?: number | null;
  classSize?: number;
  attendance?: number;
}

/** A4 report card. Position is shown only inside the section; failing subjects are marked, not hidden. */
export function ReportCard({ data }: { data: ReportCardData }) {
  const { student: s } = data;
  const sec = seed().sections.find((x) => x.id === s.sectionId);
  const remark = data.percent == null ? "" : data.percent >= 85 ? "An outstanding term. Keep reading widely and helping classmates." : data.percent >= 70 ? "Good, steady work. More revision practice will lift the weaker subjects." : data.percent >= 50 ? "Capable, but needs a regular study routine at home. Let's work on it together." : "Needs close support. Please meet the class teacher this month.";
  return (
    <div className="mx-auto w-full max-w-[794px] rounded-2xl bg-white p-4 text-ink-900 sm:p-8 print:p-8 shadow-card ring-1 ring-ink-900/10 print:shadow-none print:ring-0">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b-2 border-brand pb-4">
        <Crest className="h-14 w-12" />
        <div className="min-w-0 flex-1">
          <p className="font-display text-xl leading-tight sm:text-2xl">{SCHOOL.name}</p>
          <p className="text-xs text-ink-700/70">{SCHOOL.address}</p>
        </div>
        <div className="w-full text-left sm:w-auto sm:text-right">
          <p className="text-[11px] uppercase tracking-[0.2em] text-brand">Report card</p>
          <p className="font-semibold">{data.examName}</p>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-x-6 gap-y-1 py-4 text-[13px] sm:grid-cols-4">
        {[
          ["Student", s.name],
          ["Father", s.fatherName],
          ["Roll no", s.rollNo],
          ["Class", labelSection(s.sectionId)],
          ["Class teacher", staffName(sec?.classTeacherId)],
          ["Attendance", data.attendance != null ? `${data.attendance}%` : "—"],
          ["Position", data.position ? `${data.position}${data.classSize ? ` of ${data.classSize}` : ""}` : "—"],
          ["Session", SCHOOL.session],
        ].map(([k, v]) => (
          <div key={k as string}>
            <p className="text-[10.5px] uppercase tracking-wide text-ink-700/50">{k}</p>
            <p className="font-semibold">{v}</p>
          </div>
        ))}
      </div>
      <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      <table className="w-full min-w-[460px] text-[13px]">
        <thead>
          <tr className="bg-ink-900/5 text-left text-[11px] uppercase tracking-wide text-ink-700/70">
            <th className="px-3 py-2">Subject</th>
            <th className="px-3 py-2 text-right">Max</th>
            <th className="px-3 py-2 text-right">Obtained</th>
            <th className="px-3 py-2 text-right">%</th>
            <th className="px-3 py-2 text-center">Grade</th>
          </tr>
        </thead>
        <tbody>
          {data.per.map((p) => {
            const pc = typeof p.value === "number" ? (p.value / p.max) * 100 : null;
            const g = pc == null ? null : letterGrade(pc);
            return (
              <tr key={p.subject} className="border-b border-ink-900/10">
                <td className="px-3 py-2 font-medium">{subjectName(p.subject)}</td>
                <td className="px-3 py-2 text-right tabular">{p.max}</td>
                <td className={cn("px-3 py-2 text-right font-semibold tabular", pc != null && pc < PASS_PERCENT && "text-danger")}>{p.value === "A" ? "Absent" : p.value ?? "—"}</td>
                <td className="px-3 py-2 text-right tabular">{pc == null ? "—" : pc.toFixed(0)}</td>
                <td className="px-3 py-2 text-center">{g && <span className={cn("rounded-md px-2 py-0.5 text-xs font-bold", gradeTone[g])}>{g}</span>}</td>
              </tr>
            );
          })}
          <tr className="font-semibold">
            <td className="px-3 py-2.5">Total</td>
            <td className="px-3 py-2.5 text-right tabular">{data.max}</td>
            <td className="px-3 py-2.5 text-right tabular">{data.total}</td>
            <td className="px-3 py-2.5 text-right tabular">{data.percent ?? "—"}</td>
            <td className="px-3 py-2.5 text-center">
              <span className={cn("rounded-md px-2 py-0.5 text-xs font-bold", gradeTone[data.grade as Letter] ?? "")}>{data.grade}</span>
            </td>
          </tr>
        </tbody>
      </table>
      </div>
      <div className="mt-5 grid gap-4 sm:grid-cols-[1fr_auto]">
        <div className="rounded-xl bg-ink-900/[0.04] p-4 text-[13px]">
          <p className="mb-1 text-[10.5px] uppercase tracking-wide text-ink-700/50">Overall · {data.percent != null ? descriptiveGrade(data.percent) : "—"}</p>
          <p className="italic">{remark}</p>
        </div>
        <QrMark value={`rc:${s.id}:${data.examName}`} size={72} />
      </div>
      <div className="mt-10 grid grid-cols-3 gap-3 text-center sm:gap-6 text-[11px] text-ink-700/60">
        {["Class teacher", "Exam controller", "Principal"].map((r) => (
          <div key={r} className="border-t border-ink-900/20 pt-1.5">
            {r}
          </div>
        ))}
      </div>
    </div>
  );
}
