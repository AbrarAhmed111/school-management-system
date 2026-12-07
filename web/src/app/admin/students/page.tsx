"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useDeferredValue, useMemo, useState } from "react";
import { Download, Filter, MessageSquare, Plus, Search, Users, X } from "lucide-react";
import toast from "react-hot-toast";
import { api, labelSection } from "@/lib/data";
import { seed, CLASSES } from "@/lib/data/seed";
import type { Student, StudentFilters } from "@/lib/data/types";
import { useData } from "@/lib/hooks";
import { PageHeader, StatusPill } from "@/components/ui/blocks";
import { DataTable, type Column } from "@/components/ui/data-table";
import { Avatar, Badge, Button, Input, Select } from "@/components/ui/primitives";
import { Dialog } from "@/components/ui/overlays";
import { downloadCSV, formatDate, formatNumber, formatPhone } from "@/lib/utils";

const CATEGORY: Record<string, string> = { regular: "Regular", orphan: "Orphan", staff_child: "Staff child", kinship: "Kinship", merit: "Merit" };

function Directory() {
  const router = useRouter();
  const params = useSearchParams();
  const [q, setQ] = useState("");
  const dq = useDeferredValue(q);
  const [filters, setFilters] = useState<StudentFilters>({ classId: params.get("class") ?? undefined, status: undefined, gender: "all", category: "all" });
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [msgOpen, setMsgOpen] = useState(false);
  const [msg, setMsg] = useState("");

  const all = useData(["students", "all", filters.status ?? "current"], () => api.students.list({ status: filters.status }), { staleTime: 30_000 });
  const sections = useMemo(() => seed().sections.filter((s) => !filters.classId || s.classId === filters.classId), [filters.classId]);

  // Filtering happens client-side over the cached list so typing never waits on the network.
  const rows = useMemo(() => {
    const list = all.data?.rows ?? [];
    const term = dq.trim().toLowerCase();
    return list.filter((s) => {
      if (filters.classId && s.classId !== filters.classId) return false;
      if (filters.sectionId && s.sectionId !== filters.sectionId) return false;
      if (filters.gender && filters.gender !== "all" && s.gender !== filters.gender) return false;
      if (filters.category && filters.category !== "all" && s.category !== filters.category) return false;
      if (!term) return true;
      if (/^\d+$/.test(term)) return String(s.rollNo).startsWith(term) || s.phone.includes(term) || s.fatherCnic.includes(term);
      const hay = `${s.name} ${s.fatherName} ${s.motherName}`.toLowerCase().replace(/\bmohammad\b|\bmohd\b|\bm\./g, "muhammad");
      return term.replace(/\bmohammad\b|\bmohd\b|\bm\./g, "muhammad").split(/\s+/).every((p) => hay.includes(p));
    });
  }, [all.data, dq, filters]);

  const columns: Column<Student>[] = [
    { key: "roll", header: "Roll", width: "84px", sort: (s) => s.rollNo, cell: (s) => <span className="font-mono text-[13px] font-semibold">{s.rollNo}</span> },
    {
      key: "name",
      header: "Student",
      width: "minmax(220px,2fr)",
      sort: (s) => s.name,
      cell: (s) => (
        <div className="flex min-w-0 items-center gap-3">
          <Avatar name={s.name} src={s.photo} size={34} />
          <div className="min-w-0">
            <p className="truncate text-[13.5px] font-semibold">{s.name}</p>
            <p className="truncate text-xs text-muted">{s.gender === "F" ? "d/o" : "s/o"} {s.fatherName}</p>
          </div>
        </div>
      ),
    },
    { key: "class", header: "Class", width: "100px", sort: (s) => s.sectionId, cell: (s) => <Badge>{labelSection(s.sectionId)}</Badge> },
    { key: "phone", header: "Phone", width: "140px", hideBelow: "md", cell: (s) => <span className="tabular text-[13px]">{formatPhone(s.phone)}</span> },
    { key: "cat", header: "Category", width: "110px", hideBelow: "lg", cell: (s) => (s.category === "regular" ? <span className="text-xs text-muted">Regular</span> : <Badge tone="marigold">{CATEGORY[s.category]}</Badge>) },
    { key: "adm", header: "Admitted", width: "120px", hideBelow: "lg", sort: (s) => s.admissionDate, cell: (s) => <span className="text-[13px] text-muted">{formatDate(s.admissionDate)}</span> },
    { key: "status", header: "Status", width: "110px", cell: (s) => <StatusPill status={s.status} /> },
  ];

  const set = (patch: Partial<StudentFilters>) => setFilters((f) => ({ ...f, ...patch }));
  const active = [filters.classId, filters.sectionId, filters.gender !== "all" ? filters.gender : null, filters.category !== "all" ? filters.category : null, filters.status].filter(Boolean).length;
  const chosen = rows.filter((r) => selected.has(r.id));

  const exportRows = (list: Student[]) => {
    downloadCSV(`students-${new Date().toISOString().slice(0, 10)}.csv`, [["Roll", "Name", "Father", "Class", "Gender", "Phone", "Category", "Status", "Admitted"], ...list.map((s) => [s.rollNo, s.name, s.fatherName, labelSection(s.sectionId), s.gender, s.phone, s.category, s.status, s.admissionDate])]);
    toast.success(`Exported ${formatNumber(list.length)} students`);
  };

  const sendMessage = async () => {
    const n = await api.messaging.broadcast({ audience: `${chosen.length} selected students`, recipients: [...new Set(chosen.map((c) => c.phone))], channel: "whatsapp", body: msg, template: "custom" });
    toast.success(`Queued ${n} WhatsApp messages`);
    setMsgOpen(false);
    setMsg("");
    setSelected(new Set());
  };

  return (
    <>
      <PageHeader
        title="Student directory"
        description="Search by roll number, name (Muhammad / Mohammad / M. all match), father's name, phone or CNIC."
        actions={
          <>
            <Button variant="secondary" size="sm" onClick={() => exportRows(rows)}>
              <Download className="size-4" /> Export
            </Button>
            <Link href="/admin/admissions/new">
              <Button size="sm">
                <Plus className="size-4" /> New admission
              </Button>
            </Link>
          </>
        }
      />

      <div className="card mb-4 p-3">
        <div className="flex flex-wrap items-center gap-2">
          <Input autoFocus value={q} onChange={(e) => setQ(e.target.value)} icon={<Search />} placeholder="Roll no, name, father, phone…" className="w-full sm:w-80" suffix={q ? <button onClick={() => setQ("")} aria-label="Clear search"><X className="size-4" /></button> : undefined} />
          <Select value={filters.classId ?? ""} onChange={(e) => set({ classId: e.target.value || undefined, sectionId: undefined })} className="w-36">
            <option value="">All classes</option>
            {CLASSES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
          <Select value={filters.sectionId ?? ""} onChange={(e) => set({ sectionId: e.target.value || undefined })} className="w-32">
            <option value="">All sections</option>
            {sections.map((s) => (
              <option key={s.id} value={s.id}>
                {labelSection(s.id)}
              </option>
            ))}
          </Select>
          <Select value={filters.gender} onChange={(e) => set({ gender: e.target.value as StudentFilters["gender"] })} className="w-32">
            <option value="all">Boys & girls</option>
            <option value="M">Boys</option>
            <option value="F">Girls</option>
          </Select>
          <Select value={filters.category} onChange={(e) => set({ category: e.target.value as StudentFilters["category"] })} className="w-36">
            <option value="all">All categories</option>
            {Object.entries(CATEGORY).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </Select>
          <Select value={filters.status ?? ""} onChange={(e) => set({ status: (e.target.value || undefined) as StudentFilters["status"] })} className="w-36">
            <option value="">Current</option>
            <option value="all">Everyone</option>
            <option value="withdrawn">Withdrawn</option>
            <option value="graduated">Graduated</option>
            <option value="suspended">Suspended</option>
          </Select>
          {active > 0 && (
            <Button variant="ghost" size="sm" onClick={() => setFilters({ gender: "all", category: "all" })}>
              <Filter className="size-4" /> Clear {active}
            </Button>
          )}
          <p className="ml-auto flex items-center gap-1.5 text-[13px] text-muted">
            <Users className="size-4" /> <span className="font-semibold tabular text-foreground">{formatNumber(rows.length)}</span> students
          </p>
        </div>
      </div>

      {selected.size > 0 && (
        <div className="mb-3 flex animate-fade-in items-center gap-3 rounded-xl bg-ink-800 px-4 py-2.5 text-sm text-white dark:bg-surface-2 dark:text-foreground">
          <span className="font-semibold">{selected.size} selected</span>
          <Button size="xs" variant="marigold" onClick={() => setMsgOpen(true)}>
            <MessageSquare className="size-3.5" /> Message parents
          </Button>
          <Button size="xs" variant="secondary" onClick={() => exportRows(chosen)}>
            <Download className="size-3.5" /> Export selected
          </Button>
          <button onClick={() => setSelected(new Set())} className="ml-auto text-xs text-white/70 hover:text-white">
            Clear
          </button>
        </div>
      )}

      <DataTable rows={rows} columns={columns} rowKey={(s) => s.id} loading={all.isLoading} onRowClick={(s) => router.push(`/admin/students/${s.id}`)} selectable selected={selected} onSelect={setSelected} height="calc(100vh - 330px)" empty={<p className="py-16 text-center text-sm text-muted">No students match. Try fewer filters or a shorter name.</p>} />

      <Dialog
        open={msgOpen}
        onClose={() => setMsgOpen(false)}
        title={`Message ${chosen.length} families`}
        description="Sent on WhatsApp with SMS fallback, outside quiet hours (8 PM – 8 AM)."
        footer={
          <>
            <Button variant="ghost" onClick={() => setMsgOpen(false)}>
              Cancel
            </Button>
            <Button disabled={msg.trim().length < 5} onClick={sendMessage}>
              Queue messages
            </Button>
          </>
        }
      >
        <textarea value={msg} onChange={(e) => setMsg(e.target.value)} rows={5} className="w-full rounded-xl border border-line bg-surface p-3 text-sm outline-none focus:border-brand/40" placeholder="Dear parent, …" />
        <p className="mt-2 text-xs text-muted">{msg.length} characters · {Math.max(1, Math.ceil(msg.length / 160))} SMS part(s) if WhatsApp fails</p>
      </Dialog>
    </>
  );
}

export default function StudentsPage() {
  return (
    <Suspense>
      <Directory />
    </Suspense>
  );
}
