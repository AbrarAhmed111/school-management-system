/**
 * In-memory mock database with localStorage persistence of user-made changes.
 * Generated data is deterministic (seed.ts); only deltas are persisted so the
 * payload stays small. Replace with the Supabase adapter once credentials exist.
 */
import { seed, hash01, TODAY, SCHOOL, FEE_STRUCTURE, subjectsForClass, mulberry32 } from "./seed";
import type { Student, Challan, Payment, AttendanceRecord, DiaryPost, Announcement, AwardSheet, AuditEntry, Job, LeaveRequest, Message, Inquiry, TimetableSlot, Staff } from "./types";
import { computeMonthLines, DEFAULT_FEE_SETTINGS, siblingOrder, siblingRule, DEFAULT_CONCESSIONS, sumNet, lateFine, SESSION_MONTHS, sessionMonthKey, type ConcessionRule } from "@/lib/domain/fees";
import type { AttendanceStatus } from "@/lib/domain/attendance";
import type { MarkState } from "@/lib/domain/grading";

const STORAGE_KEY = "smis.mock.v1";

interface Delta {
  students: Record<string, Student>;
  staff: Record<string, Staff>;
  payments: Payment[];
  challanOverrides: Record<string, Partial<Challan>>;
  extraChallans: Challan[];
  attendance: Record<string, AttendanceStatus>; // `${studentId}|${date}`
  attendanceSubmitted: Record<string, { by: string; at: string }>; // `${sectionId}|${date}`
  diary: DiaryPost[];
  announcements: Announcement[];
  awardSheets: Record<string, Partial<AwardSheet>>;
  audit: AuditEntry[];
  jobs: Job[];
  leaves: LeaveRequest[];
  messages: Message[];
  inquiries: Inquiry[];
  timetable: Record<string, Partial<TimetableSlot>>;
  receiptSeq: Record<string, number>;
  rollSeq: number;
  closings: Record<string, { by: string; at: string; counted: number; expected: number }>;
  /** Free-form state for admin modules (accounts, migration, system) keyed by module. */
  kv: Record<string, unknown>;
}

const emptyDelta = (): Delta => ({
  students: {},
  staff: {},
  payments: [],
  challanOverrides: {},
  extraChallans: [],
  attendance: {},
  attendanceSubmitted: {},
  diary: [],
  announcements: [],
  awardSheets: {},
  audit: [],
  jobs: [],
  leaves: [],
  messages: [],
  inquiries: [],
  timetable: {},
  receiptSeq: { C1: 4218, C2: 3907, ON: 1876 },
  rollSeq: 0,
  closings: {},
  kv: {},
});

let delta: Delta = emptyDelta();
let loaded = false;
let saveTimer: ReturnType<typeof setTimeout> | null = null;

function load() {
  if (loaded) return;
  loaded = true;
  if (typeof window === "undefined") return;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) delta = { ...emptyDelta(), ...JSON.parse(raw) };
  } catch {
    delta = emptyDelta();
  }
}

export function persist() {
  if (typeof window === "undefined") return;
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(delta));
    } catch {
      /* quota — ignore in demo */
    }
  }, 150);
}

export function resetDemoData() {
  delta = emptyDelta();
  studentsCache = null;
  challanCache.clear();
  if (typeof window !== "undefined") window.localStorage.removeItem(STORAGE_KEY);
}

export function getDelta() {
  load();
  return delta;
}

// ---------------------------------------------------------------------------
// Students
// ---------------------------------------------------------------------------
let studentsCache: Student[] | null = null;

export function allStudents(): Student[] {
  load();
  if (studentsCache) return studentsCache;
  const base = seed().students;
  const merged = base.map((s) => delta.students[s.id] ?? s);
  const extra = Object.values(delta.students).filter((s) => !base.some((b) => b.id === s.id));
  studentsCache = [...merged, ...extra];
  return studentsCache;
}

export function saveStudent(s: Student) {
  load();
  delta.students[s.id] = s;
  studentsCache = null;
  challanCache.delete(s.id);
  persist();
}

export function nextRollNo() {
  load();
  const max = Math.max(...allStudents().map((s) => s.rollNo).filter((n) => n < 9000 || n > 9100));
  delta.rollSeq = Math.max(delta.rollSeq, max) + 1;
  persist();
  return delta.rollSeq;
}

export function allStaff(): Staff[] {
  load();
  return seed().staff.map((s) => delta.staff[s.id] ?? s).concat(Object.values(delta.staff).filter((s) => !seed().staff.some((b) => b.id === s.id)));
}

export function saveStaff(s: Staff) {
  load();
  delta.staff[s.id] = s;
  persist();
}

// ---------------------------------------------------------------------------
// Concessions
// ---------------------------------------------------------------------------
export function concessionsFor(student: Student): ConcessionRule[] {
  const rules: ConcessionRule[] = [];
  const family = allStudents().filter((s) => s.familyId === student.familyId).map((s) => ({ id: s.id, dob: s.dob, active: s.status === "active" }));
  const sib = siblingRule(siblingOrder(family, student.id), DEFAULT_FEE_SETTINGS);
  if (sib) rules.push(sib);
  const byCat: Record<string, string> = { orphan: "orphan", staff_child: "staff", kinship: "kin" };
  if (byCat[student.category]) rules.push(DEFAULT_CONCESSIONS.find((c) => c.id === byCat[student.category])!);
  if (student.category === "merit") rules.push(DEFAULT_CONCESSIONS.find((c) => c.id === ((student.meritPercent ?? 0) >= 90 ? "merit50" : "merit25"))!);
  return rules;
}

export function isFineExempt(student: Student) {
  return student.category === "orphan";
}

// ---------------------------------------------------------------------------
// Challans — generated deterministically for Apr → current month.
// ---------------------------------------------------------------------------
const challanCache = new Map<string, Challan[]>();
const CURRENT_MONTH = Number(TODAY.slice(5, 7));
const billedMonths = () => {
  const idx = SESSION_MONTHS.indexOf(CURRENT_MONTH as (typeof SESSION_MONTHS)[number]);
  return SESSION_MONTHS.slice(0, idx + 1) as number[];
};

/** payer profile: 0 = on-time, 1 = late payer, 2 = defaulter (n months behind) */
export function payerProfile(studentId: string) {
  const h = hash01(studentId + "pay");
  if (h < 0.09) return { kind: 2 as const, behind: 1 + Math.floor(hash01(studentId + "b") * 4) };
  if (h < 0.25) return { kind: 1 as const, behind: 0 };
  return { kind: 0 as const, behind: 0 };
}

export function challansFor(studentId: string): Challan[] {
  load();
  if (challanCache.has(studentId)) return applyOverrides(challanCache.get(studentId)!, studentId);
  const st = allStudents().find((s) => s.id === studentId);
  if (!st) return [];
  const fs = FEE_STRUCTURE.find((f) => f.classId === st.classId)!;
  const rules = concessionsFor(st);
  const months = billedMonths();
  const profile = payerProfile(studentId);
  const list: Challan[] = [];
  const groups: number[][] = [];
  for (const m of months) {
    if (m === 7 && groups.length && groups[groups.length - 1][0] === 6) groups[groups.length - 1].push(7);
    else groups.push([m]);
  }
  const unpaidFrom = groups.length - profile.behind;
  groups.forEach((g, gi) => {
    const key = g.map((m) => sessionMonthKey(SCHOOL.sessionStartYear, m));
    const lines = g.flatMap((m) => {
      const base = [
        { head: "TUITION", label: `Tuition — ${monthName(m)}`, gross: fs.tuition },
        ...(fs.computerFee ? [{ head: "COMP", label: `Computer — ${monthName(m)}`, gross: fs.computerFee }] : []),
        ...(fs.labFee ? [{ head: "LAB", label: `Laboratory — ${monthName(m)}`, gross: fs.labFee }] : []),
        ...(st.transportRoute ? [{ head: "TRANSPORT", label: `Transport — ${monthName(m)}`, gross: 3500 }] : []),
        ...(m === 4 ? [{ head: "ANNUAL", label: "Annual / development fund", gross: fs.annualFund }] : []),
        ...(m === 11 && fs.examFee ? [{ head: "EXAM", label: "Mid-term examination fee", gross: fs.examFee }] : []),
      ];
      return computeMonthLines(base, rules, m, DEFAULT_FEE_SETTINGS);
    });
    const first = key[0];
    const issue = new Date(`${first}-01T09:00:00+05:00`);
    const due = new Date(`${first}-10T23:59:00+05:00`);
    const isCurrent = gi === groups.length - 1;
    const net = sumNet(lines);
    let paid = 0;
    let fine = 0;
    let status: Challan["status"] = "issued";
    const defaulted = profile.kind === 2 && gi >= unpaidFrom;
    if (isCurrent) {
      if (hash01(studentId + "early") < 0.22 && !defaulted) {
        paid = net;
        status = "paid";
      }
    } else if (!defaulted) {
      if (profile.kind === 1 && hash01(studentId + key[0]) < 0.6) {
        const paidOn = new Date(due);
        paidOn.setDate(paidOn.getDate() + 2 + Math.floor(hash01(studentId + "d" + key[0]) * 20));
        fine = lateFine(due, paidOn, isFineExempt(st));
      }
      paid = net + fine;
      status = "paid";
    } else if (hash01(studentId + "part" + key[0]) < 0.25) {
      paid = Math.round(net * 0.5);
      status = "partially_paid";
    }
    if (net === 0) status = "paid";
    list.push({
      id: `ch-${studentId}-${key[0]}`,
      number: `TSS-${key[0].replace("-", "")}-${st.rollNo}`,
      consumerNo: `1001${String(st.rollNo).padStart(6, "0")}${key[0].slice(5)}`,
      studentId,
      months: key,
      lines,
      arrears: 0,
      fine,
      total: net + fine,
      paid,
      status,
      issueDate: issue.toISOString(),
      dueDate: due.toISOString(),
      version: 1,
    });
  });
  challanCache.set(studentId, list);
  return applyOverrides(list, studentId);
}

function applyOverrides(list: Challan[], studentId: string) {
  const out = list.map((c) => (delta.challanOverrides[c.id] ? { ...c, ...delta.challanOverrides[c.id] } : c));
  return out.concat(delta.extraChallans.filter((c) => c.studentId === studentId));
}

export function overrideChallan(id: string, patch: Partial<Challan>) {
  load();
  delta.challanOverrides[id] = { ...(delta.challanOverrides[id] ?? {}), ...patch };
  persist();
}

export function addChallan(c: Challan) {
  load();
  delta.extraChallans.push(c);
  persist();
}

export const outstanding = (c: Challan) => (["cancelled", "superseded", "written_off"].includes(c.status) ? 0 : Math.max(0, c.total - c.paid));

export function studentBalance(studentId: string) {
  return challansFor(studentId).reduce((s, c) => s + outstanding(c), 0);
}

function monthName(m: number) {
  return ["", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][m];
}

// ---------------------------------------------------------------------------
// Payments — history derived from paid challans + new ones made in the app.
// ---------------------------------------------------------------------------
let derivedPayments: Payment[] | null = null;

export function allPayments(): Payment[] {
  load();
  if (!derivedPayments) {
    const out: Payment[] = [];
    let seqC1 = 1000;
    let seqC2 = 900;
    let seqOn = 400;
    for (const st of allStudents()) {
      if (st.status !== "active") continue;
      for (const c of challansFor(st.id)) {
        if (c.paid <= 0 || delta.challanOverrides[c.id]) continue;
        const h = hash01(c.id + "m");
        const method: Payment["method"] = h < 0.55 ? "cash" : h < 0.68 ? "bank" : h < 0.78 ? "1bill" : h < 0.88 ? "easypaisa" : h < 0.95 ? "jazzcash" : "card";
        const due = new Date(c.dueDate);
        const paidOn = new Date(due);
        paidOn.setDate(due.getDate() - 8 + Math.floor(hash01(c.id + "day") * (c.fine ? 26 : 9)));
        const today = new Date(`${TODAY}T15:00:00+05:00`);
        if (paidOn > today) paidOn.setTime(today.getTime() - Math.floor(hash01(c.id) * 1.5 * 86400000));
        paidOn.setHours(8 + Math.floor(hash01(c.id + "h") * 6), Math.floor(hash01(c.id + "mm") * 60));
        const online = !["cash", "bank"].includes(method);
        const counter = online ? "ON" : h < 0.3 ? "C1" : "C2";
        const seq = counter === "ON" ? ++seqOn : counter === "C1" ? ++seqC1 : ++seqC2;
        out.push({ id: `p-${c.id}`, receiptNo: `${counter}-${String(seq).padStart(6, "0")}`, studentId: st.id, challanIds: [c.id], amount: c.paid, method, collectedBy: online ? "Gateway" : counter === "C1" ? "Waseem Abbas" : "Rabia Noreen", counter, at: paidOn.toISOString(), status: "posted" });
      }
    }
    derivedPayments = out;
  }
  return [...derivedPayments, ...delta.payments];
}

export function nextReceipt(counter: "C1" | "C2" | "ON") {
  load();
  delta.receiptSeq[counter] = (delta.receiptSeq[counter] ?? 0) + 1;
  persist();
  return `${counter}-${String(delta.receiptSeq[counter]).padStart(6, "0")}`;
}

export function addPayment(p: Payment) {
  load();
  delta.payments.push(p);
  persist();
}

export function updatePayment(id: string, patch: Partial<Payment>) {
  load();
  const p = delta.payments.find((x) => x.id === id);
  if (p) Object.assign(p, patch);
  else if (derivedPayments) {
    const d = derivedPayments.find((x) => x.id === id);
    if (d) {
      Object.assign(d, patch);
    }
  }
  persist();
}

// ---------------------------------------------------------------------------
// Attendance
// ---------------------------------------------------------------------------
export function isWorkingDay(date: string) {
  const d = new Date(`${date}T12:00:00+05:00`);
  const dow = d.getUTCDay();
  if (dow === 0 || dow === 6) return false;
  const m = Number(date.slice(5, 7));
  const day = Number(date.slice(8, 10));
  if (m === 6 || m === 7 || (m === 8 && day < 14)) return false; // summer vacation
  if ((m === 12 && day >= 22) || (m === 1 && day <= 4)) return false; // winter vacation
  const holidays = ["2026-08-14", "2026-09-06", "2026-11-09", "2026-12-25", "2027-02-05", "2027-03-23", "2026-05-01", "2026-05-28"];
  return !holidays.includes(date);
}

export function attendanceStatus(studentId: string, date: string): AttendanceStatus | null {
  load();
  const o = delta.attendance[`${studentId}|${date}`];
  if (o) return o;
  if (date > TODAY || !isWorkingDay(date)) return null;
  const st = allStudents().find((s) => s.id === studentId);
  if (!st || date < st.admissionDate) return null;
  if (st.status === "suspended") return "SU";
  if (date === TODAY && !isSectionSubmitted(st.sectionId, date)) return null;
  const weak = hash01(studentId + "att") < 0.05;
  const h = hash01(studentId + date);
  const absentP = weak ? 0.2 : 0.035;
  if (h < absentP) return "A";
  if (h < absentP + 0.02) return "L";
  if (h < absentP + 0.03) return "LV";
  if (h < absentP + 0.034) return "S";
  return "P";
}

export function isSectionSubmitted(sectionId: string, date: string) {
  load();
  if (delta.attendanceSubmitted[`${sectionId}|${date}`]) return true;
  if (date < TODAY) return isWorkingDay(date);
  if (date > TODAY) return false;
  // Today: most sections already marked; demo section 7-B intentionally left for the teacher.
  if (sectionId === "g7-b") return false;
  return hash01(sectionId + date) < 0.82;
}

export function submittedInfo(sectionId: string, date: string) {
  load();
  return delta.attendanceSubmitted[`${sectionId}|${date}`] ?? (isSectionSubmitted(sectionId, date) ? { by: "Class teacher", at: `${date}T08:${String(10 + Math.floor(hash01(sectionId) * 40)).padStart(2, "0")}:00+05:00` } : null);
}

export function setAttendance(records: AttendanceRecord[], sectionId: string, date: string, by: string) {
  load();
  for (const r of records) delta.attendance[`${r.studentId}|${r.date}`] = r.status;
  delta.attendanceSubmitted[`${sectionId}|${date}`] = { by, at: new Date().toISOString() };
  persist();
}

export function workingDaysBetween(from: string, to: string) {
  const out: string[] = [];
  const d = new Date(`${from}T12:00:00Z`);
  const end = new Date(`${to}T12:00:00Z`);
  while (d <= end) {
    const iso = d.toISOString().slice(0, 10);
    if (isWorkingDay(iso)) out.push(iso);
    d.setUTCDate(d.getUTCDate() + 1);
  }
  return out;
}

// ---------------------------------------------------------------------------
// Award sheets (marks) — generated from student ability + noise.
// ---------------------------------------------------------------------------
export function awardSheet(examId: string, sectionId: string, subject: string): AwardSheet {
  load();
  const id = `${examId}|${sectionId}|${subject}`;
  const students = allStudents().filter((s) => s.sectionId === sectionId && s.status === "active");
  const max = examId.startsWith("ex-m") ? 25 : 100;
  const exam = seed().exams.find((e) => e.id === examId);
  const timetable = seed().timetable.find((t) => t.sectionId === sectionId && t.subject === subject && t.teacherId);
  let state: MarkState = exam?.status === "published" ? "published" : exam?.status === "marking" ? (["open", "submitted", "verified", "locked"] as MarkState[])[Math.floor(hash01(id) * 4)] : "open";
  const marks: Record<string, number | "A" | null> = {};
  const rnd = mulberry32(Math.floor(hash01(id) * 1e9));
  for (const s of students) {
    if (exam && (exam.status === "planning" || exam.status === "scheduled")) {
      marks[s.id] = null;
      continue;
    }
    if (state === "open" && rnd() < 0.35) {
      marks[s.id] = null;
      continue;
    }
    if (rnd() < 0.015) {
      marks[s.id] = "A";
      continue;
    }
    const ability = (s.meritPercent ?? 70) / 100;
    const v = Math.max(0, Math.min(max, Math.round(max * (ability + (rnd() - 0.5) * 0.3))));
    marks[s.id] = v;
  }
  const ov = delta.awardSheets[id];
  if (ov?.state) state = ov.state;
  return { id, examId, sectionId, subject, maxMarks: max, teacherId: timetable?.teacherId ?? "st013", state, marks: { ...marks, ...(ov?.marks ?? {}) }, updatedAt: ov?.updatedAt ?? `${exam?.endDate ?? TODAY}T14:00:00+05:00` };
}

export function saveAwardSheet(id: string, patch: Partial<AwardSheet>) {
  load();
  const prev = delta.awardSheets[id] ?? {};
  delta.awardSheets[id] = { ...prev, ...patch, marks: { ...(prev.marks ?? {}), ...(patch.marks ?? {}) }, updatedAt: new Date().toISOString() };
  persist();
}

export function subjectsOfSection(sectionId: string) {
  const sec = seed().sections.find((s) => s.id === sectionId)!;
  return subjectsForClass(sec.classId);
}

// ---------------------------------------------------------------------------
// Simple collections
// ---------------------------------------------------------------------------
export function pushAudit(e: Omit<AuditEntry, "id" | "at" | "ip">) {
  load();
  delta.audit.unshift({ ...e, id: `au${Date.now()}${Math.floor(Math.random() * 1000)}`, at: new Date().toISOString(), ip: "192.168.10.24" });
  persist();
}

export { TODAY };
