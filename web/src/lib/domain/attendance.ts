/** Attendance rules — D19, D20, M13 edge cases. */

export type AttendanceStatus = "P" | "A" | "L" | "LV" | "HD" | "S" | "SU" | "SA";

export const ATTENDANCE_LABEL: Record<AttendanceStatus, string> = {
  P: "Present",
  A: "Absent",
  L: "Late",
  LV: "Leave",
  HD: "Half Day",
  S: "Sick",
  SU: "Suspended",
  SA: "School Activity",
};

export const ATTENDANCE_TONE: Record<AttendanceStatus, string> = {
  P: "bg-sage-500",
  A: "bg-danger",
  L: "bg-marigold-400",
  LV: "bg-info",
  HD: "bg-marigold-300",
  S: "bg-brand-300",
  SU: "bg-ink-600",
  SA: "bg-sage-100",
};

/** Statuses that count as attended for percentage. */
export const COUNTS_PRESENT: AttendanceStatus[] = ["P", "L", "SA", "HD"];

/** Percentage excluding holidays and days before admission (caller passes only valid days). HD counts half. */
export function attendancePercent(statuses: AttendanceStatus[]) {
  const counted = statuses.filter((s) => s !== "SU" && s !== "LV");
  if (!counted.length) return 100;
  const present = counted.reduce((sum, s) => sum + (s === "HD" ? 0.5 : COUNTS_PRESENT.includes(s) ? 1 : 0), 0);
  return Math.round((present / counted.length) * 1000) / 10;
}

/** D20 — below 75% in month or 3 consecutive absences. */
export function isChronic(statuses: AttendanceStatus[], threshold = 75, consecutive = 3) {
  let run = 0;
  let maxRun = 0;
  for (const s of statuses) {
    run = s === "A" ? run + 1 : 0;
    maxRun = Math.max(maxRun, run);
  }
  const p = attendancePercent(statuses);
  return { chronic: p < threshold || maxRun >= consecutive, percent: p, maxRun };
}

/** D19 — class teacher can edit until 12:00 local same day; later edits need VP approval. */
export function canEditWithoutApproval(markedDate: string, now = new Date(), cutoffHour = 12) {
  const today = now.toLocaleDateString("en-CA", { timeZone: "Asia/Karachi" });
  const hour = Number(now.toLocaleString("en-GB", { hour: "2-digit", hour12: false, timeZone: "Asia/Karachi" }));
  return markedDate === today && hour < cutoffHour;
}

/** Quiet hours: alerts only 08:00–20:00. Returns when an alert may be sent. */
export function alertSendTime(now = new Date(), start = 8, end = 20) {
  const h = now.getHours();
  if (h >= start && h < end) return now;
  const next = new Date(now);
  if (h >= end) next.setDate(next.getDate() + 1);
  next.setHours(start, 0, 0, 0);
  return next;
}
