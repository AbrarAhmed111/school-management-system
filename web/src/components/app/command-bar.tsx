"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, CornerDownLeft, Search, Sparkles, User } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/store/store";
import { setCommand } from "@/store/slices/uiSlice";
import { api, labelSection } from "@/lib/data";
import type { Student } from "@/lib/data/types";
import { adminNavFor, PARENT_NAV, STUDENT_NAV, TEACHER_NAV, type NavItem } from "@/lib/nav";
import { portalForRole } from "@/lib/auth/demo-users";
import { Avatar, Kbd } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

/**
 * Command bar (Ctrl/⌘+K). Works as plain navigation without AI (M29.2):
 * jump to pages, find a student by roll/name/father/phone, run common actions,
 * and parse simple intents like "defaulters grade 5" or "challans 7-B".
 */
export function CommandBar() {
  const open = useAppSelector((s) => s.ui.commandOpen);
  const user = useAppSelector((s) => s.auth.user);
  const enabled = useAppSelector((s) => s.config.enabled);
  const dispatch = useAppDispatch();
  const router = useRouter();
  const [q, setQ] = useState("");
  const [students, setStudents] = useState<Student[]>([]);
  const [idx, setIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        dispatch(setCommand(!open));
      }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [open, dispatch]);

  useEffect(() => {
    if (open) {
      setQ("");
      setIdx(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const portal = user ? portalForRole(user.activeRole) : "admin";
  const canSeeStudents = portal === "admin" || portal === "teacher";

  useEffect(() => {
    if (!canSeeStudents) return;
    let cancelled = false;
    const t = setTimeout(async () => {
      const r = q.trim().length >= 2 ? await api.students.search(q, 6) : [];
      if (!cancelled) setStudents(r);
    }, 90);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [q, canSeeStudents]);

  const pages: NavItem[] = useMemo(() => {
    if (!user) return [];
    if (portal === "admin") return adminNavFor(user.activeRole, enabled).flatMap((g) => g.items);
    return portal === "teacher" ? TEACHER_NAV : portal === "parent" ? PARENT_NAV : portal === "student" ? STUDENT_NAV : [];
  }, [user, portal, enabled]);

  const intents = useMemo(() => {
    const s = q.toLowerCase();
    const out: { label: string; href: string; hint: string }[] = [];
    if (portal !== "admin") return out;
    const grade = s.match(/(?:grade|class)\s*(\d{1,2})/)?.[1];
    const section = s.match(/\b(\d{1,2})\s*-?\s*([a-d])\b/);
    if (s.includes("defaulter")) out.push({ label: `Defaulters${grade ? ` · Grade ${grade}` : ""}`, href: `/admin/fees/defaulters${grade ? `?class=g${grade}` : ""}`, hint: "Finance" });
    if (s.includes("challan") || s.includes("print")) out.push({ label: `Generate challans${section ? ` · ${section[1]}-${section[2].toUpperCase()}` : ""}`, href: "/admin/fees/challans", hint: "Finance" });
    if (s.includes("attendance") || s.includes("absent")) out.push({ label: "Today's attendance by section", href: "/admin/attendance", hint: "Academics" });
    if (s.includes("admi") || s.includes("new student")) out.push({ label: "New admission", href: "/admin/admissions/new", hint: "Students" });
    if (s.includes("result") || s.includes("report card")) out.push({ label: "Results & report cards", href: "/admin/exams/results", hint: "Academics" });
    if (s.includes("pay") || s.includes("counter") || s.includes("collect")) out.push({ label: "Open cash counter", href: "/admin/fees/counter", hint: "Finance" });
    return out;
  }, [q, portal]);

  const filteredPages = pages.filter((p) => !q || p.label.toLowerCase().includes(q.toLowerCase())).slice(0, 7);
  const studentBase = portal === "teacher" ? "/teacher/students" : "/admin/students";
  const items = [
    ...intents.map((i) => ({ kind: "intent" as const, key: i.href + i.label, label: i.label, hint: i.hint, href: i.href })),
    ...students.map((s) => ({ kind: "student" as const, key: s.id, label: s.name, hint: `Roll ${s.rollNo} · ${labelSection(s.sectionId)} · s/o ${s.fatherName}`, href: `${studentBase}/${s.id}`, student: s })),
    ...filteredPages.map((p) => ({ kind: "page" as const, key: p.href, label: p.label, hint: "Go to page", href: p.href, icon: p.icon })),
  ];

  const go = (href: string) => {
    dispatch(setCommand(false));
    router.push(href);
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setIdx((i) => Math.min(items.length - 1, i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setIdx((i) => Math.max(0, i - 1));
    } else if (e.key === "Enter" && items[idx]) {
      go(items[idx].href);
    } else if (e.key === "Escape") dispatch(setCommand(false));
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[100] flex items-start justify-center px-4 pt-[12vh]">
          <motion.div className="absolute inset-0 bg-ink-900/40 backdrop-blur-[2px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => dispatch(setCommand(false))} />
          <motion.div initial={{ opacity: 0, y: -10, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -10, scale: 0.98 }} transition={{ duration: 0.16 }} className="relative w-full max-w-xl overflow-hidden rounded-2xl border border-line bg-surface shadow-pop">
            <div className="flex items-center gap-3 border-b border-line px-4">
              <Search className="size-4 text-subtle" />
              <input ref={inputRef} value={q} onChange={(e) => (setQ(e.target.value), setIdx(0))} onKeyDown={onKey} placeholder={canSeeStudents ? "Search students, pages… try “defaulters grade 5”" : "Jump to…"} className="h-14 flex-1 bg-transparent text-[15px] outline-none placeholder:text-subtle" />
              <Kbd>Esc</Kbd>
            </div>
            <div className="max-h-[52vh] overflow-y-auto p-2 scrollbar-thin">
              {items.length === 0 && <p className="px-3 py-8 text-center text-sm text-muted">No matches. Try a roll number, a name, or a page.</p>}
              {items.map((it, i) => (
                <button key={it.key} onMouseEnter={() => setIdx(i)} onClick={() => go(it.href)} className={cn("flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors", idx === i ? "bg-surface-2" : "")}>
                  {it.kind === "student" ? <Avatar name={it.label} src={it.student.photo} size={30} /> : it.kind === "intent" ? <span className="grid size-[30px] place-items-center rounded-lg bg-marigold-100 text-marigold-700"><Sparkles className="size-4" /></span> : <span className="grid size-[30px] place-items-center rounded-lg bg-surface-2 text-muted">{it.icon ? <it.icon className="size-4" /> : <User className="size-4" />}</span>}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13.5px] font-medium">{it.label}</span>
                    <span className="block truncate text-xs text-muted">{it.hint}</span>
                  </span>
                  {idx === i ? <CornerDownLeft className="size-4 text-subtle" /> : <ArrowRight className="size-3.5 text-transparent" />}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-4 border-t border-line bg-surface-2/60 px-4 py-2 text-[11px] text-muted">
              <span className="flex items-center gap-1"><Kbd>↑</Kbd><Kbd>↓</Kbd> navigate</span>
              <span className="flex items-center gap-1"><Kbd>↵</Kbd> open</span>
              <span className="ml-auto">Works without AI · results respect your role</span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
