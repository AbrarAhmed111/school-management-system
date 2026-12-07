"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { CalendarRange, CheckCircle2, Layers, Printer, Search, Sparkles } from "lucide-react";
import toast from "react-hot-toast";
import { api, labelSection } from "@/lib/data";
import { CLASSES, SCHOOL } from "@/lib/data/seed";
import type { Challan, Student } from "@/lib/data/types";
import { useData, useInvalidate, useMe } from "@/lib/hooks";
import { PageHeader, Section, StatCard, StatusPill } from "@/components/ui/blocks";
import { Badge, Button, Input, Progress, Select, Skeleton } from "@/components/ui/primitives";
import { ColumnChart, SERIES } from "@/components/ui/charts";
import { Crest } from "@/components/site/site-chrome";
import { QrMark } from "@/components/app/qr";
import { MONTH_LONG, MONTH_SHORT, SESSION_MONTHS } from "@/lib/domain/fees";
import { cn, formatDate, formatPKR, pct } from "@/lib/utils";

export default function ChallansPage() {
  const me = useMe();
  const invalidate = useInvalidate();
  const summary = useData(["fees-summary"], api.fees.summary);
  const [month, setMonth] = useState(1);
  const [classes, setClasses] = useState<string[]>(CLASSES.map((c) => c.id));
  const [job, setJob] = useState<{ progress: number; total: number; result?: Awaited<ReturnType<typeof api.fees.generateBatch>> } | null>(null);
  const [roll, setRoll] = useState("9001");
  const [sample, setSample] = useState<{ s: Student; c: Challan } | null>(null);

  const run = async () => {
    const total = 1489;
    setJob({ progress: 0, total });
    const j = api.jobs.start({ type: "challans", label: `${MONTH_LONG[month]} challans — ${classes.length} classes`, total, startedBy: me.name });
    // Progress is streamed by the job runner in production; here we animate it.
    for (let p = 0; p <= total; p += Math.ceil(total / 18)) {
      await new Promise((r) => setTimeout(r, 70));
      setJob({ progress: Math.min(p, total), total });
    }
    const result = await api.fees.generateBatch({ classIds: classes, month });
    api.jobs.update(j.id, { status: "completed", progress: result.count, total: result.count, success: result.created, skipped: result.skipped, finishedAt: new Date().toISOString() });
    setJob({ progress: result.count, total: result.count, result });
    invalidate("fees-summary", "jobs", "student-profile");
    toast.success(`${result.created} challans generated`);
  };

  const loadSample = async () => {
    const r = await api.fees.counter(Number(roll));
    if (!r) return toast.error("Roll number not found");
    const c = [...r.challans].reverse().find((x) => !["cancelled", "superseded"].includes(x.status));
    if (c) setSample({ s: r.student, c });
  };

  const byMonth = SESSION_MONTHS.slice(0, 9).map((m) => {
    const key = `${m >= 4 ? 2026 : 2027}-${String(m).padStart(2, "0")}`;
    return { label: MONTH_SHORT[m], sub: `${MONTH_LONG[m]} ${key.slice(0, 4)}`, values: [summary.data?.byMonth[key] ?? 0] };
  });

  return (
    <>
      <PageHeader title="Billing & challans" description="Monthly challans for the whole school in one run. Jun + Jul are billed together; vacation discounts apply automatically. Re-running never duplicates." />
      <div className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard label="Billed for December" value={formatPKR(summary.data?.billedThisMonth ?? 0, { compact: true })} loading={summary.isLoading} icon={<Layers />} />
        <StatCard label="Collected so far" value={formatPKR(summary.data?.month ?? 0, { compact: true })} loading={summary.isLoading} hint={summary.data ? `${pct(summary.data.month, summary.data.billedThisMonth, 0)}% of billing` : ""} />
        <StatCard label="Outstanding (all months)" value={formatPKR(summary.data?.outstanding ?? 0, { compact: true })} loading={summary.isLoading} />
        <StatCard tone="ink" label="Concessions this session" value={formatPKR(summary.data?.concessions ?? 0, { compact: true })} loading={summary.isLoading} hint="sibling, staff, orphan, merit" />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_1.1fr]">
        <Section title="Generate challans" description="Students who already have a challan for the month are skipped">
          <div className="grid gap-4 sm:grid-cols-[200px_1fr]">
            <div>
              <p className="mb-2 text-[13px] font-medium">Month</p>
              <Select value={month} onChange={(e) => setMonth(Number(e.target.value))}>
                {SESSION_MONTHS.map((m) => (
                  <option key={m} value={m}>
                    {MONTH_LONG[m]} {m >= 4 ? 2026 : 2027}
                  </option>
                ))}
              </Select>
              {(month === 6 || month === 7) && <p className="mt-2 text-xs text-info">June and July are billed on one combined challan.</p>}
              {[5, 6, 7, 8].includes(month) && <p className="mt-2 text-xs text-success">Vacation discount on tuition applies.</p>}
            </div>
            <div>
              <div className="mb-2 flex items-center justify-between">
                <p className="text-[13px] font-medium">Classes</p>
                <button className="text-xs font-semibold text-brand" onClick={() => setClasses(classes.length === CLASSES.length ? [] : CLASSES.map((c) => c.id))}>
                  {classes.length === CLASSES.length ? "Clear" : "All"}
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {CLASSES.map((c) => (
                  <button key={c.id} onClick={() => setClasses((x) => (x.includes(c.id) ? x.filter((y) => y !== c.id) : [...x, c.id]))} className={cn("rounded-lg border px-2.5 py-1 text-xs font-semibold transition", classes.includes(c.id) ? "border-brand bg-brand-soft text-brand" : "border-line text-muted")}>
                    {c.short}
                  </button>
                ))}
              </div>
            </div>
          </div>
          {job ? (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-6 rounded-xl bg-surface-2 p-4">
              {job.result ? (
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 size-5 text-success" />
                  <div className="text-[13.5px]">
                    <p className="font-semibold">{job.result.created} challans created · {formatPKR(job.result.total)}</p>
                    <p className="text-muted">
                      {job.result.skipped} already existed (skipped) · {job.result.waived} fully waived · logged in Bulk operations
                    </p>
                    <Button size="xs" variant="secondary" className="mt-3" onClick={() => setJob(null)}>
                      Done
                    </Button>
                  </div>
                </div>
              ) : (
                <>
                  <p className="mb-2 flex justify-between text-[13px]">
                    <span>Generating…</span>
                    <span className="tabular text-muted">
                      {job.progress} / {job.total}
                    </span>
                  </p>
                  <Progress value={(job.progress / job.total) * 100} />
                </>
              )}
            </motion.div>
          ) : (
            <Button className="mt-6 w-full" disabled={!classes.length} onClick={run}>
              <Sparkles className="size-4" /> Generate {MONTH_LONG[month]} challans
            </Button>
          )}
        </Section>

        <Section title="Collections by month" description="Session 2026–27, net of reversals">
          {summary.data ? <ColumnChart height={240} data={byMonth} series={[{ label: "Collected", color: SERIES[3] }]} format={(n) => formatPKR(n, { compact: true })} /> : <Skeleton className="h-60" />}
        </Section>
      </div>

      <Section
        title="Challan preview"
        description="Three-part bank challan: bank copy, school copy, parent copy"
        className="mt-6"
        action={
          <div className="flex gap-2">
            <Input value={roll} onChange={(e) => setRoll(e.target.value.replace(/\D/g, ""))} onKeyDown={(e) => e.key === "Enter" && loadSample()} icon={<Search />} className="h-8 w-32 text-xs" placeholder="Roll no" />
            <Button size="sm" variant="secondary" onClick={loadSample}>
              Show
            </Button>
            {sample && (
              <Button size="sm" onClick={() => window.print()}>
                <Printer className="size-4" /> Print
              </Button>
            )}
          </div>
        }
      >
        {sample ? (
          <div className="print-area grid gap-3 lg:grid-cols-3">
            {["Bank copy", "School copy", "Parent copy"].map((copy) => (
              <div key={copy} className="rounded-xl border border-dashed border-ink-900/25 bg-[#FFFDF8] p-4 text-[11.5px] text-ink-900">
                <div className="flex items-center gap-2 border-b border-ink-900/15 pb-2">
                  <Crest className="h-7 w-6" />
                  <div className="leading-tight">
                    <p className="font-display text-[13px]">{SCHOOL.name}</p>
                    <p className="text-[9.5px] text-ink-700/60">
                      {SCHOOL.bank.name} · {SCHOOL.bank.account}
                    </p>
                  </div>
                  <Badge className="ml-auto !text-[9px]">{copy}</Badge>
                </div>
                <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 py-2">
                  <span className="text-ink-700/60">Challan</span>
                  <span className="font-mono">{sample.c.number}</span>
                  <span className="text-ink-700/60">1Bill consumer</span>
                  <span className="font-mono">{sample.c.consumerNo}</span>
                  <span className="text-ink-700/60">Student</span>
                  <span className="font-semibold">{sample.s.name}</span>
                  <span className="text-ink-700/60">Roll / class</span>
                  <span>
                    {sample.s.rollNo} · {labelSection(sample.s.sectionId)}
                  </span>
                  <span className="text-ink-700/60">Months</span>
                  <span>{sample.c.months.map((m) => MONTH_LONG[Number(m.slice(5))]).join(" + ")}</span>
                  <span className="text-ink-700/60">Due date</span>
                  <span className="font-semibold">{formatDate(sample.c.dueDate)}</span>
                </div>
                <table className="w-full border-t border-ink-900/15">
                  <tbody>
                    {sample.c.lines.map((l) => (
                      <tr key={l.head}>
                        <td className="py-0.5">
                          {l.label}
                          {l.concession > 0 && <span className="text-success"> (−{formatPKR(l.concession)})</span>}
                        </td>
                        <td className="py-0.5 text-right tabular">{formatPKR(l.net)}</td>
                      </tr>
                    ))}
                    {sample.c.arrears > 0 && (
                      <tr>
                        <td className="py-0.5">Arrears</td>
                        <td className="py-0.5 text-right tabular">{formatPKR(sample.c.arrears)}</td>
                      </tr>
                    )}
                  </tbody>
                </table>
                <div className="mt-2 flex items-end justify-between border-t border-ink-900/15 pt-2">
                  <div>
                    <p className="text-[10px] text-ink-700/60">Payable by due date</p>
                    <p className="font-display text-lg font-semibold">{formatPKR(sample.c.total)}</p>
                    <p className="text-[9.5px] text-ink-700/60">After due date: + PKR 100, then PKR 10/day (max 500)</p>
                  </div>
                  <QrMark value={sample.c.consumerNo} size={46} />
                </div>
                <div className="mt-2 flex justify-between">
                  <StatusPill status={sample.c.status} />
                  <span className="text-[9.5px] text-ink-700/50">Pay: bank · 1Bill · Easypaisa · JazzCash · portal</span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <button onClick={loadSample} className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-line py-12 text-sm text-muted hover:bg-surface-2">
            <CalendarRange className="size-4" /> Enter a roll number to preview its latest challan
          </button>
        )}
      </Section>
    </>
  );
}
