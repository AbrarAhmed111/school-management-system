"use client";

import { useMemo, useState } from "react";
import { Building2, Pause, Play, Plus, Search } from "lucide-react";
import toast from "react-hot-toast";
import { TENANTS, MRR_HISTORY, type Tenant } from "@/lib/platform";
import { PageHeader, Section, StatCard, StatusPill, KeyValue } from "@/components/ui/blocks";
import { DataTable, type Column } from "@/components/ui/data-table";
import { Badge, Button, Field, Input, Progress, Select } from "@/components/ui/primitives";
import { ConfirmDialog, Dialog, Drawer } from "@/components/ui/overlays";
import { AreaChart, SERIES } from "@/components/ui/charts";
import { cn, formatDate, formatPKR, normalizeName } from "@/lib/utils";

export default function PlatformSchools() {
  const [tenants, setTenants] = useState<Tenant[]>(TENANTS);
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<Tenant | null>(null);
  const [suspend, setSuspend] = useState<Tenant | null>(null);
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ name: "", city: "Lahore", plan: "Standard" as Tenant["plan"], owner: "" });
  const rows = useMemo(() => tenants.filter((t) => !q || normalizeName(`${t.name} ${t.city} ${t.owner}`).includes(normalizeName(q))), [tenants, q]);
  const active = tenants.filter((t) => t.status === "active");

  const columns: Column<Tenant>[] = [
    {
      key: "n",
      header: "School",
      width: "minmax(240px,2fr)",
      sort: (t) => t.name,
      cell: (t) => (
        <span className="flex min-w-0 items-center gap-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand-soft font-display text-sm text-brand">{t.name[0]}</span>
          <span className="min-w-0">
            <span className="block truncate text-[13.5px] font-semibold">{t.name}</span>
            <span className="text-xs text-muted">
              {t.city} · {t.owner}
            </span>
          </span>
        </span>
      ),
    },
    { key: "p", header: "Plan", width: "110px", cell: (t) => <Badge tone={t.plan === "Complete" ? "ink" : t.plan === "Standard" ? "info" : undefined}>{t.plan}</Badge> },
    { key: "s", header: "Students", width: "100px", align: "right", sort: (t) => t.students, cell: (t) => <span className="tabular">{t.students.toLocaleString()}</span> },
    { key: "m", header: "MRR", width: "120px", align: "right", hideBelow: "md", sort: (t) => t.mrr, cell: (t) => <span className="font-semibold tabular">{t.mrr ? formatPKR(t.mrr) : "—"}</span> },
    {
      key: "h",
      header: "Health",
      width: "130px",
      hideBelow: "lg",
      sort: (t) => t.health,
      cell: (t) => (
        <span className="flex w-full items-center gap-2">
          <Progress value={t.health} size="sm" tone={t.health > 85 ? "success" : t.health > 65 ? "warning" : "danger"} className="flex-1" />
          <span className="w-7 text-right text-xs tabular">{t.health}</span>
        </span>
      ),
    },
    { key: "st", header: "Status", width: "120px", cell: (t) => <StatusPill status={t.status} /> },
  ];

  return (
    <>
      <PageHeader
        title="Schools"
        description="Every school on the platform. Data is isolated per school in the database; you see usage, not student records."
        actions={
          <Button onClick={() => setAdding(true)}>
            <Plus className="size-4" /> Onboard school
          </Button>
        }
      />
      <div className="mb-6 grid gap-6 xl:grid-cols-[1fr_1.1fr]">
        <div className="grid grid-cols-2 gap-4">
          <StatCard label="Active schools" value={active.length} icon={<Building2 />} hint={`${tenants.length - active.length} trial / onboarding / suspended`} />
          <StatCard label="Students served" value={tenants.reduce((a, t) => a + t.students, 0).toLocaleString()} />
          <StatCard tone="brand" label="MRR" value={formatPKR(tenants.reduce((a, t) => a + t.mrr, 0), { compact: true })} hint="+11.7% vs last month" />
          <StatCard label="Messages this month" value={tenants.reduce((a, t) => a + t.messagesThisMonth, 0).toLocaleString()} />
        </div>
        <Section title="Monthly recurring revenue">
          <AreaChart height={190} data={MRR_HISTORY.map((m) => ({ label: m.m, values: [m.v] }))} series={[{ label: "MRR", color: SERIES[0] }]} format={(n) => formatPKR(n, { compact: true })} />
        </Section>
      </div>
      <Input value={q} onChange={(e) => setQ(e.target.value)} icon={<Search />} placeholder="Search school, city or owner" className="mb-3 w-80" />
      <DataTable rows={rows} columns={columns} rowKey={(t) => t.id} onRowClick={setOpen} height={440} rowHeight={60} />

      <Drawer
        open={!!open}
        onClose={() => setOpen(null)}
        title={open?.name}
        description={open ? `${open.city} · since ${formatDate(open.since)}` : ""}
        footer={
          open &&
          (open.status === "suspended" ? (
            <Button onClick={() => (setTenants((x) => x.map((t) => (t.id === open.id ? { ...t, status: "active" } : t))), toast.success("School reactivated"), setOpen(null))}>
              <Play className="size-4" /> Reactivate
            </Button>
          ) : (
            <Button variant="danger" onClick={() => setSuspend(open)}>
              <Pause className="size-4" /> Suspend
            </Button>
          ))
        }
      >
        {open && (
          <div className="space-y-5">
            <KeyValue
              items={[
                { label: "Plan", value: open.plan },
                { label: "Students", value: open.students.toLocaleString() },
                { label: "MRR", value: open.mrr ? formatPKR(open.mrr) : "—" },
                { label: "Owner", value: open.owner },
                { label: "Messages (month)", value: open.messagesThisMonth.toLocaleString() },
                { label: "Storage", value: `${open.storageGb} GB` },
              ]}
            />
            <div>
              <p className="mb-1 flex justify-between text-sm">
                <span>Health score</span>
                <b className={cn(open.health > 85 ? "text-success" : open.health > 65 ? "text-warning" : "text-danger")}>{open.health}</b>
              </p>
              <Progress value={open.health} tone={open.health > 85 ? "success" : open.health > 65 ? "warning" : "danger"} />
              <p className="mt-2 text-xs text-muted">Based on daily logins, attendance submission rate, fee collection activity and open support tickets.</p>
            </div>
          </div>
        )}
      </Drawer>
      <ConfirmDialog
        open={!!suspend}
        onClose={() => setSuspend(null)}
        tone="danger"
        requireReason
        title={`Suspend ${suspend?.name}?`}
        body="Staff and parents see a read-only notice. No data is deleted; exports stay available to the school for 90 days."
        confirmLabel="Suspend"
        onConfirm={() => {
          setTenants((x) => x.map((t) => (t.id === suspend!.id ? { ...t, status: "suspended", mrr: 0 } : t)));
          toast.success("School suspended");
          setSuspend(null);
          setOpen(null);
        }}
      />
      <Dialog
        open={adding}
        onClose={() => setAdding(false)}
        title="Onboard a school"
        description="Creates an isolated tenant, the owner's invite and a 14-day trial."
        footer={
          <>
            <Button variant="ghost" onClick={() => setAdding(false)}>
              Cancel
            </Button>
            <Button
              disabled={!form.name.trim() || !form.owner.trim()}
              onClick={() => {
                setTenants((x) => [{ id: `t-${Date.now()}`, ...form, students: 0, status: "onboarding", since: new Date().toISOString().slice(0, 10), mrr: 0, messagesThisMonth: 0, storageGb: 0, health: 50 }, ...x]);
                toast.success(`${form.name} created · invite sent to ${form.owner}`);
                setAdding(false);
              }}
            >
              Create tenant
            </Button>
          </>
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="School name" className="sm:col-span-2">
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </Field>
          <Field label="City">
            <Input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
          </Field>
          <Field label="Plan">
            <Select value={form.plan} onChange={(e) => setForm({ ...form, plan: e.target.value as Tenant["plan"] })}>
              <option>Essentials</option>
              <option>Standard</option>
              <option>Complete</option>
            </Select>
          </Field>
          <Field label="Owner name" className="sm:col-span-2">
            <Input value={form.owner} onChange={(e) => setForm({ ...form, owner: e.target.value })} />
          </Field>
        </div>
      </Dialog>
    </>
  );
}
