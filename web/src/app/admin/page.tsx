"use client";

import Link from "next/link";
import { ArrowRight, Banknote, CalendarCheck2, CircleAlert, ClipboardCheck, GraduationCap, Plus, Receipt, TrendingUp, Users, Wallet } from "lucide-react";
import { api, labelSection, TODAY } from "@/lib/data";
import { useData, useMe } from "@/lib/hooks";
import { PageHeader, Section, StatCard } from "@/components/ui/blocks";
import { AreaChart, BarList, ColumnChart, Donut, Legend, SERIES } from "@/components/ui/charts";
import { Badge, Button, Progress, Skeleton } from "@/components/ui/primitives";
import { ROLE_LABEL } from "@/lib/auth/demo-users";
import { METHOD_LABEL } from "@/lib/labels";
import { cn, formatDate, formatNumber, formatPKR, formatShortDate, pct, relativeTime } from "@/lib/utils";
import type { PaymentMethod } from "@/lib/data/types";

export default function AdminDashboard() {
  const me = useMe();
  const strength = useData(["strength"], api.dashboard.strength);
  const fees = useData(["fees-summary"], api.fees.summary);
  const today = useData(["attendance-today"], api.attendance.today);
  const trend = useData(["attendance-trend"], () => api.attendance.trend(20));
  const pending = useData(["pending"], api.dashboard.pending);
  const events = useData(["events"], api.school.events);
  const audit = useData(["audit"], api.audit.list);
  const exams = useData(["exams"], api.academics.exams);

  const total = strength.data?.reduce((a, c) => a + c.total, 0) ?? 0;
  const capacity = strength.data?.reduce((a, c) => a + c.sections.reduce((x, s) => x + s.capacity, 0), 0) ?? 0;
  const submitted = today.data?.filter((s) => s.submitted) ?? [];
  const present = submitted.reduce((a, s) => a + s.present, 0);
  const marked = submitted.reduce((a, s) => a + s.strength, 0);
  const notMarked = today.data?.filter((s) => !s.submitted) ?? [];
  const collectionRate = fees.data ? pct(fees.data.month, fees.data.billedThisMonth, 0) : 0;
  const financeFirst = me.activeRole === "accountant" || me.activeRole === "auditor";
  const hour = 9;

  const kpis = (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
      <StatCard label="Enrolled students" value={formatNumber(total)} loading={strength.isLoading} icon={<Users />} hint={`${pct(total, capacity, 0)}% of ${formatNumber(capacity)} seats`} href="/admin/students" delta={{ value: "+64 this session", up: true }} />
      <StatCard label="Present today" value={marked ? `${pct(present, marked, 1)}%` : "—"} loading={today.isLoading} icon={<CalendarCheck2 />} hint={`${formatNumber(present)} of ${formatNumber(marked)} marked`} href="/admin/attendance" delta={notMarked.length ? { value: `${notMarked.length} not marked`, up: false, good: false } : undefined} />
      <StatCard label="Collected today" value={formatPKR(fees.data?.today ?? 0, { compact: true })} loading={fees.isLoading} icon={<Banknote />} hint={`${fees.data?.todayCount ?? 0} receipts`} href="/admin/fees/collections" />
      <StatCard tone="ink" label="December collection" value={`${collectionRate}%`} loading={fees.isLoading} icon={<Wallet />} hint={`${formatPKR(fees.data?.month ?? 0, { compact: true })} of ${formatPKR(fees.data?.billedThisMonth ?? 0, { compact: true })}`} href="/admin/fees/defaulters">
        <Progress value={collectionRate} tone="success" size="sm" className="mt-3 bg-white/10" />
      </StatCard>
    </div>
  );

  const collectionsChart = (
    <Section
      title="Collections — last 14 days"
      description="Counter and online receipts, net of reversals"
      action={<Legend items={[{ label: "Counter", color: SERIES[0] }, { label: "Online", color: SERIES[1] }]} />}
    >
      {fees.data ? (
        <ColumnChart
          stacked
          height={230}
          data={fees.data.last14.map((d) => ({ label: formatShortDate(d.date).replace(/\s\w+$/, ""), sub: formatDate(d.date), values: [d.amount - d.online, d.online] }))}
          series={[{ label: "Counter" }, { label: "Online" }]}
          format={(n) => formatPKR(n, { compact: true })}
        />
      ) : (
        <Skeleton className="h-[230px]" />
      )}
    </Section>
  );

  return (
    <>
      <PageHeader
        eyebrow={formatDate(TODAY)}
        title={`Good ${hour < 12 ? "morning" : "afternoon"}, ${me.name.split(" ").slice(0, 2).join(" ")}`}
        description={`${ROLE_LABEL[me.activeRole]} overview · Session 2026-27 · Mid-term exams begin Monday`}
        actions={
          <>
            <Link href="/admin/admissions/new">
              <Button variant="secondary" size="sm">
                <Plus className="size-4" /> New admission
              </Button>
            </Link>
            <Link href="/admin/fees/counter">
              <Button size="sm">
                <Receipt className="size-4" /> Open counter
              </Button>
            </Link>
          </>
        }
      />

      {kpis}

      {/* Needs attention strip */}
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {(pending.data ?? Array.from({ length: 5 }, () => null)).map((p, i) =>
          p ? (
            <Link key={p.key} href={p.href} className="group flex items-center gap-3 rounded-2xl border border-line bg-surface px-4 py-3 transition hover:border-brand/30 hover:shadow-card">
              <span className={cn("grid size-9 shrink-0 place-items-center rounded-xl font-display text-lg font-semibold tabular", p.count ? "bg-brand-soft text-brand" : "bg-surface-2 text-muted")}>{p.count}</span>
              <span className="min-w-0 flex-1 text-[13px] font-medium leading-snug">{p.label}</span>
              <ArrowRight className="size-4 text-subtle transition group-hover:translate-x-0.5 group-hover:text-brand" />
            </Link>
          ) : (
            <Skeleton key={i} className="h-[62px] rounded-2xl" />
          ),
        )}
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        {financeFirst ? collectionsChart : (
          <Section title="Attendance — last 20 school days" description="Whole-school daily present %, sampled roll" action={<Badge tone="success">Target 92%</Badge>}>
            {trend.data ? (
              <AreaChart height={230} yMin={80} yMax={100} data={trend.data.map((d) => ({ label: formatShortDate(d.date).replace(/\s\w+$/, ""), sub: formatDate(d.date), values: [d.percent] }))} series={[{ label: "Present %" }]} format={(n) => `${n}%`} />
            ) : (
              <Skeleton className="h-[230px]" />
            )}
          </Section>
        )}

        <Section title="Today's roll call" description={`${submitted.length} of ${today.data?.length ?? 48} sections submitted`} action={<Link href="/admin/attendance" className="text-xs font-semibold text-brand">Open</Link>}>
          {today.data ? (
            <>
              <div className="grid grid-cols-12 gap-1.5">
                {today.data.map((s) => {
                  const rate = s.submitted ? pct(s.present, s.strength, 0) : null;
                  return (
                    <Link
                      key={s.section.id}
                      href={`/admin/attendance?section=${s.section.id}`}
                      title={`${s.label}: ${s.submitted ? `${rate}% present · ${s.absent} absent` : "not marked yet"}`}
                      className={cn(
                        "grid aspect-square place-items-center rounded-md text-[9px] font-bold transition hover:scale-110",
                        !s.submitted ? "bg-surface-2 text-muted ring-1 ring-inset ring-dashed ring-warning/60" : rate! >= 95 ? "bg-success/80 text-white" : rate! >= 90 ? "bg-success/50 text-ink-900 dark:text-white" : "bg-warning/60 text-ink-900",
                      )}
                    >
                      {s.label.replace("Playgroup", "PG").replace("Nursery", "N").replace("Prep", "P")}
                    </Link>
                  );
                })}
              </div>
              <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
                <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-success/80" /> ≥95%</span>
                <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-success/50" /> 90–95%</span>
                <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-warning/60" /> &lt;90%</span>
                <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm ring-1 ring-dashed ring-warning" /> Not marked</span>
              </div>
              {notMarked.length > 0 && (
                <p className="mt-4 flex items-center gap-2 rounded-xl bg-warning/10 px-3 py-2 text-[13px] text-warning">
                  <CircleAlert className="size-4 shrink-0" /> {notMarked.map((s) => s.label).join(", ")} not marked — reminder sent at 9:15
                </p>
              )}
            </>
          ) : (
            <Skeleton className="h-[220px]" />
          )}
        </Section>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <Section title="Strength by class" description="Active students, boys and girls" action={<Legend items={[{ label: "Boys", color: SERIES[1] }, { label: "Girls", color: SERIES[0] }]} />}>
          {strength.data ? (
            <ColumnChart
              height={240}
              data={strength.data.map((c) => ({ label: c.short, sub: `${c.name} · ${c.sections.length} sections`, values: [c.boys, c.girls] }))}
              series={[{ label: "Boys", color: SERIES[1] }, { label: "Girls", color: SERIES[0] }]}
            />
          ) : (
            <Skeleton className="h-[240px]" />
          )}
        </Section>
        <Section title="This month by payment method" description="December receipts">
          {fees.data ? (
            <div className="flex flex-col items-center gap-5 sm:flex-row xl:flex-col 2xl:flex-row">
              <Donut
                data={Object.entries(fees.data.methods)
                  .sort((a, b) => b[1] - a[1])
                  .slice(0, 4)
                  .map(([k, v]) => ({ label: METHOD_LABEL[k as PaymentMethod] ?? k, value: v }))}
                center={
                  <div className="text-center">
                    <p className="font-display text-xl font-semibold tabular">{formatPKR(fees.data.month, { compact: true })}</p>
                    <p className="text-[11px] text-muted">collected</p>
                  </div>
                }
                format={(n) => formatPKR(n, { compact: true })}
              />
              <div className="w-full flex-1 space-y-2.5">
                {Object.entries(fees.data.methods)
                  .sort((a, b) => b[1] - a[1])
                  .slice(0, 4)
                  .map(([k, v], i) => (
                    <div key={k} className="flex items-center gap-2 text-[13px]">
                      <span className="size-2.5 rounded-[3px]" style={{ background: SERIES[i] }} />
                      <span className="flex-1 text-muted">{METHOD_LABEL[k as PaymentMethod] ?? k}</span>
                      <span className="font-semibold tabular">{formatPKR(v, { compact: true })}</span>
                    </div>
                  ))}
                <div className="mt-3 border-t border-line pt-3 text-[13px]">
                  <div className="flex justify-between"><span className="text-muted">Outstanding (all months)</span><span className="font-semibold tabular text-danger">{formatPKR(fees.data.outstanding, { compact: true })}</span></div>
                  <div className="mt-1 flex justify-between"><span className="text-muted">Concessions given</span><span className="font-semibold tabular">{formatPKR(fees.data.concessions, { compact: true })}</span></div>
                </div>
              </div>
            </div>
          ) : (
            <Skeleton className="h-[200px]" />
          )}
        </Section>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2 xl:grid-cols-3">
        {!financeFirst ? collectionsChart : (
          <Section title="Attendance — last 20 school days" description="Whole-school daily present %">
            {trend.data ? <AreaChart height={200} yMin={80} yMax={100} data={trend.data.map((d) => ({ label: formatShortDate(d.date).replace(/\s\w+$/, ""), values: [d.percent] }))} series={[{ label: "Present %" }]} format={(n) => `${n}%`} /> : <Skeleton className="h-[200px]" />}
          </Section>
        )}
        <Section title="Fullest sections" description="Seats used against capacity">
          {strength.data ? (
            <BarList
              format={(n) => `${n}%`}
              items={strength.data
                .flatMap((c) => c.sections.map((s) => ({ label: labelSection(s.id), value: pct(s.count, s.capacity, 0), hint: `${s.count}/${s.capacity} · ${s.teacher}` })))
                .sort((a, b) => b.value - a.value)
                .slice(0, 6)}
            />
          ) : (
            <Skeleton className="h-[200px]" />
          )}
        </Section>
        <Section title="Coming up" action={<Link href="/news#calendar" className="text-xs font-semibold text-brand">Calendar</Link>}>
          <ul className="space-y-3">
            {(events.data ?? []).filter((e) => e.date >= TODAY).slice(0, 5).map((e) => (
              <li key={e.id} className="flex items-center gap-3">
                <span className="grid w-12 shrink-0 place-items-center rounded-xl border border-line py-1.5 text-center leading-none">
                  <span className="text-[10px] font-semibold uppercase text-brand">{new Date(e.date).toLocaleString("en", { month: "short" })}</span>
                  <span className="font-display text-lg font-semibold">{e.date.slice(8)}</span>
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-[13.5px] font-medium">{e.title}</span>
                  <span className="text-xs capitalize text-muted">{e.kind}</span>
                </span>
              </li>
            ))}
            {!events.data && <Skeleton className="h-[200px]" />}
          </ul>
        </Section>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_1.4fr]">
        <Section title="Exam cycle" description="Award sheet progress and publishing" action={<Link href="/admin/exams" className="text-xs font-semibold text-brand">Exams</Link>}>
          <ul className="space-y-3">
            {(exams.data ?? []).map((e) => (
              <li key={e.id} className="flex items-center gap-3 rounded-xl border border-line px-3 py-2.5">
                <span className="grid size-9 place-items-center rounded-lg bg-surface-2 text-muted">{e.status === "published" ? <GraduationCap className="size-4" /> : <ClipboardCheck className="size-4" />}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13.5px] font-medium">{e.name}</span>
                  <span className="text-xs text-muted">{formatShortDate(e.startDate)} – {formatShortDate(e.endDate)} · weight {e.weightage}%</span>
                </span>
                <Badge tone={e.status === "published" ? "success" : e.status === "marking" ? "warning" : e.status === "scheduled" ? "info" : "neutral"} className="capitalize">{e.status}</Badge>
              </li>
            ))}
          </ul>
        </Section>
        <Section title="Recent activity" description="From the audit log" action={<Link href="/admin/audit" className="text-xs font-semibold text-brand">Audit log</Link>}>
          <ul className="divide-y divide-line">
            {(audit.data ?? []).slice(0, 6).map((a) => (
              <li key={a.id} className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
                <span className={cn("size-2 shrink-0 rounded-full", a.sensitive ? "bg-danger" : "bg-success")} />
                <span className="min-w-0 flex-1 text-[13px]">
                  <span className="font-semibold">{a.actor}</span> <span className="text-muted">{a.action.replace(/[._]/g, " ")}</span> <span className="font-medium">{a.entityId}</span>
                  {a.reason && <span className="block truncate text-xs text-muted">“{a.reason}”</span>}
                </span>
                <span className="shrink-0 text-xs text-subtle">{relativeTime(a.at)}</span>
              </li>
            ))}
          </ul>
        </Section>
      </div>
      <p className="mt-8 flex items-center justify-center gap-2 text-xs text-subtle">
        <TrendingUp className="size-3.5" /> Figures update live as staff work. Every number links to its source list.
      </p>
    </>
  );
}
