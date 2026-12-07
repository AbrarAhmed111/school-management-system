/** Mock platform (website owner) data — tenants, plans and usage. Replaced by the platform schema on Supabase. */
export interface Tenant {
  id: string;
  name: string;
  city: string;
  plan: "Essentials" | "Standard" | "Complete";
  students: number;
  status: "active" | "trial" | "suspended" | "onboarding";
  since: string;
  mrr: number;
  messagesThisMonth: number;
  storageGb: number;
  health: number; // 0–100
  owner: string;
}

export const TENANTS: Tenant[] = [
  { id: "t-tss", name: "The Smart School — Model Town", city: "Lahore", plan: "Complete", students: 2611, status: "active", since: "2025-03-14", mrr: 182000, messagesThisMonth: 48210, storageGb: 38.2, health: 96, owner: "Haroon Rasheed" },
  { id: "t-alnoor", name: "Al-Noor Grammar School", city: "Faisalabad", plan: "Standard", students: 1240, status: "active", since: "2025-06-02", mrr: 74000, messagesThisMonth: 19840, storageGb: 14.1, health: 91, owner: "Tariq Mehmood" },
  { id: "t-crescent", name: "Crescent Model School", city: "Rawalpindi", plan: "Standard", students: 860, status: "active", since: "2025-08-19", mrr: 52000, messagesThisMonth: 11300, storageGb: 9.4, health: 88, owner: "Rubina Shah" },
  { id: "t-iqra", name: "Iqra Public School", city: "Multan", plan: "Essentials", students: 540, status: "active", since: "2025-11-01", mrr: 24000, messagesThisMonth: 6400, storageGb: 3.1, health: 79, owner: "Abdul Ghafoor" },
  { id: "t-beacon", name: "Beacon Hills Academy", city: "Islamabad", plan: "Complete", students: 1720, status: "active", since: "2026-01-10", mrr: 128000, messagesThisMonth: 30120, storageGb: 22.7, health: 94, owner: "Sana Javed" },
  { id: "t-gulshan", name: "Gulshan Scholars", city: "Karachi", plan: "Standard", students: 990, status: "trial", since: "2026-11-18", mrr: 0, messagesThisMonth: 1820, storageGb: 1.2, health: 70, owner: "Faisal Qadri" },
  { id: "t-ravi", name: "Ravi Campus School", city: "Lahore", plan: "Essentials", students: 410, status: "onboarding", since: "2026-11-28", mrr: 0, messagesThisMonth: 0, storageGb: 0.2, health: 55, owner: "Nadia Pervez" },
  { id: "t-hilltop", name: "Hilltop Girls High School", city: "Abbottabad", plan: "Standard", students: 620, status: "suspended", since: "2025-09-05", mrr: 0, messagesThisMonth: 0, storageGb: 6.8, health: 40, owner: "Shazia Khan" },
];

export const PLANS = [
  { name: "Essentials" as const, price: 45, blurb: "Admissions, records, fees, counter, attendance and reports.", messages: 5000 },
  { name: "Standard" as const, price: 60, blurb: "Everything a school runs on daily, plus parent and teacher portals.", messages: 20000 },
  { name: "Complete" as const, price: 70, blurb: "Every module, extensions and AI assistance.", messages: 50000 },
];

export const MRR_HISTORY = [
  { m: "Jun", v: 312000 },
  { m: "Jul", v: 318000 },
  { m: "Aug", v: 342000 },
  { m: "Sep", v: 366000 },
  { m: "Oct", v: 381000 },
  { m: "Nov", v: 412000 },
  { m: "Dec", v: 460000 },
];
