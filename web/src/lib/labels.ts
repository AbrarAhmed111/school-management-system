import { SUBJECTS, CLASSES } from "@/lib/data/seed";
import type { PaymentMethod } from "@/lib/data/types";

export const subjectName = (code: string) => SUBJECTS.find((s) => s.code === code)?.name ?? code;
export const subjectColor = (code: string) => SUBJECTS.find((s) => s.code === code)?.color ?? "#64748b";
export const classOptions = CLASSES.map((c) => ({ value: c.id, label: c.name }));

export const METHOD_LABEL: Record<PaymentMethod, string> = {
  cash: "Cash",
  cheque: "Cheque",
  bank: "Bank deposit",
  online: "Online",
  easypaisa: "Easypaisa",
  jazzcash: "JazzCash",
  "1bill": "1Bill / PSID",
  card: "Card",
};

export const DAY_NAMES = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export const DAY_LONG = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** ISO date "2026-12-02" -> 0 (Mon) … 5 (Sat); Sunday -> 6. */
export const dayIndex = (iso: string) => (new Date(`${iso}T12:00:00Z`).getUTCDay() + 6) % 7;
