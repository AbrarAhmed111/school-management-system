"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, Cloud, Lock, Send, ShieldCheck, Undo2 } from "lucide-react";
import toast from "react-hot-toast";
import { api, labelSection } from "@/lib/data";
import { allStudents } from "@/lib/data/store";
import { useData, useInvalidate, useMe } from "@/lib/hooks";
import { MARK_FLOW, letterGrade, markAnomalies, validateMark, type MarkState } from "@/lib/domain/grading";
import { subjectName } from "@/lib/labels";
import { Avatar, Badge, Button, Skeleton } from "@/components/ui/primitives";
import { ConfirmDialog } from "@/components/ui/overlays";
import { cn, relativeTime } from "@/lib/utils";

const STATE_LABEL: Record<MarkState, string> = { open: "Open for entry", submitted: "Submitted", verified: "Verified", locked: "Locked", published: "Published" };
const NEXT_ACTION: Partial<Record<MarkState, { to: MarkState; label: string; who: string[] }>> = {
  open: { to: "submitted", label: "Submit for verification", who: ["teacher", "exam_controller", "principal", "vice_principal", "super_admin"] },
  submitted: { to: "verified", label: "Verify", who: ["exam_controller", "vice_principal", "principal", "super_admin"] },
  verified: { to: "locked", label: "Lock", who: ["exam_controller", "principal", "super_admin"] },
};

/**
 * Award sheet: keyboard-first entry (Enter/↓ next, ↑ previous), autosave, blank ≠ zero,
 * anomaly hints, and the open → submitted → verified → locked → published flow.
 */
export function MarksSheet({ examId, sectionId, subject }: { examId: string; sectionId: string; subject: string }) {
  const me = useMe();
  const invalidate = useInvalidate();
  const sheet = useData(["sheet", examId, sectionId, subject], () => api.academics.sheet(examId, sectionId, subject));
  const [raw, setRaw] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<MarkState | null>(null);
  const inputs = useRef<(HTMLInputElement | null)[]>([]);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const students = useMemo(() => allStudents().filter((s) => s.sectionId === sectionId && s.status === "active").sort((a, b) => a.rollNo - b.rollNo), [sectionId]);
  useEffect(() => {
    if (sheet.data) {
      setRaw(Object.fromEntries(students.map((s) => [s.id, sheet.data.marks[s.id] == null ? "" : String(sheet.data.marks[s.id])])));
      setSavedAt(sheet.data.updatedAt);
    }
  }, [sheet.data, students]);

  const max = sheet.data?.maxMarks ?? 100;
  const state = sheet.data?.state ?? "open";
  const editable = state === "open";
  const values = students.map((s) => {
    const v = validateMark(raw[s.id] ?? "", max);
    return v.ok ? v.value : null;
  });
  const flags = useMemo(() => markAnomalies(values, max), [values.join(","), max]); // eslint-disable-line react-hooks/exhaustive-deps
  const blanks = values.filter((v) => v === null).length;
  const nums = values.filter((v): v is number => typeof v === "number");
  const avg = nums.length ? nums.reduce((a, b) => a + b, 0) / nums.length : 0;
  const fails = nums.filter((n) => (n / max) * 100 < 33).length;

  const change = (id: string, v: string) => {
    setRaw((r) => ({ ...r, [id]: v }));
    const res = validateMark(v, max);
    setErrors((e) => ({ ...e, [id]: res.ok ? "" : res.error }));
    if (!res.ok) return;
    clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      const r = await api.academics.saveMarks(sheet.data!.id, { [id]: res.value }, me.name);
      setSavedAt(r.savedAt);
    }, 500);
  };
  const move = (i: number, d: number) => inputs.current[Math.max(0, Math.min(students.length - 1, i + d))]?.focus();

  const transition = async (to: MarkState, reason?: string) => {
    try {
      await api.academics.transition(sheet.data!.id, to, me.name, reason);
      toast.success(`Award sheet ${STATE_LABEL[to].toLowerCase()}`);
      invalidate("sheet", "sections-overview", "tabulate");
    } catch (e) {
      toast.error((e as Error).message);
    }
    setConfirm(null);
  };

  if (sheet.isLoading || !sheet.data) return <Skeleton className="h-[520px] rounded-2xl" />;
  const next = NEXT_ACTION[state];
  const canNext = next && next.who.includes(me.activeRole);
  const canReopen = state !== "open" && state !== "published" && ["exam_controller", "principal", "super_admin", "vice_principal"].includes(me.activeRole);

  return (
    <div className="card overflow-hidden">
      <div className="flex flex-wrap items-center gap-3 border-b border-line p-4">
        <div>
          <p className="font-display text-lg">
            {subjectName(subject)} · {labelSection(sectionId)}
          </p>
          <p className="text-xs text-muted">
            Out of {max} · pass {Math.ceil(max * 0.33)}
          </p>
        </div>
        <div className="flex items-center gap-1">
          {MARK_FLOW.map((s, i) => (
            <span key={s} className={cn("h-1.5 w-8 rounded-full", MARK_FLOW.indexOf(state) >= i ? "bg-brand" : "bg-line")} title={STATE_LABEL[s]} />
          ))}
        </div>
        <Badge tone={state === "open" ? "warning" : state === "published" ? "success" : "info"}>{STATE_LABEL[state]}</Badge>
        <span className="ml-auto flex items-center gap-1 text-xs text-muted">
          <Cloud className="size-3.5" /> {savedAt ? `Saved ${relativeTime(savedAt)}` : "Not saved yet"}
        </span>
      </div>
      <div className="grid grid-cols-4 divide-x divide-line border-b border-line text-center text-xs">
        {[
          ["Entered", `${students.length - blanks}/${students.length}`],
          ["Average", avg.toFixed(1)],
          ["Below 33%", fails],
          ["Flags", flags.length],
        ].map(([l, v]) => (
          <div key={l} className="py-2.5">
            <p className="text-muted">{l}</p>
            <p className="font-display text-lg tabular">{v}</p>
          </div>
        ))}
      </div>
      <ul className="max-h-[56vh] divide-y divide-line overflow-y-auto">
        {students.map((s, i) => {
          const v = values[i];
          const flag = flags.filter((f) => f.index === i);
          return (
            <li key={s.id} className={cn("flex items-center gap-3 px-4 py-2", errors[s.id] && "bg-danger/5", flag.length && !errors[s.id] && "bg-warning/5")}>
              <span className="w-7 text-right text-xs tabular text-muted">{i + 1}</span>
              <Avatar name={s.name} src={s.photo} size={30} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13.5px] font-semibold">{s.name}</p>
                <p className="truncate text-[11px] text-muted">
                  {errors[s.id] ? <span className="text-danger">{errors[s.id]}</span> : flag.length ? <span className="text-warning">{flag[0].reason}</span> : `Roll ${s.rollNo}`}
                </p>
              </div>
              <span className="w-8 text-center text-xs font-semibold text-muted">{typeof v === "number" ? letterGrade((v / max) * 100) : v === "A" ? "Abs" : ""}</span>
              <input
                ref={(el) => {
                  inputs.current[i] = el;
                }}
                value={raw[s.id] ?? ""}
                disabled={!editable}
                inputMode="numeric"
                onChange={(e) => change(s.id, e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === "ArrowDown") (e.preventDefault(), move(i, 1));
                  if (e.key === "ArrowUp") (e.preventDefault(), move(i, -1));
                }}
                onFocus={(e) => e.target.select()}
                className={cn("h-9 w-20 rounded-lg border bg-surface text-center text-[15px] font-semibold tabular outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20 disabled:bg-surface-2 disabled:text-muted", errors[s.id] ? "border-danger" : v === null ? "border-dashed border-line" : "border-line")}
                aria-label={`Marks for ${s.name}`}
              />
            </li>
          );
        })}
      </ul>
      <div className="flex flex-wrap items-center gap-2 border-t border-line p-4">
        <p className="text-xs text-muted">{editable ? "Blank means not entered. Type A for absent. Enter moves down." : state === "locked" || state === "published" ? "Marks are locked. Corrections need a reopen with a reason." : "Waiting for the next approval."}</p>
        <div className="ml-auto flex gap-2">
          {canReopen && (
            <Button variant="ghost" size="sm" onClick={() => setConfirm("open")}>
              <Undo2 className="size-4" /> Reopen
            </Button>
          )}
          {state === "locked" && ["exam_controller", "principal", "super_admin"].includes(me.activeRole) && (
            <Button size="sm" variant="secondary" onClick={() => setConfirm("published")}>
              <ShieldCheck className="size-4" /> Publish
            </Button>
          )}
          {next && canNext && (
            <Button size="sm" onClick={() => setConfirm(next.to)} disabled={next.to === "submitted" && blanks > 0}>
              {next.to === "submitted" ? <Send className="size-4" /> : next.to === "locked" ? <Lock className="size-4" /> : <CheckCircle2 className="size-4" />} {next.label}
              {next.to === "submitted" && blanks > 0 && ` (${blanks} blank)`}
            </Button>
          )}
        </div>
      </div>
      <ConfirmDialog
        open={!!confirm}
        onClose={() => setConfirm(null)}
        requireReason={confirm === "open"}
        reasonLabel="Why reopen?"
        tone={confirm === "open" ? "danger" : "primary"}
        title={confirm ? `${confirm === "open" ? "Reopen" : STATE_LABEL[confirm]} this award sheet?` : ""}
        body={
          confirm === "submitted" ? (
            flags.length ? (
              <span className="flex items-start gap-2 text-warning">
                <AlertTriangle className="mt-0.5 size-4 shrink-0" /> {flags.length} entries look unusual. Check them before submitting.
              </span>
            ) : (
              "You can't edit after submitting unless the exam controller reopens it."
            )
          ) : confirm === "open" ? (
            "The sheet goes back to the teacher. The reason and every change are kept in the audit log."
          ) : confirm === "published" ? (
            "Parents and students will see these marks in the portal."
          ) : undefined
        }
        onConfirm={(reason) => transition(confirm!, reason)}
      />
    </div>
  );
}
