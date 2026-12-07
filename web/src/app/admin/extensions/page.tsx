"use client";

import { useMemo, useState } from "react";
import { BookCopy, Bus, DoorOpen, HeartPulse, LogIn, LogOut, Search, ShieldAlert, ShieldCheck, Siren } from "lucide-react";
import toast from "react-hot-toast";
import { api, labelSection, TODAY } from "@/lib/data";
import { allStudents } from "@/lib/data/store";
import type { Guardian, Student } from "@/lib/data/types";
import { useEnabled } from "@/lib/hooks";
import { PageHeader, Section, StatCard } from "@/components/ui/blocks";
import { Avatar, Badge, Button, Field, Input, Progress, Segmented, Select, Textarea } from "@/components/ui/primitives";
import { Dialog } from "@/components/ui/overlays";
import { cn, formatDate, formatPhone, formatTime, maskPhone, normalizeName } from "@/lib/utils";

const ROUTES = [
  { name: "Route 1 — Model Town", vehicle: "LEB-4471 · Coaster", driver: "Muhammad Aslam", phone: "03214455120", capacity: 30, stops: ["Model Town Link Rd", "Block E Park", "Kalma Chowk", "Firdous Market", "School"], eta: "07:32", status: "on_time" },
  { name: "Route 2 — Johar Town", vehicle: "LEC-9012 · Coaster", driver: "Ghulam Rasool", phone: "03334411873", capacity: 30, stops: ["Emporium Mall", "Shaukat Khanum", "Expo Centre", "Wapda Town", "School"], eta: "07:41", status: "late" },
  { name: "Route 3 — DHA", vehicle: "LED-1133 · Hiace", driver: "Nadeem Akhtar", phone: "03009983412", capacity: 16, stops: ["Phase 5 CCA", "Y Block", "Phase 3 Masjid", "Walton Rd", "School"], eta: "07:28", status: "on_time" },
  { name: "Route 4 — Township", vehicle: "LEB-7720 · Coaster", driver: "Sajid Mehmood", phone: "03451188234", capacity: 30, stops: ["Township Sector A2", "Akbar Chowk", "Green Town", "Peco Rd", "School"], eta: "07:35", status: "on_time" },
];
const BOOKS = [
  { acc: "LIB-01021", title: "The Secret Garden", author: "Frances H. Burnett", shelf: "F-3", copies: 4, out: 3 },
  { acc: "LIB-01188", title: "Wonder", author: "R. J. Palacio", shelf: "F-5", copies: 3, out: 3 },
  { acc: "LIB-02010", title: "Tehzeeb ki Kahani", author: "Ashfaq Ahmed", shelf: "U-1", copies: 2, out: 1 },
  { acc: "LIB-02344", title: "Oxford Children's Dictionary", author: "Oxford", shelf: "R-1", copies: 6, out: 1 },
  { acc: "LIB-03101", title: "A Short History of Nearly Everything", author: "Bill Bryson", shelf: "N-2", copies: 2, out: 2 },
  { acc: "LIB-03412", title: "Ainak Wala Jinn (Collection)", author: "A. Hameed", shelf: "U-4", copies: 5, out: 4 },
  { acc: "LIB-04090", title: "Charlotte's Web", author: "E. B. White", shelf: "F-2", copies: 4, out: 2 },
  { acc: "LIB-04512", title: "Science Encyclopedia for Kids", author: "DK", shelf: "R-3", copies: 2, out: 0 },
];
type Visit = { id: string; student: Student; at: string; complaint: string; action: string; sentHome: boolean };
type Visitor = { id: string; name: string; purpose: string; meeting: string; in: string; out?: string; cnic: string };

export default function ExtensionsPage() {
  const transportOn = useEnabled("transport");
  const libraryOn = useEnabled("library");
  const clinicOn = useEnabled("clinic");
  const visitorsOn = useEnabled("visitors");
  const tabs = [transportOn && { value: "transport", label: "Transport" }, libraryOn && { value: "library", label: "Library" }, clinicOn && { value: "clinic", label: "Clinic" }, visitorsOn && { value: "visitors", label: "Gate & pickup" }].filter(Boolean) as { value: string; label: string }[];
  const [tab, setTab] = useState(tabs[0]?.value ?? "transport");
  const students = useMemo(() => allStudents().filter((s) => s.status === "active"), []);

  // Library
  const [q, setQ] = useState("");
  const [issue, setIssue] = useState({ roll: "", acc: "" });
  const [loans, setLoans] = useState(() => students.slice(40, 52).map((s, i) => ({ id: `ln${i}`, student: s, book: BOOKS[i % BOOKS.length], due: i < 4 ? "2026-11-26" : "2026-12-09" })));
  // Clinic
  const [visits, setVisits] = useState<Visit[]>(() => students.filter((s) => s.allergies || s.medicalNote).slice(0, 3).map((s, i) => ({ id: `v${i}`, student: s, at: `${TODAY}T${9 + i}:1${i}:00+05:00`, complaint: ["Headache", "Stomach ache", "Minor cut on knee"][i], action: ["Rested 20 min, returned to class", "Parent called, ORS given", "Cleaned and bandaged"][i], sentHome: i === 1 })));
  const [visitOpen, setVisitOpen] = useState(false);
  const [vForm, setVForm] = useState({ roll: "", complaint: "", action: "", sentHome: false });
  const vStudent = students.find((s) => String(s.rollNo) === vForm.roll);
  // Visitors
  const [visitors, setVisitors] = useState<Visitor[]>([
    { id: "g1", name: "Mr. Asif Nawaz", purpose: "Admission inquiry", meeting: "Front office", in: `${TODAY}T08:40:00+05:00`, out: `${TODAY}T09:05:00+05:00`, cnic: "3520112345671" },
    { id: "g2", name: "Ms. Saba Tariq", purpose: "Fee query", meeting: "Accounts", in: `${TODAY}T09:20:00+05:00`, cnic: "3520298765432" },
    { id: "g3", name: "Pak Stationers (vendor)", purpose: "Delivery", meeting: "Store", in: `${TODAY}T10:05:00+05:00`, cnic: "3520455544433" },
  ]);
  const [vis, setVis] = useState({ name: "", purpose: "Meeting", meeting: "", cnic: "" });
  const [pickRoll, setPickRoll] = useState("");
  const [pickup, setPickup] = useState<{ s: Student; g: Guardian[] } | null>(null);

  const books = BOOKS.filter((b) => !q || normalizeName(`${b.title} ${b.author} ${b.acc}`).includes(normalizeName(q)));

  return (
    <>
      <PageHeader title="Transport, library & care" description="Optional modules. Each one can be switched off in the Configuration center without touching anything else." actions={tabs.length > 1 && <Segmented value={tab} onChange={setTab} options={tabs} />} />
      {!tabs.length && <div className="card grid h-60 place-items-center text-sm text-muted">All extension modules are switched off.</div>}

      {tab === "transport" && transportOn && (
        <>
          <div className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
            <StatCard label="Students on transport" value={students.filter((s) => s.transportRoute).length} />
            <StatCard label="Routes" value={ROUTES.length} icon={<Bus />} />
            <StatCard tone="brand" label="Running late" value={ROUTES.filter((r) => r.status === "late").length} hint="parents alerted automatically" />
            <StatCard label="Monthly transport fee" value="PKR 3,500" hint="billed on the challan" />
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            {ROUTES.map((r) => {
              const riders = students.filter((s) => s.transportRoute === r.name).length;
              return (
                <div key={r.name} className="card p-5">
                  <div className="mb-3 flex items-start justify-between">
                    <div>
                      <p className="font-display text-lg">{r.name}</p>
                      <p className="text-xs text-muted">
                        {r.vehicle} · {r.driver} · {formatPhone(r.phone)}
                      </p>
                    </div>
                    <Badge tone={r.status === "late" ? "warning" : "success"} dot>
                      {r.status === "late" ? "8 min late" : `Arrived ${r.eta}`}
                    </Badge>
                  </div>
                  <ol className="relative mb-4 flex justify-between">
                    <span className="absolute inset-x-2 top-[7px] h-0.5 bg-line" />
                    {r.stops.map((s, i) => (
                      <li key={s} className="relative flex w-0 flex-1 flex-col items-center gap-1 text-center">
                        <span className={cn("size-4 rounded-full border-2 border-surface", i === r.stops.length - 1 ? "bg-brand" : r.status === "late" && i > 2 ? "bg-line" : "bg-success")} />
                        <span className="text-[10.5px] leading-tight text-muted">{s}</span>
                      </li>
                    ))}
                  </ol>
                  <p className="mb-1 flex justify-between text-xs">
                    <span>Seats</span>
                    <span className="tabular">
                      {riders} / {r.capacity}
                    </span>
                  </p>
                  <Progress value={(riders / r.capacity) * 100} tone={riders > r.capacity ? "danger" : "brand"} size="sm" />
                  {riders > r.capacity && <p className="mt-1 text-xs text-danger">Over capacity — split into two trips or add a vehicle.</p>}
                  <div className="mt-4 flex gap-2">
                    <Button size="xs" variant="secondary" onClick={() => toast.success(`Delay alert sent to ${riders} families on ${r.name.split(" — ")[0]}`)}>
                      <Siren className="size-3.5" /> Delay alert
                    </Button>
                    <a href={`tel:${r.phone}`}>
                      <Button size="xs" variant="ghost">
                        Call driver
                      </Button>
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {tab === "library" && libraryOn && (
        <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
          <Section title="Catalogue" action={<Input value={q} onChange={(e) => setQ(e.target.value)} icon={<Search />} placeholder="Title, author or accession" className="h-8 w-64 text-xs" />}>
            <ul className="divide-y divide-line">
              {books.map((b) => (
                <li key={b.acc} className="flex items-center gap-3 py-2.5 text-[13px]">
                  <span className="grid size-9 place-items-center rounded-lg bg-brand-soft text-brand">
                    <BookCopy className="size-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{b.title}</p>
                    <p className="text-xs text-muted">
                      {b.author} · {b.acc} · shelf {b.shelf}
                    </p>
                  </div>
                  <Badge tone={b.copies - b.out > 0 ? "success" : "warning"}>{b.copies - b.out > 0 ? `${b.copies - b.out} available` : "All out"}</Badge>
                </li>
              ))}
            </ul>
          </Section>
          <div className="space-y-6">
            <Section title="Issue a book">
              <div className="space-y-3">
                <Input value={issue.roll} onChange={(e) => setIssue({ ...issue, roll: e.target.value.replace(/\D/g, "") })} placeholder="Student roll no (or scan card)" />
                <Select value={issue.acc} onChange={(e) => setIssue({ ...issue, acc: e.target.value })}>
                  <option value="">Choose book…</option>
                  {BOOKS.filter((b) => b.copies > b.out).map((b) => (
                    <option key={b.acc} value={b.acc}>
                      {b.title}
                    </option>
                  ))}
                </Select>
                <Button
                  className="w-full"
                  disabled={!issue.roll || !issue.acc}
                  onClick={() => {
                    const s = students.find((x) => String(x.rollNo) === issue.roll);
                    if (!s) return toast.error("Roll number not found");
                    setLoans((l) => [{ id: `ln${Date.now()}`, student: s, book: BOOKS.find((b) => b.acc === issue.acc)!, due: "2026-12-16" }, ...l]);
                    toast.success(`Issued to ${s.name} · due 16 Dec`);
                    setIssue({ roll: "", acc: "" });
                  }}
                >
                  Issue for 14 days
                </Button>
              </div>
            </Section>
            <Section title="On loan" description={`${loans.filter((l) => l.due < TODAY).length} overdue · PKR 5/day fine`}>
              <ul className="max-h-80 divide-y divide-line overflow-y-auto">
                {loans.map((l) => (
                  <li key={l.id} className="flex items-center gap-2 py-2 text-[12.5px]">
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold">{l.book.title}</p>
                      <p className="truncate text-muted">
                        {l.student.name} · {labelSection(l.student.sectionId)}
                      </p>
                    </div>
                    <span className={cn("text-xs", l.due < TODAY ? "font-semibold text-danger" : "text-muted")}>{formatDate(l.due)}</span>
                    <Button size="xs" variant="ghost" onClick={() => (setLoans((x) => x.filter((y) => y.id !== l.id)), toast.success("Returned"))}>
                      Return
                    </Button>
                  </li>
                ))}
              </ul>
            </Section>
          </div>
        </div>
      )}

      {tab === "clinic" && clinicOn && (
        <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
          <Section
            title="Today's visits"
            description="Parents are messaged for every visit; sending a child home always needs a parent call."
            action={
              <Button size="sm" onClick={() => setVisitOpen(true)}>
                <HeartPulse className="size-4" /> Log visit
              </Button>
            }
          >
            <ul className="divide-y divide-line">
              {visits.map((v) => (
                <li key={v.id} className="flex items-start gap-3 py-3">
                  <Avatar name={v.student.name} src={v.student.photo} size={36} />
                  <div className="min-w-0 flex-1 text-[13px]">
                    <p className="font-semibold">
                      {v.student.name} <span className="font-normal text-muted">· {labelSection(v.student.sectionId)}</span>
                    </p>
                    <p>{v.complaint}</p>
                    <p className="text-xs text-muted">{v.action}</p>
                    {v.student.allergies && <Badge tone="danger" className="mt-1">Allergy: {v.student.allergies}</Badge>}
                  </div>
                  <div className="text-right text-xs text-muted">
                    {formatTime(v.at)}
                    {v.sentHome && (
                      <Badge tone="warning" className="mt-1 block">
                        Sent home
                      </Badge>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </Section>
          <Section title="Allergy & medical alerts" description="Shown to the class teacher and on field trips">
            <ul className="max-h-[420px] space-y-2 overflow-y-auto">
              {students
                .filter((s) => s.allergies || s.medicalNote)
                .slice(0, 30)
                .map((s) => (
                  <li key={s.id} className="flex items-center gap-2 rounded-lg bg-danger/5 px-3 py-2 text-[12.5px]">
                    <ShieldAlert className="size-4 shrink-0 text-danger" />
                    <span className="min-w-0 flex-1 truncate">
                      <b>{s.name}</b> · {labelSection(s.sectionId)}
                    </span>
                    <span className="truncate text-danger">{s.allergies ?? s.medicalNote}</span>
                  </li>
                ))}
            </ul>
          </Section>
        </div>
      )}

      {tab === "visitors" && visitorsOn && (
        <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
          <Section title="Visitor log" description={`${visitors.filter((v) => !v.out).length} inside now`}>
            <div className="mb-4 grid gap-2 sm:grid-cols-[1fr_1fr_1fr_auto]">
              <Input value={vis.name} onChange={(e) => setVis({ ...vis, name: e.target.value })} placeholder="Visitor name" />
              <Input value={vis.cnic} onChange={(e) => setVis({ ...vis, cnic: e.target.value.replace(/\D/g, "").slice(0, 13) })} placeholder="CNIC" inputMode="numeric" />
              <Input value={vis.meeting} onChange={(e) => setVis({ ...vis, meeting: e.target.value })} placeholder="Meeting whom" />
              <Button disabled={!vis.name || vis.cnic.length < 13} onClick={() => (setVisitors((v) => [{ id: `g${Date.now()}`, ...vis, in: new Date().toISOString() }, ...v]), setVis({ name: "", purpose: "Meeting", meeting: "", cnic: "" }), toast.success("Visitor checked in · badge printed"))}>
                <LogIn className="size-4" /> In
              </Button>
            </div>
            <ul className="divide-y divide-line">
              {visitors.map((v) => (
                <li key={v.id} className="flex items-center gap-3 py-2.5 text-[13px]">
                  <DoorOpen className={cn("size-4", v.out ? "text-muted" : "text-success")} />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{v.name}</p>
                    <p className="text-xs text-muted">
                      {v.purpose} · {v.meeting || "—"} · CNIC ••••{v.cnic.slice(-4)}
                    </p>
                  </div>
                  <span className="text-xs tabular text-muted">
                    {formatTime(v.in)}
                    {v.out ? ` – ${formatTime(v.out)}` : ""}
                  </span>
                  {!v.out && (
                    <Button size="xs" variant="ghost" onClick={() => setVisitors((x) => x.map((y) => (y.id === v.id ? { ...y, out: new Date().toISOString() } : y)))}>
                      <LogOut className="size-3.5" /> Out
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          </Section>
          <Section title="Pickup verification" description="Match the person at the gate with the photo on file">
            <div className="flex gap-2">
              <Input value={pickRoll} onChange={(e) => setPickRoll(e.target.value.replace(/\D/g, ""))} placeholder="Child's roll no" onKeyDown={(e) => e.key === "Enter" && (e.currentTarget.nextElementSibling as HTMLButtonElement)?.click()} />
              <Button
                variant="secondary"
                onClick={async () => {
                  const s = await api.students.byRoll(Number(pickRoll));
                  if (!s) return toast.error("Roll number not found");
                  const f = await api.students.family(s.familyId);
                  setPickup({ s, g: f.guardians });
                }}
              >
                Check
              </Button>
            </div>
            {pickup && (
              <div className="mt-4 space-y-3">
                <div className="flex items-center gap-3 rounded-xl bg-surface-2 p-3">
                  <Avatar name={pickup.s.name} src={pickup.s.photo} size={44} />
                  <div className="text-[13px]">
                    <p className="font-semibold">{pickup.s.name}</p>
                    <p className="text-xs text-muted">{labelSection(pickup.s.sectionId)}</p>
                  </div>
                </div>
                <p className="text-xs font-semibold uppercase tracking-wide text-muted">Authorised to collect</p>
                {pickup.g.map((g) => (
                  <div key={g.id} className="flex items-center gap-3 rounded-xl border border-line p-3 text-[13px]">
                    <Avatar name={g.name} size={40} />
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold">{g.name}</p>
                      <p className="text-xs capitalize text-muted">
                        {g.relation} · {maskPhone(g.phone)}
                      </p>
                    </div>
                    <Button size="xs" onClick={() => (toast.success(`${pickup.s.name} released to ${g.name} · parent notified`), setPickup(null), setPickRoll(""))}>
                      <ShieldCheck className="size-3.5" /> Release
                    </Button>
                  </div>
                ))}
                <Button variant="danger" size="sm" className="w-full" onClick={() => (toast.error("Not authorised — child kept inside, parents called"), setPickup(null))}>
                  Person not on this list
                </Button>
              </div>
            )}
          </Section>
        </div>
      )}

      <Dialog
        open={visitOpen}
        onClose={() => setVisitOpen(false)}
        title="Log clinic visit"
        footer={
          <>
            <Button variant="ghost" onClick={() => setVisitOpen(false)}>
              Cancel
            </Button>
            <Button
              disabled={!vStudent || !vForm.complaint}
              onClick={() => {
                setVisits((v) => [{ id: `v${Date.now()}`, student: vStudent!, at: new Date().toISOString(), complaint: vForm.complaint, action: vForm.action, sentHome: vForm.sentHome }, ...v]);
                toast.success(`Visit logged · ${vStudent!.name}'s parent messaged`);
                setVisitOpen(false);
                setVForm({ roll: "", complaint: "", action: "", sentHome: false });
              }}
            >
              Save
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field label="Roll no" hint={vStudent ? `${vStudent.name} · ${labelSection(vStudent.sectionId)}${vStudent.allergies ? ` · ⚠ ${vStudent.allergies}` : ""}` : undefined}>
            <Input value={vForm.roll} onChange={(e) => setVForm({ ...vForm, roll: e.target.value.replace(/\D/g, "") })} />
          </Field>
          <Field label="Complaint">
            <Input value={vForm.complaint} onChange={(e) => setVForm({ ...vForm, complaint: e.target.value })} />
          </Field>
          <Field label="Action taken">
            <Textarea rows={2} value={vForm.action} onChange={(e) => setVForm({ ...vForm, action: e.target.value })} />
          </Field>
          <label className="flex items-center gap-2 text-[13px]">
            <input type="checkbox" checked={vForm.sentHome} onChange={(e) => setVForm({ ...vForm, sentHome: e.target.checked })} className="accent-[hsl(var(--brand))]" /> Sent home (parent called)
          </label>
        </div>
      </Dialog>
    </>
  );
}
