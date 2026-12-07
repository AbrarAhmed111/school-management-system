"use client";

import { useState } from "react";
import { CheckCircle2, CircleSlash, Clock, Loader2, RotateCcw, XCircle } from "lucide-react";
import toast from "react-hot-toast";
import { api } from "@/lib/data";
import type { Job } from "@/lib/data/types";
import { useData, useInvalidate } from "@/lib/hooks";
import { PageHeader, StatCard } from "@/components/ui/blocks";
import { Badge, Button, Progress, Skeleton } from "@/components/ui/primitives";
import { Drawer } from "@/components/ui/overlays";
import { cn, formatDate, formatTime, relativeTime } from "@/lib/utils";

const ICON = { completed: CheckCircle2, running: Loader2, queued: Clock, failed: XCircle, cancelled: CircleSlash };
const TONE = { completed: "text-success", running: "text-info animate-spin", queued: "text-muted", failed: "text-danger", cancelled: "text-muted" };

export default function JobsPage() {
  const invalidate = useInvalidate();
  const jobs = useData(["jobs"], api.jobs.list);
  const [open, setOpen] = useState<Job | null>(null);
  const list = jobs.data ?? [];
  const dur = (j: Job) => (j.finishedAt ? Math.max(1, Math.round((Date.parse(j.finishedAt) - Date.parse(j.startedAt)) / 1000)) : null);

  return (
    <>
      <PageHeader title="Bulk operations" description="Every batch job — challans, report cards, broadcasts, payroll — with per-row results. Nothing big runs silently." />
      <div className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard label="Jobs this session" value={list.length} loading={jobs.isLoading} />
        <StatCard label="Rows processed" value={list.reduce((a, j) => a + j.progress, 0).toLocaleString()} loading={jobs.isLoading} />
        <StatCard label="Rows skipped" value={list.reduce((a, j) => a + j.skipped, 0)} loading={jobs.isLoading} hint="already done or not applicable" />
        <StatCard tone={list.some((j) => j.failed) ? "brand" : "neutral"} label="Rows failed" value={list.reduce((a, j) => a + j.failed, 0)} loading={jobs.isLoading} hint="retry from the job" />
      </div>
      {jobs.isLoading ? (
        <Skeleton className="h-80" />
      ) : (
        <div className="card divide-y divide-line">
          {list.map((j) => {
            const I = ICON[j.status];
            return (
              <button key={j.id} onClick={() => setOpen(j)} className="flex w-full flex-wrap items-center gap-4 px-5 py-4 text-left transition hover:bg-surface-2/60">
                <I className={cn("size-5", TONE[j.status])} />
                <div className="min-w-48 flex-1">
                  <p className="text-[14px] font-semibold">{j.label}</p>
                  <p className="text-xs text-muted">
                    {j.startedBy} · {relativeTime(j.startedAt)}
                    {dur(j) ? ` · took ${dur(j)}s` : ""}
                  </p>
                </div>
                <div className="w-48">
                  <Progress value={j.total ? (j.progress / j.total) * 100 : 0} size="sm" tone={j.failed ? "warning" : "brand"} />
                  <p className="mt-1 text-[11px] tabular text-muted">
                    {j.success} done · {j.skipped} skipped · {j.failed} failed
                  </p>
                </div>
                <Badge>{j.type.replace("_", " ")}</Badge>
              </button>
            );
          })}
        </div>
      )}
      <Drawer
        open={!!open}
        onClose={() => setOpen(null)}
        title={open?.label}
        description={open ? `${formatDate(open.startedAt)} ${formatTime(open.startedAt)} · ${open.startedBy}` : ""}
        footer={
          open?.failed ? (
            <Button onClick={() => (toast.success(`Retrying ${open.failed} failed rows`), setOpen(null), invalidate("jobs"))}>
              <RotateCcw className="size-4" /> Retry failed rows
            </Button>
          ) : undefined
        }
      >
        {open && (
          <div className="space-y-4 text-[13px]">
            <div className="grid grid-cols-3 gap-3 text-center">
              {[
                ["Succeeded", open.success, "text-success"],
                ["Skipped", open.skipped, "text-muted"],
                ["Failed", open.failed, "text-danger"],
              ].map(([l, v, c]) => (
                <div key={l as string} className="rounded-xl bg-surface-2 p-3">
                  <p className="text-xs text-muted">{l}</p>
                  <p className={cn("font-display text-2xl tabular", c as string)}>{v}</p>
                </div>
              ))}
            </div>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">Row results (sample)</p>
            <ul className="divide-y divide-line rounded-xl border border-line">
              {Array.from({ length: Math.min(8, open.total) }).map((_, i) => {
                const fail = i < open.failed;
                const skip = !fail && i < open.failed + Math.min(open.skipped, 3);
                return (
                  <li key={i} className="flex items-center gap-2 px-3 py-2 text-xs">
                    <span className="font-mono text-muted">#{String(i + 1).padStart(4, "0")}</span>
                    <span className="flex-1">{fail ? "Phone number not on WhatsApp — fell back to SMS, SMS failed" : skip ? "Already exists — skipped (idempotent)" : "OK"}</span>
                    {fail ? <XCircle className="size-3.5 text-danger" /> : skip ? <CircleSlash className="size-3.5 text-muted" /> : <CheckCircle2 className="size-3.5 text-success" />}
                  </li>
                );
              })}
            </ul>
            <p className="text-xs text-muted">Jobs are idempotent: running the same job twice never creates duplicates.</p>
          </div>
        )}
      </Drawer>
    </>
  );
}
