"use client";

import { useVirtualizer } from "@tanstack/react-virtual";
import { ArrowDown, ArrowUp, ChevronsUpDown } from "lucide-react";
import { memo, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Checkbox, Skeleton } from "./primitives";

export interface Column<T> {
  key: string;
  header: ReactNode;
  cell: (row: T, index: number) => ReactNode;
  width?: string; // css grid track, e.g. "120px" or "2fr"
  sort?: (row: T) => string | number;
  align?: "left" | "right" | "center";
  className?: string;
  hideBelow?: "sm" | "md" | "lg";
}

const BP = { sm: 640, md: 768, lg: 1024 } as const;

/** Viewport width, updated on resize. Server render assumes desktop; the client corrects it on mount. */
function useViewportWidth() {
  const [w, setW] = useState(1280);
  useEffect(() => {
    const on = () => setW(window.innerWidth);
    on();
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);
  return w;
}

/** Smallest width a track needs before the table scrolls sideways instead of squashing text. */
function trackMin(width?: string) {
  if (!width) return 120;
  const px = width.match(/^(\d+)px$/);
  if (px) return Number(px[1]);
  const mm = width.match(/^minmax\((\d+)px/);
  if (mm) return Number(mm[1]);
  return 120;
}

/**
 * Virtualised grid table. Renders only visible rows, so 1,500+ rows scroll at 60 fps (plan §7.3).
 * Uses CSS grid rather than <table> so the header and virtual rows share column tracks.
 */
export function DataTable<T>({
  rows,
  columns,
  rowKey,
  loading,
  onRowClick,
  height = 560,
  rowHeight = 56,
  selectable,
  selected,
  onSelect,
  empty,
  className,
  stickyFirst,
}: {
  rows: T[];
  columns: Column<T>[];
  rowKey: (row: T) => string;
  loading?: boolean;
  onRowClick?: (row: T) => void;
  height?: number | string;
  rowHeight?: number;
  selectable?: boolean;
  selected?: Set<string>;
  onSelect?: (keys: Set<string>) => void;
  empty?: ReactNode;
  className?: string;
  stickyFirst?: boolean;
}) {
  const parentRef = useRef<HTMLDivElement>(null);
  const [sort, setSort] = useState<{ key: string; dir: 1 | -1 } | null>(null);

  const sorted = useMemo(() => {
    if (!sort) return rows;
    const col = columns.find((c) => c.key === sort.key);
    if (!col?.sort) return rows;
    const get = col.sort;
    return [...rows].sort((a, b) => {
      const x = get(a);
      const y = get(b);
      return (x < y ? -1 : x > y ? 1 : 0) * sort.dir;
    });
  }, [rows, sort, columns]);

  // Columns marked hideBelow are dropped from the grid template too, so the remaining cells keep their own tracks.
  const vw = useViewportWidth();
  const shown = useMemo(() => columns.filter((c) => !c.hideBelow || vw >= BP[c.hideBelow]), [columns, vw]);
  const minWidth = (selectable ? 44 : 0) + shown.reduce((a, c) => a + trackMin(c.width), 0);

  const virtualizer = useVirtualizer({ count: sorted.length, getScrollElement: () => parentRef.current, estimateSize: () => rowHeight, overscan: 12 });

  const template = (selectable ? "44px " : "") + shown.map((c) => c.width ?? "1fr").join(" ");
  const allSelected = selectable && selected && sorted.length > 0 && sorted.every((r) => selected.has(rowKey(r)));
  const someSelected = selectable && selected && selected.size > 0 && !allSelected;

  return (
    <div className={cn("overflow-hidden rounded-2xl border border-line bg-surface shadow-card", className)}>
      <div ref={parentRef} className="scrollbar-thin relative overflow-auto" style={{ height }}>
        <div style={{ minWidth }}>
          <div className="sticky top-0 z-10 grid border-b border-line bg-surface-2/95 backdrop-blur" style={{ gridTemplateColumns: template }}>
            {selectable && (
              <div className="flex items-center justify-center">
                <Checkbox checked={!!allSelected} indeterminate={!!someSelected} onChange={(v) => onSelect?.(v ? new Set(sorted.map(rowKey)) : new Set())} />
              </div>
            )}
            {shown.map((c) => (
              <button
                key={c.key}
                disabled={!c.sort}
                onClick={() => setSort((s) => (s?.key === c.key ? (s.dir === 1 ? { key: c.key, dir: -1 } : null) : { key: c.key, dir: 1 }))}
                className={cn("group flex items-center gap-1 px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-[0.08em] text-muted", c.align === "right" && "justify-end text-right", c.align === "center" && "justify-center", c.sort && "hover:text-foreground")}
              >
                {c.header}
                {c.sort && (sort?.key === c.key ? sort.dir === 1 ? <ArrowUp className="size-3" /> : <ArrowDown className="size-3" /> : <ChevronsUpDown className="size-3 opacity-0 transition group-hover:opacity-60" />)}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="divide-y divide-line">
              {Array.from({ length: 9 }).map((_, i) => (
                <div key={i} className="grid items-center gap-4 px-4" style={{ gridTemplateColumns: template, height: rowHeight }}>
                  {selectable && <Skeleton className="size-4" />}
                  {shown.map((c, j) => (
                    <Skeleton key={c.key} className={cn("h-3.5", j === 0 ? "w-3/4" : "w-1/2")} />
                  ))}
                </div>
              ))}
            </div>
          ) : sorted.length === 0 ? (
            empty
          ) : (
            <div style={{ height: virtualizer.getTotalSize(), position: "relative" }}>
              {virtualizer.getVirtualItems().map((v) => {
                const row = sorted[v.index];
                const k = rowKey(row);
                return (
                  <Row
                    key={k}
                    row={row}
                    index={v.index}
                    top={v.start}
                    height={rowHeight}
                    template={template}
                    columns={shown}
                    selectable={selectable}
                    isSelected={!!selected?.has(k)}
                    onToggle={() => {
                      if (!selected || !onSelect) return;
                      const next = new Set(selected);
                      if (next.has(k)) next.delete(k);
                      else next.add(k);
                      onSelect(next);
                    }}
                    onClick={onRowClick}
                    stickyFirst={stickyFirst}
                  />
                );
              })}
            </div>
          )}
        </div>
      </div>
      <div className="flex items-center justify-between border-t border-line bg-surface-2/50 px-4 py-2 text-xs text-muted">
        <span className="tabular">{loading ? "Loading…" : `${sorted.length.toLocaleString()} rows`}</span>
        {selectable && selected && selected.size > 0 && <span className="font-medium text-foreground">{selected.size} selected</span>}
      </div>
    </div>
  );
}

type RowProps<T> = {
  row: T;
  index: number;
  top: number;
  height: number;
  template: string;
  columns: Column<T>[];
  selectable?: boolean;
  isSelected: boolean;
  onToggle: () => void;
  onClick?: (row: T) => void;
  stickyFirst?: boolean;
};

function RowInner<T>({ row, index, top, height, template, columns, selectable, isSelected, onToggle, onClick }: RowProps<T>) {
  return (
    <div
      onClick={() => onClick?.(row)}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={onClick ? (e) => (e.key === "Enter" || e.key === " ") && e.target === e.currentTarget && (e.preventDefault(), onClick(row)) : undefined}
      className={cn("absolute inset-x-0 grid border-b border-line/70 transition-colors", onClick && "cursor-pointer outline-none hover:bg-surface-2/70 focus-visible:bg-brand-soft/40 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand/40", isSelected && "bg-brand-soft/60")}
      style={{ transform: `translateY(${top}px)`, height, gridTemplateColumns: template }}
    >
      {selectable && (
        <div className="flex items-center justify-center" onClick={(e) => e.stopPropagation()}>
          <Checkbox checked={isSelected} onChange={onToggle} />
        </div>
      )}
      {columns.map((c) => (
        <div key={c.key} className={cn("flex min-w-0 items-center px-4 text-[13px]", c.align === "right" && "justify-end text-right", c.align === "center" && "justify-center", c.className)}>
          {c.cell(row, index)}
        </div>
      ))}
    </div>
  );
}
const Row = memo(RowInner) as typeof RowInner;
