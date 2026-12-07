/**
 * Mock repository — same signatures the Supabase adapter implements.
 * Every function is async so screens are written against a real network shape.
 */
import { seed, SCHOOL, TODAY, FEE_HEADS, FEE_STRUCTURE, SUBJECTS, ROOMS, PERIODS, subjectsForClass, hash01, CLASSES } from "./seed";
import * as db from "./store";
import type { Student, StudentFilters, Paginated, Challan, Payment, AttendanceRecord, DiaryPost, Announcement, AuditEntry, Job, LeaveRequest, Message, Inquiry, AwardSheet, TimetableSlot, ExamPaper, Staff, PaymentMethod } from "./types";
import type { AttendanceStatus } from "@/lib/domain/attendance";
import { attendancePercent, isChronic } from "@/lib/domain/attendance";
import { allocatePayment, ageingBucket, computeMonthLines, DEFAULT_FEE_SETTINGS, sumNet, reviseFee, type Due, admissionMonthTuition } from "@/lib/domain/fees";
import { competitionRank, letterGrade, promotionOutcome, type MarkState, MARK_FLOW } from "@/lib/domain/grading";
import { normalizeName, normalizePhone } from "@/lib/utils";

const isBrowser = typeof window !== "undefined";
const delay = (ms = 140) => (isBrowser ? new Promise((r) => setTimeout(r, ms + Math.random() * 80)) : Promise.resolve());

const sectionLabel = (id: string) => {
  const s = seed().sections.find((x) => x.id === id);
  if (!s) return id;
  const c = CLASSES.find((x) => x.id === s.classId)!;
  return `${c.short === c.name ? c.name : c.level === "pre_primary" ? c.name : c.short}-${s.name}`;
};
export const labelSection = sectionLabel;
export const labelClass = (id: string) => CLASSES.find((c) => c.id === id)?.name ?? id;
export const staffName = (id: string | null | undefined) => (id ? db.allStaff().find((s) => s.id === id)?.name ?? "—" : "Unassigned");

// ===========================================================================
// School structure
// ===========================================================================
export const school = {
  async profile() {
    return SCHOOL;
  },
  async structure() {
    const s = seed();
    return { classes: s.classes, sections: s.sections, subjects: SUBJECTS, rooms: ROOMS, periods: PERIODS, feeHeads: FEE_HEADS, feeStructure: FEE_STRUCTURE };
  },
  async events() {
    await delay(60);
    return [...seed().events].sort((a, b) => a.date.localeCompare(b.date));
  },
};

// ===========================================================================
// Students (M03, M04, M05, M06)
// ===========================================================================
function matches(s: Student, f: StudentFilters) {
  if (f.classId && s.classId !== f.classId) return false;
  if (f.sectionId && s.sectionId !== f.sectionId) return false;
  if (f.status && f.status !== "all" && s.status !== f.status) return false;
  if (!f.status && s.status !== "active" && s.status !== "suspended") return false;
  if (f.gender && f.gender !== "all" && s.gender !== f.gender) return false;
  if (f.category && f.category !== "all" && s.category !== f.category) return false;
  if (f.q) {
    const q = f.q.trim();
    if (/^\d+$/.test(q)) {
      const digits = q;
      if (!(String(s.rollNo).startsWith(digits) || s.phone.includes(digits) || s.fatherCnic.includes(digits) || (s.bForm ?? "").includes(digits))) return false;
    } else {
      const nq = normalizeName(q);
      const hay = normalizeName(`${s.name} ${s.fatherName} ${s.motherName}`) + " " + (s.nameUrdu ?? "");
      if (!nq.split(" ").every((part) => hay.includes(part))) return false;
    }
  }
  return true;
}

export const students = {
  async list(filters: StudentFilters = {}, cursor = 0, limit = 5000): Promise<Paginated<Student>> {
    await delay();
    const rows = db.allStudents().filter((s) => matches(s, filters)).sort((a, b) => a.rollNo - b.rollNo);
    const page = rows.slice(cursor, cursor + limit);
    return { rows: page, total: rows.length, nextCursor: cursor + limit < rows.length ? cursor + limit : null };
  },
  /** Instant lookup used by the command bar and counter — no artificial delay. */
  async search(q: string, limit = 8) {
    if (!q.trim()) return [];
    const all = db.allStudents();
    const exact = /^\d+$/.test(q) ? all.filter((s) => s.rollNo === Number(q)) : [];
    const rest = all.filter((s) => matches(s, { q, status: "all" }) && !exact.includes(s));
    return [...exact, ...rest].slice(0, limit);
  },
  async get(id: string) {
    await delay(90);
    return db.allStudents().find((s) => s.id === id) ?? null;
  },
  async byRoll(roll: number) {
    return db.allStudents().find((s) => s.rollNo === roll) ?? null;
  },
  async family(familyId: string) {
    const kids = db.allStudents().filter((s) => s.familyId === familyId);
    const guardians = seed().guardians.filter((g) => g.familyId === familyId);
    return { kids, guardians };
  },
  async profile(id: string) {
    await delay(120);
    const s = db.allStudents().find((x) => x.id === id);
    if (!s) return null;
    const fam = await students.family(s.familyId);
    const challans = db.challansFor(id);
    const balance = db.studentBalance(id);
    const days = db.workingDaysBetween("2026-04-01", TODAY);
    const statuses = days.map((d) => db.attendanceStatus(id, d)).filter(Boolean) as AttendanceStatus[];
    const results = academics.studentResults(id);
    return { student: s, ...fam, challans, balance, attendance: { percent: attendancePercent(statuses), days: statuses.length, absent: statuses.filter((x) => x === "A").length, late: statuses.filter((x) => x === "L").length }, results, concessions: db.concessionsFor(s) };
  },
  async duplicates(input: { bForm?: string; fatherCnic?: string; phone?: string; name?: string }) {
    const all = db.allStudents();
    const byBForm = input.bForm ? all.filter((s) => s.bForm && s.bForm === input.bForm!.replace(/\D/g, "")) : [];
    const siblings = input.fatherCnic || input.phone ? all.filter((s) => (input.fatherCnic && s.fatherCnic === input.fatherCnic.replace(/\D/g, "")) || (input.phone && s.phone === normalizePhone(input.phone))) : [];
    return { byBForm, siblings };
  },
  async admit(input: Omit<Student, "id" | "rollNo" | "status" | "familyId"> & { familyId?: string }) {
    await delay(250);
    const rollNo = db.nextRollNo();
    const s: Student = { ...input, id: `s${rollNo}`, rollNo, status: "active", familyId: input.familyId ?? `fam-n${rollNo}` };
    db.saveStudent(s);
    db.pushAudit({ actor: "Kashif Mehmood", role: "Registrar", action: "admission.create", entity: "student", entityId: String(rollNo), after: `${s.name} → ${sectionLabel(s.sectionId)}` });
    messaging.queue({ to: s.phone, channel: "whatsapp", template: "welcome", body: `Welcome to ${SCHOOL.name}! ${s.name} has been admitted to ${sectionLabel(s.sectionId)} with roll number ${rollNo}. Orientation: Monday 8:00 AM.` });
    return s;
  },
  async update(s: Student, reason?: string) {
    await delay(150);
    const prev = db.allStudents().find((x) => x.id === s.id);
    db.saveStudent(s);
    db.pushAudit({ actor: "Kashif Mehmood", role: "Registrar", action: "student.update", entity: "student", entityId: String(s.rollNo), before: prev ? `${prev.sectionId}/${prev.status}/${prev.phone}` : undefined, after: `${s.sectionId}/${s.status}/${s.phone}`, reason });
    return s;
  },
  async withdraw(id: string, info: { reason: string; lastDay: string; destination: string }) {
    await delay(200);
    const s = db.allStudents().find((x) => x.id === id)!;
    db.saveStudent({ ...s, status: "withdrawn" });
    db.challansFor(id)
      .filter((c) => c.months[0] > TODAY.slice(0, 7) && c.status === "issued")
      .forEach((c) => db.overrideChallan(c.id, { status: "cancelled" }));
    db.pushAudit({ actor: "Kashif Mehmood", role: "Registrar", action: "student.withdraw", entity: "student", entityId: String(s.rollNo), after: `withdrawn — ${info.reason}`, reason: info.reason });
    return true;
  },
  async promote(sectionIds: string[], outcomes: Record<string, "promoted" | "promoted-conditionally" | "detained" | "graduated">, mapping: Record<string, string>) {
    await delay(400);
    let promoted = 0;
    let skipped = 0;
    for (const s of db.allStudents().filter((x) => sectionIds.includes(x.sectionId) && x.status === "active")) {
      const o = outcomes[s.id] ?? "promoted";
      if (o === "detained") {
        skipped++;
        continue;
      }
      if (o === "graduated") {
        db.saveStudent({ ...s, status: "graduated" });
      } else {
        const target = mapping[s.sectionId];
        if (!target) {
          skipped++;
          continue;
        }
        const tsec = seed().sections.find((x) => x.id === target)!;
        db.saveStudent({ ...s, sectionId: target, classId: tsec.classId });
      }
      promoted++;
    }
    db.pushAudit({ actor: "Kashif Mehmood", role: "Registrar", action: "promotion.batch", entity: "enrollment", entityId: sectionIds.join(","), after: `${promoted} promoted, ${skipped} kept` });
    return { promoted, skipped };
  },
};

// ===========================================================================
// Staff (M20, M31)
// ===========================================================================
export const staff = {
  async list() {
    await delay();
    return db.allStaff();
  },
  async get(id: string) {
    await delay(80);
    return db.allStaff().find((s) => s.id === id) ?? null;
  },
  async save(s: Staff) {
    await delay(150);
    db.saveStaff(s);
    db.pushAudit({ actor: "Haroon Rasheed", role: "Super Admin", action: "staff.update", entity: "staff", entityId: s.id, after: `${s.name} — ${s.status}` });
    return s;
  },
  async assignments(staffId: string) {
    const slots = timetableData().filter((t) => t.teacherId === staffId);
    const sections = [...new Set(slots.map((s) => s.sectionId))];
    const classTeacherOf = seed().sections.filter((s) => s.classTeacherId === staffId).map((s) => s.id);
    return { sections, subjects: [...new Set(slots.map((s) => s.subject))], periodsPerWeek: slots.length, classTeacherOf };
  },
  checkins(staffId: string, month = TODAY.slice(0, 7)) {
    const days = db.workingDaysBetween(`${month}-01`, TODAY);
    return days.map((d) => {
      const h = hash01(staffId + d);
      const absent = h < 0.03;
      const inMin = 7 * 60 + 30 + Math.floor(h * 40);
      return { date: d, in: absent ? null : `${String(Math.floor(inMin / 60)).padStart(2, "0")}:${String(inMin % 60).padStart(2, "0")}`, out: absent ? null : `14:${String(5 + Math.floor(h * 40)).padStart(2, "0")}`, note: absent ? "Casual leave" : h > 0.96 ? "Forgot to check in — self-marked" : undefined };
    });
  },
};

// ===========================================================================
// Fees (M08–M12)
// ===========================================================================
export const fees = {
  async challans(studentId: string) {
    await delay(80);
    return db.challansFor(studentId);
  },
  /** Counter lookup by roll no — instant. */
  async counter(roll: number) {
    const s = db.allStudents().find((x) => x.rollNo === roll);
    if (!s) return null;
    const family = db.allStudents().filter((x) => x.familyId === s.familyId && x.id !== s.id);
    return { student: s, challans: db.challansFor(s.id), balance: db.studentBalance(s.id), siblings: family.map((f) => ({ student: f, balance: db.studentBalance(f.id) })) };
  },
  async collect(input: { studentIds: string[]; amount: number; method: PaymentMethod; counter: "C1" | "C2" | "ON"; cashier: string; reference?: string }) {
    await delay(220);
    const receiptNo = db.nextReceipt(input.counter);
    let remaining = input.amount;
    const touched: string[] = [];
    const allocationsOut: { studentId: string; challanId: string; amount: number; head: string; monthKey: string }[] = [];
    for (const sid of input.studentIds) {
      const dues: Due[] = db
        .challansFor(sid)
        .filter((c) => db.outstanding(c) > 0)
        .map((c) => ({ challanId: c.id, monthKey: c.months[0], head: "ALL", amount: db.outstanding(c) }));
      const { allocations, advanceCredit } = allocatePayment(dues, remaining);
      for (const a of allocations) {
        const c = db.challansFor(sid).find((x) => x.id === a.challanId)!;
        const paid = c.paid + a.amount;
        db.overrideChallan(c.id, { paid, status: paid >= c.total ? "paid" : "partially_paid" });
        touched.push(c.id);
        allocationsOut.push({ studentId: sid, ...a });
      }
      remaining = advanceCredit;
    }
    const payment: Payment = { id: `pay${Date.now()}`, receiptNo, studentId: input.studentIds[0], challanIds: touched, amount: input.amount, method: input.method, collectedBy: input.cashier, counter: input.counter, at: new Date().toISOString(), status: "posted" };
    db.addPayment(payment);
    db.pushAudit({ actor: input.cashier, role: input.counter === "ON" ? "Gateway" : "Cashier", action: "payment.collect", entity: "receipt", entityId: receiptNo, after: `PKR ${input.amount} · ${input.method}` });
    return { payment, allocations: allocationsOut, advanceCredit: remaining };
  },
  async requestReversal(paymentId: string, reason: string, by: string) {
    await delay(150);
    db.updatePayment(paymentId, { status: "pending_reversal", reversalReason: reason });
    db.pushAudit({ actor: by, role: "Cashier", action: "payment.reversal_requested", entity: "receipt", entityId: paymentId, reason, sensitive: true });
  },
  async approveReversal(paymentId: string, approver: string) {
    await delay(150);
    const p = db.allPayments().find((x) => x.id === paymentId);
    if (!p) return;
    db.updatePayment(paymentId, { status: "reversed" });
    for (const cid of p.challanIds) {
      const c = db.challansFor(p.studentId).find((x) => x.id === cid);
      if (c) db.overrideChallan(cid, { paid: Math.max(0, c.paid - p.amount), status: "issued" });
    }
    db.pushAudit({ actor: approver, role: "Accountant", action: "payment.reversed", entity: "receipt", entityId: p.receiptNo, before: `PKR ${p.amount}`, after: "reversed", reason: p.reversalReason, sensitive: true });
  },
  async payments(filter: { date?: string; from?: string; to?: string; counter?: string } = {}) {
    await delay(100);
    return db
      .allPayments()
      .filter((p) => (!filter.date || p.at.slice(0, 10) === filter.date) && (!filter.from || p.at.slice(0, 10) >= filter.from) && (!filter.to || p.at.slice(0, 10) <= filter.to) && (!filter.counter || p.counter === filter.counter))
      .sort((a, b) => b.at.localeCompare(a.at));
  },
  async dailyClosing(date: string) {
    const ps = (await fees.payments({ date })).filter((p) => p.status !== "reversed");
    const by = (k: (p: Payment) => string) => ps.reduce<Record<string, number>>((acc, p) => ((acc[k(p)] = (acc[k(p)] ?? 0) + p.amount), acc), {});
    return { date, total: ps.reduce((s, p) => s + p.amount, 0), count: ps.length, byMethod: by((p) => p.method), byCounter: by((p) => p.counter), payments: ps, closing: db.getDelta().closings[date] ?? null };
  },
  async closeDay(date: string, counted: number, expected: number, by: string) {
    await delay(200);
    db.getDelta().closings[date] = { by, at: new Date().toISOString(), counted, expected };
    db.persist();
    db.pushAudit({ actor: by, role: "Cashier", action: "closing.submit", entity: "cash_closing", entityId: date, after: `counted ${counted} / expected ${expected}`, sensitive: counted !== expected });
  },
  async defaulters(filter: { classId?: string; sectionId?: string; minDays?: number; month?: string } = {}) {
    await delay(120);
    const today = new Date(`${TODAY}T12:00:00+05:00`);
    const rows = [];
    for (const s of db.allStudents()) {
      if (s.status !== "active" && s.status !== "withdrawn") continue;
      if (filter.classId && s.classId !== filter.classId) continue;
      if (filter.sectionId && s.sectionId !== filter.sectionId) continue;
      const open = db.challansFor(s.id).filter((c) => db.outstanding(c) > 0 && new Date(c.dueDate) < today && (!filter.month || c.months.includes(filter.month)));
      if (!open.length) continue;
      const amount = open.reduce((a, c) => a + db.outstanding(c), 0);
      const oldest = open.reduce((a, c) => (c.dueDate < a ? c.dueDate : a), open[0].dueDate);
      const days = Math.floor((today.getTime() - new Date(oldest).getTime()) / 86400000);
      if (filter.minDays && days < filter.minDays) continue;
      rows.push({ student: s, amount, months: open.flatMap((c) => c.months), days, bucket: ageingBucket(days), stage: days > 90 ? "Final notice" : days > 60 ? "Meeting with Principal" : days > 30 ? "Reminder 2" : "Reminder 1" });
    }
    return rows.sort((a, b) => b.amount - a.amount);
  },
  async summary() {
    await delay(100);
    const ps = db.allPayments().filter((p) => p.status !== "reversed");
    const monthKey = TODAY.slice(0, 7);
    const thisMonth = ps.filter((p) => p.at.startsWith(monthKey));
    const today = ps.filter((p) => p.at.startsWith(TODAY));
    let billedThisMonth = 0;
    let outstandingTotal = 0;
    let concessions = 0;
    for (const s of db.allStudents()) {
      if (s.status !== "active") continue;
      for (const c of db.challansFor(s.id)) {
        if (c.months.includes(monthKey)) billedThisMonth += c.total;
        outstandingTotal += db.outstanding(c);
        concessions += c.lines.reduce((a, l) => a + l.concession, 0);
      }
    }
    const byMonth: Record<string, number> = {};
    ps.forEach((p) => (byMonth[p.at.slice(0, 7)] = (byMonth[p.at.slice(0, 7)] ?? 0) + p.amount));
    const methods: Record<string, number> = {};
    thisMonth.forEach((p) => (methods[p.method] = (methods[p.method] ?? 0) + p.amount));
    const last14: { date: string; amount: number; online: number }[] = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date(`${TODAY}T12:00:00Z`);
      d.setUTCDate(d.getUTCDate() - i);
      const iso = d.toISOString().slice(0, 10);
      const dayPs = ps.filter((p) => p.at.startsWith(iso));
      last14.push({ date: iso, amount: dayPs.reduce((a, p) => a + p.amount, 0), online: dayPs.filter((p) => p.counter === "ON").reduce((a, p) => a + p.amount, 0) });
    }
    return { today: today.reduce((a, p) => a + p.amount, 0), todayCount: today.length, month: thisMonth.reduce((a, p) => a + p.amount, 0), billedThisMonth, outstanding: outstandingTotal, concessions, byMonth, methods, last14 };
  },
  async generateBatch(scope: { classIds: string[]; month: number }) {
    const targets = db.allStudents().filter((s) => s.status === "active" && scope.classIds.includes(s.classId));
    const monthKey = `${scope.month >= 4 ? SCHOOL.sessionStartYear : SCHOOL.sessionStartYear + 1}-${String(scope.month).padStart(2, "0")}`;
    let created = 0;
    let skipped = 0;
    let waived = 0;
    let total = 0;
    for (const s of targets) {
      if (db.challansFor(s.id).some((c) => c.months.includes(monthKey) && !["cancelled", "superseded"].includes(c.status))) {
        skipped++;
        continue;
      }
      const fs = FEE_STRUCTURE.find((f) => f.classId === s.classId)!;
      const lines = computeMonthLines([{ head: "TUITION", label: "Tuition", gross: fs.tuition }, ...(fs.computerFee ? [{ head: "COMP", label: "Computer", gross: fs.computerFee }] : []), ...(fs.labFee ? [{ head: "LAB", label: "Laboratory", gross: fs.labFee }] : []), ...(s.transportRoute ? [{ head: "TRANSPORT", label: "Transport", gross: 3500 }] : [])], db.concessionsFor(s), scope.month, DEFAULT_FEE_SETTINGS);
      const net = sumNet(lines);
      if (net === 0) waived++;
      total += net;
      db.addChallan({ id: `ch-${s.id}-${monthKey}`, number: `TSS-${monthKey.replace("-", "")}-${s.rollNo}`, consumerNo: `1001${String(s.rollNo).padStart(6, "0")}${monthKey.slice(5)}`, studentId: s.id, months: [monthKey], lines, arrears: db.studentBalance(s.id), fine: 0, total: net, paid: 0, status: net === 0 ? "paid" : "issued", issueDate: new Date().toISOString(), dueDate: `${monthKey}-10T23:59:00+05:00`, version: 1 });
      created++;
    }
    return { created, skipped, waived, total, count: targets.length };
  },
  async previewRevision(change: { classIds: string[]; mode: "percent" | "fixed"; value: number }) {
    await delay(150);
    const rows = FEE_STRUCTURE.filter((f) => change.classIds.includes(f.classId)).map((f) => {
      const students = db.allStudents().filter((s) => s.classId === f.classId && s.status === "active").length;
      const next = reviseFee(f.tuition, change);
      return { classId: f.classId, current: f.tuition, next, students, monthlyImpact: (next - f.tuition) * students };
    });
    return rows;
  },
  admissionChallanPreview(classId: string, admissionDay: number, opts: { transport: boolean; uniform: boolean; books: boolean; category: string; securityRefundable: boolean }) {
    const fs = FEE_STRUCTURE.find((f) => f.classId === classId)!;
    const tuition = admissionMonthTuition(fs.tuition, admissionDay);
    const lines = [
      { head: "ADMISSION", label: "Admission fee", gross: fs.admissionFee },
      { head: "SECURITY", label: `Security deposit (${opts.securityRefundable ? "refundable" : "non-refundable"})`, gross: fs.security },
      { head: "REG", label: "Registration & prospectus", gross: 2500 },
      { head: "TUITION", label: admissionDay > 15 ? "First month tuition (50% — admitted after 15th)" : "First month tuition", gross: tuition },
      { head: "ANNUAL", label: "Annual / development fund", gross: fs.annualFund },
      ...(fs.computerFee ? [{ head: "COMP", label: "Computer fee", gross: fs.computerFee }] : []),
      ...(opts.transport ? [{ head: "TRANSPORT", label: "Transport (first month)", gross: 3500 }] : []),
      ...(opts.uniform ? [{ head: "UNIFORM", label: "Uniform set", gross: 6800 }] : []),
      ...(opts.books ? [{ head: "BOOKS", label: "Books & stationery", gross: 9200 }] : []),
    ];
    return lines;
  },
};

// ===========================================================================
// Attendance (M13)
// ===========================================================================
export const attendance = {
  async roster(sectionId: string, date: string) {
    await delay(90);
    const list = db.allStudents().filter((s) => s.sectionId === sectionId && (s.status === "active" || s.status === "suspended") && s.admissionDate <= date);
    const submitted = db.submittedInfo(sectionId, date);
    const leaves = (await leaveRequests.list()).filter((l) => l.kind === "student" && l.status === "approved" && l.from <= date && l.to >= date).map((l) => l.personId);
    return {
      working: db.isWorkingDay(date),
      submitted,
      rows: list
        .sort((a, b) => a.rollNo - b.rollNo)
        .map((s) => ({ student: s, status: (db.attendanceStatus(s.id, date) ?? (s.status === "suspended" ? "SU" : leaves.includes(s.id) ? "LV" : "P")) as AttendanceStatus, onLeave: leaves.includes(s.id) })),
    };
  },
  async submit(sectionId: string, date: string, records: { studentId: string; status: AttendanceStatus }[], by: string) {
    await delay(260);
    const prev = db.isSectionSubmitted(sectionId, date);
    db.setAttendance(records.map((r) => ({ ...r, date, markedBy: by }) as AttendanceRecord), sectionId, date, by);
    const absent = records.filter((r) => r.status === "A");
    absent.forEach((r) => {
      const s = db.allStudents().find((x) => x.id === r.studentId)!;
      messaging.queue({ to: s.phone, channel: "whatsapp", template: "absent_alert", body: `${s.name} (Roll ${s.rollNo}) is marked absent today, ${date}. If this is a mistake please contact the class teacher.` });
    });
    if (prev) db.pushAudit({ actor: by, role: "Class Teacher", action: "attendance.edit", entity: "attendance", entityId: `${sectionLabel(sectionId)} ${date}`, after: `${absent.length} absent` });
    return { alerts: absent.length, edit: prev };
  },
  async today() {
    await delay(110);
    const out = seed().sections.map((sec) => {
      const studs = db.allStudents().filter((s) => s.sectionId === sec.id && s.status === "active");
      const submitted = db.isSectionSubmitted(sec.id, TODAY);
      const statuses = submitted ? studs.map((s) => db.attendanceStatus(s.id, TODAY)) : [];
      return { section: sec, label: sectionLabel(sec.id), strength: studs.length, submitted, info: db.submittedInfo(sec.id, TODAY), present: statuses.filter((x) => x === "P" || x === "L").length, absent: statuses.filter((x) => x === "A").length, late: statuses.filter((x) => x === "L").length, leave: statuses.filter((x) => x === "LV" || x === "S").length };
    });
    return out;
  },
  async trend(days = 20) {
    await delay(80);
    const list = db.workingDaysBetween("2026-10-15", TODAY).slice(-days);
    const studs = db.allStudents().filter((s) => s.status === "active");
    const sample = studs.filter((_, i) => i % 5 === 0);
    return list.map((d) => {
      const st = sample.map((s) => db.attendanceStatus(s.id, d)).filter(Boolean) as AttendanceStatus[];
      return { date: d, percent: attendancePercent(st) };
    });
  },
  async studentMonth(studentId: string, month: string) {
    const [y, m] = month.split("-").map(Number);
    const daysIn = new Date(y, m, 0).getDate();
    return Array.from({ length: daysIn }, (_, i) => {
      const date = `${month}-${String(i + 1).padStart(2, "0")}`;
      return { date, working: db.isWorkingDay(date), status: db.attendanceStatus(studentId, date) };
    });
  },
  async register(sectionId: string, month: string) {
    await delay(150);
    const [y, m] = month.split("-").map(Number);
    const end = `${month}-${String(new Date(y, m, 0).getDate()).padStart(2, "0")}`;
    const days = db.workingDaysBetween(`${month}-01`, end < TODAY ? end : TODAY);
    const studs = db.allStudents().filter((s) => s.sectionId === sectionId && s.status === "active").sort((a, b) => a.rollNo - b.rollNo);
    return { days, rows: studs.map((s) => { const st = days.map((d) => db.attendanceStatus(s.id, d)); const valid = st.filter(Boolean) as AttendanceStatus[]; return { student: s, statuses: st, ...isChronic(valid) }; }) };
  },
  async chronic() {
    await delay(150);
    const days = db.workingDaysBetween("2026-11-01", TODAY);
    const out = [];
    for (const s of db.allStudents()) {
      if (s.status !== "active" || hash01(s.id + "att") >= 0.05) continue;
      const st = days.map((d) => db.attendanceStatus(s.id, d)).filter(Boolean) as AttendanceStatus[];
      const c = isChronic(st);
      if (c.chronic) out.push({ student: s, ...c });
    }
    return out.sort((a, b) => a.percent - b.percent);
  },
};

// ===========================================================================
// Diary & homework (M14)
// ===========================================================================
function seedDiary(): DiaryPost[] {
  const posts: DiaryPost[] = [];
  const subjects = ["ENG", "MTH", "SCI", "URD", "ISL", "CMP"];
  const titles: Record<string, string[]> = {
    ENG: ["Comprehension: 'The Last Leaf' — Q1–6", "Write a paragraph on 'My Favourite Season'", "Grammar: Active & passive voice, Ex. 7B"],
    MTH: ["Ex 4.2 — Q1 to Q10", "Fractions worksheet (page 54)", "Revise the multiplication tables 12–15"],
    SCI: ["Draw and label the parts of a plant cell", "Read chapter 5: Forces & Motion", "Collect three leaves for tomorrow's activity"],
    URD: ["سبق نمبر ۷ کے سوالات کے جوابات لکھیں", "املا کی تیاری کریں — سبق ۶", "مضمون: میرا پیارا پاکستان"],
    ISL: ["Memorise Surah Al-Asr with translation", "Write five manners of eating (Adab)"],
    CMP: ["Practise typing for 15 minutes", "Make a mind map: parts of a computer"],
  };
  const days = db.workingDaysBetween("2026-11-20", TODAY);
  let id = 1;
  for (const sec of ["g7-b", "g3-a", "g7-a", "g8-a", "g5-b"]) {
    for (const d of days) {
      for (const sub of subjects.slice(0, 2 + Math.floor(hash01(sec + d) * 3))) {
        const t = titles[sub][Math.floor(hash01(sec + d + sub) * titles[sub].length)];
        posts.push({ id: `dp${id++}`, sectionIds: [sec], subject: sub, teacherId: sub === "ENG" && sec === "g7-b" ? "st013" : seed().timetable.find((x) => x.sectionId === sec && x.subject === sub)?.teacherId ?? "st020", kind: hash01(sec + d + sub + "k") < 0.15 ? "classwork" : "homework", title: t, body: "Complete neatly in the homework copy. Parents please sign after checking.", dueDate: d, postedAt: `${d}T13:${String(10 + Math.floor(hash01(d + sub) * 40)).padStart(2, "0")}:00+05:00`, seenCount: Math.floor(18 + hash01(d + sec + sub) * 14), audience: 32 });
      }
    }
  }
  return posts;
}
let diaryBase: DiaryPost[] | null = null;
export const diary = {
  async list(filter: { sectionId?: string; teacherId?: string } = {}) {
    await delay(100);
    diaryBase ??= seedDiary();
    return [...db.getDelta().diary, ...diaryBase].filter((p) => (!filter.sectionId || p.sectionIds.includes(filter.sectionId)) && (!filter.teacherId || p.teacherId === filter.teacherId)).sort((a, b) => b.postedAt.localeCompare(a.postedAt));
  },
  async create(p: Omit<DiaryPost, "id" | "postedAt" | "seenCount" | "audience">) {
    await delay(180);
    const post: DiaryPost = { ...p, id: `dpn${Date.now()}`, postedAt: new Date().toISOString(), seenCount: 0, audience: p.sectionIds.length * 32 };
    db.getDelta().diary.unshift(post);
    db.persist();
    return post;
  },
};

// ===========================================================================
// Timetable (M15)
// ===========================================================================
function timetableData(): TimetableSlot[] {
  const ov = db.getDelta().timetable;
  return seed().timetable.map((t) => (ov[t.id] ? { ...t, ...ov[t.id] } : t));
}
export const timetable = {
  async all() {
    await delay(100);
    return timetableData();
  },
  async section(sectionId: string) {
    await delay(60);
    return timetableData().filter((t) => t.sectionId === sectionId);
  },
  async teacher(staffId: string) {
    await delay(60);
    return timetableData().filter((t) => t.teacherId === staffId);
  },
  async updateSlot(id: string, patch: Partial<TimetableSlot>) {
    db.getDelta().timetable[id] = { ...(db.getDelta().timetable[id] ?? {}), ...patch };
    db.persist();
  },
  async swap(a: string, b: string) {
    const all = timetableData();
    const sa = all.find((x) => x.id === a)!;
    const sb = all.find((x) => x.id === b)!;
    await timetable.updateSlot(a, { subject: sb.subject, teacherId: sb.teacherId, roomId: sb.roomId });
    await timetable.updateSlot(b, { subject: sa.subject, teacherId: sa.teacherId, roomId: sa.roomId });
  },
};

// ===========================================================================
// Exams, marks, results (M16, M17)
// ===========================================================================
export const academics = {
  async exams() {
    await delay(80);
    return seed().exams;
  },
  async dateSheet(examId: string, classId: string): Promise<ExamPaper[]> {
    const exam = seed().exams.find((e) => e.id === examId)!;
    const subs = subjectsForClass(classId);
    const days = db.workingDaysBetween(exam.startDate, exam.endDate);
    return subs.map((sub, i) => ({ id: `${examId}-${classId}-${sub}`, examId, classId, subject: sub, date: days[i % Math.max(1, days.length)] ?? exam.startDate, start: "08:30", end: exam.type === "monthly" ? "09:30" : "11:30", maxMarks: exam.type === "monthly" ? 25 : 100, passMarks: exam.type === "monthly" ? 9 : 33, room: `Hall ${1 + (i % 3)}`, invigilatorId: seed().staff[12 + Math.floor(hash01(examId + classId + sub) * 60)].id }));
  },
  async sheet(examId: string, sectionId: string, subject: string) {
    await delay(120);
    return db.awardSheet(examId, sectionId, subject);
  },
  async saveMarks(sheetId: string, marks: Record<string, number | "A" | null>, by: string) {
    db.saveAwardSheet(sheetId, { marks });
    return { savedAt: new Date().toISOString(), by };
  },
  async transition(sheetId: string, to: MarkState, by: string, reason?: string) {
    await delay(150);
    const [examId, sectionId, subject] = sheetId.split("|");
    const cur = db.awardSheet(examId, sectionId, subject);
    if (to !== "open" && Object.values(cur.marks).some((v) => v === null)) throw new Error("Blanks remain. Enter 0 or A for absent before submitting.");
    db.saveAwardSheet(sheetId, { state: to });
    const sensitive = MARK_FLOW.indexOf(to) < MARK_FLOW.indexOf(cur.state);
    db.pushAudit({ actor: by, role: "Exam", action: `marks.${to}`, entity: "award_sheet", entityId: `${sectionLabel(sectionId)} ${subject}`, before: cur.state, after: to, reason, sensitive });
  },
  async sectionsOverview(examId: string) {
    await delay(150);
    const out: { sectionId: string; label: string; subject: string; state: MarkState; entered: number; total: number }[] = [];
    for (const sec of seed().sections) {
      for (const sub of subjectsForClass(sec.classId)) {
        const sh = db.awardSheet(examId, sec.id, sub);
        const vals = Object.values(sh.marks);
        out.push({ sectionId: sec.id, label: sectionLabel(sec.id), subject: sub, state: sh.state, entered: vals.filter((v) => v !== null).length, total: vals.length });
      }
    }
    return out;
  },
  /** Tabulation: totals, %, grade, competition rank. */
  async tabulate(examId: string, sectionId: string) {
    await delay(150);
    const subs = db.subjectsOfSection(sectionId);
    const sheets = subs.map((s) => db.awardSheet(examId, sectionId, s));
    const studs = db.allStudents().filter((s) => s.sectionId === sectionId && s.status === "active").sort((a, b) => a.rollNo - b.rollNo);
    const rows = studs.map((st) => {
      const per = sheets.map((sh) => ({ subject: sh.subject, value: sh.marks[st.id] ?? null, max: sh.maxMarks }));
      const nums = per.filter((p) => typeof p.value === "number") as { subject: string; value: number; max: number }[];
      const total = nums.reduce((a, p) => a + p.value, 0);
      const max = per.reduce((a, p) => a + p.max, 0);
      const allAbsent = per.every((p) => p.value === "A");
      const percent = max ? Math.round((total / max) * 10000) / 100 : 0;
      const subjectPercents = per.map((p) => (typeof p.value === "number" ? (p.value / p.max) * 100 : 0));
      return { student: st, per, total, max, percent: allAbsent ? null : percent, grade: allAbsent ? "—" : letterGrade(percent), outcome: promotionOutcome(subjectPercents, st.classId === "g10"), fails: subjectPercents.filter((p) => p < 33).length };
    });
    const ranks = competitionRank(rows, (r) => r.percent);
    return { subjects: subs, rows: rows.map((r) => ({ ...r, position: ranks.get(r) ?? null })), states: sheets.map((s) => s.state) };
  },
  studentResults(studentId: string) {
    const s = db.allStudents().find((x) => x.id === studentId);
    if (!s) return [];
    return seed()
      .exams.filter((e) => e.status === "published" || e.status === "marking")
      .map((e) => {
        const subs = db.subjectsOfSection(s.sectionId);
        const per = subs.map((sub) => {
          const sh = db.awardSheet(e.id, s.sectionId, sub);
          return { subject: sub, value: sh.marks[s.id] ?? null, max: sh.maxMarks, state: sh.state };
        });
        const nums = per.filter((p) => typeof p.value === "number") as { value: number; max: number }[];
        const total = nums.reduce((a, p) => a + p.value, 0);
        const max = per.reduce((a, p) => a + p.max, 0);
        const percent = max ? Math.round((total / max) * 1000) / 10 : 0;
        return { exam: e, per, total, max, percent, grade: letterGrade(percent), published: e.status === "published" };
      });
  },
};

// ===========================================================================
// Announcements & messaging (M18, M19)
// ===========================================================================
const BASE_ANN: Announcement[] = [
  { id: "an1", title: "Mid-term examinations begin Monday, 7 December", body: "The date sheet is available in the portal. Students must arrive by 7:45 AM. Admit cards will be issued by class teachers on Friday. Fees never block admit cards.", audience: "All parents · Grades 1–10", channels: ["app", "whatsapp"], author: "Mrs. Farzana Kausar", publishedAt: "2026-11-28T10:00:00+05:00", pinned: true, audienceSize: 2412, priority: "important", status: "published" },
  { id: "an2", title: "Winter uniform from 1 December", body: "Students should wear the navy blazer and grey sweater. Uniform is available at the school shop from 8:00 AM to 1:00 PM.", audience: "Whole school", channels: ["app", "sms"], author: "Dr. Sameena Akhtar", publishedAt: "2026-11-25T09:00:00+05:00", audienceSize: 2611, priority: "normal", status: "published" },
  { id: "an3", title: "Consent: Grade 7 trip to Lahore Museum (14 Jan)", body: "Please confirm consent in the portal by 5 January. Cost PKR 1,200 including transport and lunch.", audience: "Grade 7 parents", channels: ["app", "whatsapp"], author: "Ms. Amina Siddiqui", publishedAt: "2026-11-30T12:30:00+05:00", requiresAck: true, acks: 87, audienceSize: 214, priority: "normal", status: "published" },
  { id: "an4", title: "Smog advisory: outdoor assembly suspended", body: "Due to high AQI, morning assembly will be held in classrooms until further notice. Masks are recommended.", audience: "Whole school", channels: ["app", "whatsapp", "sms"], author: "Dr. Sameena Akhtar", publishedAt: "2026-11-18T07:10:00+05:00", audienceSize: 2611, priority: "emergency", status: "published" },
  { id: "an5", title: "Parent–Teacher Meeting — Saturday 19 December", body: "Book your slot with the class teacher in the portal. Slots of 10 minutes from 9:00 AM to 12:30 PM.", audience: "All parents", channels: ["app", "whatsapp"], author: "Mrs. Nighat Sultana", publishedAt: "2026-12-01T11:00:00+05:00", audienceSize: 2611, priority: "normal", status: "published" },
];
export const announcements = {
  async list() {
    await delay(90);
    const own = db.getDelta().announcements;
    return [...own, ...BASE_ANN.filter((b) => !own.some((o) => o.id === `${b.id}-r`))].sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned) || b.publishedAt.localeCompare(a.publishedAt));
  },
  async create(a: Omit<Announcement, "id" | "publishedAt" | "status">) {
    await delay(200);
    const ann: Announcement = { ...a, id: `ann${Date.now()}`, publishedAt: new Date().toISOString(), status: "published" };
    db.getDelta().announcements.unshift(ann);
    db.persist();
    db.pushAudit({ actor: a.author, role: "Staff", action: "announcement.publish", entity: "announcement", entityId: ann.id, after: `${a.title} → ${a.audience}` });
    return ann;
  },
  async retract(id: string) {
    const d = db.getDelta();
    const own = d.announcements.find((a) => a.id === id);
    if (own) own.status = "retracted";
    else {
      const base = BASE_ANN.find((a) => a.id === id);
      if (base) d.announcements.unshift({ ...base, id: base.id + "-r", status: "retracted" });
    }
    db.persist();
  },
};

const BASE_MSG: Message[] = Array.from({ length: 60 }, (_, i) => {
  const kinds = ["absent_alert", "fee_reminder", "diary_digest", "announcement", "receipt"];
  const k = kinds[i % kinds.length];
  const st: Message["status"][] = ["delivered", "read", "read", "delivered", "sent", "failed"];
  const ch = hash01("m" + i) < 0.78 ? "whatsapp" : "sms";
  return { id: `m${i}`, to: `03${String(Math.floor(hash01("p" + i) * 1e9)).padStart(9, "0")}`, channel: ch, template: k, body: k === "fee_reminder" ? "Dear parent, fee of PKR 9,850 for December is due on 10 Dec. Pay via 1Bill consumer no. or the portal." : k === "absent_alert" ? "Your child is marked absent today." : k === "receipt" ? "Payment received. Receipt C1-004211." : "Today's diary is available in the portal.", status: st[Math.floor(hash01("s" + i) * st.length)], cost: ch === "sms" ? 1.5 : 2.2, at: new Date(Date.parse(`${TODAY}T12:00:00+05:00`) - i * 3_600_000 * 1.7).toISOString(), parts: 1 } as Message;
});
export const messaging = {
  queue(m: Omit<Message, "id" | "status" | "cost" | "at">) {
    const d = db.getDelta();
    d.messages.unshift({ ...m, id: `mq${Date.now()}${Math.random().toString(36).slice(2, 6)}`, status: "queued", cost: m.channel === "sms" ? 1.5 : 2.2, at: new Date().toISOString() });
    db.persist();
  },
  async list() {
    await delay(80);
    return [...db.getDelta().messages, ...BASE_MSG];
  },
  async broadcast(input: { audience: string; recipients: string[]; channel: Message["channel"]; body: string; template: string }) {
    await delay(300);
    input.recipients.forEach((to) => messaging.queue({ to, channel: input.channel, template: input.template, body: input.body }));
    db.pushAudit({ actor: "Dr. Sameena Akhtar", role: "Principal", action: "broadcast.send", entity: "message", entityId: input.template, after: `${input.recipients.length} recipients · ${input.audience}` });
    return input.recipients.length;
  },
};

// ===========================================================================
// Leave, inquiries, audit, jobs
// ===========================================================================
const BASE_LEAVES: LeaveRequest[] = [
  { id: "lv1", kind: "student", personId: "s9001", personName: "Ayesha Imran", type: "Sick", from: "2026-11-12", to: "2026-11-13", reason: "Fever and flu", status: "approved", requestedAt: "2026-11-11T20:10:00+05:00" },
  { id: "lv2", kind: "staff", personId: "st020", personName: "Ms. Sadia Khan", type: "Casual", from: "2026-12-03", to: "2026-12-03", reason: "Family wedding", status: "pending", requestedAt: "2026-12-01T16:00:00+05:00" },
  { id: "lv3", kind: "staff", personId: "st031", personName: "Mr. Bilal Ahmed", type: "Sick", from: "2026-12-02", to: "2026-12-04", reason: "Viral infection — medical certificate attached", status: "approved", requestedAt: "2026-12-01T21:30:00+05:00" },
  { id: "lv4", kind: "student", personId: "s10500", personName: "Zain Malik", type: "Family event", from: "2026-12-04", to: "2026-12-05", reason: "Travelling to Faisalabad for a wedding", status: "pending", requestedAt: "2026-12-02T07:05:00+05:00" },
  { id: "lv5", kind: "staff", personId: "st044", personName: "Mrs. Hina Butt", type: "Maternity", from: "2026-11-01", to: "2027-01-31", reason: "Maternity leave", status: "approved", requestedAt: "2026-10-10T10:00:00+05:00" },
];
export const leaveRequests = {
  async list() {
    await delay(60);
    return [...db.getDelta().leaves, ...BASE_LEAVES.filter((b) => !db.getDelta().leaves.some((l) => l.id === b.id))];
  },
  async create(l: Omit<LeaveRequest, "id" | "status" | "requestedAt">) {
    await delay(160);
    const req: LeaveRequest = { ...l, id: `lvn${Date.now()}`, status: "pending", requestedAt: new Date().toISOString() };
    db.getDelta().leaves.unshift(req);
    db.persist();
    return req;
  },
  async decide(id: string, status: "approved" | "rejected") {
    await delay(120);
    const d = db.getDelta();
    const own = d.leaves.find((l) => l.id === id);
    if (own) own.status = status;
    else {
      const b = BASE_LEAVES.find((l) => l.id === id);
      if (b) d.leaves.unshift({ ...b, status });
    }
    db.persist();
  },
};

export const inquiries = {
  async list() {
    await delay(80);
    const own = db.getDelta().inquiries;
    return [...own, ...seed().inquiries.filter((i) => !own.some((o) => o.id === i.id))].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },
  async upsert(i: Inquiry) {
    await delay(120);
    const d = db.getDelta();
    d.inquiries = [i, ...d.inquiries.filter((x) => x.id !== i.id)];
    db.persist();
    return i;
  },
};

const BASE_AUDIT: AuditEntry[] = [
  { id: "a1", actor: "Waseem Abbas", role: "Cashier", action: "payment.collect", entity: "receipt", entityId: "C1-004218", after: "PKR 9,850 · cash", ip: "192.168.10.31", at: "2026-12-02T09:41:00+05:00" },
  { id: "a2", actor: "Mrs. Farzana Kausar", role: "Exam Controller", action: "marks.unlock", entity: "award_sheet", entityId: "8-A Mathematics", before: "locked", after: "open", reason: "Totalling error on 3 scripts", ip: "192.168.10.12", at: "2026-12-01T14:12:00+05:00", sensitive: true },
  { id: "a3", actor: "Zeeshan Haider", role: "Accountant", action: "fine.waive", entity: "challan", entityId: "TSS-202611-10877", before: "PKR 340", after: "PKR 0", reason: "Bank strike day", ip: "192.168.10.20", at: "2026-12-01T11:05:00+05:00" },
  { id: "a4", actor: "Kashif Mehmood", role: "Registrar", action: "guardian.unlink", entity: "guardian_link", entityId: "10655", reason: "Wrong family linked at data entry", ip: "192.168.10.15", at: "2026-11-30T12:44:00+05:00", sensitive: true },
  { id: "a5", actor: "Haroon Rasheed", role: "Super Admin", action: "settings.update", entity: "setting", entityId: "fees.late_fine_cap", before: "400", after: "500", reason: "Board decision 2026-11", ip: "192.168.10.2", at: "2026-11-29T16:20:00+05:00" },
  { id: "a6", actor: "Rabia Noreen", role: "Cashier", action: "payment.reversal_requested", entity: "receipt", entityId: "C2-003871", reason: "Duplicate entry", ip: "192.168.10.32", at: "2026-11-28T10:02:00+05:00", sensitive: true },
  { id: "a7", actor: "Dr. Sameena Akhtar", role: "Principal", action: "result.publish", entity: "exam", entityId: "Monthly Test — September", ip: "192.168.10.3", at: "2026-10-04T18:00:00+05:00" },
  { id: "a8", actor: "unknown", role: "—", action: "login.failed", entity: "user", entityId: "accounts@", ip: "39.45.112.8", at: "2026-12-02T06:12:00+05:00", sensitive: true },
  { id: "a9", actor: "Ms. Amina Siddiqui", role: "Class Teacher", action: "attendance.edit", entity: "attendance", entityId: "7-B 2026-11-27", before: "A", after: "P", reason: "Student arrived late with father", ip: "192.168.10.44", at: "2026-11-27T10:15:00+05:00" },
  { id: "a10", actor: "Zeeshan Haider", role: "Accountant", action: "export.excel", entity: "report", entityId: "Fee register — November", ip: "192.168.10.20", at: "2026-11-30T17:30:00+05:00" },
];
export const audit = {
  async list() {
    await delay(100);
    return [...db.getDelta().audit, ...BASE_AUDIT];
  },
};

const BASE_JOBS: Job[] = [
  { id: "j1", type: "challans", label: "December challans — whole school", status: "completed", progress: 1514, total: 1514, success: 1489, skipped: 0, failed: 0, startedBy: "Zeeshan Haider", startedAt: "2026-12-01T07:00:00+05:00", finishedAt: "2026-12-01T07:01:32+05:00" },
  { id: "j2", type: "report_cards", label: "October monthly test — report cards", status: "completed", progress: 1180, total: 1180, success: 1176, skipped: 4, failed: 0, startedBy: "Mrs. Farzana Kausar", startedAt: "2026-11-05T15:00:00+05:00", finishedAt: "2026-11-05T15:03:11+05:00" },
  { id: "j3", type: "broadcast", label: "Fee reminder — November defaulters", status: "completed", progress: 212, total: 212, success: 205, skipped: 5, failed: 2, startedBy: "Zeeshan Haider", startedAt: "2026-11-15T10:00:00+05:00", finishedAt: "2026-11-15T10:13:40+05:00" },
  { id: "j4", type: "id_cards", label: "ID cards — new admissions", status: "completed", progress: 64, total: 64, success: 61, skipped: 3, failed: 0, startedBy: "Kashif Mehmood", startedAt: "2026-10-02T11:00:00+05:00", finishedAt: "2026-10-02T11:00:40+05:00" },
];
export const jobs = {
  async list() {
    await delay(60);
    return [...db.getDelta().jobs, ...BASE_JOBS];
  },
  start(j: Omit<Job, "id" | "status" | "progress" | "success" | "skipped" | "failed" | "startedAt">) {
    const job: Job = { ...j, id: `job${Date.now()}`, status: "running", progress: 0, success: 0, skipped: 0, failed: 0, startedAt: new Date().toISOString() };
    db.getDelta().jobs.unshift(job);
    db.persist();
    return job;
  },
  update(id: string, patch: Partial<Job>) {
    const j = db.getDelta().jobs.find((x) => x.id === id);
    if (j) Object.assign(j, patch);
    db.persist();
  },
};

// ===========================================================================
// Dashboard aggregates (M24)
// ===========================================================================
export const dashboard = {
  async strength() {
    await delay(90);
    const studs = db.allStudents().filter((s) => s.status === "active" || s.status === "suspended");
    return CLASSES.map((c) => {
      const inClass = studs.filter((s) => s.classId === c.id);
      return {
        classId: c.id,
        name: c.name,
        short: c.short,
        boys: inClass.filter((s) => s.gender === "M").length,
        girls: inClass.filter((s) => s.gender === "F").length,
        total: inClass.length,
        sections: seed()
          .sections.filter((s) => s.classId === c.id)
          .map((sec) => ({ id: sec.id, name: sec.name, count: inClass.filter((s) => s.sectionId === sec.id).length, capacity: sec.capacity, teacher: staffName(sec.classTeacherId) })),
      };
    });
  },
  async pending() {
    await delay(70);
    const leaves = (await leaveRequests.list()).filter((l) => l.status === "pending").length;
    const reversals = db.allPayments().filter((p) => p.status === "pending_reversal").length;
    const inq = seed().inquiries.filter((i) => i.status === "new").length;
    return [
      { key: "leaves", label: "Leave requests", count: leaves, href: "/admin/hr" },
      { key: "reversals", label: "Receipt reversals", count: reversals + 1, href: "/admin/fees/collections" },
      { key: "concessions", label: "Concession approvals", count: 3, href: "/admin/fees/structure" },
      { key: "inquiries", label: "New admission inquiries", count: inq, href: "/admin/admissions" },
      { key: "marks", label: "Award sheets to verify", count: 14, href: "/admin/exams/marks" },
    ];
  },
};

export { TODAY, SCHOOL };
export { accounts, migration, system } from "./admin-api";
