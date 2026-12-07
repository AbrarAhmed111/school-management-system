"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, Banknote, Droplet, Edit3, FileText, HeartPulse, IdCard, LogOut, Phone, Printer, ShieldAlert, Users } from "lucide-react";
import toast from "react-hot-toast";
import { api, labelSection, TODAY } from "@/lib/data";
import type { Student } from "@/lib/data/types";
import { useData, useInvalidate } from "@/lib/hooks";
import { KeyValue, Section, StatusPill, Timeline } from "@/components/ui/blocks";
import { Avatar, Badge, Button, Field, Input, Progress, Select, Skeleton } from "@/components/ui/primitives";
import { Dialog, Tab, TabList, Tabs } from "@/components/ui/overlays";
import { ColumnChart, SERIES } from "@/components/ui/charts";
import { ATTENDANCE_LABEL, type AttendanceStatus } from "@/lib/domain/attendance";
import { MONTH_SHORT } from "@/lib/domain/fees";
import { subjectName } from "@/lib/labels";
import { cn, formatCNIC, formatDate, formatPhone, formatPKR, maskPhone } from "@/lib/utils";

const CELL: Record<string, string> = { P: "bg-success/80 text-white", A: "bg-danger text-white", L: "bg-warning text-ink-900", LV: "bg-info/70 text-white", S: "bg-info/70 text-white", HD: "bg-warning/60 text-ink-900", SU: "bg-ink-700 text-white", SA: "bg-success/50 text-white" };

/** 360° profile (M04). `mode="teacher"` hides fees and confidential fields per the role matrix. */
export function StudentProfile({ id, mode = "admin" }: { id: string; mode?: "admin" | "teacher" }) {
  const invalidate = useInvalidate();
  const p = useData(["student-profile", id], () => api.students.profile(id));
  const [tab, setTab] = useState("overview");
  const [month, setMonth] = useState(TODAY.slice(0, 7));
  const cal = useData(["student-month", id, month], () => api.attendance.studentMonth(id, month), { enabled: tab === "attendance" });
  const [edit, setEdit] = useState<Student | null>(null);
  const [reason, setReason] = useState("");
  const base = mode === "admin" ? "/admin/students" : "/teacher/students";

  if (p.isLoading) return <Skeleton className="h-[560px] rounded-2xl" />;
  if (!p.data) return <p className="py-20 text-center text-muted">Student not found.</p>;
  const { student: s, guardians, kids, challans, balance, attendance, results, concessions } = p.data;
  const siblings = kids.filter((k) => k.id !== s.id);
  const published = results.filter((r) => r.published);

  const save = async () => {
    if (!edit) return;
    await api.students.update(edit, reason);
    toast.success("Profile updated · change logged");
    setEdit(null);
    setReason("");
    invalidate("student-profile", "students");
  };

  const months = (() => {
    const out: string[] = [];
    for (let d = new Date("2026-04-01"); d.toISOString().slice(0, 7) <= TODAY.slice(0, 7); d.setMonth(d.getMonth() + 1)) out.push(d.toISOString().slice(0, 7));
    return out;
  })();

  return (
    <>
      <Link href={base} className="mb-4 inline-flex items-center gap-1.5 text-[13px] font-medium text-muted hover:text-foreground">
        <ArrowLeft className="size-4" /> Directory
      </Link>

      {/* Identity header */}
      <div className="card relative mb-6 overflow-hidden">
        <div className="absolute inset-x-0 top-0 h-24 bg-gradient-to-r from-brand via-brand-700 to-ink-800" />
        <div className="pointer-events-none absolute right-0 top-0 h-24 w-1/2 opacity-[0.12] [background:repeating-linear-gradient(135deg,#fff_0_1px,transparent_1px_14px)]" />
        <div className="relative flex flex-col gap-5 px-6 pb-6 pt-12 md:flex-row md:items-start">
          <Avatar name={s.name} src={s.photo} size={104} className="shrink-0 ring-4 ring-surface" />
          <div className="min-w-0 flex-1 md:pt-14">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-[28px] font-semibold leading-tight">{s.name}</h1>
              {s.nameUrdu && <span className="font-urdu text-lg text-muted" dir="rtl">{s.nameUrdu}</span>}
              <StatusPill status={s.status} />
            </div>
            <p className="mt-1 text-[14px] text-muted">
              Roll <span className="font-mono font-semibold text-foreground">{s.rollNo}</span> · {labelSection(s.sectionId)} · {s.gender === "F" ? "d/o" : "s/o"} {s.fatherName} · admitted {formatDate(s.admissionDate)}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {s.allergies && (
                <Badge tone="danger" dot>
                  <HeartPulse className="size-3" /> Allergy: {s.allergies}
                </Badge>
              )}
              <Badge>
                <Droplet className="size-3" /> {s.bloodGroup}
              </Badge>
              {s.transportRoute && <Badge tone="info">Transport · {s.transportRoute}</Badge>}
              {concessions.map((c) => (
                <Badge key={c.label} tone="marigold">
                  {c.label}
                </Badge>
              ))}
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {mode === "admin" && (
                <>
                  <Link href={`/admin/fees/counter?roll=${s.rollNo}`}>
                    <Button size="sm">
                      <Banknote className="size-4" /> Collect fee
                    </Button>
                  </Link>
                  <Button size="sm" variant="secondary" onClick={() => setEdit({ ...s })}>
                    <Edit3 className="size-4" /> Edit
                  </Button>
                  <Link href={`/admin/id-cards?student=${s.id}`}>
                    <Button size="sm" variant="secondary">
                      <IdCard className="size-4" /> ID card
                    </Button>
                  </Link>
                  <Link href={`/admin/withdrawals?student=${s.id}`}>
                    <Button size="sm" variant="ghost">
                      <LogOut className="size-4" /> Withdraw
                    </Button>
                  </Link>
                </>
              )}
              <a href={`tel:${s.phone}`}>
                <Button size="sm" variant="secondary">
                  <Phone className="size-4" /> Call parent
                </Button>
              </a>
            </div>
          </div>
        </div>
        <div className="grid grid-cols-2 border-t border-line md:grid-cols-4">
          {[
            { l: "Attendance (session)", v: `${attendance.percent}%`, sub: `${attendance.absent} absent · ${attendance.late} late`, bar: attendance.percent, tone: attendance.percent < 75 ? "danger" : "success" },
            { l: "Latest result", v: published[0] ? `${published[0].percent}%` : "—", sub: published[0] ? `${published[0].exam.name} · ${published[0].grade}` : "No published results" },
            mode === "admin" ? { l: "Fee balance", v: balance > 0 ? formatPKR(balance) : "Clear", sub: balance > 0 ? "outstanding" : "No dues", danger: balance > 0 } : { l: "Siblings in school", v: String(siblings.length), sub: siblings.map((k) => labelSection(k.sectionId)).join(", ") || "—" },
            { l: "Family", v: `${kids.length} child${kids.length > 1 ? "ren" : ""}`, sub: `${guardians.length} guardian${guardians.length > 1 ? "s" : ""} linked` },
          ].map((k, i) => (
            <div key={k.l} className={cn("p-5", i > 0 && "border-l border-line", i === 2 && "max-md:border-l-0 max-md:border-t", i === 3 && "max-md:border-t")}>
              <p className="text-xs text-muted">{k.l}</p>
              <p className={cn("mt-1 font-display text-2xl font-semibold tabular", "danger" in k && k.danger && "text-danger")}>{k.v}</p>
              <p className="truncate text-xs text-muted">{k.sub}</p>
              {"bar" in k && k.bar !== undefined && <Progress value={k.bar} tone={k.tone as "danger" | "success"} size="sm" className="mt-2" />}
            </div>
          ))}
        </div>
      </div>

      <Tabs value={tab} onChange={setTab}>
        <TabList className="mb-5">
          <Tab value="overview">Overview</Tab>
          <Tab value="attendance">Attendance</Tab>
          <Tab value="results" count={published.length}>
            Results
          </Tab>
          {mode === "admin" && (
            <Tab value="fees" count={challans.filter((c) => c.status === "issued" || c.status === "partially_paid").length}>
              Fees
            </Tab>
          )}
          <Tab value="family">Family</Tab>
          {mode === "admin" && <Tab value="history">History</Tab>}
        </TabList>
      </Tabs>

      {tab === "overview" && (
        <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
          <Section title="Personal details">
            <KeyValue
              items={[
                { label: "Date of birth", value: formatDate(s.dob) },
                { label: "B-Form", value: mode === "admin" && s.bForm ? <span className="font-mono">{formatCNIC(s.bForm)}</span> : s.bForm ? "On file" : "Missing" },
                { label: "Father", value: s.fatherName },
                { label: "Father CNIC", value: mode === "admin" ? <span className="font-mono">{formatCNIC(s.fatherCnic)}</span> : "Restricted" },
                { label: "Mother", value: s.motherName },
                { label: "Phone", value: mode === "admin" ? formatPhone(s.phone) : maskPhone(s.phone) },
                { label: "Address", value: s.address },
                { label: "Category", value: <span className="capitalize">{s.category.replace("_", " ")}</span> },
              ]}
            />
          </Section>
          <Section title="Care & safety" description="Visible to class teacher, nurse and front office">
            <ul className="space-y-3 text-[13.5px]">
              <li className="flex items-start gap-3 rounded-xl bg-surface-2 p-3">
                <HeartPulse className="mt-0.5 size-4 text-danger" />
                <span>
                  <span className="font-semibold">Medical</span>
                  <span className="block text-muted">{s.medicalNote ?? "No conditions recorded."} {s.allergies ? `Allergy: ${s.allergies}.` : ""}</span>
                </span>
              </li>
              <li className="flex items-start gap-3 rounded-xl bg-surface-2 p-3">
                <ShieldAlert className="mt-0.5 size-4 text-brand" />
                <span>
                  <span className="font-semibold">Authorised pickup</span>
                  <span className="block text-muted">{guardians.map((g) => `${g.name} (${g.relation})`).join(", ")}</span>
                </span>
              </li>
              <li className="flex items-start gap-3 rounded-xl bg-surface-2 p-3">
                <FileText className="mt-0.5 size-4 text-info" />
                <span>
                  <span className="font-semibold">Documents</span>
                  <span className="block text-muted">B-Form {s.bForm ? "✓" : "✗"} · Photo {s.photo ? "✓" : "✗"} · Previous result ✓ · Leaving certificate {s.admissionDate > "2026-01-01" ? "✓" : "n/a"}</span>
                </span>
              </li>
            </ul>
          </Section>
        </div>
      )}

      {tab === "attendance" && (
        <Section
          title="Monthly attendance"
          description={`${attendance.days} school days this session · ${attendance.percent}% present`}
          action={
            <Select value={month} onChange={(e) => setMonth(e.target.value)} className="h-8 w-32 text-xs">
              {months.map((m) => (
                <option key={m} value={m}>
                  {MONTH_SHORT[Number(m.slice(5))]} {m.slice(0, 4)}
                </option>
              ))}
            </Select>
          }
        >
          {cal.data ? (
            <>
              <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] text-muted">
                {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
                  <span key={d}>{d}</span>
                ))}
                {Array.from({ length: (new Date(`${month}-01T12:00:00Z`).getUTCDay() + 6) % 7 }).map((_, i) => (
                  <span key={`b${i}`} />
                ))}
                {cal.data.map((d) => (
                  <span key={d.date} title={`${formatDate(d.date)}: ${d.status ? ATTENDANCE_LABEL[d.status as AttendanceStatus] : d.working ? "—" : "Holiday / weekend"}`} className={cn("grid aspect-square place-items-center rounded-lg text-[12px] font-semibold", d.status ? CELL[d.status] : d.working ? "bg-surface-2 text-muted" : "text-subtle/60")}>
                    {Number(d.date.slice(8))}
                  </span>
                ))}
              </div>
              <div className="mt-4 flex flex-wrap gap-3 text-xs text-muted">
                {(["P", "A", "L", "LV"] as AttendanceStatus[]).map((k) => (
                  <span key={k} className="flex items-center gap-1.5">
                    <span className={cn("size-3 rounded", CELL[k])} /> {ATTENDANCE_LABEL[k]} · {cal.data.filter((d) => d.status === k).length}
                  </span>
                ))}
              </div>
            </>
          ) : (
            <Skeleton className="h-64" />
          )}
        </Section>
      )}

      {tab === "results" && (
        <div className="space-y-6">
          {results.length === 0 && <p className="text-muted">No exam results yet.</p>}
          {results.map((r) => (
            <Section key={r.exam.id} title={r.exam.name} description={r.published ? `${r.total}/${r.max} · ${r.percent}% · grade ${r.grade}` : "Marking in progress — not visible to parents yet"} action={<StatusPill status={r.published ? "published" : "marking"} />}>
              <ColumnChart height={180} data={r.per.map((x) => ({ label: x.subject, sub: subjectName(x.subject), values: [typeof x.value === "number" ? Math.round((x.value / x.max) * 100) : 0] }))} series={[{ label: "Score %", color: SERIES[1] }]} format={(n) => `${n}%`} />
            </Section>
          ))}
        </div>
      )}

      {tab === "fees" && mode === "admin" && (
        <Section title="Challans this session" description={`Balance ${formatPKR(balance)}`}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-[13px]">
              <thead className="text-left text-xs text-muted">
                <tr className="border-b border-line">
                  <th className="pb-2 font-medium">Challan</th>
                  <th className="pb-2 font-medium">Months</th>
                  <th className="pb-2 font-medium">Due</th>
                  <th className="pb-2 text-right font-medium">Total</th>
                  <th className="pb-2 text-right font-medium">Paid</th>
                  <th className="pb-2 text-right font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {[...challans].reverse().map((c) => (
                  <tr key={c.id} className="border-b border-line/60 last:border-0">
                    <td className="py-2.5 font-mono text-xs">{c.number}</td>
                    <td className="py-2.5">{c.months.map((m) => MONTH_SHORT[Number(m.slice(5))]).join(" + ")}</td>
                    <td className="py-2.5 text-muted">{formatDate(c.dueDate)}</td>
                    <td className="py-2.5 text-right tabular">{formatPKR(c.total)}</td>
                    <td className="py-2.5 text-right tabular">{formatPKR(c.paid)}</td>
                    <td className="py-2.5 text-right">
                      <StatusPill status={c.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>
      )}

      {tab === "family" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Section title="Guardians" description="Portal access and message preferences">
            <ul className="space-y-3">
              {guardians.map((g) => (
                <li key={g.id} className="flex items-center gap-3 rounded-xl border border-line p-3">
                  <Avatar name={g.name} size={38} />
                  <div className="min-w-0 flex-1">
                    <p className="text-[13.5px] font-semibold">
                      {g.name} <span className="font-normal capitalize text-muted">· {g.relation}</span>
                    </p>
                    <p className="text-xs text-muted">
                      {mode === "admin" ? formatPhone(g.phone) : maskPhone(g.phone)} · {g.channel === "whatsapp" ? "WhatsApp" : "SMS"} · {g.language === "ur" ? "اردو" : "English"}
                    </p>
                  </div>
                  <Badge tone={g.portalAccess ? "success" : "neutral"}>{g.portalAccess ? "Portal" : "No portal"}</Badge>
                </li>
              ))}
            </ul>
          </Section>
          <Section title="Siblings" description="Sibling concession is by date of birth (eldest pays full)">
            {siblings.length === 0 ? (
              <p className="flex items-center gap-2 text-sm text-muted">
                <Users className="size-4" /> No siblings enrolled.
              </p>
            ) : (
              <ul className="space-y-2">
                {siblings.map((k) => (
                  <li key={k.id}>
                    <Link href={`${base}/${k.id}`} className="flex items-center gap-3 rounded-xl p-2 transition hover:bg-surface-2">
                      <Avatar name={k.name} src={k.photo} size={36} />
                      <span className="flex-1 text-[13.5px] font-medium">{k.name}</span>
                      <Badge>{labelSection(k.sectionId)}</Badge>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Section>
        </div>
      )}

      {tab === "history" && (
        <Section title="Record history" description="From the audit log — who changed what, and why">
          <Timeline
            items={[
              { title: `Admitted to ${labelSection(s.sectionId).replace(/-\w$/, "")}`, meta: `${formatDate(s.admissionDate)} · Kashif Mehmood (Registrar)`, tone: "success" },
              { title: "Promoted with roll number kept", meta: "1 Apr 2026 · batch promotion", tone: "brand" },
              { title: "Phone number updated", meta: "14 Sep 2026 · parent change request approved", body: "Reason: new SIM after the old number was lost", tone: "neutral" },
              { title: "Attendance corrected A → P", meta: "27 Nov 2026 · class teacher", body: "Arrived late with father", tone: "warning" },
            ]}
          />
        </Section>
      )}

      <Dialog
        open={!!edit}
        onClose={() => setEdit(null)}
        title="Edit student"
        description="Changes are versioned. Section and status changes need a reason."
        size="lg"
        footer={
          <>
            <Button variant="ghost" onClick={() => setEdit(null)}>
              Cancel
            </Button>
            <Button onClick={save} disabled={!edit?.name.trim() || reason.trim().length < 4}>
              Save changes
            </Button>
          </>
        }
      >
        {edit && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Full name" required>
              <Input value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} />
            </Field>
            <Field label="Name in Urdu">
              <Input dir="rtl" className="font-urdu" value={edit.nameUrdu ?? ""} onChange={(e) => setEdit({ ...edit, nameUrdu: e.target.value })} />
            </Field>
            <Field label="Parent phone" hint="03XX-XXXXXXX">
              <Input value={edit.phone} onChange={(e) => setEdit({ ...edit, phone: e.target.value })} />
            </Field>
            <Field label="Blood group">
              <Select value={edit.bloodGroup} onChange={(e) => setEdit({ ...edit, bloodGroup: e.target.value })}>
                {["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map((b) => (
                  <option key={b}>{b}</option>
                ))}
              </Select>
            </Field>
            <Field label="Allergies" className="sm:col-span-2">
              <Input value={edit.allergies ?? ""} onChange={(e) => setEdit({ ...edit, allergies: e.target.value || undefined })} placeholder="e.g. Peanuts" />
            </Field>
            <Field label="Address" className="sm:col-span-2">
              <Input value={edit.address} onChange={(e) => setEdit({ ...edit, address: e.target.value })} />
            </Field>
            <Field label="Reason for change" required className="sm:col-span-2" hint="Saved to the audit log">
              <Input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Parent request at front desk" />
            </Field>
          </div>
        )}
      </Dialog>
    </>
  );
}

export function PrintButton() {
  return (
    <Button variant="secondary" size="sm" onClick={() => window.print()}>
      <Printer className="size-4" /> Print
    </Button>
  );
}

