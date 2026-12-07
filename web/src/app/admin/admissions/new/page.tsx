"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import { AlertTriangle, ArrowLeft, Check, CheckCircle2, Printer, Users } from "lucide-react";
import toast from "react-hot-toast";
import { motion } from "framer-motion";
import { api, labelSection, TODAY } from "@/lib/data";
import { CLASSES, SCHOOL } from "@/lib/data/seed";
import type { AdmissionCategory, Student } from "@/lib/data/types";
import { useData, useInvalidate } from "@/lib/hooks";
import { PageHeader, Section } from "@/components/ui/blocks";
import { Avatar, Button, Field, Input, Select, Switch } from "@/components/ui/primitives";
import { cn, formatPKR, normalizePhone, errorMessage } from "@/lib/utils";

type Form = {
  name: string;
  nameUrdu: string;
  gender: "M" | "F";
  dob: string;
  bForm: string;
  classId: string;
  sectionId: string;
  fatherName: string;
  fatherCnic: string;
  motherName: string;
  phone: string;
  address: string;
  bloodGroup: string;
  allergies: string;
  category: AdmissionCategory;
  transport: boolean;
  uniform: boolean;
  books: boolean;
  securityRefundable: boolean;
};

const EMPTY: Form = { name: "", nameUrdu: "", gender: "M", dob: "", bForm: "", classId: "g1", sectionId: "", fatherName: "", fatherCnic: "", motherName: "", phone: "", address: "", bloodGroup: "B+", allergies: "", category: "regular", transport: false, uniform: true, books: true, securityRefundable: true };

function NewAdmission() {
  const router = useRouter();
  const params = useSearchParams();
  const invalidate = useInvalidate();
  const [f, setF] = useState<Form>(EMPTY);
  const [touched, setTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState<Student | null>(null);
  const strength = useData(["strength"], api.dashboard.strength);
  const inquiries = useData(["inquiries"], api.inquiries.list, { enabled: !!params.get("inquiry") });

  // Pre-fill from an inquiry when converting from the pipeline.
  useEffect(() => {
    const inq = inquiries.data?.find((i) => i.id === params.get("inquiry"));
    if (inq) setF((x) => ({ ...x, name: inq.childName, fatherName: inq.parentName, phone: inq.phone, classId: inq.classApplied }));
  }, [inquiries.data, params]);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((x) => ({ ...x, [k]: v }));
  const sections = useMemo(() => strength.data?.find((c) => c.classId === f.classId)?.sections ?? [], [strength.data, f.classId]);
  useEffect(() => {
    if (sections.length && !sections.some((s) => s.id === f.sectionId)) {
      const best = [...sections].sort((a, b) => a.count - b.count)[0];
      setF((x) => ({ ...x, sectionId: best.id }));
    }
  }, [sections, f.sectionId]);

  const dup = useData(["dup", f.bForm, f.fatherCnic, f.phone], () => api.students.duplicates({ bForm: f.bForm, fatherCnic: f.fatherCnic, phone: f.phone }), { enabled: f.bForm.replace(/\D/g, "").length === 13 || f.fatherCnic.replace(/\D/g, "").length === 13 || !!normalizePhone(f.phone) });

  const day = Number(TODAY.slice(8));
  const lines = useMemo(() => api.fees.admissionChallanPreview(f.classId, day, { transport: f.transport, uniform: f.uniform, books: f.books, category: f.category, securityRefundable: f.securityRefundable }), [f.classId, f.transport, f.uniform, f.books, f.category, f.securityRefundable, day]);
  const siblingCount = dup.data?.siblings.length ?? 0;
  const siblingPct = siblingCount >= 2 ? 15 : siblingCount === 1 ? 10 : 0;
  const catPct = f.category === "orphan" ? 100 : f.category === "staff_child" ? 50 : f.category === "kinship" ? 25 : 0;
  const tuitionConcession = Math.max(siblingPct, catPct);
  const tuitionLine = lines.find((l) => l.head === "TUITION")!;
  const concessionAmt = Math.round((tuitionLine.gross * tuitionConcession) / 100);
  const total = lines.reduce((a, l) => a + l.gross, 0) - concessionAmt;

  const errors: Partial<Record<keyof Form, string>> = {};
  if (!f.name.trim()) errors.name = "Required";
  if (!f.dob) errors.dob = "Required";
  else {
    const age = (new Date(TODAY).getTime() - new Date(f.dob).getTime()) / (365.25 * 864e5);
    if (Number.isNaN(age)) errors.dob = "Enter a valid date";
    else if (age < 0) errors.dob = "Date of birth can't be in the future";
    else if (age < 2.5) errors.dob = "Child must be at least 2½ years old";
    else if (age > 21) errors.dob = "Check the year — the child would be over 21";
  }
  if (f.name.trim().length > 80) errors.name = "Keep the name under 80 characters";
  if (f.bForm && f.bForm.replace(/\D/g, "").length !== 13) errors.bForm = "B-Form has 13 digits";
  if (!f.fatherName.trim()) errors.fatherName = "Required";
  if (f.fatherCnic.replace(/\D/g, "").length !== 13) errors.fatherCnic = "CNIC has 13 digits";
  if (!normalizePhone(f.phone)) errors.phone = "Use a Pakistani mobile, e.g. 0300 1234567";
  if (!f.address.trim()) errors.address = "Required";
  if (dup.data?.byBForm.length) errors.bForm = `Already enrolled as roll ${dup.data.byBForm[0].rollNo}`;
  const ok = Object.keys(errors).length === 0;
  const e = (k: keyof Form) => (touched ? errors[k] : undefined);

  const submit = async () => {
    setTouched(true);
    if (!ok) return toast.error("Please fix the highlighted fields");
    if (saving) return;
    setSaving(true);
    try {
      const s = await api.students.admit({
        name: f.name.trim(),
        nameUrdu: f.nameUrdu || undefined,
        gender: f.gender,
        dob: f.dob,
        bForm: f.bForm.replace(/\D/g, "") || null,
        category: f.category,
        classId: f.classId,
        sectionId: f.sectionId,
        admissionDate: TODAY,
        fatherName: f.fatherName.trim(),
        fatherCnic: f.fatherCnic.replace(/\D/g, ""),
        motherName: f.motherName.trim(),
        phone: normalizePhone(f.phone)!,
        address: f.address.trim(),
        bloodGroup: f.bloodGroup,
        allergies: f.allergies || undefined,
        transportRoute: f.transport ? "Route 3 · Gulberg" : null,
        familyId: dup.data?.siblings[0]?.familyId,
      });
      const inq = inquiries.data?.find((i) => i.id === params.get("inquiry"));
      if (inq) await api.inquiries.upsert({ ...inq, status: "admitted" });
      invalidate("students", "strength", "inquiries");
      setDone(s);
      toast.success(`Admitted · roll ${s.rollNo}`);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (done)
    return (
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mx-auto max-w-2xl">
        <div className="card overflow-hidden text-center">
          <div className="bg-gradient-to-br from-success/15 to-transparent px-8 pb-6 pt-10">
            <CheckCircle2 className="mx-auto size-14 text-success" />
            <h1 className="mt-4 font-display text-3xl font-semibold">{done.name} is admitted</h1>
            <p className="mt-2 text-muted">
              {labelSection(done.sectionId)} · roll number <span className="font-mono text-lg font-bold text-foreground">{done.rollNo}</span>
            </p>
          </div>
          <div className="border-t border-line p-6 text-left">
            <p className="mb-3 text-sm font-semibold">Admission challan · due within 7 days</p>
            <ChallanLines lines={lines} concession={concessionAmt} concessionPct={tuitionConcession} total={total} />
            <p className="mt-4 rounded-xl bg-surface-2 p-3 text-xs text-muted">A welcome message with the roll number and orientation time has been queued to {done.phone} on WhatsApp.</p>
          </div>
          <div className="flex flex-wrap justify-center gap-2 border-t border-line p-5">
            <Button variant="secondary" onClick={() => window.print()}>
              <Printer className="size-4" /> Print challan
            </Button>
            <Button variant="secondary" onClick={() => (setDone(null), setF(EMPTY), setTouched(false))}>
              Admit another
            </Button>
            <Button onClick={() => router.push(`/admin/students/${done.id}`)}>Open profile</Button>
          </div>
        </div>
      </motion.div>
    );

  return (
    <>
      <Link href="/admin/admissions" className="mb-4 inline-flex items-center gap-1.5 text-[13px] font-medium text-muted hover:text-foreground">
        <ArrowLeft className="size-4" /> Admissions
      </Link>
      <PageHeader title="New admission" description="One screen: details, sibling check, section and the first challan. Takes about three minutes at the desk." />
      <div className="grid gap-6 xl:grid-cols-[1fr_400px]">
        <div className="space-y-6">
          <Section title="Child">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Full name (as on B-Form)" required error={e("name")}>
                <Input value={f.name} onChange={(x) => set("name", x.target.value)} placeholder="Muhammad Ali Raza" />
              </Field>
              <Field label="Name in Urdu" hint="Printed on certificates">
                <Input dir="rtl" className="font-urdu" value={f.nameUrdu} onChange={(x) => set("nameUrdu", x.target.value)} placeholder="محمد علی رضا" />
              </Field>
              <Field label="Gender">
                <div className="grid grid-cols-2 gap-2">
                  {(["M", "F"] as const).map((g) => (
                    <button key={g} type="button" onClick={() => set("gender", g)} className={cn("h-10 rounded-xl border text-sm font-semibold transition", f.gender === g ? "border-brand bg-brand-soft text-brand" : "border-line hover:bg-surface-2")}>
                      {g === "M" ? "Boy" : "Girl"}
                    </button>
                  ))}
                </div>
              </Field>
              <Field label="Date of birth" required error={e("dob")}>
                <Input type="date" max={TODAY} value={f.dob} onChange={(x) => set("dob", x.target.value)} />
              </Field>
              <Field label="B-Form number" error={e("bForm") ?? (dup.data?.byBForm.length ? errors.bForm : undefined)} hint="13 digits · checked for duplicates">
                <Input value={f.bForm} onChange={(x) => set("bForm", x.target.value)} placeholder="35202-1234567-1" className="font-mono" />
              </Field>
              <Field label="Blood group">
                <Select value={f.bloodGroup} onChange={(x) => set("bloodGroup", x.target.value)}>
                  {["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map((b) => (
                    <option key={b}>{b}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Allergies or medical notes" className="sm:col-span-2">
                <Input value={f.allergies} onChange={(x) => set("allergies", x.target.value)} placeholder="None" />
              </Field>
            </div>
          </Section>

          <Section title="Parents & contact">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Father's name" required error={e("fatherName")}>
                <Input value={f.fatherName} onChange={(x) => set("fatherName", x.target.value)} />
              </Field>
              <Field label="Father's CNIC" required error={e("fatherCnic")} hint="Used to find siblings">
                <Input value={f.fatherCnic} onChange={(x) => set("fatherCnic", x.target.value)} placeholder="35202-1234567-9" className="font-mono" />
              </Field>
              <Field label="Mother's name">
                <Input value={f.motherName} onChange={(x) => set("motherName", x.target.value)} />
              </Field>
              <Field label="WhatsApp / mobile" required error={e("phone")}>
                <Input value={f.phone} onChange={(x) => set("phone", x.target.value)} placeholder="0300 1234567" />
              </Field>
              <Field label="Home address" required error={e("address")} className="sm:col-span-2">
                <Input value={f.address} onChange={(x) => set("address", x.target.value)} placeholder="House 14, Street 3, Gulberg III, Lahore" />
              </Field>
            </div>
            {siblingCount > 0 && (
              <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className="mt-5 rounded-xl border border-marigold/40 bg-marigold-50 p-4 dark:bg-marigold/10">
                <p className="flex items-center gap-2 text-[13.5px] font-semibold text-marigold-700">
                  <Users className="size-4" /> Siblings found — this child will join the same family
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {dup.data!.siblings.map((s) => (
                    <span key={s.id} className="flex items-center gap-2 rounded-full bg-surface py-1 pl-1 pr-3 text-xs font-medium">
                      <Avatar name={s.name} src={s.photo} size={22} /> {s.name} · {labelSection(s.sectionId)}
                    </span>
                  ))}
                </div>
                <p className="mt-2 text-xs text-marigold-700">Sibling concession {siblingPct}% on tuition applied below.</p>
              </motion.div>
            )}
            {dup.data?.byBForm.length ? (
              <p className="mt-4 flex items-center gap-2 rounded-xl bg-danger/10 p-3 text-[13px] text-danger">
                <AlertTriangle className="size-4" /> This B-Form already belongs to {dup.data.byBForm[0].name} (roll {dup.data.byBForm[0].rollNo}). Check before continuing.
              </p>
            ) : null}
          </Section>

          <Section title="Class & placement">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Class">
                <Select value={f.classId} onChange={(x) => set("classId", x.target.value)}>
                  {CLASSES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Category">
                <Select value={f.category} onChange={(x) => set("category", x.target.value as AdmissionCategory)}>
                  <option value="regular">Regular</option>
                  <option value="orphan">Orphan (100% tuition)</option>
                  <option value="staff_child">Staff child (50%)</option>
                  <option value="kinship">Kinship (25%)</option>
                  <option value="merit">Merit (from result)</option>
                </Select>
              </Field>
            </div>
            <p className="mb-2 mt-5 text-[13px] font-medium">Section · we suggest the least full</p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {sections.map((s) => {
                const full = s.count >= s.capacity;
                return (
                  <button key={s.id} type="button" disabled={full} onClick={() => set("sectionId", s.id)} className={cn("rounded-xl border p-3 text-left transition disabled:opacity-40", f.sectionId === s.id ? "border-brand bg-brand-soft" : "border-line hover:bg-surface-2")}>
                    <p className="flex items-center justify-between text-sm font-semibold">
                      {labelSection(s.id)} {f.sectionId === s.id && <Check className="size-4 text-brand" />}
                    </p>
                    <p className="text-xs text-muted">
                      {s.count}/{s.capacity} · {s.teacher.split(" ").slice(0, 3).join(" ")}
                    </p>
                    <div className="mt-2 h-1 overflow-hidden rounded-full bg-surface-2">
                      <div className={cn("h-full rounded-full", s.count / s.capacity > 0.9 ? "bg-warning" : "bg-success")} style={{ width: `${(s.count / s.capacity) * 100}%` }} />
                    </div>
                  </button>
                );
              })}
            </div>
          </Section>
        </div>

        {/* Challan builder — sticky */}
        <div className="xl:sticky xl:top-24 xl:self-start">
          <Section title="Admission challan" description={`Admission on day ${day} of the month${day > 15 ? " — half tuition for this month" : ""}`}>
            <div className="mb-4 space-y-2.5">
              {(
                [
                  ["transport", "School transport"],
                  ["uniform", "Uniform set"],
                  ["books", "Books & stationery"],
                  ["securityRefundable", "Security is refundable"],
                ] as const
              ).map(([k, l]) => (
                <label key={k} className="flex items-center justify-between text-[13px]">
                  {l}
                  <Switch size="sm" checked={f[k]} onChange={(v) => set(k, v)} />
                </label>
              ))}
            </div>
            <ChallanLines lines={lines} concession={concessionAmt} concessionPct={tuitionConcession} total={total} />
            <Button className="mt-5 w-full" size="lg" loading={saving} onClick={submit}>
              Admit & issue roll number
            </Button>
            <p className="mt-2 text-center text-[11px] text-muted">
              Paid at {SCHOOL.bank.name} or the counter · {Object.keys(errors).length ? `${Object.keys(errors).length} field(s) to complete` : "ready"}
            </p>
          </Section>
        </div>
      </div>
    </>
  );
}

function ChallanLines({ lines, concession, concessionPct, total }: { lines: { head: string; label: string; gross: number }[]; concession: number; concessionPct: number; total: number }) {
  return (
    <div className="rounded-xl border border-dashed border-line">
      <ul className="divide-y divide-line/60 text-[13px]">
        {lines.map((l) => (
          <li key={l.head} className="flex justify-between gap-3 px-4 py-2">
            <span className="text-muted">{l.label}</span>
            <span className="tabular">{formatPKR(l.gross)}</span>
          </li>
        ))}
        {concession > 0 && (
          <li className="flex justify-between px-4 py-2 text-success">
            <span>Concession on tuition ({concessionPct}%)</span>
            <span className="tabular">−{formatPKR(concession)}</span>
          </li>
        )}
      </ul>
      <div className="flex items-center justify-between rounded-b-xl bg-surface-2 px-4 py-3">
        <span className="text-sm font-semibold">Total payable</span>
        <span className="font-display text-xl font-semibold tabular">{formatPKR(total)}</span>
      </div>
    </div>
  );
}

export default function Page() {
  return (
    <Suspense>
      <NewAdmission />
    </Suspense>
  );
}

