/**
 * Core domain types. These mirror the Supabase schema (section 6 of the master plan)
 * so the mock adapter and the Supabase adapter return the same shapes.
 */
import type { AttendanceStatus } from "@/lib/domain/attendance";
import type { MarkState } from "@/lib/domain/grading";

export type ID = string;

export type Role =
  | "super_admin"
  | "principal"
  | "vice_principal"
  | "registrar"
  | "accountant"
  | "cashier"
  | "exam_controller"
  | "timetable_coordinator"
  | "teacher"
  | "receptionist"
  | "auditor"
  | "hr_officer"
  | "librarian"
  | "parent"
  | "student"
  | "website_owner";

export type Portal = "admin" | "teacher" | "parent" | "student" | "platform";

export interface SessionUser {
  id: ID;
  name: string;
  email: string;
  roles: Role[];
  activeRole: Role;
  photo?: string;
  staffId?: ID;
  guardianId?: ID;
  studentId?: ID;
}

export interface ClassLevel {
  id: ID;
  name: string; // "Grade 5"
  short: string; // "5"
  order: number;
  level: "pre_primary" | "primary" | "secondary";
}

export interface Section {
  id: ID;
  classId: ID;
  name: string; // "A"
  capacity: number;
  classTeacherId: ID | null;
  room: string;
}

export type StudentStatus = "applicant" | "active" | "suspended" | "withdrawn" | "graduated" | "expelled" | "deceased";
export type AdmissionCategory = "regular" | "orphan" | "staff_child" | "kinship" | "merit";

export interface Student {
  id: ID;
  rollNo: number;
  name: string;
  nameUrdu?: string;
  gender: "M" | "F";
  dob: string;
  bForm: string | null;
  status: StudentStatus;
  category: AdmissionCategory;
  classId: ID;
  sectionId: ID;
  admissionDate: string;
  familyId: ID;
  fatherName: string;
  fatherCnic: string;
  motherName: string;
  phone: string;
  address: string;
  bloodGroup: string;
  allergies?: string;
  photo?: string;
  transportRoute?: string | null;
  meritPercent?: number;
  medicalNote?: string;
}

export interface Guardian {
  id: ID;
  name: string;
  relation: "father" | "mother" | "guardian";
  cnic: string;
  phone: string;
  email?: string;
  language: "en" | "ur";
  channel: "whatsapp" | "sms";
  occupation?: string;
  portalAccess: boolean;
  familyId: ID;
}

export interface Staff {
  id: ID;
  name: string;
  designation: string;
  department: "Primary" | "Secondary" | "Pre-Primary" | "Administration" | "Accounts" | "Support";
  roles: Role[];
  cnic: string;
  phone: string;
  email: string;
  joiningDate: string;
  status: "active" | "on_leave" | "blocked" | "deactivated";
  subjects: string[];
  qualification: string;
  gender: "M" | "F";
  photo?: string;
  salary: { basic: number; houseRent: number; conveyance: number; medical: number; special: number; providentFund: boolean; loanInstalment: number };
}

export interface FeeHead {
  code: string;
  name: string;
  frequency: "monthly" | "annual" | "one_time" | "on_demand";
  refundable: boolean;
  account: string;
}

export interface FeeStructureRow {
  classId: ID;
  tuition: number;
  annualFund: number;
  examFee: number;
  labFee: number;
  computerFee: number;
  admissionFee: number;
  security: number;
}

export type ChallanStatus = "draft" | "issued" | "partially_paid" | "paid" | "cancelled" | "superseded" | "written_off";

export interface ChallanLine {
  head: string;
  label: string;
  gross: number;
  concession: number;
  concessionLabel?: string;
  vacation: number;
  net: number;
}

export interface Challan {
  id: ID;
  number: string;
  consumerNo: string;
  studentId: ID;
  months: string[]; // "2026-04"
  lines: ChallanLine[];
  arrears: number;
  fine: number;
  total: number;
  paid: number;
  status: ChallanStatus;
  issueDate: string;
  dueDate: string;
  version: number;
}

export type PaymentMethod = "cash" | "cheque" | "bank" | "online" | "easypaisa" | "jazzcash" | "1bill" | "card";

export interface Payment {
  id: ID;
  receiptNo: string;
  studentId: ID;
  challanIds: ID[];
  amount: number;
  method: PaymentMethod;
  collectedBy: string;
  counter: string;
  at: string;
  status: "posted" | "reversed" | "pending_reversal";
  reversalReason?: string;
}

export interface AttendanceRecord {
  studentId: ID;
  date: string;
  status: AttendanceStatus;
  markedBy: string;
}

export interface Subject {
  code: string;
  name: string;
  color: string;
}

export interface DiaryPost {
  id: ID;
  sectionIds: ID[];
  subject: string;
  teacherId: ID;
  kind: "homework" | "classwork" | "note" | "no_homework";
  title: string;
  body: string;
  dueDate?: string;
  postedAt: string;
  seenCount: number;
  audience: number;
  attachments?: { name: string; size: string }[];
  edited?: boolean;
}

export interface Exam {
  id: ID;
  name: string;
  type: "class_test" | "monthly" | "mid_term" | "final_term" | "pre_board" | "re_sit";
  classIds: ID[];
  startDate: string;
  endDate: string;
  status: "planning" | "scheduled" | "in_progress" | "marking" | "published";
  weightage: number;
}

export interface ExamPaper {
  id: ID;
  examId: ID;
  classId: ID;
  subject: string;
  date: string;
  start: string;
  end: string;
  maxMarks: number;
  passMarks: number;
  room: string;
  invigilatorId: ID | null;
}

export interface AwardSheet {
  id: ID;
  examId: ID;
  sectionId: ID;
  subject: string;
  maxMarks: number;
  teacherId: ID;
  state: MarkState;
  marks: Record<ID, number | "A" | null>;
  updatedAt: string;
}

export interface Announcement {
  id: ID;
  title: string;
  body: string;
  audience: string;
  channels: ("app" | "whatsapp" | "sms" | "email")[];
  author: string;
  publishedAt: string;
  pinned?: boolean;
  requiresAck?: boolean;
  acks?: number;
  audienceSize: number;
  priority: "normal" | "important" | "emergency";
  status: "scheduled" | "published" | "retracted";
}

export interface SchoolEvent {
  id: ID;
  title: string;
  date: string;
  endDate?: string;
  kind: "holiday" | "exam" | "ptm" | "sports" | "event" | "vacation";
  description?: string;
}

export interface Message {
  id: ID;
  to: string;
  channel: "whatsapp" | "sms" | "email" | "app";
  template: string;
  body: string;
  status: "queued" | "sent" | "delivered" | "read" | "failed";
  cost: number;
  at: string;
  parts?: number;
}

export interface AuditEntry {
  id: ID;
  actor: string;
  role: string;
  action: string;
  entity: string;
  entityId: string;
  before?: string;
  after?: string;
  reason?: string;
  ip: string;
  at: string;
  sensitive?: boolean;
}

export interface Job {
  id: ID;
  type: string;
  label: string;
  status: "queued" | "running" | "completed" | "failed" | "cancelled";
  progress: number;
  total: number;
  success: number;
  skipped: number;
  failed: number;
  startedBy: string;
  startedAt: string;
  finishedAt?: string;
}

export interface LeaveRequest {
  id: ID;
  kind: "student" | "staff";
  personId: ID;
  personName: string;
  type: string;
  from: string;
  to: string;
  reason: string;
  status: "pending" | "approved" | "rejected";
  requestedAt: string;
}

export interface Inquiry {
  id: ID;
  childName: string;
  parentName: string;
  phone: string;
  classApplied: string;
  source: "walk_in" | "phone" | "website" | "whatsapp";
  status: "new" | "contacted" | "test_scheduled" | "tested" | "admitted" | "lost";
  testDate?: string;
  createdAt: string;
  notes?: string;
}

export interface TimetableSlot {
  id: ID;
  sectionId: ID;
  day: number;
  period: number;
  subject: string;
  teacherId: ID | null;
  roomId: ID | null;
}

export interface Period {
  no: number;
  start: string;
  end: string;
  kind: "teaching" | "break" | "assembly" | "prayer";
  label?: string;
}

export interface Room {
  id: ID;
  name: string;
  kind: "classroom" | "lab" | "library" | "hall" | "ground";
  capacity: number;
}

export interface Paginated<T> {
  rows: T[];
  total: number;
  nextCursor: number | null;
}

export interface StudentFilters {
  q?: string;
  classId?: string;
  sectionId?: string;
  status?: StudentStatus | "all";
  gender?: "M" | "F" | "all";
  category?: AdmissionCategory | "all";
}

// ---------------------------------------------------------------------------
// Accounts and access (M01)
// ---------------------------------------------------------------------------
export type AccountState = "invited" | "active" | "blocked" | "deactivated" | "deleted";
export type AccountKind = "staff" | "parent" | "student";

export interface ChildRestriction {
  studentId: ID;
  studentName: string;
  noPortal: boolean;
  noPickup: boolean;
  reason?: string;
}

export interface Account {
  id: ID;
  kind: AccountKind;
  personId: ID;
  name: string;
  login: string; // email for staff, mobile for parents, roll-number login for students
  phone?: string;
  roles: Role[];
  state: AccountState;
  twoFactor: "not_required" | "required" | "enrolled";
  mustChangePassword: boolean;
  lastLoginAt: string | null;
  failedAttempts: number;
  lockedUntil: string | null;
  invitesSent: number;
  detail: string; // designation, class-section, or children
  sharedPhoneWith: string[]; // other guardian accounts on the same mobile number
  children?: ChildRestriction[];
}

export interface DeviceSession {
  id: ID;
  accountId: ID;
  device: string;
  ip: string;
  location: string;
  lastSeen: string;
  current?: boolean;
}

// ---------------------------------------------------------------------------
// Legacy data migration (M27)
// ---------------------------------------------------------------------------
export type MigrationTarget = "students" | "guardians" | "classes" | "fee_structure" | "concessions" | "challans" | "payments" | "arrears" | "results";

export interface LegacyTable {
  name: string;
  rows: number;
  columns: string[];
  source: "access" | "csv";
}

export type IssueKind = "duplicate" | "roll_clash" | "class_name" | "negative_balance" | "missing_bform" | "invalid_phone" | "missing_history";

export interface MigrationIssue {
  id: ID;
  kind: IssueKind;
  blocking: boolean;
  title: string;
  detail: string;
  /** Options the registrar can pick; the first is the suggestion. */
  options: { value: string; label: string }[];
  /** Roll-clash fixes need a new roll number typed in. */
  needsRoll?: boolean;
  classId?: ID;
  amount?: number;
}

export interface MigrationState {
  files: { name: string; size: number; uploadedAt: string; tables: LegacyTable[] }[];
  mapping: Record<string, { target: MigrationTarget | null; columns: Record<string, string | null> }>;
  decisions: Record<string, { choice: string; roll?: number }>;
  trial: { at: string; by: string; counts: Record<string, number> } | null;
  parallelMonth: string | null;
  parallelChecked: boolean;
  signedOff: { at: string; by: string } | null;
}

// ---------------------------------------------------------------------------
// System administration (M28)
// ---------------------------------------------------------------------------
export interface ServiceHealth {
  key: string;
  name: string;
  kind: "core" | "messaging" | "payments" | "storage";
  status: "operational" | "degraded" | "down";
  latencyMs: number | null;
  note: string;
  checkedAt: string;
}

export interface Backup {
  id: ID;
  at: string;
  kind: "daily" | "manual" | "pre_restore";
  sizeMb: number;
  location: string;
  encrypted: boolean;
  verified: boolean;
}

export interface Integration {
  key: string;
  name: string;
  kind: "sms" | "whatsapp" | "email" | "payment";
  provider: string;
  enabled: boolean;
  keyHint: string; // last 4 characters only; secrets never leave the server
  rotatedAt: string;
  previousValidUntil: string | null; // old key still accepted during rotation
  lastTest: { at: string; ok: boolean; message: string } | null;
}

export interface MaintenanceWindow {
  mode: "off" | "scheduled" | "on";
  start: string | null;
  end: string | null;
  message: string;
  setBy?: string;
}

export interface RetentionRule {
  onlineSessions: number; // sessions kept in the live database
  messageLogMonths: number;
  auditYears: number;
}
