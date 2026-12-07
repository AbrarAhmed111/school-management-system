/**
 * Deterministic seed for The Smart School (≈1,514 students, 48 sections, 92 staff).
 * Same seed → same data on every load, so screens, tests and demos are stable.
 */
import type { ClassLevel, Section, Student, Guardian, Staff, FeeHead, FeeStructureRow, Subject, Room, Period, TimetableSlot, SchoolEvent, Exam, Inquiry, Role, AdmissionCategory } from "./types";

export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Stable hash of a string to [0,1). */
export function hash01(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 100000) / 100000;
}

export const SCHOOL = {
  name: "The Smart School",
  nameUrdu: "دی سمارٹ اسکول",
  tagline: "Rooted in values. Ready for tomorrow.",
  campus: "Main Campus, Gulberg III",
  city: "Lahore",
  address: "42-B, Main Boulevard, Gulberg III, Lahore 54660",
  phone: "042-3577 8800",
  mobile: "0300-845 2211",
  whatsapp: "923008452211",
  email: "info@thesmartschool.edu.pk",
  admissionsEmail: "admissions@thesmartschool.edu.pk",
  founded: 1998,
  session: "2026-27",
  sessionStartYear: 2026,
  bank: { name: "Meezan Bank", branch: "Gulberg Branch", account: "0211-0104567890" },
  social: {
    facebook: "https://facebook.com/",
    instagram: "https://instagram.com/",
    linkedin: "https://linkedin.com/",
    youtube: "https://youtube.com/",
    whatsapp: "https://wa.me/923008452211",
  },
};

/** "Today" for the demo dataset, in school-local time. */
export const TODAY = "2026-12-02";

const MALE = ["Muhammad Ali", "Ahmed", "Hassan", "Hamza", "Abdullah", "Usman", "Bilal", "Zain", "Ibrahim", "Ayaan", "Rayyan", "Saad", "Faizan", "Arham", "Taha", "Danish", "Haris", "Umar", "Shayan", "Mustafa", "Muhammad Ahmad", "Zaid", "Huzaifa", "Areeb", "Ammar", "Talha", "Muhammad Hassan", "Rohail", "Sarim", "Yahya", "Imran", "Daniyal", "Moiz", "Fahad", "Waleed", "Aliyan", "Shahzaib", "Noman", "Kashan", "Raza"];
const FEMALE = ["Ayesha", "Fatima", "Zainab", "Maryam", "Hafsa", "Aleena", "Eman", "Anaya", "Hoorain", "Laiba", "Areeba", "Mahnoor", "Iqra", "Sana", "Hiba", "Noor", "Khadija", "Zoya", "Amna", "Rida", "Inaya", "Alishba", "Haniya", "Minahil", "Sidra", "Dua", "Aiza", "Mehwish", "Umaima", "Javeria", "Abeeha", "Rameen", "Mishal", "Wajiha", "Fizza", "Hareem", "Ume Habiba", "Esha", "Mahrukh", "Zunaira"];
const SURNAMES = ["Khan", "Ahmed", "Malik", "Butt", "Sheikh", "Chaudhry", "Qureshi", "Siddiqui", "Raza", "Hussain", "Iqbal", "Mirza", "Javed", "Aslam", "Akhtar", "Rana", "Bhatti", "Awan", "Abbasi", "Farooq", "Nawaz", "Tariq", "Zafar", "Saleem", "Haider", "Gill", "Cheema", "Rehman", "Anwar", "Shah"];
const FATHER_FIRST = ["Muhammad Imran", "Tariq", "Asif", "Khalid", "Nadeem", "Shahid", "Rizwan", "Kamran", "Faisal", "Zahid", "Naveed", "Waqas", "Adnan", "Sohail", "Arshad", "Javed", "Amir", "Irfan", "Salman", "Abid", "Muhammad Asim", "Umair", "Atif", "Jamil"];
const MOTHER_FIRST = ["Saima", "Nadia", "Rabia", "Sadia", "Asma", "Farah", "Uzma", "Shazia", "Hina", "Sobia", "Ambreen", "Naila", "Samina", "Lubna", "Rubina", "Fozia", "Bushra", "Kiran"];
const AREAS = ["Gulberg III", "Model Town", "Johar Town", "Garden Town", "Faisal Town", "Township", "Iqbal Town", "Cantt", "DHA Phase 5", "Shadman", "Samanabad", "Wapda Town"];
const URDU_MAP: Record<string, string> = { Ahmed: "احمد", Ayesha: "عائشہ", Fatima: "فاطمہ", Hassan: "حسن", Zainab: "زینب", Ali: "علی", Khan: "خان", Malik: "ملک", Maryam: "مریم", Hamza: "حمزہ", Usman: "عثمان", Butt: "بٹ" };

export const CLASSES: ClassLevel[] = [
  { id: "pg", name: "Playgroup", short: "PG", order: 0, level: "pre_primary" },
  { id: "nur", name: "Nursery", short: "Nur", order: 1, level: "pre_primary" },
  { id: "prep", name: "Prep", short: "Prep", order: 2, level: "pre_primary" },
  ...Array.from({ length: 10 }, (_, i) => ({ id: `g${i + 1}`, name: `Grade ${i + 1}`, short: `${i + 1}`, order: i + 3, level: (i < 5 ? "primary" : "secondary") as ClassLevel["level"] })),
];

const SECTION_COUNT: Record<string, number> = { pg: 2, nur: 3, prep: 3, g1: 4, g2: 4, g3: 4, g4: 4, g5: 4, g6: 4, g7: 4, g8: 4, g9: 4, g10: 4 };
const SECTION_NAMES = ["A", "B", "C", "D"];

export const SUBJECTS: Subject[] = [
  { code: "ENG", name: "English", color: "#2F5DA8" },
  { code: "URD", name: "Urdu", color: "#3E7A63" },
  { code: "MTH", name: "Mathematics", color: "#8A1D2F" },
  { code: "SCI", name: "General Science", color: "#C9851F" },
  { code: "ISL", name: "Islamiat", color: "#2F6150" },
  { code: "SST", name: "Social Studies", color: "#7A4D12" },
  { code: "CMP", name: "Computer", color: "#1E2944" },
  { code: "PHY", name: "Physics", color: "#5B4BA0" },
  { code: "CHM", name: "Chemistry", color: "#A6324A" },
  { code: "BIO", name: "Biology", color: "#2E8B57" },
  { code: "PST", name: "Pakistan Studies", color: "#4D6B2F" },
  { code: "ART", name: "Art & Craft", color: "#C2566A" },
  { code: "NAZ", name: "Nazra Quran", color: "#3B6E8F" },
];

export function subjectsForClass(classId: string): string[] {
  const c = CLASSES.find((x) => x.id === classId)!;
  if (c.level === "pre_primary") return ["ENG", "URD", "MTH", "ART", "NAZ"];
  if (c.level === "primary") return ["ENG", "URD", "MTH", "SCI", "ISL", "SST", "CMP"];
  if (c.order >= 11) return ["ENG", "URD", "MTH", "PHY", "CHM", "BIO", "ISL", "PST", "CMP"];
  return ["ENG", "URD", "MTH", "SCI", "ISL", "SST", "CMP", "NAZ"];
}

export const FEE_HEADS: FeeHead[] = [
  { code: "TUITION", name: "Tuition fee", frequency: "monthly", refundable: false, account: "4010" },
  { code: "ADMISSION", name: "Admission fee", frequency: "one_time", refundable: false, account: "4020" },
  { code: "SECURITY", name: "Security deposit", frequency: "one_time", refundable: true, account: "2100" },
  { code: "ANNUAL", name: "Annual / development fund", frequency: "annual", refundable: false, account: "4030" },
  { code: "REG", name: "Registration & prospectus", frequency: "one_time", refundable: false, account: "4040" },
  { code: "EXAM", name: "Examination fee", frequency: "on_demand", refundable: false, account: "4050" },
  { code: "LAB", name: "Laboratory fee", frequency: "monthly", refundable: false, account: "4060" },
  { code: "COMP", name: "Computer fee", frequency: "monthly", refundable: false, account: "4070" },
  { code: "TRANSPORT", name: "Transport", frequency: "monthly", refundable: false, account: "4080" },
  { code: "FINE", name: "Late payment fine", frequency: "on_demand", refundable: false, account: "4090" },
  { code: "IDCARD", name: "ID card reprint", frequency: "on_demand", refundable: false, account: "4100" },
  { code: "CERT", name: "Certificate fee", frequency: "on_demand", refundable: false, account: "4110" },
];

export const FEE_STRUCTURE: FeeStructureRow[] = CLASSES.map((c) => {
  const base = c.level === "pre_primary" ? 6500 : c.level === "primary" ? 7500 + (c.order - 3) * 350 : 9500 + (c.order - 8) * 600;
  return {
    classId: c.id,
    tuition: Math.round(base / 50) * 50,
    annualFund: c.level === "secondary" ? 18000 : 14000,
    examFee: c.level === "pre_primary" ? 0 : 1500,
    labFee: c.order >= 11 ? 800 : 0,
    computerFee: c.level === "pre_primary" ? 0 : 500,
    admissionFee: 25000,
    security: 10000,
  };
});

export const ROOMS: Room[] = [
  ...Array.from({ length: 48 }, (_, i) => ({ id: `r${101 + i}`, name: `Room ${101 + i}`, kind: "classroom" as const, capacity: 34 })),
  { id: "lab-phy", name: "Physics Lab", kind: "lab", capacity: 32 },
  { id: "lab-chm", name: "Chemistry Lab", kind: "lab", capacity: 32 },
  { id: "lab-bio", name: "Biology Lab", kind: "lab", capacity: 32 },
  { id: "lab-cmp1", name: "Computer Lab 1", kind: "lab", capacity: 36 },
  { id: "lab-cmp2", name: "Computer Lab 2", kind: "lab", capacity: 30 },
  { id: "library", name: "Library", kind: "library", capacity: 60 },
  { id: "hall", name: "Auditorium", kind: "hall", capacity: 400 },
  { id: "ground", name: "Sports Ground", kind: "ground", capacity: 300 },
];

export const PERIODS: Period[] = [
  { no: 0, start: "07:50", end: "08:05", kind: "assembly", label: "Assembly" },
  { no: 1, start: "08:05", end: "08:45", kind: "teaching" },
  { no: 2, start: "08:45", end: "09:25", kind: "teaching" },
  { no: 3, start: "09:25", end: "10:05", kind: "teaching" },
  { no: 4, start: "10:05", end: "10:45", kind: "teaching" },
  { no: -1, start: "10:45", end: "11:10", kind: "break", label: "Break" },
  { no: 5, start: "11:10", end: "11:50", kind: "teaching" },
  { no: 6, start: "11:50", end: "12:30", kind: "teaching" },
  { no: 7, start: "12:30", end: "13:10", kind: "teaching" },
];

const DESIGNATIONS_TEACH = ["Senior Teacher", "Teacher", "Teacher", "Subject Specialist", "Junior Teacher"];
const QUALS = ["M.A. English", "M.Sc. Mathematics", "M.Sc. Physics", "M.Sc. Chemistry", "M.Phil. Urdu", "B.Ed., M.A.", "M.Sc. Computer Science", "M.Sc. Botany", "M.A. Islamiat", "M.A. History"];

export interface SeedData {
  classes: ClassLevel[];
  sections: Section[];
  students: Student[];
  guardians: Guardian[];
  staff: Staff[];
  timetable: TimetableSlot[];
  events: SchoolEvent[];
  exams: Exam[];
  inquiries: Inquiry[];
}

let cache: SeedData | null = null;

export function seed(): SeedData {
  if (cache) return cache;
  const r = mulberry32(20260402);
  const pick = <T,>(arr: T[]) => arr[Math.floor(r() * arr.length)];
  const digits = (n: number) => Array.from({ length: n }, () => Math.floor(r() * 10)).join("");
  const phone = () => `03${pick(["00", "01", "02", "03", "05", "08", "11", "13", "21", "33", "45"])}${digits(7)}`;
  const cnic = () => `35202${digits(7)}${Math.floor(r() * 10)}`;

  // ---- Staff -------------------------------------------------------------
  const staff: Staff[] = [];
  const leadership: [string, string, Role[], Staff["department"], "M" | "F"][] = [
    ["Dr. Sameena Akhtar", "Principal", ["principal"], "Administration", "F"],
    ["Mr. Haroon Rasheed", "Director", ["super_admin"], "Administration", "M"],
    ["Mrs. Nighat Sultana", "Vice Principal (Primary)", ["vice_principal"], "Primary", "F"],
    ["Mr. Adeel Anjum", "Vice Principal (Secondary)", ["vice_principal", "teacher"], "Secondary", "M"],
    ["Mr. Kashif Mehmood", "Registrar", ["registrar"], "Administration", "M"],
    ["Mr. Zeeshan Haider", "Accounts Manager", ["accountant", "hr_officer"], "Accounts", "M"],
    ["Mr. Waseem Abbas", "Cashier (Counter 1)", ["cashier"], "Accounts", "M"],
    ["Ms. Rabia Noreen", "Cashier (Counter 2)", ["cashier"], "Accounts", "F"],
    ["Mrs. Farzana Kausar", "Exam Controller", ["exam_controller", "teacher"], "Secondary", "F"],
    ["Mr. Imran Saeed", "Timetable Coordinator", ["timetable_coordinator", "teacher"], "Secondary", "M"],
    ["Ms. Sehrish Naz", "Receptionist", ["receptionist"], "Administration", "F"],
    ["Mr. Tanveer Ahmad", "Librarian", ["librarian"], "Support", "M"],
  ];
  leadership.forEach(([name, designation, roles, department, gender], i) =>
    staff.push({
      id: `st${String(i + 1).padStart(3, "0")}`,
      name,
      designation,
      department,
      roles,
      cnic: cnic(),
      phone: phone(),
      email: `${name.split(" ").slice(-1)[0].toLowerCase()}@thesmartschool.edu.pk`,
      joiningDate: `20${String(5 + Math.floor(r() * 15)).padStart(2, "0")}-0${1 + Math.floor(r() * 8)}-01`,
      status: "active",
      subjects: roles.includes("teacher") ? [pick(["MTH", "PHY", "ENG", "CHM"])] : [],
      qualification: pick(QUALS),
      gender,
      salary: { basic: 85000 + Math.floor(r() * 60) * 1000, houseRent: 30000, conveyance: 8000, medical: 6000, special: 10000, providentFund: true, loanInstalment: 0 },
    }),
  );
  staff[0].photo = "/images/site/principal.jpg";
  const teacherCount = 72;
  const subjectPool = ["ENG", "URD", "MTH", "SCI", "ISL", "SST", "CMP", "PHY", "CHM", "BIO", "PST", "ART", "NAZ"];
  for (let i = 0; i < teacherCount; i++) {
    const female = r() < 0.72;
    const first = female ? pick(["Sadia", "Amina", "Sana", "Hina", "Uzma", "Rubab", "Kiran", "Nida", "Mehreen", "Asma", "Saba", "Faiza", "Ayesha", "Rabia", "Tahira", "Shumaila", "Bushra", "Iram"]) : pick(["Bilal", "Usman", "Asad", "Fahad", "Kamran", "Naveed", "Shahid", "Adnan", "Waqar", "Junaid", "Omer"]);
    const name = `${female ? pick(["Ms.", "Mrs."]) : "Mr."} ${first} ${pick(SURNAMES)}`;
    const s1 = subjectPool[i % subjectPool.length];
    const s2 = r() < 0.4 ? pick(subjectPool) : null;
    staff.push({
      id: `st${String(staff.length + 1).padStart(3, "0")}`,
      name,
      designation: pick(DESIGNATIONS_TEACH),
      department: i < 14 ? "Pre-Primary" : i < 40 ? "Primary" : "Secondary",
      roles: ["teacher"],
      cnic: cnic(),
      phone: phone(),
      email: `${first.toLowerCase()}.${i + 1}@thesmartschool.edu.pk`,
      joiningDate: `20${String(8 + Math.floor(r() * 18)).padStart(2, "0")}-0${1 + Math.floor(r() * 8)}-15`,
      status: r() < 0.04 ? "on_leave" : "active",
      subjects: s2 && s2 !== s1 ? [s1, s2] : [s1],
      qualification: pick(QUALS),
      gender: female ? "F" : "M",
      salary: { basic: 42000 + Math.floor(r() * 40) * 1000, houseRent: 15000, conveyance: 5000, medical: 3000, special: r() < 0.3 ? 5000 : 0, providentFund: r() < 0.6, loanInstalment: r() < 0.1 ? 5000 : 0 },
    });
  }
  staff.find((s) => s.id === "st013")!.photo = "/images/site/teacher-whiteboard.jpg";
  staff.find((s) => s.id === "st013")!.name = "Ms. Amina Siddiqui";
  staff.find((s) => s.id === "st013")!.gender = "F";
  // support staff
  ["Driver", "Driver", "Nurse", "Security Guard", "Security Guard", "Lab Assistant", "IT Officer", "Office Assistant"].forEach((d) =>
    staff.push({
      id: `st${String(staff.length + 1).padStart(3, "0")}`,
      name: `${d === "Nurse" ? "Ms." : "Mr."} ${d === "Nurse" ? pick(["Shabana", "Nasreen"]) : pick(["Akram", "Riaz", "Nasir", "Ghulam Abbas", "Sajid", "Pervaiz"])} ${pick(SURNAMES)}`,
      designation: d,
      department: "Support",
      roles: [],
      cnic: cnic(),
      phone: phone(),
      email: "",
      joiningDate: "2015-08-01",
      status: "active",
      subjects: [],
      qualification: "—",
      gender: d === "Nurse" ? "F" : "M",
      salary: { basic: 32000, houseRent: 8000, conveyance: 3000, medical: 2000, special: 0, providentFund: false, loanInstalment: 0 },
    }),
  );

  const teachers = staff.filter((s) => s.roles.includes("teacher"));

  // ---- Sections ------------------------------------------------------------
  const sections: Section[] = [];
  let roomIdx = 0;
  let tIdx = 12;
  for (const c of CLASSES) {
    for (let i = 0; i < SECTION_COUNT[c.id]; i++) {
      const ct = staff[tIdx++] ?? null;
      sections.push({ id: `${c.id}-${SECTION_NAMES[i].toLowerCase()}`, classId: c.id, name: SECTION_NAMES[i], capacity: c.level === "pre_primary" ? 28 : 34, classTeacherId: ct?.id ?? null, room: ROOMS[roomIdx++].name });
    }
  }

  // ---- Families, guardians, students ---------------------------------------
  const students: Student[] = [];
  const guardians: Guardian[] = [];
  let roll = 10421; // continues from legacy numbering (D1)
  let familyNo = 0;
  const sectionFill = new Map<string, number>();
  const targetPerSection = (s: Section) => (s.capacity === 28 ? 26 : 32) - Math.floor(hash01(s.id) * 3);

  const openSections = () => sections.filter((s) => (sectionFill.get(s.id) ?? 0) < targetPerSection(s));
  while (openSections().length) {
    familyNo++;
    const famId = `fam${String(familyNo).padStart(4, "0")}`;
    const surname = pick(SURNAMES);
    const father = `${pick(FATHER_FIRST)} ${surname}`;
    const mother = `${pick(MOTHER_FIRST)} ${pick(SURNAMES)}`;
    const fCnic = cnic();
    const fPhone = phone();
    const area = pick(AREAS);
    const kids = r() < 0.55 ? 1 : r() < 0.75 ? 2 : r() < 0.92 ? 3 : 4;
    const twins = kids >= 2 && r() < 0.05;
    guardians.push({ id: `gd${familyNo}a`, name: father, relation: "father", cnic: fCnic, phone: fPhone, email: r() < 0.6 ? `${father.split(" ")[0].toLowerCase()}${familyNo}@gmail.com` : undefined, language: r() < 0.35 ? "ur" : "en", channel: r() < 0.85 ? "whatsapp" : "sms", occupation: pick(["Business", "Engineer", "Doctor", "Banker", "Govt. Officer", "Teacher", "Shopkeeper", "IT Professional", "Lawyer"]), portalAccess: true, familyId: famId });
    if (r() < 0.6) guardians.push({ id: `gd${familyNo}b`, name: mother, relation: "mother", cnic: cnic(), phone: phone(), language: "ur", channel: "whatsapp", portalAccess: true, familyId: famId });
    const category: AdmissionCategory = r() < 0.025 ? "orphan" : r() < 0.04 ? "staff_child" : r() < 0.06 ? "kinship" : "regular";
    let lastDob = "";
    for (let k = 0; k < kids; k++) {
      const open = openSections();
      if (!open.length) break;
      const sec = k === 0 ? pick(open) : twins && k === 1 ? sections.find((s) => s.id === students[students.length - 1].sectionId)! : pick(open);
      if ((sectionFill.get(sec.id) ?? 0) >= targetPerSection(sec)) continue;
      const cls = CLASSES.find((c) => c.id === sec.classId)!;
      const birthYear = 2026 - (cls.order + 3);
      const dob = twins && k === 1 && lastDob ? lastDob : `${birthYear}-${String(1 + Math.floor(r() * 12)).padStart(2, "0")}-${String(1 + Math.floor(r() * 28)).padStart(2, "0")}`;
      lastDob = dob;
      const gender: "M" | "F" = r() < 0.52 ? "M" : "F";
      const first = gender === "M" ? pick(MALE) : pick(FEMALE);
      const name = `${first} ${surname}`;
      const urdu = name
        .split(" ")
        .map((p) => URDU_MAP[p])
        .filter(Boolean);
      const admYear = Math.max(2015, 2026 - Math.floor(r() * (cls.order + 1)));
      const status: Student["status"] = r() < 0.006 ? "suspended" : "active";
      students.push({
        id: `s${roll}`,
        rollNo: roll++,
        name,
        nameUrdu: urdu.length === 2 ? urdu.join(" ") : undefined,
        gender,
        dob,
        bForm: r() < 0.97 ? `35202${digits(8)}` : null,
        status,
        category: r() < 0.03 ? "merit" : category,
        classId: cls.id,
        sectionId: sec.id,
        admissionDate: `${admYear}-04-${String(1 + Math.floor(r() * 20)).padStart(2, "0")}`,
        familyId: famId,
        fatherName: father,
        fatherCnic: fCnic,
        motherName: mother,
        phone: fPhone,
        address: `House ${1 + Math.floor(r() * 400)}, Block ${pick(["A", "B", "C", "D", "E", "F", "G", "H", "J", "K"])}, ${area}, Lahore`,
        bloodGroup: pick(["A+", "B+", "O+", "AB+", "A-", "B-", "O-", "B+", "O+"]),
        allergies: r() < 0.06 ? pick(["Peanuts", "Dust", "Penicillin", "Eggs", "Lactose"]) : undefined,
        medicalNote: r() < 0.03 ? pick(["Asthma — inhaler in bag", "Type 1 diabetes", "Wears glasses"]) : undefined,
        transportRoute: r() < 0.28 ? pick(["Route 1 — Model Town", "Route 2 — Johar Town", "Route 3 — DHA", "Route 4 — Township"]) : null,
        meritPercent: Math.round((55 + r() * 44) * 10) / 10,
      });
      sectionFill.set(sec.id, (sectionFill.get(sec.id) ?? 0) + 1);
    }
  }

  // a handful of withdrawn students for the left-students ledger
  for (let i = 0; i < 38; i++) {
    const sec = pick(sections);
    const gender: "M" | "F" = r() < 0.5 ? "M" : "F";
    const surname = pick(SURNAMES);
    students.push({
      id: `s${roll}`,
      rollNo: roll++,
      name: `${gender === "M" ? pick(MALE) : pick(FEMALE)} ${surname}`,
      gender,
      dob: "2015-05-10",
      bForm: `35202${digits(8)}`,
      status: i < 30 ? "withdrawn" : "graduated",
      category: "regular",
      classId: sec.classId,
      sectionId: sec.id,
      admissionDate: "2019-04-05",
      familyId: `famw${i}`,
      fatherName: `${pick(FATHER_FIRST)} ${surname}`,
      fatherCnic: cnic(),
      motherName: `${pick(MOTHER_FIRST)} ${surname}`,
      phone: phone(),
      address: `${pick(AREAS)}, Lahore`,
      bloodGroup: "B+",
      transportRoute: null,
    });
  }

  // Demo family for the parent portal: Ayesha (Grade 7-B) and Hamza (Grade 3-A)
  const demoFam = "fam-demo";
  const demoFather = "Muhammad Imran Qureshi";
  const demoKids: [string, string, "M" | "F", string, string][] = [
    ["Ayesha Imran", "عائشہ عمران", "F", "g7-b", "2014-03-14"],
    ["Hamza Imran", "حمزہ عمران", "M", "g3-a", "2018-09-02"],
  ];
  demoKids.forEach(([name, urdu, gender, sectionId, dob], i) => {
    const cls = sections.find((s) => s.id === sectionId)!.classId;
    students.push({ id: `s${9001 + i}`, rollNo: 9001 + i, name, nameUrdu: urdu, gender, dob, bForm: `352021234567${i}`, status: "active", category: "regular", classId: cls, sectionId, admissionDate: i === 0 ? "2019-04-03" : "2023-04-04", familyId: demoFam, fatherName: demoFather, fatherCnic: "3520212345671", motherName: "Saima Imran", phone: "03008452299", address: "House 118, Block E, Model Town, Lahore", bloodGroup: i === 0 ? "B+" : "O+", allergies: i === 1 ? "Peanuts" : undefined, photo: i === 0 ? "/images/site/portrait-girl.jpg" : "/images/site/portrait-boy.jpg", transportRoute: "Route 1 — Model Town", meritPercent: i === 0 ? 91.4 : 84.2 });
  });
  guardians.push({ id: "gd-demo", name: demoFather, relation: "father", cnic: "3520212345671", phone: "03008452299", email: "imran.qureshi@gmail.com", language: "en", channel: "whatsapp", occupation: "Banker", portalAccess: true, familyId: demoFam });
  guardians.push({ id: "gd-demo-m", name: "Saima Imran", relation: "mother", cnic: "3520276543212", phone: "03218452299", language: "ur", channel: "whatsapp", portalAccess: true, familyId: demoFam });

  // ---- Timetable -------------------------------------------------------------
  const timetable: TimetableSlot[] = [];
  const teacherBusy = new Set<string>();
  const teacherDayLoad = new Map<string, number>();
  const roomBusy = new Set<string>();
  for (const sec of sections) {
    const subs = subjectsForClass(sec.classId);
    for (let day = 1; day <= 5; day++) {
      const periods = day === 5 ? 5 : 7;
      for (let p = 1; p <= periods; p++) {
        const subject = subs[(p + day * 2 + sec.name.charCodeAt(0)) % subs.length];
        let candidates = teachers.filter((t) => t.subjects.includes(subject) && !teacherBusy.has(`${t.id}|${day}|${p}`));
        // Fallback: any free teacher with the lightest load that day (keeps the grid clash-free).
        if (!candidates.length) candidates = teachers.filter((t) => !teacherBusy.has(`${t.id}|${day}|${p}`) && (teacherDayLoad.get(`${t.id}|${day}`) ?? 0) < 6);
        const t = candidates.length ? candidates[Math.floor(hash01(sec.id + day + p) * candidates.length)] : null;
        if (t) {
          teacherBusy.add(`${t.id}|${day}|${p}`);
          teacherDayLoad.set(`${t.id}|${day}`, (teacherDayLoad.get(`${t.id}|${day}`) ?? 0) + 1);
        }
        const own = `r${101 + sections.indexOf(sec)}`;
        const wantLab = subject === "CMP" ? (["lab-cmp1", "lab-cmp2"].find((l) => !roomBusy.has(`${l}|${day}|${p}`)) ?? null) : ["PHY", "CHM", "BIO"].includes(subject) && p % 3 === 0 ? `lab-${subject.toLowerCase().slice(0, 3)}` : null;
        const room = wantLab && !roomBusy.has(`${wantLab}|${day}|${p}`) ? wantLab : own;
        roomBusy.add(`${room}|${day}|${p}`);
        timetable.push({ id: `${sec.id}-${day}-${p}`, sectionId: sec.id, day, period: p, subject, teacherId: t?.id ?? null, roomId: room });
      }
    }
  }
  // Make Ms. Amina Siddiqui (demo teacher) class teacher of 7-B and give her a solid English load.
  const demoT = "st013";
  const g7b = sections.find((s) => s.id === "g7-b")!;
  const prevOwner = sections.find((s) => s.classTeacherId === demoT);
  if (prevOwner) prevOwner.classTeacherId = g7b.classTeacherId;
  g7b.classTeacherId = demoT;
  // Give the demo teacher English periods in 7-B and three other sections (keeps clash-free).
  for (const slot of timetable) {
    if (slot.teacherId === demoT && !["g7-b", "g7-a", "g8-a", "g6-c"].includes(slot.sectionId)) slot.teacherId = null;
  }
  for (const slot of timetable) {
    if (["g7-b", "g7-a", "g8-a", "g6-c"].includes(slot.sectionId) && slot.subject === "ENG") {
      const busy = timetable.some((o) => o !== slot && o.teacherId === demoT && o.day === slot.day && o.period === slot.period);
      if (!busy) slot.teacherId = demoT;
    }
  }
  for (const slot of timetable) {
    if (slot.teacherId === null && slot.subject === "ENG") {
      const free = teachers.find((t) => t.id !== demoT && t.subjects.includes("ENG") && !timetable.some((o) => o.teacherId === t.id && o.day === slot.day && o.period === slot.period));
      if (free) slot.teacherId = free.id;
    }
  }
  staff.find((s) => s.id === demoT)!.subjects = ["ENG"];

  // ---- Calendar ------------------------------------------------------------
  const events: SchoolEvent[] = [
    { id: "e1", title: "Quaid-e-Azam Day", date: "2026-12-25", kind: "holiday" },
    { id: "e2", title: "Winter vacation", date: "2026-12-22", endDate: "2027-01-04", kind: "vacation" },
    { id: "e3", title: "Mid-term examinations", date: "2026-12-07", endDate: "2026-12-16", kind: "exam" },
    { id: "e4", title: "Parent–Teacher Meeting", date: "2026-12-19", kind: "ptm", description: "Mid-term results discussion, 9:00–12:30" },
    { id: "e5", title: "Annual Sports Gala", date: "2027-02-12", endDate: "2027-02-13", kind: "sports", description: "Track events, football, and the inter-house relay" },
    { id: "e6", title: "Science & Robotics Expo", date: "2027-01-23", kind: "event", description: "Grades 6–10 project exhibition, open to parents" },
    { id: "e7", title: "Kashmir Solidarity Day", date: "2027-02-05", kind: "holiday" },
    { id: "e8", title: "Pakistan Day", date: "2027-03-23", kind: "holiday" },
    { id: "e9", title: "Final term examinations", date: "2027-03-01", endDate: "2027-03-15", kind: "exam" },
    { id: "e10", title: "Prize Distribution", date: "2027-03-27", kind: "event" },
    { id: "e11", title: "Iqbal Day assembly", date: "2026-11-09", kind: "event" },
  ];

  const exams: Exam[] = [
    { id: "ex-m1", name: "Monthly Test — September", type: "monthly", classIds: CLASSES.filter((c) => c.level !== "pre_primary").map((c) => c.id), startDate: "2026-09-21", endDate: "2026-09-25", status: "published", weightage: 10 },
    { id: "ex-m2", name: "Monthly Test — October", type: "monthly", classIds: CLASSES.filter((c) => c.level !== "pre_primary").map((c) => c.id), startDate: "2026-10-19", endDate: "2026-10-23", status: "marking", weightage: 10 },
    { id: "ex-mid", name: "Mid-Term Examination 2026", type: "mid_term", classIds: CLASSES.map((c) => c.id), startDate: "2026-12-07", endDate: "2026-12-16", status: "scheduled", weightage: 30 },
    { id: "ex-final", name: "Final Term Examination 2027", type: "final_term", classIds: CLASSES.map((c) => c.id), startDate: "2027-03-01", endDate: "2027-03-15", status: "planning", weightage: 60 },
  ];

  const inquiries: Inquiry[] = Array.from({ length: 46 }, (_, i) => {
    const g = r() < 0.5;
    const statuses: Inquiry["status"][] = ["new", "contacted", "test_scheduled", "tested", "admitted", "lost"];
    const st = statuses[Math.min(5, Math.floor(r() * 6.4))];
    return {
      id: `inq${i + 1}`,
      childName: `${g ? pick(FEMALE) : pick(MALE)} ${pick(SURNAMES)}`,
      parentName: `${pick(FATHER_FIRST)} ${pick(SURNAMES)}`,
      phone: phone(),
      classApplied: pick(CLASSES).name,
      source: pick(["walk_in", "phone", "website", "whatsapp", "website"] as const),
      status: st,
      testDate: st === "test_scheduled" || st === "tested" ? `2026-12-${String(3 + Math.floor(r() * 12)).padStart(2, "0")}` : undefined,
      createdAt: `2026-${pick(["10", "11", "11", "12"])}-${String(1 + Math.floor(r() * 28)).padStart(2, "0")}T10:00:00+05:00`,
      notes: r() < 0.3 ? pick(["Sibling already studying in 5-B", "Asked about transport to DHA", "Wants Cambridge stream later", "Relocating from Islamabad"]) : undefined,
    };
  });

  cache = { classes: CLASSES, sections, students, guardians, staff, timetable, events, exams, inquiries };
  return cache;
}
