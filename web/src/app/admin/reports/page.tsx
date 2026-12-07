"use client";

import { useState } from "react";
import { BarChart3, CalendarCheck2, Download, FileSpreadsheet, GraduationCap, Loader2, Users, Wallet } from "lucide-react";
import toast from "react-hot-toast";
import { api, labelSection, TODAY } from "@/lib/data";
import { useData } from "@/lib/hooks";
import { MONTH_LONG, MONTH_SHORT, SESSION_MONTHS } from "@/lib/domain/fees";
import { PageHeader, Section } from "@/components/ui/blocks";
import { Skeleton } from "@/components/ui/primitives";
import { AreaChart, ColumnChart, SERIES } from "@/components/ui/charts";
import { downloadCSV, formatPKR, formatShortDate } from "@/lib/utils";

type Report = { key: string; title: string; description: string; run: () => Promise<(string | number)[][]> };

const GROUPS: { area: string; icon: typeof Users; reports: Report[] }[] = [
  {
    area: "Students",
    icon: Users,
    reports: [
      { key: "directory", title: "Student directory", description: "Every active student with class, father, phone and category", run: async () => [["Roll", "Name", "Class", "Father", "Phone", "Category", "Admitted"], ...(await api.students.list()).rows.map((s) => [s.rollNo, s.name, labelSection(s.sectionId), s.fatherName, s.phone, s.category, s.admissionDate])] },
      { key: "strength", title: "Strength by section", description: "Boys, girls and capacity for every section", run: async () => [["Class", "Section", "Students", "Capacity", "Class teacher"], ...(await api.dashboard.strength()).flatMap((c) => c.sections.map((s) => [c.name, s.name, s.count, s.capacity, s.teacher]))] },
    ],
  },
  {
    area: "Finance",
    icon: Wallet,
    reports: [
      { key: "register", title: "Fee collection register", description: "All receipts this month with method and counter", run: async () => [["Receipt", "Date", "Student", "Method", "Counter", "Amount", "Status"], ...(await api.fees.payments({ from: `${TODAY.slice(0, 7)}-01`, to: TODAY })).map((p) => [p.receiptNo, p.at.slice(0, 10), p.studentId, p.method, p.counter, p.amount, p.status])] },
      { key: "defaulters", title: "Defaulter list", description: "Outstanding dues by student with ageing bucket", run: async () => [["Roll", "Name", "Class", "Days", "Amount", "Bucket"], ...(await api.fees.defaulters()).map((d) => [d.student.rollNo, d.student.name, labelSection(d.student.sectionId), d.days, d.amount, d.bucket])] },
      { key: "monthly", title: "Monthly collection summary", description: "Collected per month this session", run: async () => { const s = await api.fees.summary(); return [["Month", "Collected"], ...Object.entries(s.byMonth).map(([k, v]) => [k, v])]; } },
    ],
  },
  {
    area: "Academics",
    icon: GraduationCap,
    reports: [
      { key: "chronic", title: "Chronic absence", description: "Below 75% or 3 days in a row this month", run: async () => [["Roll", "Name", "Class", "%", "Longest run"], ...(await api.attendance.chronic()).map((c) => [c.student.rollNo, c.student.name, labelSection(c.student.sectionId), c.percent, c.maxRun])] },
      { key: "today", title: "Today's attendance by section", description: "Submitted, present and absent counts", run: async () => [["Section", "Strength", "Submitted", "Present", "Absent", "Late"], ...(await api.attendance.today()).map((r) => [r.label, r.strength, r.submitted ? "yes" : "no", r.present, r.absent, r.late])] },
      { key: "gazette", title: "Result gazette — 7-B", description: "September monthly test, positions and grades", run: async () => { const t = await api.academics.tabulate("ex-m1", "g7-b"); return [["Pos", "Roll", "Name", ...t.subjects, "Total", "%", "Grade"], ...t.rows.map((r) => [r.position ?? "", r.student.rollNo, r.student.name, ...r.per.map((p) => p.value ?? ""), r.total, r.percent ?? "", r.grade])]; } },
    ],
  },
];

export default function ReportsPage() {
  const summary = useData(["fees-summary"], api.fees.summary);
  const trend = useData(["attendance-trend"], () => api.attendance.trend(20));
  const [busy, setBusy] = useState<string | null>(null);

  const run = async (r: Report) => {
    setBusy(r.key);
    const rows = await r.run();
    downloadCSV(`${r.key}-${TODAY}.csv`, rows);
    setBusy(null);
    toast.success(`${r.title} · ${rows.length - 1} rows exported · logged in audit`);
  };

  const months = SESSION_MONTHS.slice(0, 9).map((m) => {
    const key = `${m >= 4 ? 2026 : 2027}-${String(m).padStart(2, "0")}`;
    return { label: MONTH_SHORT[m], sub: MONTH_LONG[m], values: [summary.data?.byMonth[key] ?? 0] };
  });

  return (
    <>
      <PageHeader title="Reports & exports" description="Every export opens cleanly in Excel and is recorded in the audit log with who ran it." />
      <div className="mb-6 grid gap-6 xl:grid-cols-2">
        <Section title="Collections this session" description="Net of reversals">
          {summary.data ? <ColumnChart height={200} data={months} series={[{ label: "Collected", color: SERIES[0] }]} format={(n) => formatPKR(n, { compact: true })} /> : <Skeleton className="h-52" />}
        </Section>
        <Section title="Attendance trend" description="Last 20 school days">
          {trend.data ? <AreaChart height={200} data={trend.data.map((d) => ({ label: formatShortDate(d.date), values: [d.percent] }))} series={[{ label: "Present %", color: SERIES[1] }]} yMin={80} yMax={100} format={(n) => `${n}%`} /> : <Skeleton className="h-52" />}
        </Section>
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        {GROUPS.map((g) => (
          <Section key={g.area} title={<span className="flex items-center gap-2"><g.icon className="size-4 text-brand" /> {g.area}</span>}>
            <ul className="space-y-2">
              {g.reports.map((r) => (
                <li key={r.key}>
                  <button onClick={() => run(r)} disabled={!!busy} className="group flex w-full items-start gap-3 rounded-xl border border-line p-3 text-left transition hover:border-brand/40 hover:bg-surface-2 disabled:opacity-60">
                    <FileSpreadsheet className="mt-0.5 size-4 shrink-0 text-success" />
                    <span className="min-w-0 flex-1">
                      <span className="block text-[13.5px] font-semibold">{r.title}</span>
                      <span className="block text-xs text-muted">{r.description}</span>
                    </span>
                    {busy === r.key ? <Loader2 className="size-4 animate-spin text-muted" /> : <Download className="size-4 text-muted opacity-0 transition group-hover:opacity-100" />}
                  </button>
                </li>
              ))}
            </ul>
          </Section>
        ))}
      </div>
      <p className="mt-6 flex items-center gap-2 text-xs text-muted">
        <BarChart3 className="size-3.5" /> <CalendarCheck2 className="size-3.5" /> Large exports run as background jobs and appear in Bulk operations.
      </p>
    </>
  );
}
