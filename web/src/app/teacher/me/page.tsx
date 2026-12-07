"use client";

import { useMemo, useState } from "react";
import { CalendarPlus, Fingerprint } from "lucide-react";
import toast from "react-hot-toast";
import { api, TODAY } from "@/lib/data";
import { useData, useInvalidate } from "@/lib/hooks";
import { useTeacher } from "@/lib/teacher";
import { computePayslip } from "@/lib/domain/payroll";
import { PageHeader, Section, StatusPill } from "@/components/ui/blocks";
import { Button, Field, Input, Select, Skeleton, Textarea } from "@/components/ui/primitives";
import { Dialog } from "@/components/ui/overlays";
import { cn, formatDate, formatPKR } from "@/lib/utils";

export default function TeacherMe() {
  const { me, staffId } = useTeacher();
  const invalidate = useInvalidate();
  const profile = useData(["staff", staffId], () => api.staff.get(staffId));
  const leaves = useData(["leaves"], api.leaveRequests.list);
  const checkins = useMemo(() => api.staff.checkins(staffId), [staffId]);
  const [checkedIn, setCheckedIn] = useState(checkins.at(-1)?.date === TODAY && !!checkins.at(-1)?.in);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ type: "Casual", from: TODAY, to: TODAY, reason: "" });
  const mine = (leaves.data ?? []).filter((l) => l.personId === staffId);
  const slip = profile.data ? computePayslip(profile.data.salary, { daysInMonth: 30, unpaidLeaveDays: 0 }) : null;

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        title="Me"
        description="Check-in, leave and payslips."
        actions={
          <Button variant="secondary" onClick={() => setOpen(true)}>
            <CalendarPlus className="size-4" /> Request leave
          </Button>
        }
      />
      <div className="mb-6 flex flex-wrap items-center gap-4 rounded-2xl bg-ink-900 p-5 text-white">
        <Fingerprint className="size-8 text-marigold" />
        <div className="mr-auto">
          <p className="font-display text-xl">{checkedIn ? `Checked in at ${checkins.at(-1)?.in ?? "07:44"}` : "Not checked in yet"}</p>
          <p className="text-sm text-white/60">Only works on the school Wi-Fi. No location is recorded.</p>
        </div>
        <Button className="bg-marigold text-ink-900 hover:bg-marigold/90" disabled={checkedIn} onClick={() => (setCheckedIn(true), toast.success("Checked in"))}>
          {checkedIn ? "Done for today" : "Check in"}
        </Button>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Section title="This month">
          <div className="flex flex-wrap gap-1.5">
            {checkins.map((c) => (
              <span key={c.date} title={`${formatDate(c.date)} · ${c.in ?? c.note}`} className={cn("grid size-9 place-items-center rounded-lg text-[11px] font-semibold tabular", !c.in ? "bg-info/15 text-info" : c.in > "08:00" ? "bg-warning/15 text-warning" : "bg-success/15 text-success")}>
                {Number(c.date.slice(8))}
              </span>
            ))}
          </div>
          <p className="mt-3 text-xs text-muted">Green on time · amber after 8:00 · blue on leave</p>
        </Section>
        <Section title="My leave">
          {leaves.isLoading ? (
            <Skeleton className="h-24" />
          ) : mine.length ? (
            <ul className="divide-y divide-line">
              {mine.map((l) => (
                <li key={l.id} className="flex items-center gap-3 py-2 text-[13px]">
                  <span className="flex-1">
                    {l.type} · {formatDate(l.from)}
                    {l.to !== l.from && ` – ${formatDate(l.to)}`}
                  </span>
                  <StatusPill status={l.status} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted">No leave this session.</p>
          )}
        </Section>
        <Section title="Payslip · November 2026" className="lg:col-span-2">
          {slip ? (
            <div className="grid gap-6 sm:grid-cols-3">
              <div>
                <p className="text-xs text-muted">Earnings</p>
                <p className="font-display text-2xl tabular">{formatPKR(slip.totalEarnings)}</p>
              </div>
              <div>
                <p className="text-xs text-muted">Deductions</p>
                <p className="font-display text-2xl tabular text-muted">−{formatPKR(slip.totalDeductions)}</p>
              </div>
              <div>
                <p className="text-xs text-muted">Paid to your bank</p>
                <p className="font-display text-2xl tabular text-brand">{formatPKR(slip.net)}</p>
              </div>
            </div>
          ) : (
            <Skeleton className="h-16" />
          )}
        </Section>
      </div>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Request leave"
        description="Your coordinator arranges substitutes once it's approved."
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              disabled={!form.reason.trim() || form.to < form.from}
              onClick={async () => {
                await api.leaveRequests.create({ kind: "staff", personId: staffId, personName: me.name, ...form });
                toast.success("Leave requested");
                setOpen(false);
                invalidate("leaves", "dashboard");
              }}
            >
              Send request
            </Button>
          </>
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Type" className="sm:col-span-2">
            <Select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
              {["Casual", "Sick", "Earned", "Unpaid"].map((t) => (
                <option key={t}>{t}</option>
              ))}
            </Select>
          </Field>
          <Field label="From">
            <Input type="date" min={TODAY} value={form.from} onChange={(e) => setForm({ ...form, from: e.target.value })} />
          </Field>
          <Field label="To">
            <Input type="date" min={form.from} value={form.to} onChange={(e) => setForm({ ...form, to: e.target.value })} />
          </Field>
          <Field label="Reason" className="sm:col-span-2">
            <Textarea rows={3} value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} />
          </Field>
        </div>
      </Dialog>
    </div>
  );
}
