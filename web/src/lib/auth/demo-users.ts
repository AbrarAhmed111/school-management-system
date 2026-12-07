import type { Role, SessionUser, Portal } from "@/lib/data/types";

/**
 * Demo accounts for the mock data source. When Supabase is connected these are replaced by
 * Supabase Auth users with role claims; the shapes stay the same.
 * Demo password for every account: see DEMO_PASSWORD below (local mock only).
 */
export const DEMO_PASSWORD = "smart2026";

export interface DemoAccount {
  user: SessionUser;
  title: string;
  blurb: string;
  photo?: string;
}

export const DEMO_ACCOUNTS: DemoAccount[] = [
  { title: "Principal", blurb: "Whole-school oversight, approvals and analytics", user: { id: "u-principal", name: "Dr. Sameena Akhtar", email: "principal@thesmartschool.edu.pk", roles: ["principal"], activeRole: "principal", staffId: "st001", photo: "/images/site/principal.jpg" } },
  { title: "Super Admin", blurb: "Configuration center, roles and feature switches", user: { id: "u-director", name: "Haroon Rasheed", email: "director@thesmartschool.edu.pk", roles: ["super_admin"], activeRole: "super_admin", staffId: "st002" } },
  { title: "Accountant", blurb: "Fee structure, challans, recovery, payroll", user: { id: "u-accounts", name: "Zeeshan Haider", email: "accounts@thesmartschool.edu.pk", roles: ["accountant", "hr_officer"], activeRole: "accountant", staffId: "st006" } },
  { title: "Cashier", blurb: "Roll-number counter and daily closing", user: { id: "u-cashier", name: "Waseem Abbas", email: "counter1@thesmartschool.edu.pk", roles: ["cashier"], activeRole: "cashier", staffId: "st007" } },
  { title: "Registrar", blurb: "Admissions, records, promotions and certificates", user: { id: "u-registrar", name: "Kashif Mehmood", email: "registrar@thesmartschool.edu.pk", roles: ["registrar"], activeRole: "registrar", staffId: "st005" } },
  { title: "Teacher", blurb: "Class teacher 7-B · English · also a parent", user: { id: "u-teacher", name: "Ms. Amina Siddiqui", email: "amina@thesmartschool.edu.pk", roles: ["teacher", "parent"], activeRole: "teacher", staffId: "st013", guardianId: "gd-demo-m", photo: "/images/site/teacher-whiteboard.jpg" } },
  { title: "Parent", blurb: "Two children · fees, diary, results", user: { id: "u-parent", name: "Muhammad Imran Qureshi", email: "imran.qureshi@gmail.com", roles: ["parent"], activeRole: "parent", guardianId: "gd-demo" } },
  { title: "Student", blurb: "Ayesha Imran · Grade 7-B", user: { id: "u-student", name: "Ayesha Imran", email: "9001@student.thesmartschool.edu.pk", roles: ["student"], activeRole: "student", studentId: "s9001", photo: "/images/site/portrait-girl.jpg" } },
  { title: "Exam Controller", blurb: "Exams, date sheets, mark locks, results", user: { id: "u-exam", name: "Mrs. Farzana Kausar", email: "exams@thesmartschool.edu.pk", roles: ["exam_controller", "teacher"], activeRole: "exam_controller", staffId: "st009" } },
  { title: "Website Owner", blurb: "Platform console: schools, plans, entitlements", user: { id: "u-owner", name: "Platform Team", email: "owner@smis.platform", roles: ["website_owner"], activeRole: "website_owner" } },
];

export const ROLE_LABEL: Record<Role, string> = {
  super_admin: "Super Admin",
  principal: "Principal",
  vice_principal: "Vice Principal",
  registrar: "Registrar",
  accountant: "Accountant",
  cashier: "Cashier",
  exam_controller: "Exam Controller",
  timetable_coordinator: "Timetable Coordinator",
  teacher: "Teacher",
  receptionist: "Receptionist",
  auditor: "Auditor",
  hr_officer: "HR Officer",
  librarian: "Librarian",
  parent: "Parent",
  student: "Student",
  website_owner: "Website Owner",
};

export function portalForRole(role: Role): Portal {
  if (role === "teacher") return "teacher";
  if (role === "parent") return "parent";
  if (role === "student") return "student";
  if (role === "website_owner") return "platform";
  return "admin";
}

export function homeForRole(role: Role) {
  const p = portalForRole(role);
  if (p === "admin") return role === "cashier" ? "/admin/fees/counter" : "/admin";
  return `/${p}`;
}
