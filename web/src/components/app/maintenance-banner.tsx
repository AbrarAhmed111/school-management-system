"use client";

import { Construction } from "lucide-react";
import { api } from "@/lib/data";
import { useData } from "@/lib/hooks";
import { formatDate, formatTime } from "@/lib/utils";

/** Banner shown on every portal while a maintenance window is on or scheduled (M28). */
export function MaintenanceBanner() {
  const m = useData(["maintenance"], api.system.maintenance, { staleTime: 60_000 });
  const w = m.data;
  if (!w || w.mode === "off") return null;
  const on = w.mode === "on";
  return (
    <div role="status" className={`no-print flex items-start gap-2 px-4 py-2 text-[13px] sm:px-6 lg:px-8 ${on ? "bg-danger text-white" : "bg-warning/15 text-warning"}`}>
      <Construction className="mt-0.5 size-4 shrink-0" />
      <p className="min-w-0">
        <strong>{on ? "Maintenance in progress" : `Maintenance ${formatDate(w.start!)} ${formatTime(w.start!)} – ${formatTime(w.end!)}`}</strong>
        {on && w.end ? ` · back by ${formatTime(w.end)}` : ""} · {w.message}
      </p>
    </div>
  );
}
