/** Grading, ranking and promotion — D23–D28. */

export type Letter = "A+" | "A" | "B" | "C" | "D" | "E" | "F";
export type Descriptive = "Excellent" | "Very Good" | "Good" | "Needs Improvement";

export const GRADE_BANDS: { letter: Letter; min: number }[] = [
  { letter: "A+", min: 90 },
  { letter: "A", min: 80 },
  { letter: "B", min: 70 },
  { letter: "C", min: 60 },
  { letter: "D", min: 50 },
  { letter: "E", min: 33 },
  { letter: "F", min: 0 },
];

export const PASS_PERCENT = 33;

export function letterGrade(percent: number): Letter {
  for (const b of GRADE_BANDS) if (percent >= b.min) return b.letter;
  return "F";
}

export function descriptiveGrade(percent: number): Descriptive {
  if (percent >= 85) return "Excellent";
  if (percent >= 70) return "Very Good";
  if (percent >= 50) return "Good";
  return "Needs Improvement";
}

export const gradeTone: Record<Letter, string> = {
  "A+": "text-sage-600 bg-sage-50",
  A: "text-sage-600 bg-sage-50",
  B: "text-info bg-info/10",
  C: "text-info bg-info/10",
  D: "text-warning bg-warning/10",
  E: "text-warning bg-warning/10",
  F: "text-danger bg-danger/10",
};

/**
 * Standard competition ranking (1, 2, 2, 4). Entries with null score are excluded (absent from all papers).
 */
export function competitionRank<T>(items: T[], score: (t: T) => number | null): Map<T, number> {
  const scored = items.filter((i) => score(i) !== null).sort((a, b) => (score(b) as number) - (score(a) as number));
  const ranks = new Map<T, number>();
  let prev: number | null = null;
  let prevRank = 0;
  scored.forEach((item, idx) => {
    const s = score(item) as number;
    const rank = prev !== null && s === prev ? prevRank : idx + 1;
    ranks.set(item, rank);
    prev = s;
    prevRank = rank;
  });
  return ranks;
}

export type PromotionOutcome = "promoted" | "promoted-conditionally" | "detained" | "graduated";

/** D25 — pass 33% per subject; 0 fails promoted, 1–2 conditional, 3+ detained. */
export function promotionOutcome(subjectPercents: number[], isFinalGrade = false): PromotionOutcome {
  const fails = subjectPercents.filter((p) => p < PASS_PERCENT).length;
  if (fails >= 3) return "detained";
  if (isFinalGrade) return "graduated";
  if (fails >= 1) return "promoted-conditionally";
  return "promoted";
}

/** D26 — monthly 10%, mid-term 30%, final 60%. Missing components re-weight proportionally. */
export function cumulativePercent(parts: { monthly?: number | null; mid?: number | null; final?: number | null }, weights = { monthly: 10, mid: 30, final: 60 }) {
  let total = 0;
  let w = 0;
  if (parts.monthly != null) {
    total += parts.monthly * weights.monthly;
    w += weights.monthly;
  }
  if (parts.mid != null) {
    total += parts.mid * weights.mid;
    w += weights.mid;
  }
  if (parts.final != null) {
    total += parts.final * weights.final;
    w += weights.final;
  }
  return w ? Math.round((total / w) * 100) / 100 : null;
}

export type MarkState = "open" | "submitted" | "verified" | "locked" | "published";

export const MARK_FLOW: MarkState[] = ["open", "submitted", "verified", "locked", "published"];

/** Validate a cell entry for an award sheet. Blank ≠ zero. */
export function validateMark(raw: string, max: number, allowDecimal = false): { ok: true; value: number | null | "A" } | { ok: false; error: string } {
  const v = raw.trim().toUpperCase();
  if (v === "") return { ok: true, value: null };
  if (v === "A" || v === "ABS") return { ok: true, value: "A" };
  if (!/^\d+(\.\d+)?$/.test(v)) return { ok: false, error: "Numbers only, or A for absent" };
  const n = Number(v);
  if (!allowDecimal && !Number.isInteger(n)) return { ok: false, error: "Whole marks only" };
  if (n > max) return { ok: false, error: `Max is ${max}` };
  return { ok: true, value: n };
}

/** Marks anomaly heuristics (M29 marks anomaly check, deterministic part). */
export function markAnomalies(values: (number | null | "A")[], max: number) {
  const nums = values.filter((v): v is number => typeof v === "number");
  if (nums.length < 5) return [];
  const mean = nums.reduce((s, n) => s + n, 0) / nums.length;
  const sd = Math.sqrt(nums.reduce((s, n) => s + (n - mean) ** 2, 0) / nums.length) || 1;
  const flags: { index: number; reason: string }[] = [];
  values.forEach((v, i) => {
    if (typeof v !== "number") return;
    if (Math.abs(v - mean) > 2.5 * sd) flags.push({ index: i, reason: `Unusual vs class (avg ${mean.toFixed(0)})` });
    const swapped = Number(String(v).split("").reverse().join(""));
    if (String(v).length === 2 && swapped <= max && Math.abs(swapped - mean) < Math.abs(v - mean) - 2 * sd) flags.push({ index: i, reason: `Possible digit swap (${swapped}?)` });
  });
  const counts = new Map<number, number>();
  nums.forEach((n) => counts.set(n, (counts.get(n) ?? 0) + 1));
  counts.forEach((c, n) => {
    if (c >= Math.max(6, nums.length * 0.3)) values.forEach((v, i) => v === n && flags.push({ index: i, reason: `Same mark (${n}) on ${c} students` }));
  });
  return flags;
}
