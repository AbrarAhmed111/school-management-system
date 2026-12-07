/**
 * Feature catalogue (M32/M33). Every module is a switch. Layers:
 * Website Owner entitlement → school switch → (branch/class overrides) → personal prefs.
 */
export type Entitlement = "granted" | "locked_on" | "trial" | "not_granted_visible" | "not_granted_hidden";

export interface FeatureDef {
  key: string;
  module: string;
  label: string;
  area: "Students" | "Finance" | "Academics" | "Communication" | "Portals" | "Staff & HR" | "Platform" | "Extensions" | "AI";
  description: string;
  dependsOn?: string[];
  roles: string[];
  subFeatures?: string[];
}

export const FEATURES: FeatureDef[] = [
  { key: "admissions", module: "M03", label: "Admissions", area: "Students", description: "Inquiry register, admission form, roll numbers and the on-the-spot challan builder.", roles: ["Registrar", "Receptionist"], subFeatures: ["Inquiry register", "Online pre-registration", "Placement test", "Document uploads", "Sibling detection", "Custom challan builder", "Welcome message", "Admission letter"] },
  { key: "students", module: "M04", label: "Student records", area: "Students", description: "Roll-number directory, fuzzy search, 360° profile, lists and change requests.", roles: ["All staff"], subFeatures: ["360° profile tabs", "Confidential notes", "Behaviour log", "Parent change requests", "Phone list actions", "Urdu name fields"] },
  { key: "promotion", module: "M05", label: "Promotion & sections", area: "Students", description: "Batch promotion keeping roll numbers, section balancing and undo window.", dependsOn: ["students"], roles: ["Registrar", "Principal"] },
  { key: "withdrawal", module: "M06", label: "Withdrawal & certificates", area: "Students", description: "Clearance checklist, SLC, character and bonafide certificates.", dependsOn: ["students"], roles: ["Registrar"] },
  { key: "idcards", module: "M07", label: "ID cards", area: "Students", description: "Student and staff cards with signed QR tokens; A4 sheets and CR80.", dependsOn: ["students"], roles: ["Registrar"] },
  { key: "fees", module: "M08", label: "Fee structure & concessions", area: "Finance", description: "Fee heads, class-wise structure, concessions and bulk revision with approval.", roles: ["Accountant", "Principal"] },
  { key: "challans", module: "M09", label: "Billing & challans", area: "Finance", description: "Monthly, combined and annual challans, vacation discounts, fines and arrears.", dependsOn: ["fees"], roles: ["Accountant"] },
  { key: "counter", module: "M10", label: "Cash counter", area: "Finance", description: "Roll-number counter, receipts, family payment and daily closing.", dependsOn: ["challans"], roles: ["Cashier", "Accountant"] },
  { key: "online_payment", module: "M11", label: "Online fee payment", area: "Finance", description: "1Bill/PSID, Easypaisa, JazzCash and cards through gateway-hosted checkout.", dependsOn: ["challans", "parent_portal"], roles: ["Parents"] },
  { key: "recovery", module: "M12", label: "Defaulters & recovery", area: "Finance", description: "Defaulter lists, combined reminders, installment plans and write-offs.", dependsOn: ["challans"], roles: ["Accountant"] },
  { key: "attendance", module: "M13", label: "Attendance", area: "Academics", description: "One-tap roll call with absent alerts, leave requests and chronic absence alerts.", roles: ["Class teachers"], subFeatures: ["Daily mode", "Twice daily", "Period-wise", "Hybrid", "Absent alerts", "Gate QR scan", "Activity attendance"] },
  { key: "diary", module: "M14", label: "Diary & homework", area: "Academics", description: "Daily diary, attachments, parent 'seen' and the 16:00 digest.", roles: ["Teachers"] },
  { key: "timetable", module: "M15", label: "Timetable", area: "Academics", description: "Editor with live clash detection, substitutions and versioning.", roles: ["Timetable coordinator"] },
  { key: "exams", module: "M16", label: "Examinations", area: "Academics", description: "Date sheets, invigilation, seating plans and admit cards.", roles: ["Exam controller"] },
  { key: "results", module: "M17", label: "Marks & report cards", area: "Academics", description: "Award sheets, tabulation, positions, report cards and publishing.", dependsOn: ["exams"], roles: ["Teachers", "Exam controller"] },
  { key: "announcements", module: "M18", label: "Announcements & events", area: "Communication", description: "Targeted notices, consent forms, PTM booking and emergency broadcast.", roles: ["Principal", "Teachers"] },
  { key: "messaging", module: "M19", label: "Messaging", area: "Communication", description: "WhatsApp, SMS and email with templates, fallback and spend report.", roles: ["Principal", "Accountant"] },
  { key: "staff", module: "M20", label: "Staff management", area: "Staff & HR", description: "Profiles, teaching assignments, onboarding and offboarding.", roles: ["Super Admin"] },
  { key: "parent_portal", module: "M21", label: "Parent portal", area: "Portals", description: "Multi-child home, attendance, diary, fees, results and messaging.", roles: ["Parents"] },
  { key: "student_portal", module: "M22", label: "Student portal (Grade 6–10)", area: "Portals", description: "Timetable, homework, results and assignment submission. No fee data.", roles: ["Students"] },
  { key: "teacher_portal", module: "M23", label: "Teacher portal", area: "Portals", description: "Today screen, roll call, diary and award sheets on one hand.", roles: ["Teachers"] },
  { key: "reports", module: "M24", label: "Dashboards & reports", area: "Platform", description: "Strength chart, principal and accounts dashboards, Excel/PDF exports.", roles: ["Management"] },
  { key: "bulk", module: "M25", label: "Bulk operations engine", area: "Platform", description: "Preview, dry run, background jobs with per-row results and undo.", roles: ["Admin"] },
  { key: "audit", module: "M26", label: "Audit viewer", area: "Platform", description: "Append-only log viewer and sensitive-event alerts. Logging itself is locked on.", roles: ["Super Admin", "Auditor"] },
  { key: "transport", module: "M30", label: "Transport", area: "Extensions", description: "Routes, stops, vehicles and pickup/drop alerts.", roles: ["Transport manager"] },
  { key: "library", module: "M30", label: "Library", area: "Extensions", description: "Catalogue, QR issue/return, fines and SLC clearance.", roles: ["Librarian"] },
  { key: "clinic", module: "M30", label: "Health & clinic", area: "Extensions", description: "Visit log, medication, allergy alerts and vaccination records.", roles: ["Nurse"] },
  { key: "visitors", module: "M30", label: "Visitor & pickup log", area: "Extensions", description: "Gate entry and authorized pickup verification by photo.", roles: ["Gate security"] },
  { key: "hr", module: "M31", label: "HR, check-in & payroll", area: "Staff & HR", description: "Self check-in (no tracking), leave, payroll with lawful deductions only.", dependsOn: ["staff"], roles: ["HR officer", "Accountant"] },
  { key: "ai", module: "M29", label: "AI assistance", area: "AI", description: "Suggestions, drafts and pre-fills beside every manual control. Never saves on its own.", roles: ["All roles"], subFeatures: ["Command bar AI", "Document scan to form", "Diary writer", "Remarks drafts", "Marks anomaly check", "Parent assistant", "Recovery assistant"] },
];

export const PRESETS: Record<"essentials" | "standard" | "complete", string[]> = {
  essentials: ["admissions", "students", "fees", "challans", "counter", "attendance", "reports", "audit"],
  standard: ["admissions", "students", "promotion", "withdrawal", "idcards", "fees", "challans", "counter", "recovery", "attendance", "diary", "timetable", "exams", "results", "announcements", "messaging", "staff", "parent_portal", "teacher_portal", "reports", "bulk", "audit"],
  complete: FEATURES.map((f) => f.key),
};

/** Locked platform rules (D54) shown with a lock in the configuration center. */
export const LOCKED_RULES = [
  { label: "Audit logging", reason: "Platform rule P7 — every sensitive change is logged." },
  { label: "No hard delete of financial records", reason: "Platform rule P6 — cancel or reverse with a reason." },
  { label: "Tenant and role data isolation", reason: "Platform rule P4 — enforced in the database (RLS)." },
  { label: "Minimum password & 2FA for privileged roles", reason: "Security baseline for Super Admin, Principal, Accountant, Exam Controller." },
  { label: "Minimum data retention", reason: "Finance and attendance 10 years; results permanent (D38)." },
];

/** Returns features that would also switch off when `key` is turned off. */
export function dependents(key: string, enabled: Record<string, boolean>): FeatureDef[] {
  const out = new Set<string>();
  const walk = (k: string) => {
    FEATURES.filter((f) => f.dependsOn?.includes(k) && enabled[f.key]).forEach((f) => {
      if (!out.has(f.key)) {
        out.add(f.key);
        walk(f.key);
      }
    });
  };
  walk(key);
  return FEATURES.filter((f) => out.has(f.key));
}

export function missingDeps(key: string, enabled: Record<string, boolean>) {
  const f = FEATURES.find((x) => x.key === key);
  return (f?.dependsOn ?? []).filter((d) => !enabled[d]);
}
