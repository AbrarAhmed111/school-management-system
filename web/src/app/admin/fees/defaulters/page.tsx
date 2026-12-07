"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState } from "react";
import { Download, HandCoins, MessageSquare, Phone } from "lucide-react";
import toast from "react-hot-toast";
import { api, labelSection } from "@/lib/data";
import { CLASSES } from "@/lib/data/seed";
import { useData } from "@/lib/hooks";
import { PageHeader, Section, StatCard } from "@/components/ui/blocks";
import { DataTable, type Column } from "@/components/ui/data-table";
import { Avatar, Badge, Button, Select, Skeleton, Textarea } from "@/components/ui/primitives";
import { Dialog } from "@/components/ui/overlays";
import { ColumnChart, SERIES } from "@/components/ui/charts";
import { MONTH_SHORT } from "@/lib/domain/fees";
import { downloadCSV, formatNumber, formatPKR } from "@/lib/utils";

type Row = Awaited<ReturnType<typeof api.fees.defaulters>>[number];
const BUCKETS = ["0–30", "31–60", "61–90", "90+"] as const;
const STAGE_TONE: Record<string, "info" | "warning" | "danger" | "ink"> = { "Reminder 1": "info", "Reminder 2": "warning", "Meeting with Principal": "danger", "Final notice": "ink" };

function Defaulters() {
  const params = useSearchParams();
  const [classId, setClassId] = useState(() => {
    const q = params.get("class") ?? "";
    return CLASSES.some((c) => c.id === q) ? q : "";
  });
  const [minDays, setMinDays] = useState(0);
  const list = useData(["defaulters", classId, minDays], () => api.fees.defaulters({ classId: classId || undefined, minDays: minDays || undefined }));
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [compose, setCompose] = useState(false);
  const [plan, setPlan] = useState<Row | null>(null);
  const [installments, setInstallments] = useState(3);
  const rows = useMemo(() => list.data ?? [], [list.data]);
  const total = rows.reduce((a, r) => a + r.amount, 0);

  const ageing = useMemo(() => BUCKETS.map((b) => ({ label: b, sub: `${b} days overdue`, values: [rows.filter((r) => r.bucket === b).reduce((a, r) => a + r.amount, 0)] })), [rows]);
  const chosen = rows.filter((r) => selected.has(r.student.id));
  const template = `Dear parent, fee of {amount} for {child} ({months}) is overdue. Please pay at the school counter, any Meezan Bank branch, 1Bill or the parent portal. If you need an installment plan, reply to this message — we are happy to help.`;
  const [body, setBody] = useState(template);

  const columns: Column<Row>[] = [
    {
      key: "s",
      header: "Student",
      width: "minmax(200px,2fr)",
      sort: (r) => r.student.name,
      cell: (r) => (
        <Link href={`/admin/students/${r.student.id}`} onClick={(e) => e.stopPropagation()} className="flex min-w-0 items-center gap-3 hover:text-brand">
          <Avatar name={r.student.name} src={r.student.photo} size={32} />
          <span className="min-w-0">
            <span className="block truncate text-[13.5px] font-semibold">{r.student.name}</span>
            <span className="text-xs text-muted">
              {r.student.rollNo} · {labelSection(r.student.sectionId)}
            </span>
          </span>
        </Link>
      ),
    },
    { key: "m", header: "Months", width: "160px", hideBelow: "md", cell: (r) => <span className="truncate text-xs text-muted">{[...new Set(r.months)].map((m) => MONTH_SHORT[Number(m.slice(5))]).join(", ")}</span> },
    { key: "d", header: "Overdue", width: "100px", sort: (r) => r.days, cell: (r) => <span className="tabular text-[13px]">{r.days} days</span> },
    { key: "st", header: "Stage", width: "180px", hideBelow: "lg", cell: (r) => <Badge tone={STAGE_TONE[r.stage]}>{r.stage}</Badge> },
    { key: "a", header: "Amount", width: "120px", align: "right", sort: (r) => r.amount, cell: (r) => <span className="font-semibold tabular text-danger">{formatPKR(r.amount)}</span> },
    {
      key: "x",
      header: "",
      width: "96px",
      align: "right",
      cell: (r) => (
        <div className="flex gap-1">
          <a href={`tel:${r.student.phone}`} onClick={(e) => e.stopPropagation()} className="grid size-8 place-items-center rounded-lg text-muted hover:bg-surface-2 hover:text-foreground" aria-label="Call parent">
            <Phone className="size-4" />
          </a>
          <button onClick={(e) => (e.stopPropagation(), setPlan(r))} className="grid size-8 place-items-center rounded-lg text-muted hover:bg-surface-2 hover:text-foreground" aria-label="Installment plan">
            <HandCoins className="size-4" />
          </button>
        </div>
      ),
    },
  ];

  const send = async () => {
    const n = await api.messaging.broadcast({ audience: `${chosen.length} defaulters`, recipients: [...new Set(chosen.map((c) => c.student.phone))], channel: "whatsapp", body, template: "fee_reminder" });
    toast.success(`${n} reminders queued · one per family, max 2 per week`);
    setCompose(false);
    setSelected(new Set());
  };

  return (
    <>
      <PageHeader
        title="Defaulters & recovery"
        description="Polite, staged reminders. Children are never named in class, and dues never block results, admit cards or certificates."
        actions={
          <Button variant="secondary" size="sm" onClick={() => downloadCSV("defaulters.csv", [["Roll", "Name", "Class", "Phone", "Days", "Amount", "Stage"], ...rows.map((r) => [r.student.rollNo, r.student.name, labelSection(r.student.sectionId), r.student.phone, r.days, r.amount, r.stage])])}>
            <Download className="size-4" /> Export
          </Button>
        }
      />
      <div className="mb-6 grid gap-6 xl:grid-cols-[1fr_1.2fr]">
        <div className="grid grid-cols-2 gap-4">
          <StatCard label="Students with dues" value={formatNumber(rows.length)} loading={list.isLoading} />
          <StatCard tone="brand" label="Total overdue" value={formatPKR(total, { compact: true })} loading={list.isLoading} />
          <StatCard label="Over 90 days" value={rows.filter((r) => r.bucket === "90+").length} loading={list.isLoading} hint="Final-notice stage" />
          <StatCard label="Average per student" value={formatPKR(rows.length ? total / rows.length : 0, { compact: true })} loading={list.isLoading} />
        </div>
        <Section title="Ageing" description="Overdue amount by days past due">
          {list.data ? <ColumnChart height={180} data={ageing} series={[{ label: "Overdue", color: SERIES[0] }]} format={(n) => formatPKR(n, { compact: true })} /> : <Skeleton className="h-44" />}
        </Section>
      </div>

      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Select value={classId} onChange={(e) => setClassId(e.target.value)} className="w-36">
          <option value="">All classes</option>
          {CLASSES.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>
        <Select value={minDays} onChange={(e) => setMinDays(Number(e.target.value))} className="w-40">
          <option value={0}>Any overdue</option>
          <option value={30}>30+ days</option>
          <option value={60}>60+ days</option>
          <option value={90}>90+ days</option>
        </Select>
        {selected.size > 0 && (
          <Button size="sm" className="ml-auto" onClick={() => setCompose(true)}>
            <MessageSquare className="size-4" /> Remind {selected.size} families
          </Button>
        )}
      </div>
      <DataTable rows={rows} columns={columns} rowKey={(r) => r.student.id} loading={list.isLoading} selectable selected={selected} onSelect={setSelected} height="calc(100vh - 480px)" empty={<p className="py-16 text-center text-sm text-muted">No overdue fees. 🎉</p>} />

      <Dialog
        open={compose}
        onClose={() => setCompose(false)}
        title={`Remind ${chosen.length} families`}
        description="Placeholders are filled per family. Sent in the parent's language, outside quiet hours."
        footer={
          <>
            <Button variant="ghost" onClick={() => setCompose(false)}>
              Cancel
            </Button>
            <Button onClick={send}>Queue reminders</Button>
          </>
        }
      >
        <Textarea rows={6} value={body} onChange={(e) => setBody(e.target.value)} />
        <p className="mt-2 text-xs text-muted">
          Preview: {body.replace("{amount}", formatPKR(chosen[0]?.amount ?? 0)).replace("{child}", chosen[0]?.student.name ?? "").replace("{months}", [...new Set(chosen[0]?.months ?? [])].map((m) => MONTH_SHORT[Number(m.slice(5))]).join(", "))}
        </p>
      </Dialog>

      <Dialog
        open={!!plan}
        onClose={() => setPlan(null)}
        title="Installment plan"
        description={plan ? `${plan.student.name} · ${formatPKR(plan.amount)} overdue` : ""}
        footer={
          <>
            <Button variant="ghost" onClick={() => setPlan(null)}>
              Cancel
            </Button>
            <Button onClick={() => (toast.success("Plan saved · late fines paused while on track"), setPlan(null))}>Save plan</Button>
          </>
        }
      >
        {plan && (
          <>
            <div className="mb-4 flex gap-2">
              {[2, 3, 4, 6].map((n) => (
                <button key={n} onClick={() => setInstallments(n)} className={`flex-1 rounded-xl border py-2 text-sm font-semibold ${installments === n ? "border-brand bg-brand-soft text-brand" : "border-line"}`}>
                  {n} months
                </button>
              ))}
            </div>
            <ul className="divide-y divide-line rounded-xl border border-line">
              {Array.from({ length: installments }).map((_, i) => (
                <li key={i} className="flex justify-between px-4 py-2.5 text-[13.5px]">
                  <span>
                    Installment {i + 1} · due 10 {MONTH_SHORT[((11 + i) % 12) + 1]}
                  </span>
                  <span className="font-semibold tabular">{formatPKR(Math.ceil(plan.amount / installments))}</span>
                </li>
              ))}
            </ul>
          </>
        )}
      </Dialog>
    </>
  );
}

export default function Page() {
  return (
    <Suspense>
      <Defaulters />
    </Suspense>
  );
}
