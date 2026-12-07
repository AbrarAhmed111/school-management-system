"use client";

import Link from "next/link";
import { ChevronRight, TrendingDown, TrendingUp } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Skeleton } from "./primitives";

export function PageHeader({ title, description, actions, crumbs, eyebrow, className }: { title: ReactNode; description?: ReactNode; actions?: ReactNode; crumbs?: { label: string; href?: string }[]; eyebrow?: ReactNode; className?: string }) {
  return (
    <div className={cn("mb-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between", className)}>
      <div className="min-w-0 animate-fade-up">
        {crumbs && (
          <nav className="mb-2 flex items-center gap-1 text-xs text-muted">
            {crumbs.map((c, i) => (
              <span key={i} className="flex items-center gap-1">
                {i > 0 && <ChevronRight className="size-3 text-subtle" />}
                {c.href ? (
                  <Link href={c.href} className="hover:text-foreground">
                    {c.label}
                  </Link>
                ) : (
                  <span className="text-foreground/70">{c.label}</span>
                )}
              </span>
            ))}
          </nav>
        )}
        {eyebrow && <p className="eyebrow mb-1.5">{eyebrow}</p>}
        <h1 className="font-display text-[28px] font-semibold leading-tight tracking-[-0.01em] md:text-[32px]">{title}</h1>
        {description && <p className="mt-1.5 max-w-2xl text-[14px] text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function StatCard({ label, value, hint, delta, icon, loading, tone = "neutral", children, href }: { label: string; value: ReactNode; hint?: ReactNode; delta?: { value: string; up: boolean; good?: boolean }; icon?: ReactNode; loading?: boolean; tone?: "neutral" | "brand" | "ink"; children?: ReactNode; href?: string }) {
  const body = (
    <div
      className={cn(
        "group relative h-full overflow-hidden rounded-2xl border p-4 transition-all duration-200 sm:p-5",
        tone === "neutral" && "border-line bg-surface shadow-card",
        tone === "brand" && "border-brand/20 bg-brand text-white",
        tone === "ink" && "border-ink-700 bg-ink-800 text-white",
        href && "hover:-translate-y-0.5 hover:shadow-lift",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <p className={cn("text-[12.5px] font-medium sm:text-[13px]", tone === "neutral" ? "text-muted" : "text-white/70")}>{label}</p>
        {icon && <span className={cn("grid size-8 place-items-center rounded-lg [&_svg]:size-4", tone === "neutral" ? "bg-surface-2 text-muted" : "bg-white/10 text-white")}>{icon}</span>}
      </div>
      {loading ? (
        <Skeleton className="mt-3 h-8 w-28" />
      ) : (
        <p className="mt-2 break-words font-display text-[24px] font-semibold leading-none tracking-tight tabular sm:text-[30px]">{value}</p>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
        {delta && (
          <span className={cn("inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 font-semibold", (delta.good ?? delta.up) ? "bg-success/10 text-success" : "bg-danger/10 text-danger", tone !== "neutral" && "bg-white/15 text-white")}>
            {delta.up ? <TrendingUp className="size-3" /> : <TrendingDown className="size-3" />}
            {delta.value}
          </span>
        )}
        {hint && <span className={tone === "neutral" ? "text-muted" : "text-white/70"}>{hint}</span>}
      </div>
      {children}
    </div>
  );
  return href ? (
    <Link href={href} className="block">
      {body}
    </Link>
  ) : (
    body
  );
}

export function Section({ title, description, action, children, className }: { title: ReactNode; description?: ReactNode; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn("card overflow-hidden", className)}>
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3 border-b border-line/70 px-5 py-4">
        <div className="min-w-0">
          <h2 className="text-[15px] font-semibold tracking-tight">{title}</h2>
          {description && <p className="mt-0.5 text-[13px] text-muted">{description}</p>}
        </div>
        {action}
      </div>
      <div className="p-5">{children}</div>
    </section>
  );
}

export function KeyValue({ items, cols = 2 }: { items: { label: string; value: ReactNode }[]; cols?: 2 | 3 | 4 }) {
  return (
    <dl className={cn("grid gap-x-6 gap-y-4", cols === 2 && "sm:grid-cols-2", cols === 3 && "sm:grid-cols-3", cols === 4 && "sm:grid-cols-2 lg:grid-cols-4")}>
      {items.map((i) => (
        <div key={i.label} className="min-w-0">
          <dt className="text-xs text-muted">{i.label}</dt>
          <dd className="mt-0.5 truncate text-[14px] font-medium">{i.value ?? "—"}</dd>
        </div>
      ))}
    </dl>
  );
}

export function FilterBar({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("mb-4 flex flex-wrap items-center gap-2", className)}>{children}</div>;
}

export function Timeline({ items }: { items: { title: ReactNode; meta?: ReactNode; body?: ReactNode; tone?: "brand" | "success" | "warning" | "danger" | "neutral" }[] }) {
  const tones = { brand: "bg-brand", success: "bg-success", warning: "bg-warning", danger: "bg-danger", neutral: "bg-subtle" };
  return (
    <ol className="relative space-y-5 border-l border-line pl-5">
      {items.map((i, idx) => (
        <li key={idx} className="relative">
          <span className={cn("absolute -left-[25px] top-1 size-2.5 rounded-full ring-4 ring-surface", tones[i.tone ?? "neutral"])} />
          <p className="text-[13px] font-semibold">{i.title}</p>
          {i.meta && <p className="text-xs text-muted">{i.meta}</p>}
          {i.body && <div className="mt-1 text-[13px] text-foreground/80">{i.body}</div>}
        </li>
      ))}
    </ol>
  );
}

export function StatusPill({ status }: { status: string }) {
  const map: Record<string, string> = {
    active: "bg-success/10 text-success",
    paid: "bg-success/10 text-success",
    approved: "bg-success/10 text-success",
    published: "bg-success/10 text-success",
    completed: "bg-success/10 text-success",
    delivered: "bg-success/10 text-success",
    read: "bg-success/10 text-success",
    locked: "bg-ink-800 text-white dark:bg-white dark:text-ink-900",
    verified: "bg-info/10 text-info",
    submitted: "bg-info/10 text-info",
    issued: "bg-info/10 text-info",
    sent: "bg-info/10 text-info",
    running: "bg-info/10 text-info",
    scheduled: "bg-info/10 text-info",
    partially_paid: "bg-warning/10 text-warning",
    pending: "bg-warning/10 text-warning",
    pending_reversal: "bg-warning/10 text-warning",
    marking: "bg-warning/10 text-warning",
    queued: "bg-warning/10 text-warning",
    on_leave: "bg-warning/10 text-warning",
    suspended: "bg-warning/10 text-warning",
    open: "bg-surface-2 text-muted ring-1 ring-inset ring-line",
    planning: "bg-surface-2 text-muted ring-1 ring-inset ring-line",
    draft: "bg-surface-2 text-muted ring-1 ring-inset ring-line",
    withdrawn: "bg-surface-2 text-muted ring-1 ring-inset ring-line",
    graduated: "bg-marigold-100 text-marigold-700",
    cancelled: "bg-danger/10 text-danger",
    reversed: "bg-danger/10 text-danger",
    failed: "bg-danger/10 text-danger",
    rejected: "bg-danger/10 text-danger",
    blocked: "bg-danger/10 text-danger",
    superseded: "bg-surface-2 text-muted line-through",
    retracted: "bg-surface-2 text-muted line-through",
    written_off: "bg-danger/10 text-danger",
    in_progress: "bg-info/10 text-info",
    posted: "bg-success/10 text-success",
    deactivated: "bg-surface-2 text-muted",
  };
  return <span className={cn("inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold capitalize leading-4", map[status] ?? "bg-surface-2 text-muted")}>{status.replace(/_/g, " ")}</span>;
}
