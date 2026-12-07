"use client";

import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";
import { Button } from "./primitives";

function Portal({ children }: { children: ReactNode }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted ? createPortal(children, document.body) : null;
}

function useLockBody(open: boolean) {
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);
}

function useEscape(open: boolean, onClose: () => void) {
  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [open, onClose]);
}

export function Dialog({ open, onClose, title, description, children, footer, size = "md", className }: { open: boolean; onClose: () => void; title?: ReactNode; description?: ReactNode; children: ReactNode; footer?: ReactNode; size?: "sm" | "md" | "lg" | "xl"; className?: string }) {
  useLockBody(open);
  useEscape(open, onClose);
  const width = { sm: "max-w-md", md: "max-w-lg", lg: "max-w-2xl", xl: "max-w-4xl" }[size];
  return (
    <Portal>
      <AnimatePresence>
        {open && (
          <div className="fixed inset-0 z-[80] flex items-end justify-center sm:items-center sm:p-4">
            <motion.div className="absolute inset-0 bg-ink-900/45 backdrop-blur-[2px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }} onClick={onClose} />
            <motion.div
              role="dialog"
              aria-modal="true"
              className={cn("relative flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-3xl border border-line bg-surface shadow-pop sm:rounded-2xl", width, className)}
              initial={{ opacity: 0, y: 24, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 16, scale: 0.98 }}
              transition={{ type: "spring", stiffness: 420, damping: 34 }}
            >
              {title && (
                <div className="flex items-start justify-between gap-4 border-b border-line px-6 py-4">
                  <div>
                    <h2 className="text-base font-semibold tracking-tight">{title}</h2>
                    {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
                  </div>
                  <Button variant="ghost" size="icon-sm" onClick={onClose} aria-label="Close">
                    <X />
                  </Button>
                </div>
              )}
              <div className="flex-1 overflow-y-auto px-6 py-5 scrollbar-thin">{children}</div>
              {footer && <div className="flex items-center justify-end gap-2 border-t border-line bg-surface-2/60 px-6 py-3.5">{footer}</div>}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </Portal>
  );
}

export function Drawer({ open, onClose, title, description, children, footer, width = 520 }: { open: boolean; onClose: () => void; title?: ReactNode; description?: ReactNode; children: ReactNode; footer?: ReactNode; width?: number }) {
  useLockBody(open);
  useEscape(open, onClose);
  return (
    <Portal>
      <AnimatePresence>
        {open && (
          <div className="fixed inset-0 z-[75]">
            <motion.div className="absolute inset-0 bg-ink-900/35" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
            <motion.aside
              className="absolute inset-y-0 right-0 flex w-full flex-col border-l border-line bg-surface shadow-pop"
              style={{ maxWidth: width }}
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", stiffness: 380, damping: 38 }}
            >
              <div className="flex items-start justify-between gap-4 border-b border-line px-6 py-4">
                <div className="min-w-0">
                  {title && <h2 className="truncate text-base font-semibold tracking-tight">{title}</h2>}
                  {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
                </div>
                <Button variant="ghost" size="icon-sm" onClick={onClose} aria-label="Close">
                  <X />
                </Button>
              </div>
              <div className="flex-1 overflow-y-auto px-6 py-5 scrollbar-thin">{children}</div>
              {footer && <div className="flex items-center justify-end gap-2 border-t border-line px-6 py-3.5">{footer}</div>}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </Portal>
  );
}

// ---------------------------------------------------------------------------
// Dropdown menu (click-away, keyboard escape)
// ---------------------------------------------------------------------------
export function Menu({ trigger, children, align = "end", width = 220 }: { trigger: (p: { open: boolean; toggle: () => void }) => ReactNode; children: (close: () => void) => ReactNode; align?: "start" | "end"; width?: number }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useEscape(open, close);
  useEffect(() => {
    if (!open) return;
    const h = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, [open]);
  return (
    <div ref={ref} className="relative inline-flex">
      {trigger({ open, toggle: () => setOpen((o) => !o) })}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -4, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: 0.12 }}
            style={{ width }}
            className={cn("absolute top-full z-[60] mt-1.5 overflow-hidden rounded-xl border border-line bg-surface p-1 shadow-pop", align === "end" ? "right-0" : "left-0")}
          >
            {children(close)}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function MenuItem({ icon, children, onClick, tone, hint }: { icon?: ReactNode; children: ReactNode; onClick?: () => void; tone?: "danger"; hint?: ReactNode }) {
  return (
    <button onClick={onClick} className={cn("flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13px] font-medium transition hover:bg-surface-2 [&_svg]:size-4 [&_svg]:text-muted", tone === "danger" && "text-danger [&_svg]:text-danger")}>
      {icon}
      <span className="flex-1">{children}</span>
      {hint && <span className="text-xs text-subtle">{hint}</span>}
    </button>
  );
}

// ---------------------------------------------------------------------------
// Tabs with animated indicator
// ---------------------------------------------------------------------------
const TabsCtx = createContext<{ value: string; set: (v: string) => void; id: string } | null>(null);

export function Tabs({ value, onChange, children, className }: { value: string; onChange: (v: string) => void; children: ReactNode; className?: string }) {
  const id = useRef(`tabs-${Math.random().toString(36).slice(2, 8)}`).current;
  return (
    <TabsCtx.Provider value={{ value, set: onChange, id }}>
      <div className={className}>{children}</div>
    </TabsCtx.Provider>
  );
}

export function TabList({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div role="tablist" className={cn("no-scroll flex gap-1 overflow-x-auto border-b border-line", className)}>
      {children}
    </div>
  );
}

export function Tab({ value, children, count }: { value: string; children: ReactNode; count?: number }) {
  const ctx = useContext(TabsCtx)!;
  const active = ctx.value === value;
  return (
    <button role="tab" aria-selected={active} onClick={() => ctx.set(value)} className={cn("relative flex shrink-0 items-center gap-1.5 px-3 pb-2.5 pt-1.5 text-[13px] font-semibold transition-colors", active ? "text-foreground" : "text-muted hover:text-foreground")}>
      {children}
      {count !== undefined && <span className={cn("rounded-full px-1.5 text-[10px] leading-4", active ? "bg-brand text-white" : "bg-surface-2 text-muted")}>{count}</span>}
      {active && <motion.span layoutId={`${ctx.id}-ind`} className="absolute inset-x-1 -bottom-px h-0.5 rounded-full bg-brand" transition={{ type: "spring", stiffness: 500, damping: 40 }} />}
    </button>
  );
}

// ---------------------------------------------------------------------------
// Popover anchored to an element (used for small editors)
// ---------------------------------------------------------------------------
export function useOutside<T extends HTMLElement>(cb: () => void, active = true) {
  const ref = useRef<T>(null);
  useLayoutEffect(() => {
    if (!active) return;
    const h = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && cb();
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, [cb, active]);
  return ref;
}

// ---------------------------------------------------------------------------
// Confirm dialog helper
// ---------------------------------------------------------------------------
export function ConfirmDialog({ open, onClose, onConfirm, title, body, confirmLabel = "Confirm", tone = "primary", loading, requireReason, reasonLabel = "Reason" }: { open: boolean; onClose: () => void; onConfirm: (reason: string) => void; title: string; body?: ReactNode; confirmLabel?: string; tone?: "primary" | "danger"; loading?: boolean; requireReason?: boolean; reasonLabel?: string }) {
  const [reason, setReason] = useState("");
  useEffect(() => {
    if (open) setReason("");
  }, [open]);
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={title}
      size="sm"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant={tone === "danger" ? "danger" : "primary"} loading={loading} disabled={requireReason && reason.trim().length < 4} onClick={() => onConfirm(reason)}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="space-y-4 text-sm text-muted">
        {body && <div>{body}</div>}
        {requireReason && (
          <div className="space-y-1.5">
            <label className="text-[13px] font-medium text-foreground">{reasonLabel} (logged)</label>
            <textarea value={reason} onChange={(e) => setReason(e.target.value)} className="min-h-[80px] w-full rounded-xl border border-line bg-surface px-3 py-2 text-sm text-foreground outline-none focus:border-brand/50 focus:shadow-ring" placeholder="Required — at least 4 characters" />
          </div>
        )}
      </div>
    </Dialog>
  );
}
