"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { CheckCheck, Clock, Lock, Send } from "lucide-react";
import toast from "react-hot-toast";
import { api, labelSection, TODAY } from "@/lib/data";
import { useData, useInvalidate, useMe } from "@/lib/hooks";
import type { AttendanceStatus } from "@/lib/domain/attendance";
import { Avatar, Badge, Button, Skeleton } from "@/components/ui/primitives";
import { ConfirmDialog } from "@/components/ui/overlays";
import { cn, formatDate, formatTime, errorMessage } from "@/lib/utils";

const OPTIONS: { v: AttendanceStatus; label: string; key: string; on: string }[] = [
  { v: "P", label: "Present", key: "p", on: "bg-success text-white border-success" },
  { v: "A", label: "Absent", key: "a", on: "bg-danger text-white border-danger" },
  { v: "L", label: "Late", key: "l", on: "bg-warning text-white border-warning" },
  { v: "LV", label: "Leave", key: "v", on: "bg-info text-white border-info" },
];

/**
 * Roll-call screen. Everyone starts Present — the teacher only taps exceptions (D-ATT-1).
 * Used by the class teacher (own section) and by admin (any section, via ?section=).
 */
export function AttendanceMarker({ sectionId, date, onDone }: { sectionId: string; date: string; onDone?: () => void }) {
  const me = useMe();
  const invalidate = useInvalidate();
  const roster = useData(["roster", sectionId, date], () => api.attendance.roster(sectionId, date));
  const [marks, setMarks] = useState<Record<string, AttendanceStatus>>({});
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [cursor, setCursor] = useState(0);

  useEffect(() => {
    if (roster.data) setMarks(Object.fromEntries(roster.data.rows.map((r) => [r.student.id, r.status])));
  }, [roster.data]);

  const rows = useMemo(() => roster.data?.rows ?? [], [roster.data]);
  const counts = useMemo(() => {
    const c = { P: 0, A: 0, L: 0, LV: 0 } as Record<string, number>;
    Object.values(marks).forEach((v) => (c[v] = (c[v] ?? 0) + 1));
    return c;
  }, [marks]);
  const submitted = roster.data?.submitted;
  const locked = !!submitted && date < TODAY && !["principal", "vice_principal", "super_admin"].includes(me.activeRole);

  // Keyboard: ↑/↓ move, P/A/L/V set.
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest("input,textarea,select") || locked) return;
      if (e.key === "ArrowDown") (e.preventDefault(), setCursor((c) => Math.min(rows.length - 1, c + 1)));
      if (e.key === "ArrowUp") (e.preventDefault(), setCursor((c) => Math.max(0, c - 1)));
      const opt = OPTIONS.find((o) => o.key === e.key.toLowerCase());
      if (opt && rows[cursor]) {
        setMarks((m) => ({ ...m, [rows[cursor].student.id]: opt.v }));
        setCursor((c) => Math.min(rows.length - 1, c + 1));
      }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [rows, cursor, locked]);

  const submit = async () => {
    setBusy(true);
    try {
      const r = await api.attendance.submit(sectionId, date, Object.entries(marks).map(([studentId, status]) => ({ studentId, status })), me.name);
      setConfirm(false);
      toast.success(r.edit ? "Attendance updated · change logged" : `Attendance submitted${r.alerts ? ` · ${r.alerts} absence alert${r.alerts > 1 ? "s" : ""} queued` : ""}`);
      invalidate("roster", "attendance-today", "attendance-trend", "dashboard");
      onDone?.();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  if (roster.isLoading) return <Skeleton className="h-[480px] rounded-2xl" />;
  if (roster.data && !roster.data.working)
    return <div className="card grid h-60 place-items-center text-sm text-muted">{formatDate(date)} is not a working day.</div>;
  if (roster.data && roster.data.rows.length === 0)
    return <div className="card grid h-60 place-items-center px-6 text-center text-sm text-muted">No enrolled students in this section on {formatDate(date)}. Nothing to mark.</div>;

  return (
    <div className="card overflow-hidden">
      <div className="flex flex-wrap items-center gap-3 border-b border-line p-4">
        <div>
          <p className="font-display text-lg">{labelSection(sectionId)}</p>
          <p className="text-xs text-muted">
            {formatDate(date)} · {rows.length} students
          </p>
        </div>
        {submitted ? (
          <Badge tone="success" dot>
            Submitted {formatTime(submitted.at)} by {submitted.by}
          </Badge>
        ) : (
          <Badge tone="warning" dot>
            Not yet submitted
          </Badge>
        )}
        <div className="ml-auto flex flex-wrap items-center gap-2 text-xs">
          {OPTIONS.map((o) => (
            <span key={o.v} className="rounded-lg bg-surface-2 px-2.5 py-1 font-semibold tabular">
              {o.label} {counts[o.v] ?? 0}
            </span>
          ))}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2 border-b border-line bg-surface-2/50 px-4 py-2 text-xs text-muted">
        <Button size="xs" variant="ghost" disabled={locked} onClick={() => setMarks(Object.fromEntries(rows.map((r) => [r.student.id, r.onLeave ? "LV" : "P"])))}>
          <CheckCheck className="size-3.5" /> Mark all present
        </Button>
        <span className="hidden sm:inline">Keys: ↑ ↓ to move · P A L V to mark</span>
        {locked && (
          <span className="ml-auto flex items-center gap-1 text-warning">
            <Lock className="size-3.5" /> Past days are locked — ask the VP to edit
          </span>
        )}
      </div>
      <ul className="max-h-[60vh] divide-y divide-line overflow-y-auto">
        {rows.map((r, i) => {
          const v = marks[r.student.id] ?? "P";
          return (
            <li key={r.student.id} onClick={() => setCursor(i)} className={cn("flex items-center gap-3 px-4 py-2.5 transition", i === cursor && "bg-brand-soft/40", v === "A" && "bg-danger/5")}>
              <span className="w-7 text-right text-xs font-semibold tabular text-muted">{i + 1}</span>
              <Avatar name={r.student.name} src={r.student.photo} size={34} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13.5px] font-semibold">{r.student.name}</p>
                <p className="text-[11.5px] text-muted">
                  Roll {r.student.rollNo}
                  {r.onLeave && <span className="ml-2 text-info">approved leave</span>}
                </p>
              </div>
              <div className="flex gap-1">
                {OPTIONS.map((o) => (
                  <motion.button
                    whileTap={{ scale: 0.9 }}
                    key={o.v}
                    disabled={locked}
                    onClick={(e) => (e.stopPropagation(), setMarks((m) => ({ ...m, [r.student.id]: o.v })))}
                    className={cn("h-8 min-w-8 rounded-lg border px-2 text-xs font-bold transition disabled:opacity-50", v === o.v ? o.on : "border-line text-muted hover:bg-surface-2")}
                    aria-label={`${o.label}: ${r.student.name}`}
                  >
                    {o.v === "LV" ? "Lv" : o.v}
                  </motion.button>
                ))}
              </div>
            </li>
          );
        })}
      </ul>
      <div className="flex items-center gap-3 border-t border-line p-4">
        <p className="flex items-center gap-1.5 text-xs text-muted">
          <Clock className="size-3.5" /> Parents of absent children get one WhatsApp alert, sent between 8 AM and 8 PM.
        </p>
        <Button className="ml-auto" disabled={locked} onClick={() => setConfirm(true)}>
          <Send className="size-4" /> {submitted ? "Update" : "Submit"} attendance
        </Button>
      </div>
      <ConfirmDialog
        open={confirm}
        onClose={() => setConfirm(false)}
        loading={busy}
        title={`${submitted ? "Update" : "Submit"} attendance for ${labelSection(sectionId)}?`}
        body={`${counts.P ?? 0} present · ${counts.A ?? 0} absent · ${counts.L ?? 0} late · ${counts.LV ?? 0} on leave.${counts.A ? ` ${counts.A} parent alert${counts.A > 1 ? "s" : ""} will be queued.` : ""}`}
        confirmLabel={submitted ? "Update" : "Submit"}
        onConfirm={submit}
      />
    </div>
  );
}
