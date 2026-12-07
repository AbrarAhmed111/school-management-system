"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState } from "react";
import { ArrowLeft, BellRing, Download } from "lucide-react";
import toast from "react-hot-toast";
import { api, labelSection, TODAY } from "@/lib/data";
import { seed } from "@/lib/data/seed";
import { useData } from "@/lib/hooks";
import { ATTENDANCE_TONE, type AttendanceStatus } from "@/lib/domain/attendance";
import { PageHeader, Section, StatCard } from "@/components/ui/blocks";
import { Avatar, Badge, Button, Input, Segmented, Select, Skeleton } from "@/components/ui/primitives";
import { AreaChart, SERIES } from "@/components/ui/charts";
import { AttendanceMarker } from "@/components/app/attendance-marker";
import { cn, downloadCSV, formatShortDate, pct } from "@/lib/utils";

function Attendance() {
  const params = useSearchParams();
  const router = useRouter();
  const sectionParam = params.get("section");
  const section = sectionParam && seed().sections.some((s) => s.id === sectionParam) ? sectionParam : null;
  const [view, setView] = useState<"today" | "register" | "chronic">("today");
  const [filter, setFilter] = useState<"all" | "pending" | "done">("all");
  const today = useData(["attendance-today"], api.attendance.today);
  const trend = useData(["attendance-trend"], () => api.attendance.trend(20));
  const [regSection, setRegSection] = useState("g7-b");
  const [month, setMonth] = useState(TODAY.slice(0, 7));
  const register = useData(["register", regSection, month], () => api.attendance.register(regSection, month), { enabled: view === "register" });
  const chronic = useData(["chronic"], api.attendance.chronic, { enabled: view === "chronic" });

  const rows = today.data ?? [];
  const done = rows.filter((r) => r.submitted);
  const present = done.reduce((a, r) => a + r.present, 0);
  const marked = done.reduce((a, r) => a + r.strength, 0);
  const shown = rows.filter((r) => filter === "all" || (filter === "pending" ? !r.submitted : r.submitted));
  const byClass = useMemo(() => {
    const m = new Map<string, typeof rows>();
    shown.forEach((r) => m.set(r.section.classId, [...(m.get(r.section.classId) ?? []), r]));
    return [...m.entries()];
  }, [shown]);

  if (section)
    return (
      <>
        <PageHeader
          title={`Mark attendance · ${labelSection(section)}`}
          crumbs={[{ label: "Attendance", href: "/admin/attendance" }, { label: labelSection(section) }]}
          actions={
            <Button variant="ghost" size="sm" onClick={() => router.push("/admin/attendance")}>
              <ArrowLeft className="size-4" /> Back
            </Button>
          }
        />
        <div className="mx-auto max-w-3xl">
          <AttendanceMarker sectionId={section} date={TODAY} onDone={() => router.push("/admin/attendance")} />
        </div>
      </>
    );

  return (
    <>
      <PageHeader
        title="Attendance"
        description="Live roll-call status for every section, monthly registers and children who need a follow-up call."
        actions={<Segmented value={view} onChange={setView} options={[{ value: "today", label: "Today" }, { value: "register", label: "Register" }, { value: "chronic", label: "Chronic absence" }]} />}
      />

      {view === "today" && (
        <>
          <div className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
            <StatCard label="Present today" value={`${pct(present, marked)}%`} loading={today.isLoading} hint={`${present.toLocaleString()} of ${marked.toLocaleString()} marked`} />
            <StatCard label="Sections submitted" value={`${done.length} / ${rows.length}`} loading={today.isLoading} />
            <StatCard label="Absent" value={done.reduce((a, r) => a + r.absent, 0)} loading={today.isLoading} hint="alerts sent to parents" />
            <StatCard tone="brand" label="Still pending" value={rows.length - done.length} loading={today.isLoading} hint="nudge the class teacher" />
          </div>
          <Section title="Attendance, last 20 school days" className="mb-6">
            {trend.data ? <AreaChart height={180} data={trend.data.map((d) => ({ label: formatShortDate(d.date), values: [d.percent] }))} series={[{ label: "Present %", color: SERIES[0] }]} yMin={80} yMax={100} format={(n) => `${n}%`} /> : <Skeleton className="h-44" />}
          </Section>
          <div className="mb-3 flex items-center gap-3">
            <Segmented size="sm" value={filter} onChange={setFilter} options={[{ value: "all", label: "All" }, { value: "pending", label: `Pending ${rows.length - done.length}` }, { value: "done", label: "Submitted" }]} />
            {rows.length - done.length > 0 && (
              <Button size="sm" variant="secondary" className="ml-auto" onClick={() => toast.success(`Reminder sent to ${rows.length - done.length} class teachers`)}>
                <BellRing className="size-4" /> Remind pending
              </Button>
            )}
          </div>
          {today.isLoading ? (
            <Skeleton className="h-96" />
          ) : (
            <div className="space-y-4">
              {byClass.map(([classId, list]) => (
                <div key={classId}>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">{seed().classes.find((c) => c.id === classId)?.name}</p>
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
                    {list.map((r) => (
                      <Link key={r.section.id} href={`/admin/attendance?section=${r.section.id}`} className={cn("card flex items-center gap-3 p-3.5 transition hover:-translate-y-0.5 hover:shadow-lift", !r.submitted && "ring-1 ring-warning/40")}>
                        <div className={cn("grid size-11 place-items-center rounded-xl font-display text-sm", r.submitted ? "bg-success/10 text-success" : "bg-warning/10 text-warning")}>{r.label}</div>
                        <div className="min-w-0 flex-1">
                          {r.submitted ? (
                            <>
                              <p className="text-[13px] font-semibold">
                                {r.present}/{r.strength} present
                              </p>
                              <p className="text-xs text-muted">
                                {r.absent} absent · {r.late} late
                              </p>
                            </>
                          ) : (
                            <>
                              <p className="text-[13px] font-semibold text-warning">Not marked</p>
                              <p className="text-xs text-muted">{r.strength} students · tap to mark</p>
                            </>
                          )}
                        </div>
                        {r.submitted && <span className="font-display text-lg tabular">{pct(r.present + r.late, r.strength, 0)}%</span>}
                      </Link>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {view === "register" && (
        <Section
          title="Monthly register"
          description="Printable, the same layout as the paper register"
          action={
            <div className="flex flex-wrap gap-2">
              <Select value={regSection} onChange={(e) => setRegSection(e.target.value)} className="h-8 w-28 text-xs">
                {seed().sections.map((s) => (
                  <option key={s.id} value={s.id}>
                    {labelSection(s.id)}
                  </option>
                ))}
              </Select>
              <Input type="month" value={month} max={TODAY.slice(0, 7)} onChange={(e) => setMonth(e.target.value)} className="h-8 w-36 text-xs" />
              <Button size="sm" variant="secondary" disabled={!register.data} onClick={() => downloadCSV(`register-${regSection}-${month}.csv`, [["Roll", "Name", ...(register.data?.days.map((d) => d.slice(8)) ?? []), "%"], ...(register.data?.rows.map((r) => [r.student.rollNo, r.student.name, ...r.statuses.map((s) => s ?? ""), r.percent]) ?? [])])}>
                <Download className="size-4" /> CSV
              </Button>
            </div>
          }
        >
          {register.data ? (
            <div className="overflow-x-auto">
              <table className="w-full text-[12px]">
                <thead>
                  <tr className="text-muted">
                    <th className="sticky left-0 z-10 bg-surface px-2 py-1.5 text-left font-semibold">Student</th>
                    {register.data.days.map((d) => (
                      <th key={d} className="w-6 px-0.5 py-1.5 text-center font-medium tabular">
                        {Number(d.slice(8))}
                      </th>
                    ))}
                    <th className="px-2 text-right font-semibold">%</th>
                  </tr>
                </thead>
                <tbody>
                  {register.data.rows.map((r) => (
                    <tr key={r.student.id} className="border-t border-line/60">
                      <td className="sticky left-0 z-10 max-w-48 truncate bg-surface px-2 py-1 font-medium">
                        <span className="mr-2 tabular text-muted">{r.student.rollNo}</span>
                        {r.student.name}
                      </td>
                      {r.statuses.map((s, i) => (
                        <td key={i} className="px-0.5 py-1 text-center">
                          {s ? <span title={s} className={cn("mx-auto block size-4 rounded-[4px] text-[9px] font-bold leading-4", ATTENDANCE_TONE[s as AttendanceStatus], s === "P" ? "opacity-70" : "text-white")}>{s === "P" ? "" : s[0]}</span> : <span className="text-muted/40">·</span>}
                        </td>
                      ))}
                      <td className={cn("px-2 text-right font-semibold tabular", r.chronic && "text-danger")}>{r.percent}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <Skeleton className="h-96" />
          )}
        </Section>
      )}

      {view === "chronic" && (
        <Section title="Chronic absence" description="Below 75% this month, or absent three days in a row. Call before it becomes a dropout.">
          {chronic.data ? (
            chronic.data.length ? (
              <ul className="divide-y divide-line">
                {chronic.data.map((c) => (
                  <li key={c.student.id} className="flex flex-wrap items-center gap-3 py-3">
                    <Avatar name={c.student.name} src={c.student.photo} size={38} />
                    <Link href={`/admin/students/${c.student.id}`} className="min-w-40 flex-1 hover:text-brand">
                      <p className="text-[13.5px] font-semibold">{c.student.name}</p>
                      <p className="text-xs text-muted">
                        {c.student.rollNo} · {labelSection(c.student.sectionId)}
                      </p>
                    </Link>
                    {c.maxRun >= 3 && <Badge tone="danger">{c.maxRun} days in a row</Badge>}
                    <span className={cn("w-16 text-right font-display text-lg tabular", c.percent < 75 ? "text-danger" : "")}>{c.percent}%</span>
                    <Button size="xs" variant="secondary" onClick={() => toast.success(`Follow-up logged for ${c.student.name}`)}>
                      Log call
                    </Button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="py-10 text-center text-sm text-muted">No chronic absence this month.</p>
            )
          ) : (
            <Skeleton className="h-72" />
          )}
        </Section>
      )}
    </>
  );
}

export default function Page() {
  return (
    <Suspense>
      <Attendance />
    </Suspense>
  );
}
