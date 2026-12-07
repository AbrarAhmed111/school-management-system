"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { BookCheck, CheckCircle2, Circle, IdCard, Printer, Search, Wallet, FileBadge2 } from "lucide-react";
import toast from "react-hot-toast";
import { api, labelSection, TODAY } from "@/lib/data";
import { SCHOOL } from "@/lib/data/seed";
import type { Student } from "@/lib/data/types";
import { useData, useInvalidate } from "@/lib/hooks";
import { PageHeader, Section, StatusPill } from "@/components/ui/blocks";
import { Avatar, Button, EmptyState, Field, Input, Select, Textarea } from "@/components/ui/primitives";
import { ConfirmDialog } from "@/components/ui/overlays";
import { Crest } from "@/components/site/site-chrome";
import { QrMark } from "@/components/app/qr";
import { cn, formatDate, formatPKR } from "@/lib/utils";

const REASONS = ["Family relocating to another city", "Moving abroad", "Admission in another school", "Financial reasons", "Completed Grade 10", "Other"];
const CERTS = [
  { key: "slc", label: "School Leaving Certificate" },
  { key: "character", label: "Character certificate" },
  { key: "bonafide", label: "Bonafide (still enrolled)" },
] as const;

function Withdrawals() {
  const params = useSearchParams();
  const invalidate = useInvalidate();
  const [q, setQ] = useState("");
  const [student, setStudent] = useState<Student | null>(null);
  const [results, setResults] = useState<Student[]>([]);
  const [reason, setReason] = useState(REASONS[0]);
  const [lastDay, setLastDay] = useState(TODAY);
  const [destination, setDestination] = useState("");
  const [notes, setNotes] = useState("");
  const [cert, setCert] = useState<(typeof CERTS)[number]["key"]>("slc");
  const [confirm, setConfirm] = useState(false);
  const [checks, setChecks] = useState({ library: false, idcard: false, books: false });
  const profile = useData(["student-profile", student?.id], () => api.students.profile(student!.id), { enabled: !!student });
  const withdrawn = useData(["students", "withdrawn"], () => api.students.list({ status: "withdrawn" }));

  useEffect(() => {
    const id = params.get("student");
    if (id) api.students.get(id).then((s) => s && setStudent(s));
  }, [params]);
  useEffect(() => {
    const t = setTimeout(async () => setResults(q.trim().length >= 2 ? await api.students.search(q, 6) : []), 120);
    return () => clearTimeout(t);
  }, [q]);

  const balance = profile.data?.balance ?? 0;
  const clearance = [
    { key: "fees", label: "Fee dues cleared", ok: balance === 0, hint: balance ? `${formatPKR(balance)} outstanding — collect or record a write-off` : "No dues", icon: Wallet, auto: true },
    { key: "library", label: "Library books returned", ok: checks.library, hint: "Librarian confirms", icon: BookCheck },
    { key: "idcard", label: "ID card returned", ok: checks.idcard, hint: "Card will be revoked in the system", icon: IdCard },
    { key: "books", label: "School property returned", ok: checks.books, hint: "Lab coat, sports kit, tablets", icon: FileBadge2 },
  ];
  const cleared = clearance.every((c) => c.ok);

  const submit = async () => {
    if (!student) return;
    await api.students.withdraw(student.id, { reason: reason === "Other" ? notes : reason, lastDay, destination });
    toast.success(`${student.name} withdrawn · future challans cancelled`);
    setConfirm(false);
    invalidate("students", "student-profile", "strength");
    setStudent({ ...student, status: "withdrawn" });
  };

  return (
    <>
      <PageHeader title="Withdrawals & certificates" description="Clearance checklist, withdrawal and certificates. Unpaid fees never block a leaving certificate — they are recorded as dues." actions={student && <Button variant="secondary" size="sm" onClick={() => window.print()}><Printer className="size-4" /> Print certificate</Button>} />

      <div className="grid gap-6 xl:grid-cols-[400px_1fr]">
        <div className="no-print space-y-6">
          <Section title="Find student">
            <Input value={q} onChange={(e) => setQ(e.target.value)} icon={<Search />} placeholder="Roll number or name" />
            <ul className="mt-2">
              {results.map((r) => (
                <li key={r.id}>
                  <button onClick={() => (setStudent(r), setQ(""), setResults([]))} className="flex w-full items-center gap-3 rounded-xl p-2 text-left hover:bg-surface-2">
                    <Avatar name={r.name} src={r.photo} size={32} />
                    <span className="flex-1 text-[13px] font-medium">{r.name}</span>
                    <span className="font-mono text-xs text-muted">{r.rollNo}</span>
                  </button>
                </li>
              ))}
            </ul>
            {student && (
              <div className="mt-3 flex items-center gap-3 rounded-xl border border-line p-3">
                <Avatar name={student.name} src={student.photo} size={42} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{student.name}</p>
                  <p className="text-xs text-muted">
                    Roll {student.rollNo} · {labelSection(student.sectionId)}
                  </p>
                </div>
                <StatusPill status={student.status} />
              </div>
            )}
          </Section>

          {student && student.status !== "withdrawn" && (
            <Section title="Clearance" description={cleared ? "All clear" : "Dues are recorded, not used to hold the certificate"}>
              <ul className="space-y-2">
                {clearance.map((c) => (
                  <li key={c.key}>
                    <button disabled={c.auto} onClick={() => setChecks((x) => ({ ...x, [c.key]: !x[c.key as keyof typeof x] }))} className={cn("flex w-full items-start gap-3 rounded-xl border p-3 text-left transition", c.ok ? "border-success/30 bg-success/5" : "border-line hover:bg-surface-2")}>
                      {c.ok ? <CheckCircle2 className="mt-0.5 size-5 text-success" /> : <Circle className="mt-0.5 size-5 text-subtle" />}
                      <span>
                        <span className="block text-[13.5px] font-medium">{c.label}</span>
                        <span className="text-xs text-muted">{c.hint}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
              <div className="mt-5 space-y-4">
                <Field label="Reason">
                  <Select value={reason} onChange={(e) => setReason(e.target.value)}>
                    {REASONS.map((r) => (
                      <option key={r}>{r}</option>
                    ))}
                  </Select>
                </Field>
                {reason === "Other" && <Textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Describe the reason" />}
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Last attending day">
                    <Input type="date" value={lastDay} onChange={(e) => setLastDay(e.target.value)} />
                  </Field>
                  <Field label="Joining school">
                    <Input value={destination} onChange={(e) => setDestination(e.target.value)} placeholder="Optional" />
                  </Field>
                </div>
                <Button variant="danger" className="w-full" onClick={() => setConfirm(true)}>
                  Withdraw student
                </Button>
              </div>
            </Section>
          )}
        </div>

        <div className="space-y-6">
          {student ? (
            <>
              <div className="no-print flex gap-2">
                {CERTS.map((c) => (
                  <button key={c.key} onClick={() => setCert(c.key)} className={cn("rounded-full border px-3.5 py-1.5 text-[13px] font-semibold transition", cert === c.key ? "border-brand bg-brand text-white" : "border-line bg-surface hover:bg-surface-2")}>
                    {c.label}
                  </button>
                ))}
              </div>
              {/* Certificate — prints on A4 */}
              <div className="print-area relative mx-auto aspect-[1/1.414] w-full max-w-[640px] overflow-hidden rounded-xl border border-line bg-[#FFFDF8] p-10 text-ink-900 shadow-lift">
                <div className="absolute inset-3 rounded-lg border-2 border-double border-brand/40" />
                <div className="relative flex h-full flex-col">
                  <div className="text-center">
                    <Crest className="mx-auto h-14 w-12" />
                    <p className="mt-2 font-display text-2xl">{SCHOOL.name}</p>
                    <p className="text-[11px] uppercase tracking-[0.2em] text-ink-700/60">{SCHOOL.address}</p>
                    <p className="mt-6 font-display text-[26px] italic text-brand">{CERTS.find((c) => c.key === cert)!.label}</p>
                  </div>
                  <div className="mt-8 flex-1 space-y-4 text-[14px] leading-[1.9]">
                    {cert === "bonafide" ? (
                      <p>
                        Certified that <b>{student.name}</b> {student.gender === "F" ? "daughter" : "son"} of <b>{student.fatherName}</b>, roll number <b>{student.rollNo}</b>, is a bonafide student of this school, studying in <b>{labelSection(student.sectionId)}</b> in session {SCHOOL.session}.
                      </p>
                    ) : cert === "character" ? (
                      <p>
                        This is to certify that <b>{student.name}</b> {student.gender === "F" ? "daughter" : "son"} of <b>{student.fatherName}</b> remained a student of this school from <b>{formatDate(student.admissionDate)}</b>. During this period {student.gender === "F" ? "her" : "his"} conduct and character were found to be <b>good</b>. We wish {student.gender === "F" ? "her" : "him"} every success.
                      </p>
                    ) : (
                      <>
                        <p>
                          Certified that <b>{student.name}</b> {student.gender === "F" ? "daughter" : "son"} of <b>{student.fatherName}</b>, born on <b>{formatDate(student.dob)}</b>, was admitted to this school on <b>{formatDate(student.admissionDate)}</b> under roll number <b>{student.rollNo}</b>.
                        </p>
                        <p>
                          {student.gender === "F" ? "She" : "He"} left the school on <b>{formatDate(lastDay)}</b> while studying in <b>{labelSection(student.sectionId).replace(/-\w$/, "")}</b>. Reason: {reason === "Other" ? notes || "—" : reason}.
                        </p>
                        <p>Dues: {balance ? <b>{formatPKR(balance)} outstanding (recorded)</b> : "none"}. Conduct: good.</p>
                      </>
                    )}
                  </div>
                  <div className="flex items-end justify-between">
                    <div className="text-[11px] text-ink-700/60">
                      <QrMark value={`${cert}-${student.rollNo}-${lastDay}`} size={64} />
                      <p className="mt-1">Verify: SLC-{student.rollNo}-{TODAY.replace(/-/g, "")}</p>
                    </div>
                    <div className="text-center text-[12px]">
                      <p className="font-display text-lg italic text-ink-700">S. Akhtar</p>
                      <p className="border-t border-ink-900/30 pt-1">Principal</p>
                    </div>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="card">
              <EmptyState icon={<FileBadge2 />} title="Choose a student" description="Search by roll number or name to start a withdrawal or print a certificate." />
            </div>
          )}

          <Section title="Recently withdrawn" description={`${withdrawn.data?.total ?? "…"} this session`} className="no-print">
            <ul className="divide-y divide-line">
              {(withdrawn.data?.rows ?? []).slice(0, 8).map((s) => (
                <li key={s.id}>
                  <button onClick={() => setStudent(s)} className="flex w-full items-center gap-3 py-2 text-left">
                    <Avatar name={s.name} src={s.photo} size={30} />
                    <span className="flex-1 truncate text-[13px] font-medium">{s.name}</span>
                    <span className="text-xs text-muted">{labelSection(s.sectionId)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </Section>
        </div>
      </div>

      <ConfirmDialog
        open={confirm}
        onClose={() => setConfirm(false)}
        onConfirm={submit}
        tone="danger"
        title={`Withdraw ${student?.name}?`}
        body={`Future challans are cancelled, portal access ends after 30 days, and the record is kept permanently.${balance ? ` ${formatPKR(balance)} stays as recorded dues.` : ""}`}
        confirmLabel="Withdraw"
      />
    </>
  );
}

export default function Page() {
  return (
    <Suspense>
      <Withdrawals />
    </Suspense>
  );
}
