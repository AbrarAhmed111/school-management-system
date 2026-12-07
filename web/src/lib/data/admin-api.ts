/**
 * Mock repositories for the administration screens: accounts and access (M01), legacy data
 * migration (M27) and system administration (M28). Same async shape the Supabase adapter will
 * implement; rule violations throw an Error whose message is safe to show in a toast.
 */
import { seed, hash01, TODAY, CLASSES, FEE_STRUCTURE } from "./seed";
import * as db from "./store";
import type {
  Account,
  AccountKind,
  AccountState,
  Backup,
  ChildRestriction,
  DeviceSession,
  Integration,
  LegacyTable,
  MaintenanceWindow,
  MigrationIssue,
  MigrationState,
  MigrationTarget,
  RetentionRule,
  Role,
  ServiceHealth,
} from "./types";
import { normalizeName, normalizePhone } from "@/lib/utils";

const isBrowser = typeof window !== "undefined";
const delay = (ms = 140) => (isBrowser ? new Promise((r) => setTimeout(r, ms + Math.random() * 80)) : Promise.resolve());
const fail = (message: string): never => {
  throw new Error(message);
};

export interface Actor {
  name: string;
  role: string;
  staffId?: string;
  roles?: Role[];
}

function kv<T>(key: string, init: () => T): T {
  const d = db.getDelta();
  if (d.kv[key] === undefined) d.kv[key] = init();
  return d.kv[key] as T;
}

function sectionLabel(sectionId: string) {
  const s = seed().sections.find((x) => x.id === sectionId);
  if (!s) return sectionId;
  const c = CLASSES.find((x) => x.id === s.classId)!;
  return `${c.level === "pre_primary" ? c.name : c.short}-${s.name}`;
}

const SCHOOL_NOW = () => Date.parse(`${TODAY}T09:00:00+05:00`);
const agoISO = (hours: number) => new Date(SCHOOL_NOW() - hours * 3_600_000).toISOString();

// ===========================================================================
// Accounts and access (M01)
// ===========================================================================
/** Roles that must use two-factor sign-in (plan M01). */
export const TWO_FACTOR_ROLES: Role[] = ["super_admin", "principal", "accountant", "exam_controller"];
const STAFF_INVITE_ROLES: Role[] = ["super_admin", "principal", "vice_principal", "registrar", "accountant", "cashier", "exam_controller", "timetable_coordinator", "teacher", "receptionist", "auditor", "hr_officer", "librarian"];
export const INVITE_LIMIT = 5;

let baseCache: Account[] | null = null;

function baseAccounts(): Account[] {
  if (baseCache) return baseCache;
  const s = seed();
  const out: Account[] = [];

  for (const st of s.staff) {
    const h = hash01("acc" + st.id);
    const invited = st.status === "active" && h < 0.05;
    const state: AccountState = st.status === "deactivated" ? "deactivated" : st.status === "blocked" ? "blocked" : invited ? "invited" : "active";
    const needs2fa = st.roles.some((r) => TWO_FACTOR_ROLES.includes(r));
    const locked = state === "active" && h > 0.975;
    out.push({
      id: `acc-${st.id}`,
      kind: "staff",
      personId: st.id,
      name: st.name,
      login: st.email,
      phone: st.phone,
      roles: st.roles,
      state,
      twoFactor: needs2fa ? (h < 0.85 ? "enrolled" : "required") : "not_required",
      mustChangePassword: invited,
      lastLoginAt: state === "invited" ? null : agoISO(1 + h * 70),
      failedAttempts: locked ? 5 : h > 0.92 ? 2 : 0,
      lockedUntil: locked ? new Date(Date.now() + (6 + Math.round(h * 8)) * 60_000).toISOString() : null,
      invitesSent: invited ? 1 : 0,
      detail: st.designation,
      sharedPhoneWith: [],
    });
  }

  // Parents — one account per guardian with portal access, so father and mother each sign in separately.
  const byFamily = new Map<string, typeof s.students>();
  s.students.forEach((st) => byFamily.set(st.familyId, [...(byFamily.get(st.familyId) ?? []), st]));
  const guardians = s.guardians.filter((g) => g.portalAccess);
  const phoneOf = new Map<string, string>();
  guardians.forEach((g, i) => {
    // A few families share a relative's or driver's number (plan M01 edge case).
    const shares = i > 12 && hash01("share" + g.id) < 0.006;
    phoneOf.set(g.id, shares ? guardians[i - 9].phone : g.phone);
  });
  const phoneCount = new Map<string, string[]>();
  guardians.forEach((g) => phoneCount.set(phoneOf.get(g.id)!, [...(phoneCount.get(phoneOf.get(g.id)!) ?? []), g.id]));

  for (const g of guardians) {
    const kids = (byFamily.get(g.familyId) ?? []).filter((k) => k.status === "active" || k.status === "suspended");
    const h = hash01("acc" + g.id);
    const custody = g.relation !== "father" && hash01("cust" + g.id) < 0.004;
    const children: ChildRestriction[] = kids.map((k) => ({ studentId: k.id, studentName: `${k.name} · ${sectionLabel(k.sectionId)}`, noPortal: custody, noPickup: custody, reason: custody ? "Family Court order on file — custody with father" : undefined }));
    const phone = phoneOf.get(g.id)!;
    out.push({
      id: `acc-${g.id}`,
      kind: "parent",
      personId: g.id,
      name: g.name,
      login: phone,
      phone,
      roles: ["parent"],
      state: kids.length === 0 ? "deactivated" : h < 0.04 ? "invited" : "active",
      twoFactor: "not_required",
      mustChangePassword: h < 0.04,
      lastLoginAt: h < 0.04 || kids.length === 0 ? null : agoISO(2 + h * 400),
      failedAttempts: h > 0.995 ? 3 : 0,
      lockedUntil: null,
      invitesSent: h < 0.04 ? 1 : 0,
      detail: kids.length ? kids.map((k) => k.name.split(" ")[0]).join(", ") : "No enrolled children",
      sharedPhoneWith: (phoneCount.get(phone) ?? []).filter((id) => id !== g.id).map((id) => `acc-${id}`),
      children,
    });
  }

  // Students of Grade 6–10 get portal accounts; younger students have none.
  for (const st of s.students) {
    if (st.status !== "active" && st.status !== "suspended") continue;
    if (!isPortalGrade(st.classId)) continue;
    if (lacksAccount(st.id, st.classId)) continue;
    const h = hash01("acc" + st.id);
    out.push({
      id: `acc-${st.id}`,
      kind: "student",
      personId: st.id,
      name: st.name,
      login: `${st.rollNo}@student.thesmartschool.edu.pk`,
      roles: ["student"],
      state: st.status === "suspended" ? "blocked" : "active",
      twoFactor: "not_required",
      mustChangePassword: h < 0.12,
      lastLoginAt: h < 0.12 ? null : agoISO(3 + h * 200),
      failedAttempts: 0,
      lockedUntil: null,
      invitesSent: 0,
      detail: sectionLabel(st.sectionId),
      sharedPhoneWith: [],
    });
  }
  baseCache = out;
  return out;
}

const isPortalGrade = (classId: string) => ["g6", "g7", "g8", "g9", "g10"].includes(classId);
/** Some newly promoted Grade 6 students are still waiting for an account. */
const lacksAccount = (studentId: string, classId: string) => classId === "g6" && hash01("noacc" + studentId) < 0.09; // created later → stored in acc.extra

function allAccounts(): Account[] {
  const overrides = kv<Record<string, Partial<Account>>>("acc.overrides", () => ({}));
  const extra = kv<Account[]>("acc.extra", () => []);
  return [...extra, ...baseAccounts()].map((a) => (overrides[a.id] ? { ...a, ...overrides[a.id] } : a));
}

function patchAccount(id: string, patch: Partial<Account>) {
  const extra = kv<Account[]>("acc.extra", () => []);
  const own = extra.find((a) => a.id === id);
  if (own) Object.assign(own, patch);
  else {
    const o = kv<Record<string, Partial<Account>>>("acc.overrides", () => ({}));
    o[id] = { ...o[id], ...patch };
  }
  db.persist();
}

function getAccount(id: string) {
  return allAccounts().find((a) => a.id === id) ?? fail("Account not found — it may have been removed.");
}

const isLocked = (a: Account) => !!a.lockedUntil && Date.parse(a.lockedUntil) > Date.now();

function queueMessage(to: string, body: string, template: string) {
  db.getDelta().messages.unshift({ id: `mq${Date.now()}${Math.random().toString(36).slice(2, 6)}`, to, channel: "sms", template, body, status: "queued", cost: 1.5, at: new Date().toISOString(), parts: 1 });
}

const DEVICES = ["Chrome on Windows", "Safari on iPhone", "Chrome on Android", "Edge on Windows", "Firefox on Ubuntu", "Samsung Internet"];
const PLACES = ["Lahore", "Lahore", "Lahore", "Islamabad", "Karachi", "Faisalabad"];

export const accounts = {
  async list(kind: AccountKind) {
    await delay(120);
    return allAccounts().filter((a) => a.kind === kind);
  },
  async summary() {
    await delay(60);
    const all = allAccounts();
    return {
      staff: all.filter((a) => a.kind === "staff" && a.state !== "deleted").length,
      parents: all.filter((a) => a.kind === "parent" && a.state === "active").length,
      students: all.filter((a) => a.kind === "student" && a.state === "active").length,
      invited: all.filter((a) => a.state === "invited").length,
      locked: all.filter(isLocked).length,
      missing2fa: all.filter((a) => a.twoFactor === "required" && a.state === "active").length,
      pendingStudents: pendingStudentAccounts().length,
    };
  },
  async pendingStudents() {
    await delay(60);
    return pendingStudentAccounts();
  },
  async createStudentAccounts(actor: Actor) {
    await delay(500);
    const pending = pendingStudentAccounts();
    if (!pending.length) fail("Every Grade 6–10 student already has an account.");
    const created = kv<string[]>("acc.created", () => []);
    const extra = kv<Account[]>("acc.extra", () => []);
    pending.forEach((st) => {
      created.push(st.id);
      extra.unshift({ id: `acc-${st.id}`, kind: "student", personId: st.id, name: st.name, login: `${st.rollNo}@student.thesmartschool.edu.pk`, roles: ["student"], state: "invited", twoFactor: "not_required", mustChangePassword: true, lastLoginAt: null, failedAttempts: 0, lockedUntil: null, invitesSent: 1, detail: sectionLabel(st.sectionId), sharedPhoneWith: [] });
    });
    const now = new Date().toISOString();
    db.getDelta().jobs.unshift({ id: `job${Date.now()}`, type: "accounts", label: `Student portal accounts — ${pending.length} new`, status: "completed", progress: pending.length, total: pending.length, success: pending.length, skipped: 0, failed: 0, startedBy: actor.name, startedAt: now, finishedAt: now });
    db.pushAudit({ actor: actor.name, role: actor.role, action: "account.bulk_create", entity: "account", entityId: "students", after: `${pending.length} student accounts` });
    db.persist();
    return pending.length;
  },
  async invite(input: { name: string; email: string; phone: string; roles: Role[] }, actor: Actor) {
    await delay(220);
    const name = input.name.trim().replace(/\s+/g, " ");
    const email = input.email.trim().toLowerCase();
    if (name.length < 3) fail("Enter the person's full name.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) fail("Enter a valid email address.");
    const phone = normalizePhone(input.phone);
    if (!phone) fail("Enter a valid Pakistani mobile number, e.g. 0300-1234567.");
    if (!input.roles.length) fail("Pick at least one role.");
    if (input.roles.some((r) => !STAFF_INVITE_ROLES.includes(r))) fail("Parents and students get accounts through admission, not invites.");
    if (input.roles.includes("super_admin") && !actor.roles?.includes("super_admin")) fail("Only a Super Admin can create another Super Admin.");
    if (allAccounts().some((a) => a.login.toLowerCase() === email && a.state !== "deleted")) fail("An account with this email already exists.");
    const id = `acc-new${Date.now()}`;
    const acc: Account = { id, kind: "staff", personId: id, name, login: email, phone: phone!, roles: input.roles, state: "invited", twoFactor: input.roles.some((r) => TWO_FACTOR_ROLES.includes(r)) ? "required" : "not_required", mustChangePassword: true, lastLoginAt: null, failedAttempts: 0, lockedUntil: null, invitesSent: 1, detail: "New staff", sharedPhoneWith: [] };
    kv<Account[]>("acc.extra", () => []).unshift(acc);
    queueMessage(phone!, `Welcome to The Smart School portal. Set your password using the link sent to ${email}. The link expires in 48 hours.`, "account_invite");
    db.pushAudit({ actor: actor.name, role: actor.role, action: "account.invite", entity: "account", entityId: email, after: input.roles.join(", "), sensitive: input.roles.includes("super_admin") });
    db.persist();
    return acc;
  },
  async setState(id: string, state: AccountState, reason: string, actor: Actor) {
    await delay(180);
    const a = getAccount(id);
    if (a.state === state) fail(`This account is already ${state}.`);
    if (a.state === "invited" && state === "active") fail("Invited accounts become active when the person sets their password. Resend the invite instead.");
    if (a.state === "deleted" && state !== "deactivated") fail("Restore a deleted account to Deactivated first, then reactivate it.");
    if (state === "deleted" && a.state !== "deactivated") fail("Deactivate the account before deleting it.");
    if (state !== "active" && reason.trim().length < 4) fail("Give a reason — it goes in the audit log.");
    if (state !== "active" && a.kind === "staff" && a.personId === actor.staffId) fail("You can't block or remove your own account.");
    if (state !== "active" && a.roles.includes("super_admin")) {
      const others = allAccounts().filter((x) => x.id !== a.id && x.roles.includes("super_admin") && x.state === "active");
      if (!others.length) fail("This is the only active Super Admin. Add another before blocking this one.");
    }
    patchAccount(id, { state, ...(state !== "active" ? { lockedUntil: null } : {}) });
    if (state !== "active") signOutEverywhere(id);
    db.pushAudit({ actor: actor.name, role: actor.role, action: `account.${state === "active" ? "reactivate" : state}`, entity: "account", entityId: a.login, before: a.state, after: state, reason: reason.trim() || undefined, sensitive: state !== "active" });
  },
  async unlock(id: string, actor: Actor) {
    await delay(120);
    const a = getAccount(id);
    if (!isLocked(a) && !a.failedAttempts) fail("This account isn't locked.");
    patchAccount(id, { lockedUntil: null, failedAttempts: 0 });
    db.pushAudit({ actor: actor.name, role: actor.role, action: "account.unlock", entity: "account", entityId: a.login });
  },
  async resendInvite(id: string, actor: Actor) {
    await delay(160);
    const a = getAccount(id);
    if (a.state !== "invited") fail("Only invited accounts can be sent a new invite.");
    if (a.invitesSent >= INVITE_LIMIT) fail(`Invite limit reached (${INVITE_LIMIT}). Check the address or phone number with the person first.`);
    patchAccount(id, { invitesSent: a.invitesSent + 1 });
    if (a.phone) queueMessage(a.phone, "Your Smart School portal invite was re-sent. The link expires in 48 hours.", "account_invite");
    db.pushAudit({ actor: actor.name, role: actor.role, action: "account.invite_resend", entity: "account", entityId: a.login });
  },
  async resetPassword(id: string, actor: Actor) {
    await delay(200);
    const a = getAccount(id);
    if (a.state !== "active") fail("Only active accounts can reset a password. Reactivate it first.");
    patchAccount(id, { mustChangePassword: true, failedAttempts: 0, lockedUntil: null });
    signOutEverywhere(id);
    if (a.phone) queueMessage(a.phone, "A password reset was started for your school portal account. Use the 6-digit code sent to you within 10 minutes. If this wasn't you, call the school office.", "password_reset");
    db.pushAudit({ actor: actor.name, role: actor.role, action: "account.password_reset", entity: "account", entityId: a.login, sensitive: a.kind === "staff" });
  },
  async setTwoFactor(id: string, required: boolean, actor: Actor) {
    await delay(140);
    const a = getAccount(id);
    if (!required && a.roles.some((r) => TWO_FACTOR_ROLES.includes(r))) fail("Two-factor sign-in is mandatory for this role and can't be turned off.");
    if (a.kind !== "staff") fail("Two-factor sign-in is only set for staff accounts.");
    patchAccount(id, { twoFactor: required ? (a.twoFactor === "enrolled" ? "enrolled" : "required") : "not_required" });
    db.pushAudit({ actor: actor.name, role: actor.role, action: required ? "account.2fa_require" : "account.2fa_remove", entity: "account", entityId: a.login, sensitive: !required });
  },
  async changePhone(id: string, rawPhone: string, reason: string, actor: Actor) {
    await delay(220);
    const a = getAccount(id);
    const phone = normalizePhone(rawPhone);
    if (!phone) fail("Enter a valid Pakistani mobile number, e.g. 0300-1234567.");
    if (phone === a.phone) fail("That's already the number on this account.");
    if (reason.trim().length < 4) fail("Note how you checked the parent's identity — it goes in the audit log.");
    const old = a.phone;
    patchAccount(id, { phone: phone!, login: a.kind === "parent" ? phone! : a.login });
    signOutEverywhere(id);
    if (old) queueMessage(old, `The mobile number on your school portal account was changed by the school office. If you didn't ask for this, call the school.`, "phone_change");
    queueMessage(phone!, `This number is now linked to ${a.name}'s school portal account.`, "phone_change");
    db.pushAudit({ actor: actor.name, role: actor.role, action: "account.phone_change", entity: "account", entityId: a.name, before: old, after: phone!, reason: reason.trim(), sensitive: true });
    const sharedWith = allAccounts().filter((x) => x.id !== id && x.kind === "parent" && x.phone === phone).length;
    return { sharedWith };
  },
  async setRestriction(id: string, studentId: string, patch: { noPortal: boolean; noPickup: boolean }, reason: string, actor: Actor) {
    await delay(180);
    const a = getAccount(id);
    if (!a.children?.some((c) => c.studentId === studentId)) fail("That child isn't linked to this guardian.");
    if ((patch.noPortal || patch.noPickup) && reason.trim().length < 4) fail("Record the reason, e.g. the court order reference.");
    const children = a.children!.map((c) => (c.studentId === studentId ? { ...c, ...patch, reason: patch.noPortal || patch.noPickup ? reason.trim() : undefined } : c));
    patchAccount(id, { children });
    const child = a.children!.find((c) => c.studentId === studentId)!;
    db.pushAudit({ actor: actor.name, role: actor.role, action: "guardian.restriction", entity: "guardian_link", entityId: `${a.name} → ${child.studentName}`, after: [patch.noPortal && "no portal", patch.noPickup && "no pickup"].filter(Boolean).join(", ") || "none", reason: reason.trim() || undefined, sensitive: true });
  },
  async sessions(id: string) {
    await delay(90);
    const a = getAccount(id);
    if (a.state !== "active" || !a.lastLoginAt) return [] as DeviceSession[];
    const gone = kv<string[]>("acc.signedOut", () => []);
    const cutoff = kv<Record<string, string>>("acc.signOutAllAt", () => ({}))[id];
    const n = 1 + Math.floor(hash01("ses" + id) * 3);
    return Array.from({ length: n }, (_, i): DeviceSession => {
      const h = hash01(`ses${id}${i}`);
      return { id: `${id}-s${i}`, accountId: id, device: DEVICES[Math.floor(h * DEVICES.length)], ip: `${i === 0 ? "192.168.10" : "39.45." + Math.floor(h * 200)}.${10 + Math.floor(h * 200)}`, location: i === 0 ? "School network" : PLACES[Math.floor(h * PLACES.length)], lastSeen: i === 0 ? a.lastLoginAt! : agoISO(6 + h * 140), current: i === 0 };
    }).filter((s) => !gone.includes(s.id) && !(cutoff && Date.parse(s.lastSeen) < Date.parse(cutoff)));
  },
  async signOutSession(sessionId: string, actor: Actor) {
    await delay(120);
    kv<string[]>("acc.signedOut", () => []).push(sessionId);
    db.pushAudit({ actor: actor.name, role: actor.role, action: "session.revoke", entity: "session", entityId: sessionId });
    db.persist();
  },
  async signOutAll(id: string, actor: Actor) {
    await delay(150);
    const a = getAccount(id);
    signOutEverywhere(id);
    db.pushAudit({ actor: actor.name, role: actor.role, action: "session.revoke_all", entity: "account", entityId: a.login });
  },
};

function signOutEverywhere(id: string) {
  kv<Record<string, string>>("acc.signOutAllAt", () => ({}))[id] = new Date(Date.now() + 1000).toISOString();
  db.persist();
}

function pendingStudentAccounts() {
  const created = kv<string[]>("acc.created", () => []);
  return seed()
    .students.filter((st) => (st.status === "active" || st.status === "suspended") && st.classId === "g6" && hash01("noacc" + st.id) < 0.09 && !created.includes(st.id))
    .map((st) => ({ id: st.id, name: st.name, rollNo: st.rollNo, sectionId: st.sectionId, section: sectionLabel(st.sectionId) }));
}

// ===========================================================================
// Legacy data migration (M27)
// ===========================================================================
export const TARGET_FIELDS: Record<MigrationTarget, { label: string; fields: string[]; required: string[] }> = {
  students: { label: "Students", fields: ["roll_no", "name", "father_name", "dob", "class", "section", "b_form", "phone", "address", "admission_date", "status"], required: ["roll_no", "name", "class"] },
  guardians: { label: "Guardians", fields: ["family_no", "name", "relation", "cnic", "phone"], required: ["name", "phone"] },
  classes: { label: "Classes & sections", fields: ["class", "section", "capacity"], required: ["class"] },
  fee_structure: { label: "Fee structure", fields: ["class", "fee_head", "amount"], required: ["class", "amount"] },
  concessions: { label: "Concessions", fields: ["roll_no", "type", "value"], required: ["roll_no", "value"] },
  challans: { label: "Challans", fields: ["challan_no", "roll_no", "month", "amount", "due_date"], required: ["roll_no", "month", "amount"] },
  payments: { label: "Receipts", fields: ["receipt_no", "challan_no", "roll_no", "amount", "paid_on", "method"], required: ["amount", "paid_on"] },
  arrears: { label: "Arrears / opening balances", fields: ["roll_no", "amount", "as_of"], required: ["roll_no", "amount"] },
  results: { label: "Results", fields: ["roll_no", "exam", "subject", "marks", "total"], required: ["roll_no", "marks"] },
};

const SYNONYMS: Record<string, string> = {
  rollno: "roll_no", roll: "roll_no", rno: "roll_no", regno: "roll_no", stdname: "name", studentname: "name", name: "name", sname: "name", gname: "name", guardianname: "name",
  fname: "father_name", fathername: "father_name", dob: "dob", dateofbirth: "dob", birthdate: "dob", class: "class", cls: "class", classname: "class", grade: "class",
  sec: "section", section: "section", bform: "b_form", bformno: "b_form", phone: "phone", mobile: "phone", cell: "phone", contact: "phone", phoneno: "phone", address: "address", addr: "address",
  admdate: "admission_date", admissiondate: "admission_date", doa: "admission_date", status: "status", familyno: "family_no", famno: "family_no", relation: "relation", cnic: "cnic", nic: "cnic",
  capacity: "capacity", strength: "capacity", feehead: "fee_head", head: "fee_head", amount: "amount", amt: "amount", fee: "amount", balance: "amount", type: "type", conctype: "type", value: "value", pct: "value", percent: "value",
  challanno: "challan_no", challan: "challan_no", month: "month", feemonth: "month", duedate: "due_date", due: "due_date", receiptno: "receipt_no", recno: "receipt_no", paidon: "paid_on", paiddate: "paid_on", recdate: "paid_on", date: "paid_on", method: "method", mode: "method", paymode: "method",
  asof: "as_of", asondate: "as_of", exam: "exam", examname: "exam", subject: "subject", subj: "subject", marks: "marks", obtained: "marks", total: "total", maxmarks: "total",
};

function guessTarget(table: string, columns: string[]): MigrationTarget | null {
  const t = table.toLowerCase();
  const pairs: [RegExp, MigrationTarget][] = [
    [/student|std/, "students"], [/guardian|parent|family/, "guardians"], [/class|section/, "classes"], [/feestruct|fee_struct|structure/, "fee_structure"],
    [/conc/, "concessions"], [/challan|voucher|bill/, "challans"], [/receipt|payment|collection/, "payments"], [/arrear|opening/, "arrears"], [/result|mark/, "results"],
  ];
  for (const [re, target] of pairs) if (re.test(t)) return target;
  const cols = columns.map((c) => SYNONYMS[c.toLowerCase().replace(/[^a-z0-9]/g, "")]);
  if (cols.includes("roll_no") && cols.includes("name") && cols.includes("class")) return "students";
  if (cols.includes("receipt_no")) return "payments";
  return null;
}

function autoMap(target: MigrationTarget | null, columns: string[]) {
  const allowed = target ? TARGET_FIELDS[target].fields : [];
  const used = new Set<string>();
  return Object.fromEntries(
    columns.map((c) => {
      const f = SYNONYMS[c.toLowerCase().replace(/[^a-z0-9]/g, "")];
      if (f && allowed.includes(f) && !used.has(f)) {
        used.add(f);
        return [c, f];
      }
      return [c, null];
    }),
  ) as Record<string, string | null>;
}

function accessTables(): LegacyTable[] {
  const s = seed();
  const n = s.students.length + DUPES;
  return [
    { name: "tblStudents", rows: n, columns: ["RollNo", "StdName", "FName", "DOB", "Class", "Sec", "BForm", "Phone", "Address", "AdmDate", "Status", "Remarks"], source: "access" },
    { name: "tblGuardians", rows: s.guardians.length, columns: ["FamilyNo", "GName", "Relation", "CNIC", "Mobile"], source: "access" },
    { name: "tblClasses", rows: s.sections.length, columns: ["ClassName", "Section", "Strength"], source: "access" },
    { name: "tblFeeStructure", rows: CLASSES.length * 6, columns: ["Class", "FeeHead", "Amount"], source: "access" },
    { name: "tblConcession", rows: 214, columns: ["RollNo", "ConcType", "Value", "ApprovedBy"], source: "access" },
    { name: "tblChallan", rows: 38_412, columns: ["ChallanNo", "RollNo", "FeeMonth", "Amount", "DueDate", "Fine"], source: "access" },
    { name: "tblReceipts", rows: 35_977, columns: ["RecNo", "ChallanNo", "RollNo", "Amt", "RecDate", "PayMode", "Counter"], source: "access" },
    { name: "tblArrears", rows: 41, columns: ["RollNo", "Balance", "AsOnDate"], source: "access" },
    { name: "tblResults", rows: 22_860, columns: ["RollNo", "ExamName", "Subj", "Obtained", "MaxMarks"], source: "access" },
  ];
}

const emptyMigration = (): MigrationState => ({ files: [], mapping: {}, decisions: {}, trial: null, parallelMonth: null, parallelChecked: false, signedOff: null });
const mstate = () => kv<MigrationState>("migration", emptyMigration);
const DUPES = 5;

function variant(name: string) {
  if (/^Muhammad /.test(name)) return name.replace(/^Muhammad /, "M. ");
  if (/a$/.test(name.split(" ")[0])) return name.replace(/^(\S+)a /, "$1ah ");
  if (/ee/.test(name)) return name.replace("ee", "i");
  return name.replace(/(\S+)$/, (w) => (/e/.test(w) ? w.replace("e", "a") : /oo/.test(w) ? w.replace("oo", "u") : w + "h"));
}

let issuesCache: MigrationIssue[] | null = null;
function baseIssues(): MigrationIssue[] {
  if (issuesCache) return issuesCache;
  const s = seed();
  const active = s.students.filter((x) => x.status === "active").sort((a, b) => hash01("mig" + a.id) - hash01("mig" + b.id));
  const out: MigrationIssue[] = [];
  active.slice(0, DUPES).forEach((st, i) => {
    out.push({
      id: `dup${i}`,
      kind: "duplicate",
      blocking: true,
      classId: st.classId,
      title: `${st.name} / ${variant(st.name)}`,
      detail: `Roll ${st.rollNo} and roll ${st.rollNo + 40000} share father CNIC ${st.fatherCnic.slice(0, 5)}-•••••••-${st.fatherCnic.slice(-1)} and date of birth.`,
      options: [
        { value: "merge", label: `Merge into roll ${st.rollNo}` },
        { value: "keep", label: "Different children — keep both" },
      ],
    });
  });
  active.slice(DUPES, DUPES + 3).forEach((st, i) => {
    const other = active[DUPES + 10 + i];
    out.push({
      id: `clash${i}`,
      kind: "roll_clash",
      blocking: true,
      needsRoll: true,
      classId: st.classId,
      title: `Roll ${st.rollNo} used twice`,
      detail: `${st.name} (${sectionLabel(st.sectionId)}) and ${other.name} (${sectionLabel(other.sectionId)}) both carry roll ${st.rollNo} in the Access file.`,
      options: [
        { value: "a", label: `Keep ${st.rollNo} for ${st.name.split(" ")[0]}` },
        { value: "b", label: `Keep ${st.rollNo} for ${other.name.split(" ")[0]}` },
      ],
    });
  });
  const classNames: [string, string, number][] = [
    ["VII", "g7", 84],
    ["7th", "g7", 12],
    ["KG", "prep", 40],
    ["Matric-I", "g9", 23],
  ];
  classNames.forEach(([raw, suggest, rows], i) => {
    const opts = [suggest, ...CLASSES.map((c) => c.id).filter((c) => c !== suggest)];
    out.push({ id: `cls${i}`, kind: "class_name", blocking: true, title: `Class "${raw}"`, detail: `${rows} rows use "${raw}". Pick the class it means.`, options: opts.map((c) => ({ value: c, label: CLASSES.find((x) => x.id === c)!.name })) });
  });
  active.slice(DUPES + 20, DUPES + 24).forEach((st, i) => {
    const amount = -[1500, 2400, 850, 9850][i];
    out.push({
      id: `neg${i}`,
      kind: "negative_balance",
      blocking: true,
      classId: st.classId,
      amount,
      title: `${st.name} · roll ${st.rollNo}`,
      detail: `Balance of PKR ${Math.abs(amount).toLocaleString()} in the student's favour (paid ahead or overpaid).`,
      options: [
        { value: "credit", label: "Carry as advance credit" },
        { value: "zero", label: "Write off to zero (logged)" },
      ],
    });
  });
  const noBForm = s.students.filter((x) => !x.bForm).length;
  out.push({ id: "bform", kind: "missing_bform", blocking: false, title: `${noBForm} students without a B-Form number`, detail: "Imported as-is and added to the Registrar's follow-up list.", options: [{ value: "flag", label: "Import and add to follow-up list" }] });
  out.push({ id: "phones", kind: "invalid_phone", blocking: false, title: "17 guardian phone numbers can't be read", detail: "e.g. 042-35761234 (landline), 0300-12345 (too short). Imported without a mobile; WhatsApp and SMS skip these until fixed.", options: [{ value: "flag", label: "Import and flag for correction" }] });
  out.push({ id: "history", kind: "missing_history", blocking: false, title: "Jul–Aug 2024 receipts missing for 41 students", detail: "Imported as one opening balance per student instead of invented challans.", options: [{ value: "opening", label: "Use opening balances" }] });
  issuesCache = out;
  return out;
}

function mappingProblems(st: MigrationState) {
  const problems: string[] = [];
  if (!st.files.length) problems.push("Upload the legacy files first.");
  const tables = st.files.flatMap((f) => f.tables);
  const targets = tables.map((t) => st.mapping[t.name]?.target).filter(Boolean);
  if (st.files.length && !targets.includes("students")) problems.push("Map one table to Students.");
  for (const t of tables) {
    const m = st.mapping[t.name];
    if (!m?.target) continue;
    const mapped = Object.values(m.columns);
    const missing = TARGET_FIELDS[m.target].required.filter((f) => !mapped.includes(f));
    if (missing.length) problems.push(`${t.name}: map ${missing.map((f) => f.replace("_", " ")).join(", ")}.`);
    const dupFields = mapped.filter((f, i) => f && mapped.indexOf(f) !== i);
    if (dupFields.length) problems.push(`${t.name}: ${dupFields[0]!.replace("_", " ")} is mapped twice.`);
  }
  return problems;
}

function unresolved(st: MigrationState) {
  return baseIssues().filter((i) => i.blocking && (!st.decisions[i.id] || (i.needsRoll && !st.decisions[i.id].roll)));
}

function reconciliationData(st: MigrationState) {
  const s = seed();
  const issues = baseIssues();
  const merged = (classId: string) => issues.filter((i) => i.kind === "duplicate" && i.classId === classId && st.decisions[i.id]?.choice === "merge").length;
  const dupIn = (classId: string) => issues.filter((i) => i.kind === "duplicate" && i.classId === classId).length;
  const writeOff = (classId: string) => issues.filter((i) => i.kind === "negative_balance" && i.classId === classId && st.decisions[i.id]?.choice === "zero").reduce((a, i) => a + Math.abs(i.amount ?? 0), 0);
  const classes = CLASSES.map((c) => {
    const inClass = s.students.filter((x) => x.classId === c.id && (x.status === "active" || x.status === "suspended"));
    const legacy = inClass.length + dupIn(c.id);
    const expected = legacy - merged(c.id);
    const imported = expected;
    const outstanding = inClass.reduce((a, x) => a + db.studentBalance(x.id), 0);
    const wo = writeOff(c.id);
    return { classId: c.id, name: c.name, legacy, merged: merged(c.id), expected, imported, legacyOutstanding: outstanding - wo, newOutstanding: outstanding, explained: wo ? `PKR ${wo.toLocaleString()} advance written off by decision` : null };
  });
  const byMonth = new Map<string, number>();
  db.allPayments()
    .filter((p) => p.status !== "reversed")
    .forEach((p) => byMonth.set(p.at.slice(0, 7), (byMonth.get(p.at.slice(0, 7)) ?? 0) + p.amount));
  const months = [...byMonth.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([month, amount]) => ({ month, legacy: amount, imported: amount }));
  const allMatch = classes.every((c) => c.expected === c.imported && (c.legacyOutstanding === c.newOutstanding || !!c.explained)) && months.every((m) => m.legacy === m.imported);
  return { classes, months, allMatch };
}

export const migration = {
  async state() {
    await delay(80);
    const st = mstate();
    return { ...st, issues: baseIssues(), mappingProblems: mappingProblems(st), unresolved: unresolved(st).length };
  },
  async upload(file: { name: string; size: number; text: string | null }, actor: Actor) {
    await delay(500);
    const st = mstate();
    if (st.signedOff) fail("Migration is signed off. Legacy files are archived read-only.");
    const ext = file.name.toLowerCase().split(".").pop();
    if (!["mdb", "accdb", "csv"].includes(ext ?? "")) fail(`"${file.name}" isn't an Access database (.mdb, .accdb) or a CSV export.`);
    if (file.size === 0) fail(`"${file.name}" is empty.`);
    if (file.size > 200 * 1024 * 1024) fail("Files over 200 MB need to be split. Export each Access table to its own CSV.");
    let tables: LegacyTable[];
    if (ext === "csv") {
      const lines = (file.text ?? "").split(/\r?\n/).filter((l) => l.trim());
      const header = (lines[0] ?? "").split(",").map((h) => h.trim().replace(/^"|"$/g, "")).filter(Boolean);
      if (header.length < 2) fail(`Couldn't find a header row in "${file.name}". The first line should hold column names.`);
      if (new Set(header.map((h) => h.toLowerCase())).size !== header.length) fail(`"${file.name}" has two columns with the same name.`);
      if (lines.length < 2) fail(`"${file.name}" has a header but no rows.`);
      tables = [{ name: file.name.replace(/\.csv$/i, ""), rows: lines.length - 1, columns: header, source: "csv" }];
    } else {
      if (st.files.some((f) => f.tables.some((t) => t.source === "access")) && !st.files.some((f) => f.name === file.name)) fail("An Access database is already loaded. Remove it before adding another.");
      tables = accessTables();
    }
    st.files = [...st.files.filter((f) => f.name !== file.name), { name: file.name, size: file.size, uploadedAt: new Date().toISOString(), tables }];
    tables.forEach((t) => {
      const target = guessTarget(t.name, t.columns);
      st.mapping[t.name] = { target, columns: autoMap(target, t.columns) };
    });
    st.trial = null;
    db.pushAudit({ actor: actor.name, role: actor.role, action: "migration.upload", entity: "migration", entityId: file.name, after: `${tables.length} table(s)` });
    db.persist();
    return tables;
  },
  async removeFile(name: string) {
    await delay(80);
    const st = mstate();
    if (st.signedOff) fail("Migration is signed off. Legacy files are archived read-only.");
    const f = st.files.find((x) => x.name === name);
    f?.tables.forEach((t) => delete st.mapping[t.name]);
    st.files = st.files.filter((x) => x.name !== name);
    st.trial = null;
    db.persist();
  },
  async setMapping(table: string, target: MigrationTarget | null, columns?: Record<string, string | null>) {
    await delay(40);
    const st = mstate();
    if (st.signedOff) fail("Migration is signed off.");
    const t = st.files.flatMap((f) => f.tables).find((x) => x.name === table) ?? fail("Table not found.");
    const prev = st.mapping[table];
    st.mapping[table] = { target, columns: columns ?? (prev?.target === target ? prev.columns : autoMap(target, t!.columns)) };
    st.trial = null;
    db.persist();
  },
  async decide(id: string, choice: string, roll?: number) {
    await delay(60);
    const st = mstate();
    if (st.signedOff) fail("Migration is signed off.");
    const issue = baseIssues().find((i) => i.id === id) ?? fail("Issue not found.");
    if (!issue!.options.some((o) => o.value === choice)) fail("Pick one of the listed options.");
    if (issue!.needsRoll && roll !== undefined) {
      if (!Number.isInteger(roll) || roll < 1 || roll > 999_999) fail("Roll numbers are whole numbers from 1 to 999999.");
      if (db.allStudents().some((s) => s.rollNo === roll)) fail(`Roll ${roll} already belongs to another student.`);
      if (Object.entries(st.decisions).some(([k, d]) => k !== id && d.roll === roll)) fail(`Roll ${roll} is already given to another clash.`);
    }
    st.decisions[id] = { choice, roll: issue!.needsRoll ? roll : undefined };
    st.trial = null;
    db.persist();
  },
  async runTrial(actor: Actor) {
    await delay(1400);
    const st = mstate();
    if (st.signedOff) fail("Migration is already signed off.");
    const mp = mappingProblems(st);
    if (mp.length) fail(mp[0]);
    const open = unresolved(st);
    if (open.length) fail(`Resolve ${open.length} blocking issue${open.length > 1 ? "s" : ""} in the cleaning report first.`);
    const s = seed();
    const merged = baseIssues().filter((i) => i.kind === "duplicate" && st.decisions[i.id]?.choice === "merge").length;
    const tables = st.files.flatMap((f) => f.tables);
    const rowsFor = (target: MigrationTarget) => tables.filter((t) => st.mapping[t.name]?.target === target).reduce((a, t) => a + t.rows, 0);
    const counts: Record<string, number> = {
      Students: s.students.length + DUPES - merged,
      Guardians: rowsFor("guardians"),
      Challans: rowsFor("challans"),
      Receipts: rowsFor("payments"),
      "Opening balances": 41 + rowsFor("arrears"),
      Results: rowsFor("results"),
    };
    st.trial = { at: new Date().toISOString(), by: actor.name, counts };
    const total = Object.values(counts).reduce((a, b) => a + b, 0);
    const now = new Date().toISOString();
    db.getDelta().jobs.unshift({ id: `job${Date.now()}`, type: "migration", label: "Legacy migration — trial run into staging", status: "completed", progress: total, total, success: total, skipped: 0, failed: 0, startedBy: actor.name, startedAt: now, finishedAt: now });
    db.pushAudit({ actor: actor.name, role: actor.role, action: "migration.trial", entity: "migration", entityId: "staging", after: `${counts.Students} students` });
    db.persist();
    return st.trial;
  },
  async reconciliation() {
    await delay(300);
    const st = mstate();
    if (!st.trial) fail("Run a trial migration first.");
    return reconciliationData(st);
  },
  async parallel(month: string) {
    await delay(200);
    const s = seed();
    return CLASSES.map((c) => {
      const n = s.students.filter((x) => x.classId === c.id && x.status === "active").length;
      const fee = FEE_STRUCTURE.find((f) => f.classId === c.id)!.tuition;
      const billed = n * fee;
      return { classId: c.id, name: c.name, month, challans: n, legacy: billed, system: billed };
    });
  },
  async setParallel(month: string | null, checked: boolean, actor: Actor) {
    await delay(120);
    const st = mstate();
    if (!st.trial) fail("Run a trial migration first.");
    if (checked && !month) fail("Pick the billing month you ran in parallel.");
    st.parallelMonth = month;
    st.parallelChecked = checked;
    if (checked) db.pushAudit({ actor: actor.name, role: actor.role, action: "migration.parallel_ok", entity: "migration", entityId: month! });
    db.persist();
  },
  async signOff(reason: string, actor: Actor) {
    await delay(400);
    const st = mstate();
    if (st.signedOff) fail("Already signed off.");
    if (!st.trial) fail("Run a trial migration first.");
    if (!reconciliationData(st).allMatch) fail("Reconciliation has unexplained differences.");
    if (!st.parallelChecked) fail("Confirm the parallel billing month matched first.");
    if (reason.trim().length < 4) fail("Add a note for the audit log.");
    st.signedOff = { at: new Date().toISOString(), by: actor.name };
    db.pushAudit({ actor: actor.name, role: actor.role, action: "migration.sign_off", entity: "migration", entityId: "go-live", reason: reason.trim(), sensitive: true });
    db.persist();
  },
  async reset(actor: Actor) {
    await delay(150);
    const st = mstate();
    if (st.signedOff) fail("Migration is signed off. Legacy files are archived read-only.");
    db.getDelta().kv.migration = emptyMigration();
    db.pushAudit({ actor: actor.name, role: actor.role, action: "migration.reset", entity: "migration", entityId: "staging" });
    db.persist();
  },
};

// ===========================================================================
// System administration (M28)
// ===========================================================================
const BASE_INTEGRATIONS: Integration[] = [
  { key: "whatsapp", name: "WhatsApp Business", kind: "whatsapp", provider: "Meta Cloud API", enabled: true, keyHint: "f3Q9", rotatedAt: "2026-09-14T10:00:00+05:00", previousValidUntil: null, lastTest: { at: "2026-12-02T07:00:00+05:00", ok: true, message: "Template message delivered in 1.1 s" } },
  { key: "sms", name: "SMS gateway", kind: "sms", provider: "Eocean (Jazz, Telenor, Zong, Ufone)", enabled: true, keyHint: "7Lk2", rotatedAt: "2026-06-01T10:00:00+05:00", previousValidUntil: null, lastTest: { at: "2026-12-02T07:00:00+05:00", ok: true, message: "Delivered in 4.2 s — slower than usual" } },
  { key: "email", name: "Email", kind: "email", provider: "Amazon SES (Mumbai)", enabled: true, keyHint: "Xc81", rotatedAt: "2026-08-20T10:00:00+05:00", previousValidUntil: null, lastTest: null },
  { key: "jazzcash", name: "JazzCash", kind: "payment", provider: "JazzCash Merchant API", enabled: true, keyHint: "a0Pz", rotatedAt: "2026-07-01T10:00:00+05:00", previousValidUntil: null, lastTest: { at: "2026-12-01T22:00:00+05:00", ok: true, message: "Sandbox inquiry OK" } },
  { key: "easypaisa", name: "Easypaisa", kind: "payment", provider: "Easypaisa Merchant API", enabled: true, keyHint: "Q2m7", rotatedAt: "2026-07-01T10:00:00+05:00", previousValidUntil: null, lastTest: { at: "2026-12-01T22:00:00+05:00", ok: true, message: "Sandbox inquiry OK" } },
  { key: "onebill", name: "1Bill (bank & ATM)", kind: "payment", provider: "1Link 1Bill — consumer number", enabled: true, keyHint: "9TTe", rotatedAt: "2026-05-10T10:00:00+05:00", previousValidUntil: null, lastTest: { at: "2026-12-02T06:00:00+05:00", ok: true, message: "Bill inquiry returned 200" } },
];

function integrationsNow(): Integration[] {
  const o = kv<Record<string, Partial<Integration>>>("sys.integrations", () => ({}));
  return BASE_INTEGRATIONS.map((i) => ({ ...i, ...o[i.key] }));
}
function patchIntegration(key: string, patch: Partial<Integration>) {
  const o = kv<Record<string, Partial<Integration>>>("sys.integrations", () => ({}));
  o[key] = { ...o[key], ...patch };
  db.persist();
}

function maintenanceNow(): MaintenanceWindow {
  const w = kv<MaintenanceWindow>("sys.maintenance", () => ({ mode: "off", start: null, end: null, message: "" }));
  // A scheduled window that has passed switches itself off; one that has started is "on".
  if (w.mode === "scheduled" && w.end && Date.parse(w.end) <= Date.now()) return { mode: "off", start: null, end: null, message: "" };
  if (w.mode === "scheduled" && w.start && Date.parse(w.start) <= Date.now()) return { ...w, mode: "on" };
  return w;
}

const RETENTION_LIMITS = { onlineSessions: [1, 5], messageLogMonths: [3, 36], auditYears: [5, 10] } as const;

export const system = {
  environment() {
    const env = process.env.NEXT_PUBLIC_APP_ENV;
    return env === "production" || env === "staging" ? env : "development";
  },
  async health(): Promise<ServiceHealth[]> {
    await delay(250);
    const now = new Date().toISOString();
    const j = (base: number) => Math.round(base * (0.8 + Math.random() * 0.5));
    const ints = integrationsNow();
    const on = (k: string) => ints.find((i) => i.key === k)?.enabled !== false;
    const m = maintenanceNow();
    const list: ServiceHealth[] = [
      { key: "db", name: "Database", kind: "core", status: "operational", latencyMs: j(18), note: m.mode === "on" ? "Maintenance window in progress" : "Primary + 1 replica, replication lag 0.4 s", checkedAt: now },
      { key: "queue", name: "Job queue", kind: "core", status: "operational", latencyMs: j(35), note: `${db.getDelta().jobs.filter((x) => x.status === "running").length} running · 0 stuck`, checkedAt: now },
      { key: "auth", name: "Sign-in service", kind: "core", status: "operational", latencyMs: j(60), note: "OTP delivery via SMS + WhatsApp fallback", checkedAt: now },
      { key: "whatsapp", name: "WhatsApp", kind: "messaging", status: on("whatsapp") ? "operational" : "down", latencyMs: on("whatsapp") ? j(1100) : null, note: on("whatsapp") ? "97.6% delivered (24 h)" : "Turned off", checkedAt: now },
      { key: "sms", name: "SMS", kind: "messaging", status: on("sms") ? "degraded" : "down", latencyMs: on("sms") ? j(4200) : null, note: on("sms") ? "Telenor routes slow since 07:40 — messages still deliver" : "Turned off", checkedAt: now },
      { key: "email", name: "Email", kind: "messaging", status: on("email") ? "operational" : "down", latencyMs: on("email") ? j(420) : null, note: on("email") ? "Bounce rate 0.8%" : "Turned off", checkedAt: now },
      { key: "jazzcash", name: "JazzCash", kind: "payments", status: on("jazzcash") ? "operational" : "down", latencyMs: on("jazzcash") ? j(640) : null, note: on("jazzcash") ? "Last callback 14 min ago" : "Turned off", checkedAt: now },
      { key: "easypaisa", name: "Easypaisa", kind: "payments", status: on("easypaisa") ? "operational" : "down", latencyMs: on("easypaisa") ? j(710) : null, note: on("easypaisa") ? "Last callback 32 min ago" : "Turned off", checkedAt: now },
      { key: "onebill", name: "1Bill", kind: "payments", status: on("onebill") ? "operational" : "down", latencyMs: on("onebill") ? j(380) : null, note: on("onebill") ? "Settlement file received 06:00" : "Turned off", checkedAt: now },
    ];
    return list;
  },
  async storage() {
    await delay(120);
    const parts = [
      { label: "Student & staff photos", gb: 6.8 },
      { label: "Documents & scans", gb: 11.2 },
      { label: "Generated PDFs", gb: 4.1 },
      { label: "Exports", gb: 0.9 },
    ];
    return { quotaGb: 50, usedGb: parts.reduce((a, p) => a + p.gb, 0), parts };
  },
  async backups(): Promise<{ backups: Backup[]; lastRestoreTest: { at: string; ok: boolean; minutes: number; by: string } }> {
    await delay(150);
    const extra = kv<Backup[]>("sys.backups", () => []);
    const daily: Backup[] = Array.from({ length: 14 }, (_, i) => {
      const d = new Date(Date.parse(`${TODAY}T02:00:00+05:00`) - i * 86_400_000);
      return { id: `bk${i}`, at: d.toISOString(), kind: "daily", sizeMb: Math.round(412 - i * 1.8 + hash01("bk" + i) * 6), location: "Off-site · Singapore", encrypted: true, verified: i === 0 || i === 7 };
    });
    return { backups: [...extra, ...daily], lastRestoreTest: { at: "2026-11-03T21:00:00+05:00", ok: true, minutes: 18, by: "Haroon Rasheed" } };
  },
  async runBackup(actor: Actor) {
    await delay(1500);
    const b: Backup = { id: `bkm${Date.now()}`, at: new Date().toISOString(), kind: "manual", sizeMb: 415, location: "Off-site · Singapore", encrypted: true, verified: true };
    kv<Backup[]>("sys.backups", () => []).unshift(b);
    db.pushAudit({ actor: actor.name, role: actor.role, action: "backup.manual", entity: "backup", entityId: b.id });
    db.persist();
    return b;
  },
  async restore(input: { at: string; target: "staging" | "production"; reason: string; confirm: string }, actor: Actor) {
    await delay(900);
    const t = Date.parse(input.at);
    if (!input.at || Number.isNaN(t)) fail("Pick the date and time to restore to.");
    if (t > Date.now()) fail("Pick a time in the past.");
    if (t < Date.now() - 30 * 86_400_000) fail("Point-in-time recovery reaches back 30 days. For older data, restore a daily backup into staging.");
    if (input.reason.trim().length < 4) fail("Give a reason — restores are logged and the principal is emailed.");
    if (input.target === "production") {
      if (!actor.roles?.some((r) => r === "super_admin" || r === "principal")) fail("Only the Super Admin or Principal can restore production.");
      if (input.confirm.trim() !== "RESTORE") fail('Type RESTORE in capitals to confirm.');
    }
    const safety: Backup = { id: `bkp${Date.now()}`, at: new Date().toISOString(), kind: "pre_restore", sizeMb: 415, location: "Off-site · Singapore", encrypted: true, verified: true };
    kv<Backup[]>("sys.backups", () => []).unshift(safety);
    const after = db.getDelta().jobs.filter((j) => Date.parse(j.startedAt) > t).length + [
      "2026-12-01T07:00:00+05:00",
      "2026-11-15T10:00:00+05:00",
    ].filter((d) => Date.parse(d) > t).length;
    db.pushAudit({ actor: actor.name, role: actor.role, action: `restore.${input.target}`, entity: "backup", entityId: input.at, reason: input.reason.trim(), after: `${after} jobs marked replayed`, sensitive: true });
    db.persist();
    return { replayedJobs: after, safetyBackup: safety.id };
  },
  async integrations() {
    await delay(100);
    return integrationsNow();
  },
  async testIntegration(key: string) {
    await delay(700);
    const i = integrationsNow().find((x) => x.key === key) ?? fail("Integration not found.");
    if (!i!.enabled) fail(`${i!.name} is turned off. Turn it on to test it.`);
    const result = { at: new Date().toISOString(), ok: true, message: key === "sms" ? "Delivered in 4.4 s — provider slower than usual" : i!.kind === "payment" ? "Sandbox inquiry OK" : "Test message delivered" };
    patchIntegration(key, { lastTest: result });
    return result;
  },
  async setIntegration(key: string, enabled: boolean, actor: Actor) {
    await delay(150);
    const all = integrationsNow();
    const i = all.find((x) => x.key === key) ?? fail("Integration not found.");
    if (!enabled && (key === "whatsapp" || key === "sms") && !all.some((x) => x.key !== key && (x.key === "whatsapp" || x.key === "sms") && x.enabled)) fail("Keep WhatsApp or SMS on — absence alerts, OTPs and receipts need one of them.");
    patchIntegration(key, { enabled });
    db.pushAudit({ actor: actor.name, role: actor.role, action: enabled ? "integration.enable" : "integration.disable", entity: "integration", entityId: i!.name, sensitive: !enabled });
  },
  async rotateSecret(key: string, secret: string, actor: Actor) {
    await delay(400);
    const i = integrationsNow().find((x) => x.key === key) ?? fail("Integration not found.");
    const s = secret.trim();
    if (s.length < 16) fail("That key is too short — provider keys are at least 16 characters.");
    if (/\s/.test(s)) fail("Keys don't contain spaces. Copy it again from the provider's dashboard.");
    if (s.slice(-4) === i!.keyHint) fail("That looks like the key already in use.");
    // Old key stays valid for 24 h so in-flight callbacks and queued jobs don't fail (zero-downtime rotation).
    patchIntegration(key, { keyHint: s.slice(-4), rotatedAt: new Date().toISOString(), previousValidUntil: new Date(Date.now() + 86_400_000).toISOString() });
    db.pushAudit({ actor: actor.name, role: actor.role, action: "integration.rotate_key", entity: "integration", entityId: i!.name, after: `…${s.slice(-4)}`, sensitive: true });
  },
  async maintenance() {
    await delay(40);
    return maintenanceNow();
  },
  async setMaintenance(w: MaintenanceWindow, actor: Actor) {
    await delay(200);
    const message = w.message.trim();
    if (w.mode !== "off" && message.length < 10) fail("Write a short message for the banner (at least 10 characters).");
    if (message.length > 160) fail("Keep the banner under 160 characters.");
    let next: MaintenanceWindow = { mode: "off", start: null, end: null, message: "" };
    if (w.mode === "on") next = { mode: "on", start: new Date().toISOString(), end: w.end, message, setBy: actor.name };
    if (w.mode === "on" && w.end && Date.parse(w.end) <= Date.now()) fail("The end time has already passed.");
    if (w.mode === "scheduled") {
      const s = Date.parse(w.start ?? ""), e = Date.parse(w.end ?? "");
      if (Number.isNaN(s) || Number.isNaN(e)) fail("Pick a start and end time.");
      if (s <= Date.now()) fail("The start time must be in the future.");
      if (e <= s) fail("The window must end after it starts.");
      if (e - s > 12 * 3_600_000) fail("Keep maintenance windows to 12 hours or less.");
      next = { mode: "scheduled", start: new Date(s).toISOString(), end: new Date(e).toISOString(), message, setBy: actor.name };
    }
    db.getDelta().kv["sys.maintenance"] = next;
    db.pushAudit({ actor: actor.name, role: actor.role, action: `maintenance.${next.mode}`, entity: "system", entityId: "maintenance", after: next.mode === "off" ? "off" : `${next.start} → ${next.end ?? "until turned off"}` });
    db.persist();
    return next;
  },
  async retention() {
    await delay(60);
    return kv<RetentionRule>("sys.retention", () => ({ onlineSessions: 3, messageLogMonths: 12, auditYears: 7 }));
  },
  async setRetention(r: RetentionRule, actor: Actor) {
    await delay(150);
    (Object.keys(RETENTION_LIMITS) as (keyof RetentionRule)[]).forEach((k) => {
      const [min, max] = RETENTION_LIMITS[k];
      if (!Number.isInteger(r[k]) || r[k] < min || r[k] > max) fail(`Use ${min}–${max} for ${k === "onlineSessions" ? "sessions kept online" : k === "messageLogMonths" ? "message log months" : "audit years"}.`);
    });
    db.getDelta().kv["sys.retention"] = { ...r };
    db.pushAudit({ actor: actor.name, role: actor.role, action: "settings.retention", entity: "setting", entityId: "retention", after: `${r.onlineSessions} sessions · ${r.messageLogMonths} mo messages · ${r.auditYears} y audit` });
    db.persist();
  },
};

/** Used by search in the accounts screen. */
export const accountMatches = (a: Account, q: string) => {
  const nq = normalizeName(q);
  if (!nq) return true;
  return normalizeName(`${a.name} ${a.login} ${a.detail} ${a.phone ?? ""}`).includes(nq) || (a.phone ?? "").includes(q.replace(/\D/g, "") || "x");
};
