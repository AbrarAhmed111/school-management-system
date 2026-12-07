import {
  LayoutDashboard,
  Users,
  UserPlus,
  ArrowUpCircle,
  LogOut as LogOutIcon,
  IdCard,
  Wallet,
  Receipt,
  Banknote,
  AlertTriangle,
  CalendarCheck2,
  NotebookPen,
  CalendarRange,
  ClipboardList,
  FileSpreadsheet,
  Award,
  Megaphone,
  UserCog,
  Briefcase,
  BarChart3,
  Layers,
  ShieldCheck,
  Settings2,
  Bus,
  Home,
  BookOpen,
  CreditCard,
  MessageSquare,
  GraduationCap,
  Building2,
  KeyRound,
  DatabaseZap,
  Activity,
  type LucideIcon,
} from "lucide-react";
import type { Role } from "@/lib/data/types";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  feature?: string;
  roles?: Role[]; // admin portal: roles that see it (super_admin + principal see everything)
  badge?: string;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

const FIN: Role[] = ["accountant", "cashier", "auditor"];
const REG: Role[] = ["registrar", "receptionist", "vice_principal"];
const ACAD: Role[] = ["vice_principal", "exam_controller", "timetable_coordinator"];

export const ADMIN_NAV: NavGroup[] = [
  { label: "Overview", items: [{ href: "/admin", label: "Dashboard", icon: LayoutDashboard }] },
  {
    label: "Students",
    items: [
      { href: "/admin/students", label: "Student directory", icon: Users, feature: "students", roles: [...REG, "accountant", "exam_controller", "auditor"] },
      { href: "/admin/admissions", label: "Admissions", icon: UserPlus, feature: "admissions", roles: ["registrar", "receptionist"] },
      { href: "/admin/promotion", label: "Promotion & sections", icon: ArrowUpCircle, feature: "promotion", roles: ["registrar", "vice_principal"] },
      { href: "/admin/withdrawals", label: "Withdrawals & SLC", icon: LogOutIcon, feature: "withdrawal", roles: ["registrar"] },
      { href: "/admin/id-cards", label: "ID cards", icon: IdCard, feature: "idcards", roles: ["registrar"] },
    ],
  },
  {
    label: "Finance",
    items: [
      { href: "/admin/fees/counter", label: "Cash counter", icon: Banknote, feature: "counter", roles: ["cashier", "accountant"] },
      { href: "/admin/fees/challans", label: "Billing & challans", icon: Receipt, feature: "challans", roles: ["accountant", "auditor"] },
      { href: "/admin/fees/collections", label: "Collections & closing", icon: Wallet, feature: "counter", roles: FIN },
      { href: "/admin/fees/defaulters", label: "Defaulters & recovery", icon: AlertTriangle, feature: "recovery", roles: ["accountant", "auditor"] },
      { href: "/admin/fees/structure", label: "Fee structure", icon: CreditCard, feature: "fees", roles: ["accountant", "auditor"] },
    ],
  },
  {
    label: "Academics",
    items: [
      { href: "/admin/attendance", label: "Attendance", icon: CalendarCheck2, feature: "attendance", roles: ["vice_principal", "registrar", "receptionist"] },
      { href: "/admin/diary", label: "Diary & homework", icon: NotebookPen, feature: "diary", roles: ["vice_principal"] },
      { href: "/admin/timetable", label: "Timetable", icon: CalendarRange, feature: "timetable", roles: ACAD },
      { href: "/admin/exams", label: "Examinations", icon: ClipboardList, feature: "exams", roles: ACAD },
      { href: "/admin/exams/marks", label: "Award sheets", icon: FileSpreadsheet, feature: "results", roles: ["exam_controller", "vice_principal"] },
      { href: "/admin/exams/results", label: "Results & report cards", icon: Award, feature: "results", roles: ["exam_controller", "vice_principal"] },
    ],
  },
  {
    label: "People",
    items: [
      { href: "/admin/communication", label: "Announcements & messages", icon: Megaphone, feature: "announcements", roles: ["vice_principal", "accountant", "exam_controller", "registrar"] },
      { href: "/admin/staff", label: "Staff", icon: UserCog, feature: "staff", roles: ["hr_officer"] },
      { href: "/admin/hr", label: "HR & payroll", icon: Briefcase, feature: "hr", roles: ["hr_officer", "accountant"] },
      { href: "/admin/extensions", label: "Transport, library & care", icon: Bus, feature: "transport", roles: ["librarian", "registrar", "receptionist"] },
    ],
  },
  {
    label: "Administration",
    items: [
      { href: "/admin/reports", label: "Reports & exports", icon: BarChart3, feature: "reports", roles: ["accountant", "registrar", "exam_controller", "auditor", "vice_principal"] },
      { href: "/admin/jobs", label: "Bulk operations", icon: Layers, feature: "bulk", roles: ["accountant", "registrar", "exam_controller"] },
      { href: "/admin/audit", label: "Audit log", icon: ShieldCheck, feature: "audit", roles: ["auditor"] },
      { href: "/admin/accounts", label: "Accounts & access", icon: KeyRound, roles: ["registrar"] },
      { href: "/admin/migration", label: "Legacy migration", icon: DatabaseZap, roles: ["registrar", "accountant"] },
      { href: "/admin/system", label: "System health", icon: Activity, roles: [] },
      { href: "/admin/settings", label: "Configuration center", icon: Settings2, roles: [] },
    ],
  },
];

export function adminNavFor(role: Role, enabled: Record<string, boolean>): NavGroup[] {
  const all = role === "super_admin" || role === "principal";
  return ADMIN_NAV.map((g) => ({
    ...g,
    items: g.items.filter((i) => (!i.feature || enabled[i.feature] !== false) && (all || !i.roles || i.roles.includes(role)) && !(i.href === "/admin/settings" && role !== "super_admin" && role !== "principal")),
  })).filter((g) => g.items.length);
}

export const TEACHER_NAV: NavItem[] = [
  { href: "/teacher", label: "Today", icon: Home },
  { href: "/teacher/attendance", label: "Attendance", icon: CalendarCheck2, feature: "attendance" },
  { href: "/teacher/diary", label: "Diary", icon: NotebookPen, feature: "diary" },
  { href: "/teacher/marks", label: "Marks", icon: FileSpreadsheet, feature: "results" },
  { href: "/teacher/timetable", label: "Timetable", icon: CalendarRange, feature: "timetable" },
  { href: "/teacher/students", label: "My students", icon: Users },
  { href: "/teacher/me", label: "Me", icon: Briefcase, feature: "hr" },
];

export const PARENT_NAV: NavItem[] = [
  { href: "/parent", label: "Home", icon: Home },
  { href: "/parent/fees", label: "Fees", icon: Wallet, feature: "challans" },
  { href: "/parent/diary", label: "Diary", icon: BookOpen, feature: "diary" },
  { href: "/parent/results", label: "Results", icon: Award, feature: "results" },
  { href: "/parent/messages", label: "Messages", icon: MessageSquare, feature: "announcements" },
];

export const STUDENT_NAV: NavItem[] = [
  { href: "/student", label: "Home", icon: Home },
  { href: "/student/homework", label: "Homework", icon: NotebookPen, feature: "diary" },
  { href: "/student/timetable", label: "Timetable", icon: CalendarRange, feature: "timetable" },
  { href: "/student/results", label: "Results", icon: GraduationCap, feature: "results" },
];

export const PLATFORM_NAV: NavItem[] = [
  { href: "/platform", label: "Schools", icon: Building2 },
  { href: "/platform/plans", label: "Plans & entitlements", icon: Layers },
  { href: "/platform/billing", label: "Billing & usage", icon: Receipt },
  { href: "/platform/support", label: "Support sessions", icon: ShieldCheck },
];
