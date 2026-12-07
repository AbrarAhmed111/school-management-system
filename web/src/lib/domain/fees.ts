/**
 * Fee engine — pure functions. Mirrors the decisions register (D3–D15).
 * All amounts are whole rupees. Every discounted line rounds half-up before totalling.
 */

export type ConcessionType = "sibling" | "staff_child" | "orphan" | "kinship" | "merit" | "need_based" | "custom";

export interface ConcessionRule {
  id: string;
  type: ConcessionType;
  label: string;
  /** percent (0–100) or fixed rupee amount */
  mode: "percent" | "fixed";
  value: number;
  heads: string[]; // fee head codes it applies to
}

export interface FeeSettings {
  dueDay: number; // D6
  lateFineFlat: number;
  lateFinePerDay: number;
  lateFineCap: number;
  vacationDiscounts: Record<number, number>; // month (1-12) -> percent on tuition
  midMonthAdmissionCutoff: number; // D10 (15)
  midMonthAdmissionRate: number; // 50
  midMonthWithdrawalCutoff: number; // D11 (10)
  siblingPercents: [number, number]; // 2nd, 3rd+
  rounding: 1 | 5 | 10;
}

export const DEFAULT_FEE_SETTINGS: FeeSettings = {
  dueDay: 10,
  lateFineFlat: 100,
  lateFinePerDay: 10,
  lateFineCap: 500,
  vacationDiscounts: { 5: 25, 6: 50, 7: 50, 8: 25 },
  midMonthAdmissionCutoff: 15,
  midMonthAdmissionRate: 50,
  midMonthWithdrawalCutoff: 10,
  siblingPercents: [10, 15],
  rounding: 1,
};

export const DEFAULT_CONCESSIONS: ConcessionRule[] = [
  { id: "sib2", type: "sibling", label: "Sibling (2nd child)", mode: "percent", value: 10, heads: ["TUITION"] },
  { id: "sib3", type: "sibling", label: "Sibling (3rd+ child)", mode: "percent", value: 15, heads: ["TUITION"] },
  { id: "staff", type: "staff_child", label: "Staff Child", mode: "percent", value: 50, heads: ["TUITION"] },
  { id: "orphan", type: "orphan", label: "Orphan", mode: "percent", value: 100, heads: ["TUITION"] },
  { id: "kin", type: "kinship", label: "Kinship", mode: "percent", value: 25, heads: ["TUITION"] },
  { id: "merit25", type: "merit", label: "Merit 25% (80–89.99%)", mode: "percent", value: 25, heads: ["TUITION"] },
  { id: "merit50", type: "merit", label: "Merit 50% (90%+)", mode: "percent", value: 50, heads: ["TUITION"] },
];

/** Round half-up to nearest unit (1, 5 or 10). Works for negatives symmetric to zero. */
export function roundHalfUp(n: number, unit: 1 | 5 | 10 = 1) {
  const s = Math.sign(n) || 1;
  return (s * Math.floor(Math.abs(n) / unit + 0.5)) * unit;
}

export function concessionAmount(rule: ConcessionRule, gross: number) {
  const raw = rule.mode === "percent" ? (gross * rule.value) / 100 : rule.value;
  return Math.min(gross, roundHalfUp(raw));
}

/** D9 — highest single concession per head wins; never stacks. */
export function bestConcession(rules: ConcessionRule[], head: string, gross: number) {
  let best: { rule: ConcessionRule; amount: number } | null = null;
  for (const r of rules) {
    if (!r.heads.includes(head)) continue;
    const amt = concessionAmount(r, gross);
    if (!best || amt > best.amount) best = { rule: r, amount: amt };
  }
  return best;
}

/** D7 — eldest active child by DOB is first child (full fee). Returns 1-based order. */
export function siblingOrder<T extends { id: string; dob: string; active: boolean }>(children: T[], id: string) {
  const ordered = children.filter((c) => c.active).sort((a, b) => a.dob.localeCompare(b.dob));
  return ordered.findIndex((c) => c.id === id) + 1;
}

export function siblingRule(order: number, settings = DEFAULT_FEE_SETTINGS): ConcessionRule | null {
  if (order <= 1) return null;
  const v = order === 2 ? settings.siblingPercents[0] : settings.siblingPercents[1];
  return { id: order === 2 ? "sib2" : "sib3", type: "sibling", label: `Sibling (${order === 2 ? "2nd" : `${order}th`} child)`, mode: "percent", value: v, heads: ["TUITION"] };
}

export interface FeeLineInput {
  head: string;
  label: string;
  gross: number;
}

export interface ComputedLine extends FeeLineInput {
  concession: number;
  concessionLabel?: string;
  vacation: number;
  net: number;
}

/**
 * Compute challan lines for one month.
 * D12: vacation discount applies after concession, on remaining tuition only.
 */
export function computeMonthLines(
  lines: FeeLineInput[],
  rules: ConcessionRule[],
  month: number,
  settings = DEFAULT_FEE_SETTINGS,
): ComputedLine[] {
  return lines.map((l) => {
    const best = bestConcession(rules, l.head, l.gross);
    const concession = best?.amount ?? 0;
    const afterConcession = l.gross - concession;
    const vacPct = l.head === "TUITION" ? settings.vacationDiscounts[month] ?? 0 : 0;
    const vacation = roundHalfUp((afterConcession * vacPct) / 100);
    const net = Math.max(0, afterConcession - vacation);
    return { ...l, concession, concessionLabel: best?.rule.label, vacation, net };
  });
}

export const sumNet = (lines: { net: number }[]) => lines.reduce((s, l) => s + l.net, 0);

/** D10 — admission day ≤ 15: full month, else 50% tuition. */
export function admissionMonthTuition(tuition: number, admissionDay: number, settings = DEFAULT_FEE_SETTINGS) {
  return admissionDay <= settings.midMonthAdmissionCutoff ? tuition : roundHalfUp((tuition * settings.midMonthAdmissionRate) / 100);
}

/** D11 — last day ≤ 10: month waived, else billed in full. */
export function withdrawalMonthBilled(lastDay: number, settings = DEFAULT_FEE_SETTINGS) {
  return lastDay > settings.midMonthWithdrawalCutoff;
}

/** Move a due date forward past holidays/weekly-offs. */
export function shiftToWorkingDay(date: Date, isWorkingDay: (d: Date) => boolean) {
  const d = new Date(date);
  let guard = 0;
  while (!isWorkingDay(d) && guard++ < 30) d.setDate(d.getDate() + 1);
  return d;
}

export const defaultIsWorkingDay = (d: Date) => d.getDay() !== 0 && d.getDay() !== 6;

/**
 * D6 — late fine: flat + per-day after due date, capped per challan.
 * Computed once per challan, never per month inside a combined challan.
 */
export function lateFine(dueDate: Date, paidOn: Date, exempt: boolean, settings = DEFAULT_FEE_SETTINGS) {
  if (exempt) return 0;
  const ms = startOfDay(paidOn).getTime() - startOfDay(dueDate).getTime();
  const days = Math.floor(ms / 86_400_000);
  if (days <= 0) return 0;
  return Math.min(settings.lateFineCap, settings.lateFineFlat + settings.lateFinePerDay * days);
}

function startOfDay(d: Date) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

export interface Due {
  challanId: string;
  monthKey: string; // "2026-04"
  head: string;
  amount: number; // outstanding
  isFine?: boolean;
}

export interface Allocation {
  challanId: string;
  monthKey: string;
  head: string;
  amount: number;
}

/**
 * D5 — oldest unpaid month first; within a month, fee heads before the late fine.
 * Overpayment becomes advance credit, never lost.
 */
export function allocatePayment(dues: Due[], amount: number) {
  const ordered = [...dues].sort((a, b) => a.monthKey.localeCompare(b.monthKey) || Number(!!a.isFine) - Number(!!b.isFine));
  let remaining = Math.round(amount);
  const allocations: Allocation[] = [];
  for (const d of ordered) {
    if (remaining <= 0) break;
    if (d.amount <= 0) continue;
    const take = Math.min(d.amount, remaining);
    allocations.push({ challanId: d.challanId, monthKey: d.monthKey, head: d.head, amount: take });
    remaining -= take;
  }
  return { allocations, advanceCredit: remaining };
}

/** Bulk fee revision: percent or fixed, rounded to settings unit. */
export function reviseFee(amount: number, change: { mode: "percent" | "fixed"; value: number }, unit: 1 | 5 | 10 = 1) {
  const next = change.mode === "percent" ? amount * (1 + change.value / 100) : amount + change.value;
  return Math.max(0, roundHalfUp(next, unit));
}

/** Session months April → March. */
export const SESSION_MONTHS = [4, 5, 6, 7, 8, 9, 10, 11, 12, 1, 2, 3] as const;
export const MONTH_SHORT = ["", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const MONTH_LONG = ["", "January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** D13 — combined pairs billed on one challan. */
export const COMBINED_PAIRS: [number, number][] = [
  [1, 2],
  [6, 7],
];

export function sessionMonthKey(sessionStartYear: number, month: number) {
  const year = month >= 4 ? sessionStartYear : sessionStartYear + 1;
  return `${year}-${String(month).padStart(2, "0")}`;
}

/** Ageing bucket for recovery dashboard. */
export function ageingBucket(daysOverdue: number): "0–30" | "31–60" | "61–90" | "90+" {
  if (daysOverdue <= 30) return "0–30";
  if (daysOverdue <= 60) return "31–60";
  if (daysOverdue <= 90) return "61–90";
  return "90+";
}

/** Merit renewal band (M08). */
export function meritBand(previousPercent: number): 0 | 25 | 50 {
  if (previousPercent >= 90) return 50;
  if (previousPercent >= 80) return 25;
  return 0;
}
