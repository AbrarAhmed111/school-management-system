"use client";

import { useState } from "react";
import { Eye, ShieldCheck, Timer, XCircle } from "lucide-react";
import toast from "react-hot-toast";
import { TENANTS } from "@/lib/platform";
import { PageHeader, Section, StatusPill } from "@/components/ui/blocks";
import { Badge, Button, Field, Select, Textarea } from "@/components/ui/primitives";
import { formatDate, formatTime } from "@/lib/utils";

type Session = { id: string; tenant: string; reason: string; scope: "read_only" | "assist"; status: "pending" | "approved" | "active" | "ended" | "denied"; requestedAt: string; minutes: number };

/**
 * Support access is consent-based: the school's super admin approves every session,
 * it expires automatically and every screen viewed is written to the school's audit log.
 */
export default function PlatformSupport() {
  const [sessions, setSessions] = useState<Session[]>([
    { id: "ss1", tenant: "t-alnoor", reason: "Challan totals differ from bank statement for Nov", scope: "read_only", status: "active", requestedAt: "2026-12-02T09:10:00+05:00", minutes: 30 },
    { id: "ss2", tenant: "t-iqra", reason: "Help setting up the timetable for winter timings", scope: "assist", status: "pending", requestedAt: "2026-12-02T08:40:00+05:00", minutes: 60 },
    { id: "ss3", tenant: "t-tss", reason: "Report card template alignment", scope: "read_only", status: "ended", requestedAt: "2026-11-28T14:00:00+05:00", minutes: 20 },
    { id: "ss4", tenant: "t-crescent", reason: "Bulk import of new admissions", scope: "assist", status: "denied", requestedAt: "2026-11-25T11:30:00+05:00", minutes: 45 },
  ]);
  const [form, setForm] = useState({ tenant: TENANTS[0].id, reason: "", scope: "read_only" as Session["scope"], minutes: 30 });
  const name = (id: string) => TENANTS.find((t) => t.id === id)?.name ?? id;

  return (
    <>
      <PageHeader title="Support sessions" description="You can only see a school's data when its super admin says yes. Sessions expire on their own and are audited on the school's side." />
      <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
        <div className="card divide-y divide-line">
          {sessions.map((s) => (
            <div key={s.id} className="flex flex-wrap items-center gap-3 px-5 py-4">
              <div className="min-w-56 flex-1">
                <p className="text-[14px] font-semibold">{name(s.tenant)}</p>
                <p className="text-[13px] text-muted">{s.reason}</p>
                <p className="mt-1 flex items-center gap-2 text-xs text-muted">
                  <Badge>{s.scope === "read_only" ? "Read only" : "Assist (can edit)"}</Badge>
                  <Timer className="size-3.5" /> {s.minutes} min · {formatDate(s.requestedAt)} {formatTime(s.requestedAt)}
                </p>
              </div>
              <StatusPill status={s.status} />
              {s.status === "active" && (
                <>
                  <Button size="xs" variant="secondary" onClick={() => toast("Opening the school in a watermarked support view…")}>
                    <Eye className="size-3.5" /> Enter
                  </Button>
                  <Button size="xs" variant="ghost" onClick={() => (setSessions((x) => x.map((y) => (y.id === s.id ? { ...y, status: "ended" } : y))), toast.success("Session ended"))}>
                    <XCircle className="size-3.5" /> End
                  </Button>
                </>
              )}
              {s.status === "pending" && <span className="text-xs text-muted">Waiting for the school</span>}
            </div>
          ))}
        </div>
        <Section title="Request access">
          <div className="space-y-4">
            <Field label="School">
              <Select value={form.tenant} onChange={(e) => setForm({ ...form, tenant: e.target.value })}>
                {TENANTS.filter((t) => t.status !== "suspended").map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Why do you need access?">
              <Textarea rows={3} value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} placeholder="Ticket number and what you'll look at" />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Scope">
                <Select value={form.scope} onChange={(e) => setForm({ ...form, scope: e.target.value as Session["scope"] })}>
                  <option value="read_only">Read only</option>
                  <option value="assist">Assist</option>
                </Select>
              </Field>
              <Field label="Duration">
                <Select value={form.minutes} onChange={(e) => setForm({ ...form, minutes: Number(e.target.value) })}>
                  {[15, 30, 60, 120].map((m) => (
                    <option key={m} value={m}>
                      {m} minutes
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
            <Button
              className="w-full"
              disabled={form.reason.trim().length < 10}
              onClick={() => {
                setSessions((x) => [{ id: `ss${Date.now()}`, ...form, status: "pending", requestedAt: new Date().toISOString() }, ...x]);
                toast.success(`Request sent to ${name(form.tenant)}'s super admin`);
                setForm({ ...form, reason: "" });
              }}
            >
              <ShieldCheck className="size-4" /> Send request
            </Button>
          </div>
        </Section>
      </div>
    </>
  );
}
