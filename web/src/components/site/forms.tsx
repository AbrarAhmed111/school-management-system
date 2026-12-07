"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, CheckCircle2, Loader2, Send } from "lucide-react";
import toast from "react-hot-toast";
import { api } from "@/lib/data";
import { CLASSES } from "@/lib/data/seed";
import { cn, normalizePhone, errorMessage } from "@/lib/utils";

const input = "h-12 w-full rounded-2xl border border-ink-900/10 bg-white px-4 text-[15px] text-ink-900 outline-none transition placeholder:text-ink-700/40 focus:border-brand/40 focus:shadow-[0_0_0_4px_rgb(138_29_47/.1)] aria-[invalid=true]:border-danger/60";

function F({ label, error, children, className }: { label: string; error?: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={cn("block", className)}>
      <span className="mb-1.5 block text-[13px] font-semibold text-ink-800">{label}</span>
      {children}
      {error && <span className="mt-1 block text-xs text-danger">{error}</span>}
    </label>
  );
}

/** Online pre-registration (M03) — lands in the Registrar's inquiry register for review. */
export function PreRegistrationForm() {
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [f, setF] = useState({ childName: "", dob: "", gender: "F", classApplied: "Grade 1", previousSchool: "", parentName: "", relation: "Father", phone: "", email: "", area: "", heard: "Friends & family", sibling: "", notes: "" });
  const set = (k: keyof typeof f, v: string) => setF((p) => ({ ...p, [k]: v }));

  const validate = (s: number) => {
    const e: Record<string, string> = {};
    if (s === 0) {
      if (f.childName.trim().length < 3) e.childName = "Please enter the child's full name";
      if (!f.dob) e.dob = "Date of birth is required";
    }
    if (s === 1) {
      if (f.parentName.trim().length < 3) e.parentName = "Please enter your name";
      if (!normalizePhone(f.phone)) e.phone = "Enter a Pakistani mobile number, e.g. 0300 1234567";
      if (f.email && !/^\S+@\S+\.\S+$/.test(f.email)) e.email = "Check the email address";
    }
    setErrors(e);
    return !Object.keys(e).length;
  };

  const submit = async () => {
    if (!validate(1)) return;
    setBusy(true);
    try {
      const id = `web${Date.now().toString().slice(-6)}`;
      await api.inquiries.upsert({ id, childName: f.childName, parentName: f.parentName, phone: normalizePhone(f.phone)!, classApplied: f.classApplied, source: "website", status: "new", createdAt: new Date().toISOString(), notes: [f.previousSchool && `Prev: ${f.previousSchool}`, f.sibling && `Sibling: ${f.sibling}`, f.notes].filter(Boolean).join(" · ") || undefined });
      setDone(id.toUpperCase());
      toast.success("Pre-registration received");
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  if (done)
    return (
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="rounded-[28px] bg-white p-10 text-center shadow-lift">
        <CheckCircle2 className="mx-auto size-14 text-sage-500" />
        <h3 className="mt-5 font-display text-3xl text-ink-900">Thank you, {f.parentName.split(" ")[0]}!</h3>
        <p className="mx-auto mt-3 max-w-md text-[15px] text-ink-700/75">
          We&apos;ve received {f.childName}&apos;s pre-registration for {f.classApplied}. Our admissions team will call you on {f.phone} within one working day to book a campus visit and placement test.
        </p>
        <p className="mt-6 inline-block rounded-full bg-brand-50 px-4 py-2 font-mono text-sm font-semibold text-brand">Reference {done}</p>
      </motion.div>
    );

  const steps = ["Your child", "Parent / guardian", "Review"];
  return (
    <div className="rounded-[28px] bg-white p-6 shadow-lift sm:p-10">
      <ol className="mb-8 flex items-center gap-3">
        {steps.map((s, i) => (
          <li key={s} className="flex flex-1 items-center gap-3">
            <span className={cn("grid size-8 shrink-0 place-items-center rounded-full text-[13px] font-bold transition-colors", i < step ? "bg-sage-500 text-white" : i === step ? "bg-brand text-white" : "bg-ink-900/5 text-ink-700/50")}>{i < step ? <Check className="size-4" /> : i + 1}</span>
            <span className={cn("hidden text-[13px] font-semibold sm:block", i === step ? "text-ink-900" : "text-ink-700/50")}>{s}</span>
            {i < steps.length - 1 && <span className="h-px flex-1 bg-ink-900/10" />}
          </li>
        ))}
      </ol>
      <AnimatePresence mode="wait">
        <motion.div key={step} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} transition={{ duration: 0.22 }}>
          {step === 0 && (
            <div className="grid gap-5 sm:grid-cols-2">
              <F label="Child's full name" error={errors.childName} className="sm:col-span-2">
                <input className={input} aria-invalid={!!errors.childName} value={f.childName} onChange={(e) => set("childName", e.target.value)} placeholder="e.g. Zainab Ahmed" />
              </F>
              <F label="Date of birth" error={errors.dob}>
                <input type="date" className={input} aria-invalid={!!errors.dob} value={f.dob} onChange={(e) => set("dob", e.target.value)} />
              </F>
              <F label="Gender">
                <div className="flex h-12 gap-2">
                  {[
                    ["F", "Girl"],
                    ["M", "Boy"],
                  ].map(([v, l]) => (
                    <button type="button" key={v} onClick={() => set("gender", v)} className={cn("flex-1 rounded-2xl border text-[15px] font-semibold transition", f.gender === v ? "border-brand bg-brand-50 text-brand" : "border-ink-900/10 text-ink-700")}>
                      {l}
                    </button>
                  ))}
                </div>
              </F>
              <F label="Class applying for">
                <select className={input} value={f.classApplied} onChange={(e) => set("classApplied", e.target.value)}>
                  {CLASSES.filter((c) => c.id !== "g10").map((c) => (
                    <option key={c.id}>{c.name}</option>
                  ))}
                </select>
              </F>
              <F label="Current / previous school (optional)">
                <input className={input} value={f.previousSchool} onChange={(e) => set("previousSchool", e.target.value)} placeholder="School name" />
              </F>
            </div>
          )}
          {step === 1 && (
            <div className="grid gap-5 sm:grid-cols-2">
              <F label="Your name" error={errors.parentName}>
                <input className={input} aria-invalid={!!errors.parentName} value={f.parentName} onChange={(e) => set("parentName", e.target.value)} />
              </F>
              <F label="Relation">
                <select className={input} value={f.relation} onChange={(e) => set("relation", e.target.value)}>
                  {["Father", "Mother", "Legal guardian", "Grandparent", "Other"].map((r) => (
                    <option key={r}>{r}</option>
                  ))}
                </select>
              </F>
              <F label="Mobile (WhatsApp preferred)" error={errors.phone}>
                <input className={input} inputMode="tel" aria-invalid={!!errors.phone} value={f.phone} onChange={(e) => set("phone", e.target.value)} placeholder="0300 1234567" />
              </F>
              <F label="Email (optional)" error={errors.email}>
                <input className={input} type="email" aria-invalid={!!errors.email} value={f.email} onChange={(e) => set("email", e.target.value)} />
              </F>
              <F label="Area of residence">
                <input className={input} value={f.area} onChange={(e) => set("area", e.target.value)} placeholder="e.g. Model Town" />
              </F>
              <F label="Sibling already studying here? (name & class)">
                <input className={input} value={f.sibling} onChange={(e) => set("sibling", e.target.value)} placeholder="Optional — for sibling concession" />
              </F>
              <F label="Anything we should know?" className="sm:col-span-2">
                <textarea className={cn(input, "h-24 py-3")} value={f.notes} onChange={(e) => set("notes", e.target.value)} placeholder="Transport, medical needs, preferred visit time…" />
              </F>
            </div>
          )}
          {step === 2 && (
            <dl className="grid gap-4 rounded-2xl bg-paper p-6 text-[14.5px] sm:grid-cols-2">
              {[
                ["Child", f.childName],
                ["Date of birth", f.dob],
                ["Class", f.classApplied],
                ["Gender", f.gender === "F" ? "Girl" : "Boy"],
                ["Parent", `${f.parentName} (${f.relation})`],
                ["Mobile", f.phone],
                ["Email", f.email || "—"],
                ["Area", f.area || "—"],
              ].map(([k, v]) => (
                <div key={k}>
                  <dt className="text-xs text-ink-700/60">{k}</dt>
                  <dd className="font-semibold text-ink-900">{v}</dd>
                </div>
              ))}
              <p className="text-[12.5px] text-ink-700/60 sm:col-span-2">By submitting you agree to our privacy notice. We use these details only to process this admission.</p>
            </dl>
          )}
        </motion.div>
      </AnimatePresence>
      <div className="mt-8 flex items-center justify-between">
        <button type="button" onClick={() => setStep((s) => Math.max(0, s - 1))} className={cn("rounded-full px-5 py-3 text-[14px] font-semibold text-ink-700 transition hover:bg-ink-900/5", step === 0 && "invisible")}>
          Back
        </button>
        {step < 2 ? (
          <button type="button" onClick={() => validate(step) && setStep((s) => s + 1)} className="rounded-full bg-ink-900 px-7 py-3 text-[14px] font-semibold text-white transition hover:bg-ink-700">
            Continue
          </button>
        ) : (
          <button type="button" onClick={submit} disabled={busy} className="inline-flex items-center gap-2 rounded-full bg-brand px-7 py-3 text-[14px] font-semibold text-white transition hover:bg-brand-700 disabled:opacity-60">
            {busy ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />} Submit pre-registration
          </button>
        )}
      </div>
    </div>
  );
}

export function ContactForm() {
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [f, setF] = useState({ name: "", phone: "", topic: "Campus visit", message: "" });
  const [err, setErr] = useState<string | null>(null);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!f.name.trim() || !normalizePhone(f.phone)) return setErr("Please add your name and a valid mobile number.");
    setErr(null);
    setBusy(true);
    try {
      await api.inquiries.upsert({ id: `ct${Date.now()}`, childName: "—", parentName: f.name, phone: normalizePhone(f.phone)!, classApplied: "—", source: "website", status: "new", createdAt: new Date().toISOString(), notes: `${f.topic}: ${f.message}` });
      setSent(true);
      toast.success("Message sent — we'll call you back");
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  if (sent)
    return (
      <div className="rounded-[28px] bg-white p-10 text-center shadow-lift">
        <CheckCircle2 className="mx-auto size-12 text-sage-500" />
        <p className="mt-4 font-display text-2xl text-ink-900">Message received</p>
        <p className="mt-2 text-ink-700/70">Our front office will call you back during office hours.</p>
      </div>
    );
  return (
    <form onSubmit={submit} className="space-y-5 rounded-[28px] bg-white p-8 shadow-lift">
      <div className="grid gap-5 sm:grid-cols-2">
        <F label="Name">
          <input className={input} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        </F>
        <F label="Mobile">
          <input className={input} value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} placeholder="0300 1234567" />
        </F>
      </div>
      <F label="Topic">
        <div className="flex flex-wrap gap-2">
          {["Campus visit", "Admissions", "Fees", "Transport", "Careers", "Other"].map((t) => (
            <button type="button" key={t} onClick={() => setF({ ...f, topic: t })} className={cn("rounded-full border px-4 py-2 text-[13px] font-semibold transition", f.topic === t ? "border-brand bg-brand text-white" : "border-ink-900/10 text-ink-700 hover:border-ink-900/30")}>
              {t}
            </button>
          ))}
        </div>
      </F>
      <F label="Message">
        <textarea className={cn(input, "h-32 py-3")} value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} />
      </F>
      {err && <p className="text-sm text-danger">{err}</p>}
      <button disabled={busy} className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-brand py-4 font-semibold text-white transition hover:bg-brand-700 disabled:opacity-60">
        {busy ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />} Send message
      </button>
    </form>
  );
}
