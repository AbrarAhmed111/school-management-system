"use client";

import { AlertTriangle } from "lucide-react";
import { labelSection, staffName } from "@/lib/data";
import { PERIODS, ROOMS } from "@/lib/data/seed";
import type { TimetableSlot } from "@/lib/data/types";
import { DAY_NAMES } from "@/lib/labels";
import { subjectColor, subjectName } from "@/lib/labels";
import { cn } from "@/lib/utils";

/** Week grid (Mon–Fri × periods). Friday has 5 periods. `perspective` decides what each cell shows. */
export function TimetableGrid({ slots, perspective, onSlot, clashIds, highlightDay }: { slots: TimetableSlot[]; perspective: "section" | "teacher"; onSlot?: (s: TimetableSlot | null, day: number, period: number) => void; clashIds?: Set<string>; highlightDay?: number }) {
  const at = (d: number, p: number) => slots.filter((s) => s.day === d && s.period === p);
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[720px] border-separate border-spacing-1 text-[12px]">
        <thead>
          <tr>
            <th className="w-20" />
            {[1, 2, 3, 4, 5].map((d) => (
              <th key={d} className={cn("rounded-lg py-1.5 text-xs font-semibold", d === highlightDay ? "bg-brand text-white" : "text-muted")}>
                {DAY_NAMES[d - 1]}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {PERIODS.map((p) =>
            p.kind !== "teaching" ? (
              <tr key={p.no}>
                <td className="pr-2 text-right text-[11px] text-muted tabular">{p.start}</td>
                <td colSpan={5} className="rounded-lg bg-surface-2/70 py-1 text-center text-[11px] font-medium uppercase tracking-wider text-muted">
                  {p.label}
                </td>
              </tr>
            ) : (
              <tr key={p.no}>
                <td className="pr-2 text-right align-top">
                  <p className="font-semibold">P{p.no}</p>
                  <p className="text-[10.5px] text-muted tabular">
                    {p.start}–{p.end}
                  </p>
                </td>
                {[1, 2, 3, 4, 5].map((d) => {
                  if (d === 5 && p.no > 5) return <td key={d} className="rounded-lg bg-[repeating-linear-gradient(45deg,transparent,transparent_6px,hsl(var(--line)/.6)_6px,hsl(var(--line)/.6)_7px)]" title="Jumu'ah — early close" />;
                  const list = at(d, p.no);
                  const s = list[0];
                  const clash = list.some((x) => clashIds?.has(x.id));
                  return (
                    <td key={d} className="h-14 p-0">
                      <button
                        onClick={() => onSlot?.(s ?? null, d, p.no)}
                        disabled={!onSlot}
                        className={cn("relative flex size-full flex-col justify-center rounded-lg border px-2 py-1 text-left transition", s ? "border-transparent hover:brightness-95" : "border-dashed border-line text-muted hover:bg-surface-2", clash && "ring-2 ring-danger", d === highlightDay && !s && "bg-brand-soft/30")}
                        style={s ? { background: `color-mix(in srgb, ${subjectColor(s.subject)} 14%, transparent)` } : undefined}
                      >
                        {s ? (
                          <>
                            <span className="truncate font-semibold" style={{ color: subjectColor(s.subject) }}>
                              {perspective === "teacher" ? labelSection(s.sectionId) : subjectName(s.subject)}
                            </span>
                            <span className="truncate text-[10.5px] text-muted">
                              {perspective === "teacher" ? subjectName(s.subject) : s.teacherId ? staffName(s.teacherId) : <span className="text-danger">No teacher</span>}
                              {s.roomId && ROOMS.find((r) => r.id === s.roomId)?.kind === "lab" ? ` · ${ROOMS.find((r) => r.id === s.roomId)?.name}` : ""}
                            </span>
                            {clash && <AlertTriangle className="absolute right-1 top-1 size-3.5 text-danger" />}
                          </>
                        ) : (
                          <span className="text-center text-[11px]">{perspective === "teacher" ? "Free" : "—"}</span>
                        )}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ),
          )}
        </tbody>
      </table>
    </div>
  );
}
