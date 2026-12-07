"use client";

import { useMemo, useState } from "react";
import { Calculator, CheckCircle2, Download, Lock, RotateCcw, ShieldAlert } from "lucide-react";
import toast from "react-hot-toast";
import { api, labelSection, TODAY } from "@/lib/data";
import { allStudents } from "@/lib/data/store";
import type { Payment, PaymentMethod } from "@/lib/data/types";
import { useData, useInvalidate, useMe } from "@/lib/hooks";
import { PageHeader, Section, StatCard, StatusPill } from "@/components/ui/blocks";
import { DataTable, type Column } from "@/components/ui/data-table";
import { Badge, Button, Input, Segmented, Skeleton } from "@/components/ui/primitives";
import { ConfirmDialog } from "@/components/ui/overlays";
import { Donut, SERIES } from "@/components/ui/charts";
import { METHOD_LABEL } from "@/lib/labels";
import { cn, downloadCSV, formatDate, formatPKR, formatTime } from "@/lib/utils";

const DENOMS = [5000, 1000, 500, 100, 50, 20, 10];

export default function CollectionsPage() {
  const me = useMe();
  const invalidate = useInvalidate();
  const [date, setDate] = useState(TODAY);
  const [counter, setCounter] = useState<"all" | "C1" | "C2" | "ON">("all");
  const closing = useData(["closing", date], () => api.fees.dailyClosing(date));
  const all = useData(["payments", date, "all"], () => api.fees.payments({ date }));
  const [reverse, setReverse] = useState<Payment | null>(null);
  const [approve, setApprove] = useState<Payment | null>(null);
  const [notes, setNotes] = useState<Record<number, string>>({});
  const [closeOpen, setCloseOpen] = useState(false);
  const canApprove = ["accountant", "principal", "super_admin"].includes(me.activeRole);
  const names = useMemo(() => Object.fromEntries(allStudents().map((s) => [s.id, s])), []);

  const rows = (all.data ?? []).filter((p) => counter === "all" || p.counter === counter);
  const cashExpected = (closing.data?.payments ?? []).filter((p) => p.method === "cash" && p.counter !== "ON").reduce((a, p) => a + p.amount, 0);
  const counted = DENOMS.reduce((a, d) => a + d * (Number(notes[d]) || 0), 0);
  const diff = counted - cashExpected;
  const pending = rows.filter((p) => p.status === "pending_reversal");

  const columns: Column<Payment>[] = [
    { key: "r", header: "Receipt", width: "130px", cell: (p) => <span className="font-mono text-xs font-semibold">{p.receiptNo}</span> },
    { key: "t", header: "Time", width: "92px", sort: (p) => p.at, cell: (p) => <span className="whitespace-nowrap text-xs tabular text-muted">{formatTime(p.at)}</span> },
    {
      key: "s",
      header: "Student",
      width: "minmax(180px,2fr)",
      cell: (p) => (
        <span className="min-w-0 truncate text-[13px]">
          <b className="font-semibold">{names[p.studentId]?.name ?? p.studentId}</b> <span className="text-muted">· {names[p.studentId] ? labelSection(names[p.studentId].sectionId) : ""}</span>
        </span>
      ),
    },
    { key: "m", header: "Method", width: "110px", hideBelow: "md", cell: (p) => <Badge>{METHOD_LABEL[p.method]}</Badge> },
    { key: "c", header: "By", width: "140px", hideBelow: "lg", cell: (p) => <span className="truncate text-xs text-muted">{p.collectedBy}</span> },
    { key: "a", header: "Amount", width: "120px", align: "right", sort: (p) => p.amount, cell: (p) => <span className={cn("font-semibold tabular", p.status === "reversed" && "text-muted line-through")}>{formatPKR(p.amount)}</span> },
    { key: "st", header: "Status", width: "130px", cell: (p) => <StatusPill status={p.status} /> },
    {
      key: "x",
      header: "",
      width: "110px",
      align: "right",
      cell: (p) =>
        p.status === "posted" && !closing.data?.closing ? (
          <Button size="xs" variant="ghost" onClick={(e) => (e.stopPropagation(), setReverse(p))}>
            <RotateCcw className="size-3.5" /> Reverse
          </Button>
        ) : p.status === "pending_reversal" && canApprove ? (
          <Button size="xs" variant="danger" onClick={(e) => (e.stopPropagation(), setApprove(p))}>
            Approve
          </Button>
        ) : null,
    },
  ];

  return (
    <>
      <PageHeader
        title="Collections & closing"
        description="Every receipt for the day, reversals with a second approval, and the cash count that closes the day."
        actions={
          <>
            <Input type="date" max={TODAY} value={date} onChange={(e) => setDate(e.target.value)} className="h-9 w-40" />
            <Button variant="secondary" size="sm" onClick={() => downloadCSV(`collections-${date}.csv`, [["Receipt", "Time", "Student", "Method", "Counter", "Amount", "Status"], ...rows.map((p) => [p.receiptNo, formatTime(p.at), names[p.studentId]?.name ?? "", p.method, p.counter, p.amount, p.status])])}>
              <Download className="size-4" /> Export
            </Button>
          </>
        }
      />

      <div className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard label={`Collected · ${formatDate(date)}`} value={formatPKR(closing.data?.total ?? 0)} loading={closing.isLoading} hint={`${closing.data?.count ?? 0} receipts`} />
        <StatCard label="Cash expected in drawer" value={formatPKR(cashExpected)} loading={closing.isLoading} icon={<Calculator />} />
        <StatCard label="Online & bank" value={formatPKR((closing.data?.total ?? 0) - cashExpected)} loading={closing.isLoading} hint="settles T+1" />
        <StatCard tone={closing.data?.closing ? "ink" : "neutral"} label="Day status" value={closing.data?.closing ? "Closed" : "Open"} icon={closing.data?.closing ? <Lock /> : undefined} hint={closing.data?.closing ? `by ${closing.data.closing.by}` : "Close after the last receipt"} />
      </div>

      {pending.length > 0 && (
        <div className="mb-4 flex items-center gap-3 rounded-xl border border-warning/30 bg-warning/10 px-4 py-3 text-[13px] text-warning">
          <ShieldAlert className="size-4" /> {pending.length} reversal request{pending.length > 1 ? "s" : ""} waiting for {canApprove ? "your" : "the accountant's"} approval.
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
        <div>
          <div className="mb-3 flex items-center justify-between">
            <Segmented
              size="sm"
              value={counter}
              onChange={setCounter}
              options={[
                { value: "all", label: "All" },
                { value: "C1", label: "Counter 1" },
                { value: "C2", label: "Counter 2" },
                { value: "ON", label: "Online" },
              ]}
            />
            <span className="text-xs text-muted">{rows.length} receipts</span>
          </div>
          <DataTable rows={rows} columns={columns} rowKey={(p) => p.id} loading={all.isLoading} height={520} rowHeight={52} empty={<p className="py-16 text-center text-sm text-muted">No receipts on this day.</p>} />
        </div>

        <div className="space-y-6">
          <Section title="By method">
            {closing.data ? (
              <div className="flex items-center gap-4">
                <Donut size={120} thickness={14} data={Object.entries(closing.data.byMethod).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, v]) => ({ label: METHOD_LABEL[k as PaymentMethod], value: v }))} format={(n) => formatPKR(n, { compact: true })} />
                <ul className="flex-1 space-y-1.5 text-[12.5px]">
                  {Object.entries(closing.data.byMethod)
                    .sort((a, b) => b[1] - a[1])
                    .slice(0, 4)
                    .map(([k, v], i) => (
                      <li key={k} className="flex items-center gap-2">
                        <span className="size-2.5 rounded-[3px]" style={{ background: SERIES[i] }} />
                        <span className="flex-1 text-muted">{METHOD_LABEL[k as PaymentMethod]}</span>
                        <span className="font-semibold tabular">{formatPKR(v, { compact: true })}</span>
                      </li>
                    ))}
                </ul>
              </div>
            ) : (
              <Skeleton className="h-32" />
            )}
          </Section>

          <Section title="Cash count" description="Count the drawer by note">
            {closing.data?.closing ? (
              <div className="flex items-start gap-3 rounded-xl bg-success/10 p-4 text-[13px] text-success">
                <CheckCircle2 className="mt-0.5 size-5" />
                <div>
                  <p className="font-semibold">Day closed by {closing.data.closing.by}</p>
                  <p>
                    Counted {formatPKR(closing.data.closing.counted)} · expected {formatPKR(closing.data.closing.expected)}
                  </p>
                </div>
              </div>
            ) : (
              <>
                <div className="space-y-1.5">
                  {DENOMS.map((d) => (
                    <div key={d} className="flex items-center gap-2 text-[13px]">
                      <span className="w-16 font-semibold tabular">{d.toLocaleString()}</span>
                      <span className="text-muted">×</span>
                      <Input value={notes[d] ?? ""} onChange={(e) => setNotes((n) => ({ ...n, [d]: e.target.value.replace(/\D/g, "") }))} inputMode="numeric" className="h-8 w-20 text-right" />
                      <span className="ml-auto tabular text-muted">{formatPKR(d * (Number(notes[d]) || 0))}</span>
                    </div>
                  ))}
                </div>
                <div className="mt-4 space-y-1 border-t border-line pt-3 text-[13px]">
                  <p className="flex justify-between">
                    <span className="text-muted">Counted</span>
                    <b className="tabular">{formatPKR(counted)}</b>
                  </p>
                  <p className="flex justify-between">
                    <span className="text-muted">Expected</span>
                    <b className="tabular">{formatPKR(cashExpected)}</b>
                  </p>
                  <p className={cn("flex justify-between font-semibold", diff === 0 ? "text-success" : "text-danger")}>
                    <span>{diff === 0 ? "Balanced" : diff > 0 ? "Excess" : "Short"}</span>
                    <span className="tabular">{formatPKR(Math.abs(diff))}</span>
                  </p>
                </div>
                <Button className="mt-4 w-full" disabled={counted === 0} onClick={() => setCloseOpen(true)}>
                  <Lock className="size-4" /> Close the day
                </Button>
              </>
            )}
          </Section>
        </div>
      </div>

      <ConfirmDialog
        open={!!reverse}
        onClose={() => setReverse(null)}
        requireReason
        reasonLabel="Why is this receipt being reversed?"
        tone="danger"
        title={`Request reversal of ${reverse?.receiptNo}?`}
        body="Receipts are never deleted. The accountant must approve, and both steps are logged."
        confirmLabel="Send for approval"
        onConfirm={async (reason) => {
          await api.fees.requestReversal(reverse!.id, reason, me.name);
          toast.success("Reversal requested");
          setReverse(null);
          invalidate("payments", "closing");
        }}
      />
      <ConfirmDialog
        open={!!approve}
        onClose={() => setApprove(null)}
        tone="danger"
        title={`Approve reversal of ${approve?.receiptNo}?`}
        body={`${formatPKR(approve?.amount ?? 0)} goes back onto the student's dues. Reason given: “${approve?.reversalReason ?? "—"}”.`}
        confirmLabel="Approve reversal"
        onConfirm={async () => {
          await api.fees.approveReversal(approve!.id, me.name);
          toast.success("Receipt reversed");
          setApprove(null);
          invalidate("payments", "closing", "fees-summary");
        }}
      />
      <ConfirmDialog
        open={closeOpen}
        onClose={() => setCloseOpen(false)}
        requireReason={diff !== 0}
        reasonLabel="Explain the difference"
        title="Close the day?"
        body={diff === 0 ? "Cash balances. After closing, receipts for this day can only be reversed by the accountant." : `The drawer is ${diff > 0 ? "over" : "short"} by ${formatPKR(Math.abs(diff))}. This is flagged to the accountant.`}
        confirmLabel="Close day"
        onConfirm={async () => {
          await api.fees.closeDay(date, counted, cashExpected, me.name);
          toast.success("Day closed");
          setCloseOpen(false);
          invalidate("closing");
        }}
      />
    </>
  );
}
