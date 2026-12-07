"use client";

import { cva, type VariantProps } from "class-variance-authority";
import { Loader2, Check, ChevronDown } from "lucide-react";
import { forwardRef, useId, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes, type HTMLAttributes } from "react";
import Image from "next/image";
import { cn, initials } from "@/lib/utils";

// ---------------------------------------------------------------------------
// Button
// ---------------------------------------------------------------------------
export const buttonVariants = cva(
  "relative inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-semibold transition-[background,color,box-shadow,transform] duration-150 active:scale-[.98] disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary: "bg-brand text-brand-fg shadow-[inset_0_1px_0_rgb(255_255_255/.15),0_1px_2px_rgb(0_0_0/.12)] hover:bg-brand/90",
        ink: "bg-ink-800 text-white hover:bg-ink-700 dark:bg-white dark:text-ink-900 dark:hover:bg-white/90",
        secondary: "border border-line bg-surface text-foreground shadow-card hover:bg-surface-2",
        ghost: "text-foreground/80 hover:bg-surface-2 hover:text-foreground",
        soft: "bg-brand-soft text-brand hover:bg-brand/10",
        danger: "bg-danger text-white hover:bg-danger/90",
        success: "bg-success text-white hover:bg-success/90",
        link: "h-auto px-0 text-brand underline-offset-4 hover:underline",
        marigold: "bg-marigold text-ink-900 hover:bg-marigold-300",
      },
      size: {
        xs: "h-7 rounded-lg px-2.5 text-xs",
        sm: "h-8 rounded-lg px-3 text-[13px]",
        md: "h-10 px-4",
        lg: "h-12 px-6 text-[15px]",
        icon: "size-9 rounded-lg",
        "icon-sm": "size-8 rounded-lg",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  loading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(({ className, variant, size, loading, children, disabled, ...props }, ref) => (
  <button ref={ref} className={cn(buttonVariants({ variant, size }), className)} disabled={disabled || loading} {...props}>
    {loading && <Loader2 className="animate-spin" />}
    {children}
  </button>
));
Button.displayName = "Button";

// ---------------------------------------------------------------------------
// Form fields
// ---------------------------------------------------------------------------
const fieldBase =
  "w-full rounded-xl border border-line bg-surface px-3.5 text-sm text-foreground shadow-[inset_0_1px_1px_rgb(0_0_0/.03)] outline-none transition placeholder:text-subtle focus:border-brand/50 focus:shadow-ring disabled:opacity-60 aria-[invalid=true]:border-danger/60";

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & { icon?: ReactNode; suffix?: ReactNode }>(({ className, icon, suffix, ...props }, ref) => (
  <div className="relative">
    {icon && <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-subtle [&_svg]:size-4">{icon}</span>}
    <input ref={ref} className={cn(fieldBase, "h-10", icon && "pl-9", suffix && "pr-10", className)} {...props} />
    {suffix && <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-subtle">{suffix}</span>}
  </div>
));
Input.displayName = "Input";

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(({ className, ...props }, ref) => (
  <textarea ref={ref} className={cn(fieldBase, "min-h-[96px] py-2.5 leading-relaxed", className)} {...props} />
));
Textarea.displayName = "Textarea";

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(({ className, children, ...props }, ref) => (
  <div className="relative">
    <select ref={ref} className={cn(fieldBase, "h-10 appearance-none pr-9", className)} {...props}>
      {children}
    </select>
    <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-subtle" />
  </div>
));
Select.displayName = "Select";

export function Field({ label, hint, error, children, required, className, htmlFor }: { label: string; hint?: ReactNode; error?: string; children: ReactNode; required?: boolean; className?: string; htmlFor?: string }) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <label htmlFor={htmlFor} className="flex items-center gap-1 text-[13px] font-medium text-foreground/90">
        {label}
        {required && <span className="text-brand">*</span>}
      </label>
      {children}
      {error ? <p className="text-xs text-danger">{error}</p> : hint ? <p className="text-xs text-muted">{hint}</p> : null}
    </div>
  );
}

export function Switch({ checked, onChange, disabled, label, size = "md" }: { checked: boolean; onChange: (v: boolean) => void; disabled?: boolean; label?: string; size?: "sm" | "md" }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn("relative inline-flex shrink-0 items-center rounded-full transition-colors duration-200 disabled:opacity-50", size === "sm" ? "h-5 w-9" : "h-6 w-11", checked ? "bg-brand" : "bg-line")}
    >
      <span className={cn("inline-block rounded-full bg-white shadow transition-transform duration-200", size === "sm" ? "size-4" : "size-5", checked ? (size === "sm" ? "translate-x-[18px]" : "translate-x-[22px]") : "translate-x-0.5")} />
    </button>
  );
}

export function Checkbox({ checked, onChange, label, indeterminate, className }: { checked: boolean; onChange: (v: boolean) => void; label?: ReactNode; indeterminate?: boolean; className?: string }) {
  const id = useId();
  return (
    <label htmlFor={id} className={cn("inline-flex cursor-pointer select-none items-center gap-2 text-sm", className)}>
      <span className={cn("grid size-[18px] place-items-center rounded-[6px] border transition", checked || indeterminate ? "border-brand bg-brand text-white" : "border-line bg-surface")}>
        {checked && <Check className="size-3" strokeWidth={3} />}
        {!checked && indeterminate && <span className="h-0.5 w-2 rounded bg-white" />}
      </span>
      <input id={id} type="checkbox" className="sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      {label}
    </label>
  );
}

export function Segmented<T extends string>({ value, onChange, options, size = "md", className }: { value: T; onChange: (v: T) => void; options: { value: T; label: ReactNode }[]; size?: "sm" | "md"; className?: string }) {
  return (
    <div className={cn("no-scroll inline-flex max-w-full overflow-x-auto rounded-xl border border-line bg-surface-2 p-0.5", className)} role="tablist">
      {options.map((o) => (
        <button
          key={o.value}
          role="tab"
          aria-selected={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn("shrink-0 whitespace-nowrap rounded-[10px] font-medium transition-all", size === "sm" ? "px-2.5 py-1 text-xs" : "px-3.5 py-1.5 text-[13px]", value === o.value ? "bg-surface text-foreground shadow-card" : "text-muted hover:text-foreground")}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Display
// ---------------------------------------------------------------------------
const badgeVariants = cva("inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold leading-4 [&_svg]:size-3", {
  variants: {
    tone: {
      neutral: "bg-surface-2 text-muted ring-1 ring-inset ring-line",
      brand: "bg-brand-soft text-brand",
      success: "bg-success/10 text-success",
      warning: "bg-warning/10 text-warning",
      danger: "bg-danger/10 text-danger",
      info: "bg-info/10 text-info",
      ink: "bg-ink-800 text-white dark:bg-white dark:text-ink-900",
      marigold: "bg-marigold-100 text-marigold-700",
    },
  },
  defaultVariants: { tone: "neutral" },
});

export function Badge({ className, tone, dot, children, ...props }: HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badgeVariants> & { dot?: boolean }) {
  return (
    <span className={cn(badgeVariants({ tone }), className)} {...props}>
      {dot && <span className="size-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
}

export function Card({ className, children, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn("card", className)} {...props}>
      {children}
    </div>
  );
}

export function CardHeader({ title, description, action, className, icon }: { title: ReactNode; description?: ReactNode; action?: ReactNode; className?: string; icon?: ReactNode }) {
  return (
    <div className={cn("flex items-start justify-between gap-4 px-5 pt-4", className)}>
      <div className="flex min-w-0 items-start gap-3">
        {icon && <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg bg-brand-soft text-brand [&_svg]:size-4">{icon}</span>}
        <div className="min-w-0">
          <h3 className="truncate text-[15px] font-semibold tracking-tight">{title}</h3>
          {description && <p className="mt-0.5 text-[13px] text-muted">{description}</p>}
        </div>
      </div>
      {action}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("skeleton", className)} />;
}

export function Avatar({ name, src, size = 36, className, tone }: { name: string; src?: string; size?: number; className?: string; tone?: "brand" | "ink" | "sage" | "marigold" }) {
  const palette = ["bg-brand-100 text-brand-700", "bg-sage-100 text-sage-700", "bg-marigold-100 text-marigold-700", "bg-[#E3E8F4] text-ink-700", "bg-[#F1E4EF] text-[#6B2D5C]"];
  const idx = tone ? { brand: 0, sage: 1, marigold: 2, ink: 3 }[tone] : [...name].reduce((a, c) => a + c.charCodeAt(0), 0) % palette.length;
  return (
    <span className={cn("relative inline-grid shrink-0 place-items-center overflow-hidden rounded-full font-semibold", palette[idx], className)} style={{ width: size, height: size, fontSize: Math.max(10, size * 0.36) }}>
      {src ? <Image src={src} alt={name} fill sizes={`${size * 2}px`} className="object-cover" /> : initials(name)}
    </span>
  );
}

export function Progress({ value, className, tone = "brand", size = "md" }: { value: number; className?: string; tone?: "brand" | "success" | "warning" | "danger" | "ink"; size?: "sm" | "md" }) {
  const t = { brand: "bg-brand", success: "bg-success", warning: "bg-warning", danger: "bg-danger", ink: "bg-ink-700" }[tone];
  return (
    <div className={cn("w-full overflow-hidden rounded-full bg-surface-2", size === "sm" ? "h-1.5" : "h-2", className)}>
      <div className={cn("h-full rounded-full transition-[width] duration-700 ease-out", t)} style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
    </div>
  );
}

export function Kbd({ children }: { children: ReactNode }) {
  return <kbd className="inline-flex h-5 min-w-5 items-center justify-center rounded-md border border-line bg-surface px-1 font-mono text-[10px] font-medium text-muted shadow-[0_1px_0_hsl(var(--line))]">{children}</kbd>;
}

export function EmptyState({ icon, title, description, action, className }: { icon?: ReactNode; title: string; description?: string; action?: ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-col items-center justify-center px-6 py-14 text-center", className)}>
      {icon && <div className="mb-4 grid size-12 place-items-center rounded-2xl bg-surface-2 text-muted [&_svg]:size-5">{icon}</div>}
      <p className="font-semibold">{title}</p>
      {description && <p className="mt-1 max-w-sm text-sm text-muted">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Divider({ className, label }: { className?: string; label?: string }) {
  if (label)
    return (
      <div className={cn("flex items-center gap-3 text-2xs font-semibold uppercase tracking-[0.14em] text-subtle", className)}>
        <span className="h-px flex-1 bg-line" />
        {label}
        <span className="h-px flex-1 bg-line" />
      </div>
    );
  return <div className={cn("h-px bg-line", className)} />;
}

export function Tooltip({ content, children, side = "top" }: { content: ReactNode; children: ReactNode; side?: "top" | "bottom" }) {
  return (
    <span className="group/tt relative inline-flex">
      {children}
      <span role="tooltip" className={cn("pointer-events-none absolute left-1/2 z-50 -translate-x-1/2 whitespace-nowrap rounded-lg bg-ink-900 px-2 py-1 text-[11px] font-medium text-white opacity-0 shadow-lift transition-opacity delay-150 group-hover/tt:opacity-100", side === "top" ? "bottom-full mb-1.5" : "top-full mt-1.5")}>
        {content}
      </span>
    </span>
  );
}
