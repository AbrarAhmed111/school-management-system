/**
 * Guard rails for the school's configurable rules (Configuration center + fee billing rules).
 * Returns a map of field → message; an empty map means the rules are safe to save.
 */
export interface RuleInput {
  dueDay?: number;
  lateFineFlat?: number;
  lateFinePerDay?: number;
  lateFineCap?: number;
  siblingSecond?: number;
  siblingThird?: number;
  reminderCapPerWeek?: number;
  chronicPercent?: number;
  passPercent?: number;
  quietStart?: string;
  quietEnd?: string;
  midMonthAdmissionCutoff?: number;
  midMonthWithdrawalCutoff?: number;
}

const whole = (n: unknown) => typeof n === "number" && Number.isFinite(n) && Number.isInteger(n);

export function validateRules(r: RuleInput): Record<string, string> {
  const e: Record<string, string> = {};
  const range = (k: keyof RuleInput, min: number, max: number, label = `Use ${min}–${max}`) => {
    const v = r[k];
    if (v === undefined) return;
    if (!whole(v) || (v as number) < min || (v as number) > max) e[k] = label;
  };
  range("dueDay", 1, 28, "Pick a day from 1 to 28 so every month has it");
  range("lateFineFlat", 0, 100000, "Enter 0 or more");
  range("lateFinePerDay", 0, 10000, "Enter 0 or more");
  range("lateFineCap", 0, 100000, "Enter 0 or more");
  range("siblingSecond", 0, 100);
  range("siblingThird", 0, 100);
  range("reminderCapPerWeek", 1, 5);
  range("chronicPercent", 1, 100);
  range("passPercent", 1, 100);
  range("midMonthAdmissionCutoff", 1, 31);
  range("midMonthWithdrawalCutoff", 1, 31);
  if (!e.lateFineCap && r.lateFineCap !== undefined && r.lateFineFlat !== undefined && r.lateFineCap > 0 && r.lateFineCap < r.lateFineFlat) e.lateFineCap = "Cap can't be lower than the flat fine";
  if (!e.siblingThird && r.siblingSecond !== undefined && r.siblingThird !== undefined && r.siblingThird < r.siblingSecond) e.siblingThird = "Usually at least the 2nd-child rate";
  if (r.quietStart && r.quietEnd && r.quietStart === r.quietEnd) e.quietStart = "Start and end can't be the same";
  return e;
}

export function validateConcession(mode: "percent" | "fixed", value: number): string | null {
  if (!Number.isFinite(value) || value <= 0) return "Enter a value above 0";
  if (mode === "percent" && value > 100) return "A percentage can't exceed 100";
  if (mode === "fixed" && value > 1_000_000) return "That amount looks too large";
  return null;
}
