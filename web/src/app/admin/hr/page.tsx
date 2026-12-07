"use client";

import { useMemo, useState } from "react";
import { Check, Clock, Download, FileText, Printer, Wallet, X } from "lucide-react";
import toast from "react-hot-toast";
import { api, SCHOOL, TODAY } from "@/lib/data";
import type { LeaveRequest, Staff } from "@/lib/data/types";
import { useData, useInvalidate, useMe } from "@/lib/hooks";
import { computePayslip } from "@/lib/domain/payroll";
import { PageHeader, Section, StatCard, StatusPill } from "@/components/ui/blocks";
import { DataTable, type Column } from "@/components/ui/data-table";
import { Avatar, Badge, Button, Progress, Segmented, Select, Skeleton } from "@/components/ui/primitives";
import { ConfirmDialog, Dialog } from "@/components/ui/overlays";
import { ColumnChart, SERIES } from "@/components/ui/charts";
import { Crest } from "@/components/site/site-chrome";
import { cn, downloadCSV, formatDate, formatPKR } from "@/lib/utils";

type Slip = ReturnType<typeof computePayslip> & { staff: Staff; unpaid: number };

export default function HrPage() {
  const me = useMe();
  const invalidate = useInvalidate();
  const [tab, setTab] = useState<"leave" | "checkins" | "payroll">("leave");
  const leaves = useData(["leaves"], api.leaveRequests.list);
  const staff = useData(["staff"], api.staff.list);
  const [who, setWho] = useState("st013");
  const checkins = useMemo(() => api.staff.checkins(who), [who]);
  const [slip, setSlip] = useState<Slip | null>(null);
  const [run, setRun] = useState<{ progress: number; done: boolean } | null>(null);
  const [confirmRun, setConfirmRun] = useState(false);

  const pending = (leaves.data ?? []).filter((l) => l.status === "pending");
  const decide = async (l: LeaveRequest, status: "approved" | "rejected") => {
    await api.leaveRequests.decide(l.id, status);
    toast.success(`${l.personName}'s leave ${status}${status === "approved" && l.kind === "staff" ? " · substitution prompt sent to timetable" : ""}`);
    invalidate("leaves", "dashboard");
  };

  const slips: Slip[] = useMemo(
    () =>
      (staff.data ?? [])
        .filter((s) => s.status !== "deactivated")
        .map((s) => {
          const unpaid = s.id === "st044" ? 0 : Math.floor(((s.id.charCodeAt(4) ?? 0) % 17) / 16) * 2;
          return { ...computePayslip(s.salary, { daysInMonth: 30, unpaidLeaveDays: unpaid }), staff: s, unpaid };
        }),
    [staff.data],
  );
  const totals = slips.reduce((a, s) => ({ gross: a.gross + s.totalEarnings, ded: a.ded + s.totalDeductions, net: a.net + s.net }), { gross: 0, ded: 0, net: 0 });
  const byDept = useMemo(() => {
    const m = new Map<string, number>();
    slips.forEach((s) => m.set(s.staff.department, (m.get(s.staff.department) ?? 0) + s.net));
    return [...m.entries()].map(([k, v]) => ({ label: k.replace("Administration", "Admin").replace("Pre-Primary", "Pre-Pri"), sub: k, values: [v] }));
  }, [slips]);

  const leaveCols: Column<LeaveRequest>[] = [
    {
      key: "p",
      header: "Person",
      width: "minmax(200px,2fr)",
      cell: (l) => (
        <span className="flex min-w-0 items-center gap-2.5">
          <Avatar name={l.personName} size={30} />
          <span className="min-w-0">
            <span className="block truncate text-[13.5px] font-semibold">{l.personName}</span>
            <span className="text-xs capitalize text-muted">{l.kind}</span>
          </span>
        </span>
      ),
    },
    { key: "t", header: "Type", width: "120px", cell: (l) => <Badge>{l.type}</Badge> },
    { key: "d", header: "Dates", width: "180px", sort: (l) => l.from, cell: (l) => <span className="text-[13px]">{l.from === l.to ? formatDate(l.from) : `${formatDate(l.from)} – ${formatDate(l.to)}`}</span> },
    { key: "r", header: "Reason", width: "minmax(180px,2fr)", hideBelow: "lg", cell: (l) => <span className="truncate text-xs text-muted">{l.reason}</span> },
    { key: "s", header: "Status", width: "110px", cell: (l) => <StatusPill status={l.status} /> },
    {
      key: "x",
      header: "",
      width: "96px",
      align: "right",
      cell: (l) =>
        l.status === "pending" ? (
          <span className="flex gap-1">
            <button onClick={(e) => (e.stopPropagation(), decide(l, "approved"))} className="grid size-8 place-items-center rounded-lg bg-success/10 text-success hover:bg-success/20" aria-label="Approve">
              <Check className="size-4" />
            </button>
            <button onClick={(e) => (e.stopPropagation(), decide(l, "rejected"))} className="grid size-8 place-items-center rounded-lg bg-danger/10 text-danger hover:bg-danger/20" aria-label="Reject">
              <X className="size-4" />
            </button>
          </span>
        ) : null,
    },
  ];

  const slipCols: Column<Slip>[] = [
    {
      key: "n",
      header: "Staff",
      width: "minmax(200px,2fr)",
      sort: (s) => s.staff.name,
      cell: (s) => (
        <span className="min-w-0">
          <span className="block truncate text-[13.5px] font-semibold">{s.staff.name}</span>
          <span className="text-xs text-muted">{s.staff.designation}</span>
        </span>
      ),
    },
    { key: "g", header: "Earnings", width: "120px", align: "right", sort: (s) => s.totalEarnings, cell: (s) => <span className="tabular">{formatPKR(s.totalEarnings)}</span> },
    { key: "d", header: "Deductions", width: "120px", align: "right", hideBelow: "md", cell: (s) => <span className="tabular text-muted">−{formatPKR(s.totalDeductions)}</span> },
    { key: "u", header: "Unpaid days", width: "100px", align: "right", hideBelow: "lg", cell: (s) => (s.unpaid ? <Badge tone="warning">{s.unpaid}</Badge> : <span className="text-muted">—</span>) },
    { key: "net", header: "Net pay", width: "130px", align: "right", sort: (s) => s.net, cell: (s) => <span className="font-semibold tabular">{formatPKR(s.net)}</span> },
  ];

  const runPayroll = async () => {
    setConfirmRun(false);
    setRun({ progress: 0, done: false });
    const j = api.jobs.start({ type: "payroll", label: "Payroll — December 2026", total: slips.length, startedBy: me.name });
    for (let p = 0; p <= 100; p += 10) {
      await new Promise((r) => setTimeout(r, 90));
      setRun({ progress: p, done: false });
    }
    api.jobs.update(j.id, { status: "completed", progress: slips.length, success: slips.length, finishedAt: new Date().toISOString() });
    setRun({ progress: 100, done: true });
    toast.success(`${slips.length} payslips generated · bank advice ready`);
    invalidate("jobs");
  };

  return (
    <>
      <PageHeader
        title="HR & payroll"
        description="Leave approvals, self check-in (no location tracking) and payroll with lawful deductions only."
        actions={<Segmented value={tab} onChange={setTab} options={[{ value: "leave", label: `Leave${pending.length ? ` · ${pending.length}` : ""}` }, { value: "checkins", label: "Check-ins" }, { value: "payroll", label: "Payroll" }]} />}
      />

      {tab === "leave" && (
        <>
          <div className="mb-6 grid gap-4 sm:grid-cols-3">
            <StatCard tone={pending.length ? "brand" : "neutral"} label="Waiting for you" value={pending.length} loading={leaves.isLoading} />
            <StatCard label="Staff on leave today" value={(leaves.data ?? []).filter((l) => l.kind === "staff" && l.status === "approved" && l.from <= TODAY && l.to >= TODAY).length} loading={leaves.isLoading} />
            <StatCard label="Student leave this month" value={(leaves.data ?? []).filter((l) => l.kind === "student").length} loading={leaves.isLoading} />
          </div>
          <DataTable rows={leaves.data ?? []} columns={leaveCols} rowKey={(l) => l.id} loading={leaves.isLoading} height={420} rowHeight={56} />
        </>
      )}

      {tab === "checkins" && (
        <Section
          title="Monthly check-in"
          description="Staff tap in on the app at the school Wi-Fi. Times only — no GPS trail."
          action={
            <Select value={who} onChange={(e) => setWho(e.target.value)} className="h-8 w-56 text-xs">
              {(staff.data ?? []).map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </Select>
          }
        >
          <div className="mb-4 grid grid-cols-3 gap-3 text-center">
            {[
              ["Days present", checkins.filter((c) => c.in).length],
              ["Late (after 8:00)", checkins.filter((c) => c.in && c.in > "08:00").length],
              ["Leave", checkins.filter((c) => !c.in).length],
            ].map(([l, v]) => (
              <div key={l as string} className="rounded-xl bg-surface-2 p-3">
                <p className="text-xs text-muted">{l}</p>
                <p className="font-display text-2xl tabular">{v}</p>
              </div>
            ))}
          </div>
          <ul className="divide-y divide-line">
            {checkins.map((c) => (
              <li key={c.date} className="flex items-center gap-3 py-2 text-[13px]">
                <span className="w-32 font-medium">{formatDate(c.date)}</span>
                {c.in ? (
                  <>
                    <span className={cn("flex items-center gap-1 tabular", c.in > "08:00" && "text-warning")}>
                      <Clock className="size-3.5" /> {c.in}
                    </span>
                    <span className="text-muted">→</span>
                    <span className="tabular">{c.out}</span>
                  </>
                ) : (
                  <Badge tone="info">{c.note}</Badge>
                )}
                {c.in && c.note && <span className="ml-auto text-xs text-muted">{c.note}</span>}
              </li>
            ))}
          </ul>
        </Section>
      )}

      {tab === "payroll" && (
        <>
          <div className="mb-6 grid gap-6 xl:grid-cols-[1fr_1fr]">
            <div className="grid grid-cols-2 gap-4">
              <StatCard label="Gross (December)" value={formatPKR(totals.gross, { compact: true })} loading={staff.isLoading} />
              <StatCard label="Deductions" value={formatPKR(totals.ded, { compact: true })} loading={staff.isLoading} hint="tax, EOBI, PF, agreed advances" />
              <StatCard tone="brand" label="Net to bank" value={formatPKR(totals.net, { compact: true })} loading={staff.isLoading} icon={<Wallet />} />
              <StatCard label="Payslips" value={slips.length} loading={staff.isLoading} />
            </div>
            <Section title="Net pay by department">{staff.data ? <ColumnChart height={180} data={byDept} series={[{ label: "Net pay", color: SERIES[2] }]} format={(n) => formatPKR(n, { compact: true })} /> : <Skeleton className="h-44" />}</Section>
          </div>
          <div className="mb-3 flex flex-wrap items-center gap-2">
            {run && !run.done ? (
              <div className="w-72">
                <Progress value={run.progress} />
              </div>
            ) : (
              <Button onClick={() => setConfirmRun(true)} disabled={run?.done}>
                <FileText className="size-4" /> {run?.done ? "Payroll run for December" : "Run December payroll"}
              </Button>
            )}
            <Button variant="secondary" size="sm" className="ml-auto" onClick={() => downloadCSV("bank-advice-dec-2026.csv", [["Name", "Account", "Net"], ...slips.map((s) => [s.staff.name, `PK36MEZN00${s.staff.cnic.slice(-10)}`, s.net])])}>
              <Download className="size-4" /> Bank advice
            </Button>
          </div>
          <DataTable rows={slips} columns={slipCols} rowKey={(s) => s.staff.id} loading={staff.isLoading} onRowClick={setSlip} height={480} />
        </>
      )}

      <ConfirmDialog open={confirmRun} onClose={() => setConfirmRun(false)} title="Run December payroll?" body={`${slips.length} payslips, ${formatPKR(totals.net)} net. Only approved unpaid leave reduces pay. Fines and penalties are never deducted.`} confirmLabel="Run payroll" onConfirm={runPayroll} />

      <Dialog
        open={!!slip}
        onClose={() => setSlip(null)}
        title="Payslip"
        footer={
          <>
            <Button variant="ghost" onClick={() => setSlip(null)}>
              Close
            </Button>
            <Button onClick={() => window.print()}>
              <Printer className="size-4" /> Print
            </Button>
          </>
        }
      >
        {slip && (
          <div className="print-area rounded-xl border border-line p-5 text-[13px]">
            <div className="mb-4 flex items-center gap-3 border-b border-line pb-3">
              <Crest className="h-9 w-8" />
              <div>
                <p className="font-display">{SCHOOL.name}</p>
                <p className="text-xs text-muted">Payslip · December 2026</p>
              </div>
            </div>
            <p className="font-semibold">{slip.staff.name}</p>
            <p className="mb-4 text-xs text-muted">
              {slip.staff.designation} · {slip.staff.department}
              {slip.unpaid ? ` · ${slip.unpaid} unpaid leave days` : ""}
            </p>
            <div className="grid gap-6 sm:grid-cols-2">
              {[slip.earnings, slip.deductions].map((lines, i) => (
                <div key={i}>
                  <p className="mb-1.5 text-[11px] uppercase tracking-wide text-muted">{i ? "Deductions" : "Earnings"}</p>
                  {lines.map((l) => (
                    <p key={l.label} className="flex justify-between py-0.5">
                      <span>{l.label}</span>
                      <span className="tabular">{formatPKR(l.amount)}</span>
                    </p>
                  ))}
                  <p className="mt-1 flex justify-between border-t border-line pt-1 font-semibold">
                    <span>Total</span>
                    <span className="tabular">{formatPKR(i ? slip.totalDeductions : slip.totalEarnings)}</span>
                  </p>
                </div>
              ))}
            </div>
            <p className="mt-5 flex justify-between rounded-xl bg-brand-soft px-4 py-3 font-display text-lg text-brand">
              <span>Net pay</span>
              <span className="tabular">{formatPKR(slip.net)}</span>
            </p>
          </div>
        )}
      </Dialog>
    </>
  );
}
