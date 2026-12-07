"use client";

/**
 * Lightweight SVG charts (no chart library → small bundle).
 * Specs: ≤24px bars with 4px rounded data-end, 2px lines, hairline solid grid,
 * hover tooltip on every chart, legend for ≥2 series, text in text tokens only.
 * Palette: validated categorical slots --c1..--c4 (light + dark).
 */
import { useMemo, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export const SERIES = ["var(--c1)", "var(--c2)", "var(--c3)", "var(--c4)"];

function niceMax(v: number) {
  if (v <= 0) return 10;
  const p = 10 ** Math.floor(Math.log10(v));
  const n = v / p;
  const step = n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10;
  return step * p;
}

const compact = (n: number) => (Math.abs(n) >= 1_000_000 ? `${+(n / 1_000_000).toFixed(1)}M` : Math.abs(n) >= 10_000 ? `${Math.round(n / 1000)}K` : n.toLocaleString("en-PK"));

function useSize() {
  const ref = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(600);
  const obs = useRef<ResizeObserver | null>(null);
  const setRef = (el: HTMLDivElement | null) => {
    (ref as React.MutableRefObject<HTMLDivElement | null>).current = el;
    obs.current?.disconnect();
    if (el) {
      setW(el.clientWidth);
      obs.current = new ResizeObserver(([e]) => setW(e.contentRect.width));
      obs.current.observe(el);
    }
  };
  return { setRef, w };
}

function Tip({ x, y, children, w }: { x: number; y: number; children: ReactNode; w: number }) {
  const left = Math.min(Math.max(x, 70), w - 70);
  return (
    <div className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-lg border border-line bg-surface px-2.5 py-1.5 text-xs shadow-lift" style={{ left, top: y - 8 }}>
      {children}
    </div>
  );
}

export function Legend({ items }: { items: { label: string; color: string }[] }) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
      {items.map((i) => (
        <span key={i.label} className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-[3px]" style={{ background: i.color }} />
          {i.label}
        </span>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Column chart (single or grouped/stacked series)
// ---------------------------------------------------------------------------
function ColumnChartInner({ data, series, height = 220, stacked = false, format = compact, className }: { data: { label: string; values: number[]; sub?: string }[]; series: { label: string; color?: string }[]; height?: number; stacked?: boolean; format?: (n: number) => string; className?: string }) {
  const { setRef, w } = useSize();
  const [hover, setHover] = useState<number | null>(null);
  const padL = 40;
  const padB = 26;
  const padT = 10;
  const innerW = Math.max(10, w - padL - 4);
  const innerH = height - padB - padT;
  const max = niceMax(Math.max(...data.map((d) => (stacked ? d.values.reduce((a, b) => a + b, 0) : Math.max(...d.values)))));
  const band = innerW / data.length;
  const groupN = stacked ? 1 : series.length;
  const barW = Math.min(24, (band * 0.72) / groupN);
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => t * max);
  const y = (v: number) => padT + innerH - (v / max) * innerH;
  const colors = series.map((s, i) => s.color ?? SERIES[i]);
  const r = 4;

  const bar = (x: number, top: number, bottom: number, color: string, roundTop: boolean, key: string) => {
    const h = Math.max(0, bottom - top);
    if (h <= 0) return null;
    const rr = roundTop ? Math.min(r, h) : 0;
    return <path key={key} d={`M${x},${bottom} V${top + rr} Q${x},${top} ${x + rr},${top} H${x + barW - rr} Q${x + barW},${top} ${x + barW},${top + rr} V${bottom} Z`} fill={color} />;
  };

  return (
    <div className={cn("space-y-3", className)}>
      {series.length > 1 && <Legend items={series.map((s, i) => ({ label: s.label, color: colors[i] }))} />}
      <div ref={setRef} className="relative" onMouseLeave={() => setHover(null)}>
        <svg width={w} height={height} role="img" aria-label={series.map((s) => s.label).join(", ")}>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={padL} x2={w} y1={y(t)} y2={y(t)} stroke="var(--grid)" strokeWidth={1} />
              <text x={padL - 8} y={y(t)} dy="0.32em" textAnchor="end" className="fill-subtle text-[10px] tabular">
                {format(t)}
              </text>
            </g>
          ))}
          {data.map((d, i) => {
            const cx = padL + band * i + band / 2;
            let acc = 0;
            return (
              <g key={d.label}>
                {hover === i && <rect x={padL + band * i + 2} y={padT} width={band - 4} height={innerH} rx={6} className="fill-surface-2" />}
                {d.values.map((v, si) => {
                  if (stacked) {
                    const bottom = y(acc) - (acc > 0 ? 2 : 0);
                    acc += v;
                    const isTop = si === d.values.length - 1 || d.values.slice(si + 1).every((x) => x === 0);
                    return bar(cx - barW / 2, y(acc), bottom, colors[si], isTop, `${i}-${si}`);
                  }
                  const x = cx - (groupN * barW + (groupN - 1) * 2) / 2 + si * (barW + 2);
                  return bar(x, y(v), y(0), colors[si], true, `${i}-${si}`);
                })}
                <text x={cx} y={height - 8} textAnchor="middle" className={cn("text-[10.5px]", hover === i ? "fill-foreground font-semibold" : "fill-muted")}>
                  {d.label}
                </text>
                <rect x={padL + band * i} y={0} width={band} height={height} fill="transparent" onMouseEnter={() => setHover(i)} />
              </g>
            );
          })}
        </svg>
        {hover !== null && (
          <Tip x={padL + band * hover + band / 2} y={y(stacked ? data[hover].values.reduce((a, b) => a + b, 0) : Math.max(...data[hover].values))} w={w}>
            <p className="mb-1 font-semibold text-foreground">{data[hover].sub ?? data[hover].label}</p>
            {data[hover].values.map((v, i) => (
              <p key={i} className="flex items-center gap-2 text-muted">
                <span className="size-2 rounded-sm" style={{ background: colors[i] }} />
                {series[i].label}
                <span className="ml-auto pl-3 font-semibold tabular text-foreground">{format(v)}</span>
              </p>
            ))}
          </Tip>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Line / area chart with crosshair
// ---------------------------------------------------------------------------
function AreaChartInner({ data, series, height = 220, format = compact, yMin, yMax, className }: { data: { label: string; values: number[]; sub?: string }[]; series: { label: string; color?: string }[]; height?: number; format?: (n: number) => string; yMin?: number; yMax?: number; className?: string }) {
  const { setRef, w } = useSize();
  const [hover, setHover] = useState<number | null>(null);
  const padL = 40;
  const padB = 26;
  const padT = 12;
  const innerW = Math.max(10, w - padL - 10);
  const innerH = height - padB - padT;
  const all = data.flatMap((d) => d.values);
  const lo = yMin ?? 0;
  const hi = yMax ?? niceMax(Math.max(...all));
  const x = (i: number) => padL + (data.length === 1 ? innerW / 2 : (i / (data.length - 1)) * innerW);
  const y = (v: number) => padT + innerH - ((v - lo) / (hi - lo || 1)) * innerH;
  const colors = series.map((s, i) => s.color ?? SERIES[i]);
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => lo + t * (hi - lo));
  const step = Math.ceil(data.length / Math.max(2, Math.floor(innerW / 64)));

  const paths = useMemo(
    () =>
      series.map((_, si) => {
        const pts = data.map((d, i) => [x(i), y(d.values[si])] as const);
        const line = pts.map(([px, py], i) => `${i ? "L" : "M"}${px},${py}`).join(" ");
        const area = `${line} L${pts[pts.length - 1][0]},${y(lo)} L${pts[0][0]},${y(lo)} Z`;
        return { line, area };
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data, series, w, hi, lo],
  );

  const onMove = (e: React.MouseEvent<SVGRectElement>) => {
    const rect = (e.target as SVGRectElement).getBoundingClientRect();
    const rel = e.clientX - rect.left;
    const i = Math.round((rel / innerW) * (data.length - 1));
    setHover(Math.max(0, Math.min(data.length - 1, i)));
  };

  return (
    <div className={cn("space-y-3", className)}>
      {series.length > 1 && <Legend items={series.map((s, i) => ({ label: s.label, color: colors[i] }))} />}
      <div ref={setRef} className="relative" onMouseLeave={() => setHover(null)}>
        <svg width={w} height={height} role="img" aria-label={series.map((s) => s.label).join(", ")}>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={padL} x2={w} y1={y(t)} y2={y(t)} stroke="var(--grid)" strokeWidth={1} />
              <text x={padL - 8} y={y(t)} dy="0.32em" textAnchor="end" className="fill-subtle text-[10px] tabular">
                {format(t)}
              </text>
            </g>
          ))}
          {data.map((d, i) =>
            i % step === 0 ? (
              <text key={d.label + i} x={x(i)} y={height - 8} textAnchor="middle" className="fill-muted text-[10.5px]">
                {d.label}
              </text>
            ) : null,
          )}
          {paths.map((p, si) => (
            <g key={si}>
              <path d={p.area} fill={colors[si]} opacity={0.1} />
              <path d={p.line} fill="none" stroke={colors[si]} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
            </g>
          ))}
          {hover !== null && (
            <g>
              <line x1={x(hover)} x2={x(hover)} y1={padT} y2={padT + innerH} stroke="hsl(var(--muted))" strokeOpacity={0.4} strokeWidth={1} />
              {series.map((_, si) => (
                <circle key={si} cx={x(hover)} cy={y(data[hover].values[si])} r={4.5} fill={colors[si]} stroke="hsl(var(--surface))" strokeWidth={2} />
              ))}
            </g>
          )}
          {/* end-point labels */}
          {series.length === 1 && data.length > 1 && hover === null && (
            <g>
              <circle cx={x(data.length - 1)} cy={y(data[data.length - 1].values[0])} r={4.5} fill={colors[0]} stroke="hsl(var(--surface))" strokeWidth={2} />
            </g>
          )}
          <rect x={padL} y={0} width={innerW} height={height - padB} fill="transparent" onMouseMove={onMove} />
        </svg>
        {hover !== null && (
          <Tip x={x(hover)} y={Math.min(...data[hover].values.map(y))} w={w}>
            <p className="mb-1 font-semibold text-foreground">{data[hover].sub ?? data[hover].label}</p>
            {data[hover].values.map((v, i) => (
              <p key={i} className="flex items-center gap-2 text-muted">
                <span className="size-2 rounded-full" style={{ background: colors[i] }} />
                {series[i].label}
                <span className="ml-auto pl-3 font-semibold tabular text-foreground">{format(v)}</span>
              </p>
            ))}
          </Tip>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Donut with center value
// ---------------------------------------------------------------------------
export function Donut({ data, size = 150, thickness = 18, center, format = compact }: { data: { label: string; value: number; color?: string }[]; size?: number; thickness?: number; center?: ReactNode; format?: (n: number) => string }) {
  const [hover, setHover] = useState<number | null>(null);
  const total = data.reduce((a, d) => a + d.value, 0) || 1;
  const r = size / 2 - thickness / 2;
  const c = 2 * Math.PI * r;
  const gap = data.length > 1 ? 2 : 0;
  let acc = 0;
  return (
    <div className="flex items-center gap-5">
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="hsl(var(--surface-2))" strokeWidth={thickness} />
          {data.map((d, i) => {
            const len = (d.value / total) * c;
            const dash = Math.max(0, len - gap);
            const el = <circle key={d.label} cx={size / 2} cy={size / 2} r={r} fill="none" stroke={d.color ?? SERIES[i]} strokeWidth={hover === i ? thickness + 3 : thickness} strokeDasharray={`${dash} ${c - dash}`} strokeDashoffset={-acc} className="cursor-pointer transition-[stroke-width] duration-150" onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} />;
            acc += len;
            return el;
          })}
        </svg>
        <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
          {hover !== null ? (
            <div>
              <p className="text-lg font-semibold tabular">{format(data[hover].value)}</p>
              <p className="text-[11px] text-muted">{data[hover].label}</p>
            </div>
          ) : (
            center
          )}
        </div>
      </div>
      <ul className="min-w-0 flex-1 space-y-1.5 text-[13px]">
        {data.map((d, i) => (
          <li key={d.label} className={cn("flex items-center gap-2 rounded-md px-1 transition-colors", hover === i && "bg-surface-2")} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
            <span className="size-2.5 shrink-0 rounded-[3px]" style={{ background: d.color ?? SERIES[i] }} />
            <span className="truncate text-muted">{d.label}</span>
            <span className="ml-auto font-semibold tabular">{Math.round((d.value / total) * 100)}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Sparkline & horizontal meter bars
// ---------------------------------------------------------------------------
export function Sparkline({ values, width = 96, height = 28, color = "var(--c1)" }: { values: number[]; width?: number; height?: number; color?: string }) {
  if (values.length < 2) return null;
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const pts = values.map((v, i) => [(i / (values.length - 1)) * (width - 4) + 2, height - 3 - ((v - lo) / (hi - lo || 1)) * (height - 6)]);
  const d = pts.map(([x, y], i) => `${i ? "L" : "M"}${x},${y}`).join(" ");
  return (
    <svg width={width} height={height} aria-hidden>
      <path d={`${d} L${pts[pts.length - 1][0]},${height} L${pts[0][0]},${height} Z`} fill={color} opacity={0.1} />
      <path d={d} fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={pts[pts.length - 1][0]} cy={pts[pts.length - 1][1]} r={3} fill={color} />
    </svg>
  );
}

function BarListInner({ items, format = compact, color = "var(--c2)" }: { items: { label: ReactNode; value: number; hint?: ReactNode }[]; format?: (n: number) => string; color?: string }) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <ul className="space-y-2.5">
      {items.map((i, idx) => (
        <li key={idx} className="group">
          <div className="mb-1 flex items-baseline justify-between gap-3 text-[13px]">
            <span className="truncate text-foreground/85">{i.label}</span>
            <span className="shrink-0 font-semibold tabular">
              {format(i.value)} {i.hint && <span className="font-normal text-muted">{i.hint}</span>}
            </span>
          </div>
          <div className="h-2 rounded-full bg-surface-2">
            <div className="h-full rounded-full transition-[width] duration-700 group-hover:opacity-80" style={{ width: `${(i.value / max) * 100}%`, background: color }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

export function ColumnChart(props: Parameters<typeof ColumnChartInner>[0]) {
  if (!props.data.length) return <ChartEmpty height={"height" in props ? (props as { height?: number }).height : undefined} />;
  return <ColumnChartInner {...props} />;
}

export function AreaChart(props: Parameters<typeof AreaChartInner>[0]) {
  if (!props.data.length) return <ChartEmpty height={"height" in props ? (props as { height?: number }).height : undefined} />;
  return <AreaChartInner {...props} />;
}

export function BarList(props: Parameters<typeof BarListInner>[0]) {
  if (!props.items.length) return <ChartEmpty height={"height" in props ? (props as { height?: number }).height : undefined} />;
  return <BarListInner {...props} />;
}

/** Shown in place of a chart when there is nothing to plot yet (new school, filters with no matches). */
export function ChartEmpty({ height = 160, label = "No data for this period yet" }: { height?: number; label?: string }) {
  return (
    <div className="grid place-items-center rounded-xl border border-dashed border-line text-xs text-muted" style={{ height }}>
      {label}
    </div>
  );
}
