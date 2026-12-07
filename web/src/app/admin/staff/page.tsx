"use client";

import { useMemo, useState } from "react";
import { BadgeCheck, Ban, Download, Phone, Plus, Search, UserCog } from "lucide-react";
import toast from "react-hot-toast";
import { api, labelSection } from "@/lib/data";
import type { Staff } from "@/lib/data/types";
import { useData, useInvalidate } from "@/lib/hooks";
import { subjectName } from "@/lib/labels";
import { PageHeader, Section, StatCard, StatusPill, KeyValue } from "@/components/ui/blocks";
import { DataTable, type Column } from "@/components/ui/data-table";
import { Avatar, Badge, Button, Field, Input, Select, Skeleton } from "@/components/ui/primitives";
import { ConfirmDialog, Dialog, Drawer } from "@/components/ui/overlays";
import { BarList } from "@/components/ui/charts";
import { downloadCSV, formatDate, formatPhone, formatPKR, normalizeName } from "@/lib/utils";

const DEPTS: Staff["department"][] = ["Pre-Primary", "Primary", "Secondary", "Administration", "Accounts", "Support"];

export default function StaffPage() {
  const invalidate = useInvalidate();
  const list = useData(["staff"], api.staff.list);
  const [q, setQ] = useState("");
  const [dept, setDept] = useState("");
  const [status, setStatus] = useState("");
  const [open, setOpen] = useState<Staff | null>(null);
  const [adding, setAdding] = useState(false);
  const [block, setBlock] = useState<Staff | null>(null);
  const [form, setForm] = useState({ name: "", designation: "Teacher", department: "Primary" as Staff["department"], phone: "", subject: "ENG" });
  const assignments = useData(["assignments", open?.id], () => api.staff.assignments(open!.id), { enabled: !!open });

  const rows = useMemo(() => {
    const nq = normalizeName(q);
    return (list.data ?? []).filter((s) => (!dept || s.department === dept) && (!status || s.status === status) && (!nq || normalizeName(`${s.name} ${s.designation} ${s.phone}`).includes(nq)));
  }, [list.data, q, dept, status]);
  const all = list.data ?? [];
  const byDept = DEPTS.map((d) => ({ label: d, value: all.filter((s) => s.department === d).length }));

  const columns: Column<Staff>[] = [
    {
      key: "n",
      header: "Name",
      width: "minmax(220px,2fr)",
      sort: (s) => s.name,
      cell: (s) => (
        <span className="flex min-w-0 items-center gap-3">
          <Avatar name={s.name} src={s.photo} size={34} />
          <span className="min-w-0">
            <span className="block truncate text-[13.5px] font-semibold">{s.name}</span>
            <span className="block truncate text-xs text-muted">{s.designation}</span>
          </span>
        </span>
      ),
    },
    { key: "d", header: "Department", width: "130px", hideBelow: "md", sort: (s) => s.department, cell: (s) => <span className="text-[13px]">{s.department}</span> },
    { key: "sub", header: "Subjects", width: "160px", hideBelow: "lg", cell: (s) => <span className="truncate text-xs text-muted">{s.subjects.map(subjectName).join(", ") || "—"}</span> },
    { key: "p", header: "Phone", width: "140px", hideBelow: "lg", cell: (s) => <span className="font-mono text-xs">{formatPhone(s.phone)}</span> },
    { key: "j", header: "Joined", width: "110px", hideBelow: "lg", sort: (s) => s.joiningDate, cell: (s) => <span className="text-xs text-muted">{formatDate(s.joiningDate)}</span> },
    { key: "s", header: "Status", width: "110px", cell: (s) => <StatusPill status={s.status} /> },
  ];

  return (
    <>
      <PageHeader
        title="Staff"
        description="Everyone who works here, their roles, teaching load and access. Blocking a login never deletes history."
        actions={
          <>
            <Button variant="secondary" size="sm" onClick={() => downloadCSV("staff.csv", [["Name", "Designation", "Department", "Phone", "Email", "Joined", "Status"], ...rows.map((s) => [s.name, s.designation, s.department, s.phone, s.email, s.joiningDate, s.status])])}>
              <Download className="size-4" /> Export
            </Button>
            <Button size="sm" onClick={() => setAdding(true)}>
              <Plus className="size-4" /> Add staff
            </Button>
          </>
        }
      />
      <div className="mb-6 grid gap-6 xl:grid-cols-[1fr_360px]">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard label="Total staff" value={all.length} loading={list.isLoading} />
          <StatCard label="Teachers" value={all.filter((s) => s.roles.includes("teacher")).length} loading={list.isLoading} />
          <StatCard label="On leave" value={all.filter((s) => s.status === "on_leave").length} loading={list.isLoading} />
          <StatCard tone="ink" label="Monthly salary bill" value={formatPKR(all.reduce((a, s) => a + s.salary.basic + s.salary.houseRent + s.salary.conveyance + s.salary.medical + s.salary.special, 0), { compact: true })} loading={list.isLoading} />
        </div>
        <Section title="By department">{list.data ? <BarList items={byDept} format={(n) => `${n}`} /> : <Skeleton className="h-40" />}</Section>
      </div>
      <div className="mb-3 flex flex-wrap gap-2">
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, role or phone" icon={<Search />} className="w-72" />
        <Select value={dept} onChange={(e) => setDept(e.target.value)} className="w-44">
          <option value="">All departments</option>
          {DEPTS.map((d) => (
            <option key={d}>{d}</option>
          ))}
        </Select>
        <Select value={status} onChange={(e) => setStatus(e.target.value)} className="w-36">
          <option value="">Any status</option>
          <option value="active">Active</option>
          <option value="on_leave">On leave</option>
          <option value="blocked">Blocked</option>
        </Select>
      </div>
      <DataTable rows={rows} columns={columns} rowKey={(s) => s.id} loading={list.isLoading} onRowClick={setOpen} height="calc(100vh - 420px)" />

      <Drawer
        open={!!open}
        onClose={() => setOpen(null)}
        title={open?.name}
        description={open ? `${open.designation} · ${open.department}` : ""}
        footer={
          open && (
            <>
              <a href={`tel:${open.phone}`} className="mr-auto">
                <Button variant="ghost">
                  <Phone className="size-4" /> Call
                </Button>
              </a>
              {open.status === "blocked" ? (
                <Button variant="secondary" onClick={async () => (await api.staff.save({ ...open, status: "active" }), toast.success("Login restored"), invalidate("staff"), setOpen(null))}>
                  <BadgeCheck className="size-4" /> Restore login
                </Button>
              ) : (
                <Button variant="danger" onClick={() => setBlock(open)}>
                  <Ban className="size-4" /> Block login
                </Button>
              )}
            </>
          )
        }
      >
        {open && (
          <div className="space-y-6">
            <div className="flex items-center gap-4">
              <Avatar name={open.name} src={open.photo} size={64} />
              <div className="flex flex-wrap gap-1.5">
                {open.roles.map((r) => (
                  <Badge key={r} tone="info">
                    {r.replace("_", " ")}
                  </Badge>
                ))}
              </div>
            </div>
            <KeyValue
              items={[
                { label: "Phone", value: formatPhone(open.phone) },
                { label: "Email", value: open.email },
                { label: "Qualification", value: open.qualification },
                { label: "Joined", value: formatDate(open.joiningDate) },
                { label: "CNIC", value: `${open.cnic.slice(0, 5)}-•••••••-${open.cnic.slice(-1)}` },
                { label: "Status", value: <StatusPill status={open.status} /> },
              ]}
            />
            <div>
              <p className="mb-2 text-sm font-semibold">Teaching load</p>
              {assignments.data ? (
                <div className="rounded-xl bg-surface-2 p-4 text-[13px]">
                  <p>
                    <b>{assignments.data.periodsPerWeek}</b> periods a week · {assignments.data.subjects.map(subjectName).join(", ") || "no subjects"}
                  </p>
                  <p className="mt-1 text-muted">Sections: {assignments.data.sections.map(labelSection).join(", ") || "—"}</p>
                  {assignments.data.classTeacherOf.length > 0 && <p className="mt-1 text-brand">Class teacher of {assignments.data.classTeacherOf.map(labelSection).join(", ")}</p>}
                </div>
              ) : (
                <Skeleton className="h-20" />
              )}
            </div>
            <div>
              <p className="mb-2 flex items-center gap-1.5 text-sm font-semibold">
                <UserCog className="size-4" /> Salary structure
              </p>
              <KeyValue
                items={[
                  { label: "Basic", value: formatPKR(open.salary.basic) },
                  { label: "House rent", value: formatPKR(open.salary.houseRent) },
                  { label: "Conveyance", value: formatPKR(open.salary.conveyance) },
                  { label: "Medical", value: formatPKR(open.salary.medical) },
                ]}
              />
            </div>
          </div>
        )}
      </Drawer>

      <ConfirmDialog
        open={!!block}
        onClose={() => setBlock(null)}
        tone="danger"
        requireReason
        title={`Block ${block?.name}'s login?`}
        body="They are signed out everywhere at once. Their records, marks and receipts stay. You can restore access later."
        confirmLabel="Block login"
        onConfirm={async () => {
          await api.staff.save({ ...block!, status: "blocked" });
          toast.success("Login blocked · all sessions ended");
          setBlock(null);
          setOpen(null);
          invalidate("staff");
        }}
      />

      <Dialog
        open={adding}
        onClose={() => setAdding(false)}
        title="Add staff member"
        description="They get an invite on WhatsApp to set a password. Roles can be changed later."
        footer={
          <>
            <Button variant="ghost" onClick={() => setAdding(false)}>
              Cancel
            </Button>
            <Button
              disabled={!form.name.trim() || form.phone.replace(/\D/g, "").length < 11}
              onClick={async () => {
                const id = `st${Date.now()}`;
                await api.staff.save({ id, name: form.name, designation: form.designation, department: form.department, roles: form.designation.includes("Teacher") ? ["teacher"] : [], cnic: "0000000000000", phone: form.phone.replace(/\D/g, ""), email: `${normalizeName(form.name).replace(/ /g, ".")}@thesmartschool.edu.pk`, joiningDate: new Date().toISOString().slice(0, 10), status: "active", subjects: form.designation.includes("Teacher") ? [form.subject] : [], qualification: "—", gender: "F", salary: { basic: 45000, houseRent: 18000, conveyance: 5000, medical: 3000, special: 0, providentFund: true, loanInstalment: 0 } });
                toast.success(`${form.name} added · invite sent`);
                setAdding(false);
                invalidate("staff");
              }}
            >
              Add & invite
            </Button>
          </>
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Full name" className="sm:col-span-2">
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </Field>
          <Field label="Designation">
            <Select value={form.designation} onChange={(e) => setForm({ ...form, designation: e.target.value })}>
              {["Teacher", "Senior Teacher", "Subject Specialist", "Clerk", "Lab Assistant", "Nurse", "Driver", "Security Guard"].map((d) => (
                <option key={d}>{d}</option>
              ))}
            </Select>
          </Field>
          <Field label="Department">
            <Select value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value as Staff["department"] })}>
              {DEPTS.map((d) => (
                <option key={d}>{d}</option>
              ))}
            </Select>
          </Field>
          <Field label="Mobile">
            <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="0300 1234567" inputMode="tel" />
          </Field>
          {form.designation.includes("Teacher") || form.designation.includes("Specialist") ? (
            <Field label="Main subject">
              <Select value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })}>
                {["ENG", "URD", "MTH", "SCI", "ISL", "SST", "CMP", "PHY", "CHM", "BIO"].map((s) => (
                  <option key={s} value={s}>
                    {subjectName(s)}
                  </option>
                ))}
              </Select>
            </Field>
          ) : null}
        </div>
      </Dialog>
    </>
  );
}
