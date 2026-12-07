"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { ArrowLeft, ArrowRight, Eye, EyeOff, Loader2, Lock, ShieldAlert, Smartphone } from "lucide-react";
import { motion } from "framer-motion";
import { useAppDispatch } from "@/store/store";
import { signIn } from "@/store/slices/authSlice";
import { DEMO_ACCOUNTS, DEMO_PASSWORD, homeForRole, ROLE_LABEL } from "@/lib/auth/demo-users";
import { Crest } from "@/components/site/site-chrome";
import { Avatar } from "@/components/ui/primitives";
import { IMG } from "@/lib/site-content";
import { cn } from "@/lib/utils";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { ThemeScope } from "@/components/site/theme-scope";

/** Only same-site paths inside the portal the account can use; blocks "//evil.com" and "/\evil.com" redirects. */
function safeNext(next: string | null, role: string): string | null {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return null;
  const portal = homeForRole(role as Parameters<typeof homeForRole>[0]).split("/")[1];
  return next.split("/")[1] === portal ? next : null;
}

function LoginInner() {
  const router = useRouter();
  const params = useSearchParams();
  const dispatch = useAppDispatch();
  const [mode, setMode] = useState<"password" | "otp">("password");
  const [id, setId] = useState("");
  const [pw, setPw] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(params.get("denied") ? "Your account doesn't have access to that area." : null);
  const [attempts, setAttempts] = useState(0);
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState("");

  const go = (acc: (typeof DEMO_ACCOUNTS)[number]) => {
    setBusy(acc.user.id);
    dispatch(signIn(acc.user));
    document.cookie = `smis_role=${acc.user.activeRole}; path=/; max-age=${60 * 60 * 12}; samesite=lax`;
    const next = params.get("next");
    setTimeout(() => router.push(safeNext(next, acc.user.activeRole) ?? homeForRole(acc.user.activeRole)), 120);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (attempts >= 5) return setError("Too many attempts. Your account is locked for 15 minutes.");
    const acc = DEMO_ACCOUNTS.find((a) => a.user.email.toLowerCase() === id.trim().toLowerCase());
    if (!acc || pw !== DEMO_PASSWORD) {
      setAttempts((a) => a + 1);
      // neutral message — never reveal whether the account exists (M01)
      return setError("Those details don't match our records.");
    }
    go(acc);
  };

  const verifyOtp = (e: React.FormEvent) => {
    e.preventDefault();
    if (otp.length !== 6) return setError("Enter the 6-digit code.");
    go(DEMO_ACCOUNTS.find((a) => a.user.activeRole === "parent")!);
  };

  return (
    <div className="grid min-h-screen grid-cols-1 bg-paper lg:grid-cols-[1.05fr_1fr]">
      <div className="relative hidden overflow-hidden lg:block">
        <Image src={IMG.studentsDesk} alt="Students in class" fill priority sizes="55vw" className="object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink-900 via-ink-900/50 to-brand-900/30" />
        <div className="absolute inset-0 flex flex-col justify-between p-12 text-white">
          <Link href="/" className="inline-flex items-center gap-2.5 self-start">
            <Crest className="h-10 w-9" />
            <span className="font-display text-xl">The Smart School</span>
          </Link>
          <div className="max-w-lg">
            <p className="font-display text-[44px] leading-[1.08]">One place for every school day.</p>
            <p className="mt-4 text-white/70">Attendance, diary, fees, results and messages — for staff, parents and students, in English and اردو.</p>
            <div className="mt-8 flex items-center gap-3 text-sm text-white/60">
              <Lock className="size-4" /> Role-based access · 2FA for finance & exam roles · every change audited
            </div>
          </div>
        </div>
      </div>

      <div className="flex min-w-0 flex-col px-5 py-10 sm:px-12">
        <Link href="/" className="mb-10 inline-flex items-center gap-1.5 text-sm text-ink-700/70 hover:text-ink-900">
          <ArrowLeft className="size-4" /> Back to website
        </Link>
        <div className="mx-auto w-full max-w-[460px] flex-1">
          <h1 className="font-display text-4xl text-ink-900">Welcome back</h1>
          <p className="mt-2 text-ink-700/70">Sign in to your portal.</p>

          <div className="mt-8 inline-flex rounded-full bg-ink-900/5 p-1 text-[13px] font-semibold">
            {(["password", "otp"] as const).map((m) => (
              <button key={m} onClick={() => (setMode(m), setError(null))} className={cn("rounded-full px-4 py-2 transition", mode === m ? "bg-white text-ink-900 shadow-sm" : "text-ink-700/60")}>
                {m === "password" ? "Email & password" : "Parent mobile OTP"}
              </button>
            ))}
          </div>

          {error && (
            <motion.p initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className="mt-5 flex items-center gap-2 rounded-xl bg-danger/10 px-4 py-3 text-sm text-danger">
              <ShieldAlert className="size-4 shrink-0" /> {error}
            </motion.p>
          )}

          {mode === "password" ? (
            <form onSubmit={submit} className="mt-6 space-y-4">
              <label className="block">
                <span className="mb-1.5 block text-[13px] font-semibold text-ink-800">Email or mobile</span>
                <input value={id} onChange={(e) => setId(e.target.value)} autoComplete="username" className="h-12 w-full rounded-2xl border border-ink-900/10 bg-white px-4 outline-none focus:border-brand/40 focus:shadow-[0_0_0_4px_rgb(138_29_47/.1)]" placeholder="you@thesmartschool.edu.pk" />
              </label>
              <label className="block">
                <span className="mb-1.5 flex justify-between text-[13px] font-semibold text-ink-800">
                  Password <button type="button" className="font-medium text-brand" onClick={() => setError("A reset code has been sent to your registered mobile.")}>Forgot?</button>
                </span>
                <span className="relative block">
                  <input value={pw} onChange={(e) => setPw(e.target.value)} type={show ? "text" : "password"} autoComplete="current-password" className="h-12 w-full rounded-2xl border border-ink-900/10 bg-white px-4 pr-12 outline-none focus:border-brand/40 focus:shadow-[0_0_0_4px_rgb(138_29_47/.1)]" />
                  <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-700/50" aria-label="Toggle password visibility">
                    {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </span>
              </label>
              <button className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-brand font-semibold text-white transition hover:bg-brand-700">
                Sign in <ArrowRight className="size-4" />
              </button>
            </form>
          ) : (
            <form onSubmit={verifyOtp} className="mt-6 space-y-4">
              <label className="block">
                <span className="mb-1.5 block text-[13px] font-semibold text-ink-800">Registered mobile number</span>
                <div className="flex gap-2">
                  <input defaultValue="0300 8452299" className="h-12 flex-1 rounded-2xl border border-ink-900/10 bg-white px-4 outline-none focus:border-brand/40" />
                  <button type="button" onClick={() => (setOtpSent(true), setError(null))} className="rounded-2xl bg-ink-900 px-5 text-sm font-semibold text-white">
                    {otpSent ? "Resend in 60s" : "Send code"}
                  </button>
                </div>
              </label>
              {otpSent && (
                <motion.label initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="block">
                  <span className="mb-1.5 flex items-center gap-1.5 text-[13px] font-semibold text-ink-800">
                    <Smartphone className="size-4 text-brand" /> 6-digit code (demo: any 6 digits)
                  </span>
                  <input value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))} inputMode="numeric" className="h-12 w-full rounded-2xl border border-ink-900/10 bg-white px-4 text-center font-mono text-xl tracking-[0.5em] outline-none focus:border-brand/40" />
                </motion.label>
              )}
              <button disabled={!otpSent} className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-brand font-semibold text-white transition hover:bg-brand-700 disabled:opacity-50">
                Verify & sign in <ArrowRight className="size-4" />
              </button>
            </form>
          )}

          <div className="mt-10">
            <div className="flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-ink-700/50">
              <span className="h-px flex-1 bg-ink-900/10" /> Demo accounts {isSupabaseConfigured ? "" : "· mock data"} <span className="h-px flex-1 bg-ink-900/10" />
            </div>
            <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {DEMO_ACCOUNTS.map((a) => (
                <button key={a.user.id} onClick={() => go(a)} disabled={!!busy} className="group flex items-center gap-3 rounded-2xl border border-ink-900/10 bg-white p-3 text-left transition hover:-translate-y-0.5 hover:border-brand/30 hover:shadow-lift disabled:opacity-60">
                  <Avatar name={a.user.name} src={a.photo ?? a.user.photo} size={38} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13.5px] font-semibold text-ink-900">{a.title}</span>
                    <span className="block truncate text-[12px] text-ink-700/60">{a.blurb}</span>
                  </span>
                  {busy === a.user.id ? <Loader2 className="size-4 animate-spin text-brand" /> : <ArrowRight className="size-4 text-ink-700/30 transition group-hover:translate-x-0.5 group-hover:text-brand" />}
                </button>
              ))}
            </div>
            <p className="mt-4 text-center text-xs text-ink-700/50">
              Demo password for the form: <span className="font-mono">{DEMO_PASSWORD}</span> · roles: {Object.values(ROLE_LABEL).length}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <ThemeScope mode="public" />
      <LoginInner />
    </Suspense>
  );
}
