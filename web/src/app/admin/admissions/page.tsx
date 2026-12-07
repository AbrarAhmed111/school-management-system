"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { CalendarClock, Globe, MessageCircle, Phone, Plus, Search, UserPlus, Footprints } from "lucide-react";
import toast from "react-hot-toast";
import { api, TODAY } from "@/lib/data";
import { CLASSES } from "@/lib/data/seed";
import type { Inquiry } from "@/lib/data/types";
import { useData, useInvalidate } from "@/lib/hooks";
import { PageHeader, StatCard } from "@/components/ui/blocks";
import { Badge, Button, Field, Input, Select, Skeleton, Textarea } from "@/components/ui/primitives";
import { Dialog, Drawer } from "@/components/ui/overlays";
import { BarList } from "@/components/ui/charts";
import { cn, formatDate, formatPhone, normalizePhone, pct, relativeTime } from "@/lib/utils";

const STAGES: { key: Inquiry["status"]; label: string; tone: string }[] = [
  { key: "new", label: "New", tone: "bg-info" },
  { key: "contacted", label: "Contacted", tone: "bg-marigold" },
  { key: "test_scheduled", label: "Test booked", tone: "bg-brand" },
  { key: "tested", label: "Tested", tone: "bg-ink-600" },
  { key: "admitted", label: "Admitted", tone: "bg-success" },
  { key: "lost", label: "Lost", tone: "bg-subtle" },
];
const SOURCE_ICON = { walk_in: Footprints, phone: Phone, website: Globe, whatsapp: MessageCircle };
const SOURCE_LABEL = { walk_in: "Walk-in", phone: "Phone", website: "Website", whatsapp: "WhatsApp" };

const blank = (): Inquiry => ({ id: `inq${Date.now()}`, childName: "", parentName: "", phone: "", classApplied: "g1", source: "walk_in", status: "new", createdAt: new Date().toISOString() });

export default function AdmissionsPage() {
  const invalidate = useInvalidate();
  const list = useData(["inquiries"], api.inquiries.list);
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<Inquiry | null>(null);
  const [create, setCreate] = useState<Inquiry | null>(null);
  const [dragging, setDragging] = useState<string | null>(null);

  const rows = useMemo(() => (list.data ?? []).filter((i) => !q || `${i.childName} ${i.parentName} ${i.phone}`.toLowerCase().includes(q.toLowerCase())), [list.data, q]);
  const counts = Object.fromEntries(STAGES.map((s) => [s.key, rows.filter((r) => r.status === s.key).length]));
  const total = list.data?.length ?? 0;
  const admitted = list.data?.filter((i) => i.status === "admitted").length ?? 0;

  const move = async (i: Inquiry, status: Inquiry["status"]) => {
    if (i.status === status) return;
    await api.inquiries.upsert({ ...i, status, testDate: status === "test_scheduled" && !i.testDate ? "2026-12-05" : i.testDate });
    invalidate("inquiries");
    toast.success(`${i.childName} → ${STAGES.find((s) => s.key === status)!.label}`);
  };

  const saveNew = async () => {
    if (!create) return;
    const phone = normalizePhone(create.phone);
    if (!phone) return toast.error("Enter a valid Pakistani mobile number (03XX…)");
    await api.inquiries.upsert({ ...create, phone });
    invalidate("inquiries");
    toast.success("Inquiry added");
    setCreate(null);
  };

  return (
    <>
      <PageHeader
        title="Admissions"
        description="Inquiry register for 2027–28 — drag cards between stages, or open one to log a call."
        actions={
          <>
            <Button variant="secondary" size="sm" onClick={() => setCreate(blank())}>
              <Plus className="size-4" /> Log inquiry
            </Button>
            <Link href="/admin/admissions/new">
              <Button size="sm">
                <UserPlus className="size-4" /> New admission
              </Button>
            </Link>
          </>
        }
      />

      <div className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard label="Inquiries this season" value={total} loading={list.isLoading} hint="since 1 October" />
        <StatCard label="Conversion" value={`${pct(admitted, total, 0)}%`} loading={list.isLoading} hint={`${admitted} admitted`} />
        <StatCard label="Tests this week" value={list.data?.filter((i) => i.status === "test_scheduled").length ?? 0} loading={list.isLoading} hint="Saturday 9:00 AM" />
        <div className="card p-5">
          <p className="mb-3 text-[13px] font-medium text-muted">By source</p>
          <BarList items={(["website", "walk_in", "phone", "whatsapp"] as const).map((k) => ({ label: SOURCE_LABEL[k], value: list.data?.filter((i) => i.source === k).length ?? 0 }))} />
        </div>
      </div>

      <div className="mb-4 flex items-center gap-2">
        <Input value={q} onChange={(e) => setQ(e.target.value)} icon={<Search />} placeholder="Find by child, parent or phone" className="w-full sm:w-80" />
      </div>

      {list.isLoading ? (
        <Skeleton className="h-[420px] rounded-2xl" />
      ) : (
        <div className="no-scroll -mx-4 flex gap-4 overflow-x-auto px-4 pb-4 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
          {STAGES.map((st) => (
            <div
              key={st.key}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                const i = rows.find((r) => r.id === dragging);
                if (i) move(i, st.key);
                setDragging(null);
              }}
              className={cn("flex w-[270px] shrink-0 flex-col rounded-2xl bg-surface-2/70 p-2 transition", dragging && "ring-2 ring-dashed ring-line")}
            >
              <div className="flex items-center gap-2 px-2 py-2">
                <span className={cn("size-2 rounded-full", st.tone)} />
                <p className="text-[13px] font-semibold">{st.label}</p>
                <span className="ml-auto rounded-full bg-surface px-2 text-xs font-semibold tabular text-muted">{counts[st.key]}</span>
              </div>
              <div className="no-scroll max-h-[60vh] space-y-2 overflow-y-auto">
                {rows
                  .filter((r) => r.status === st.key)
                  .map((i) => {
                    const Icon = SOURCE_ICON[i.source];
                    return (
                      <button
                        key={i.id}
                        draggable
                        onDragStart={() => setDragging(i.id)}
                        onDragEnd={() => setDragging(null)}
                        onClick={() => setOpen(i)}
                        className={cn("w-full cursor-grab rounded-xl border border-line bg-surface p-3 text-left shadow-card transition hover:-translate-y-0.5 hover:border-brand/30 active:cursor-grabbing", dragging === i.id && "opacity-40")}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-[13.5px] font-semibold leading-snug">{i.childName}</p>
                          <Badge>{CLASSES.find((c) => c.id === i.classApplied)?.short ?? i.classApplied}</Badge>
                        </div>
                        <p className="mt-0.5 text-xs text-muted">{i.parentName}</p>
                        <div className="mt-2.5 flex items-center gap-2 text-[11px] text-subtle">
                          <Icon className="size-3.5" /> {SOURCE_LABEL[i.source]}
                          <span className="ml-auto">{relativeTime(i.createdAt)}</span>
                        </div>
                        {i.testDate && st.key === "test_scheduled" && (
                          <p className="mt-2 flex items-center gap-1.5 rounded-lg bg-brand-soft px-2 py-1 text-[11px] font-semibold text-brand">
                            <CalendarClock className="size-3.5" /> Test {formatDate(i.testDate)}
                          </p>
                        )}
                      </button>
                    );
                  })}
                {counts[st.key] === 0 && <p className="px-2 py-6 text-center text-xs text-subtle">Drop here</p>}
              </div>
            </div>
          ))}
        </div>
      )}

      <Drawer
        open={!!open}
        onClose={() => setOpen(null)}
        title={open?.childName}
        description={open ? `${CLASSES.find((c) => c.id === open.classApplied)?.name} · via ${SOURCE_LABEL[open.source]} · ${formatDate(open.createdAt)}` : ""}
        footer={
          open && (
            <div className="flex w-full gap-2">
              <a href={`tel:${open.phone}`} className="flex-1">
                <Button variant="secondary" className="w-full">
                  <Phone className="size-4" /> Call
                </Button>
              </a>
              {open.status !== "admitted" && (
                <Link href={`/admin/admissions/new?inquiry=${open.id}`} className="flex-1">
                  <Button className="w-full">
                    <UserPlus className="size-4" /> Convert to admission
                  </Button>
                </Link>
              )}
            </div>
          )
        }
      >
        {open && (
          <div className="space-y-5">
            <div className="rounded-xl bg-surface-2 p-4 text-[13.5px]">
              <p className="font-semibold">{open.parentName}</p>
              <p className="text-muted">{formatPhone(open.phone)}</p>
            </div>
            <Field label="Stage">
              <div className="grid grid-cols-3 gap-2">
                {STAGES.map((s) => (
                  <button key={s.key} onClick={() => (move(open, s.key), setOpen({ ...open, status: s.key }))} className={cn("rounded-lg border px-2 py-2 text-xs font-semibold transition", open.status === s.key ? "border-brand bg-brand-soft text-brand" : "border-line hover:bg-surface-2")}>
                    {s.label}
                  </button>
                ))}
              </div>
            </Field>
            {open.status === "test_scheduled" && (
              <Field label="Placement test date">
                <Input type="date" min={TODAY} value={open.testDate ?? ""} onChange={(e) => setOpen({ ...open, testDate: e.target.value })} onBlur={() => api.inquiries.upsert(open).then(() => invalidate("inquiries"))} />
              </Field>
            )}
            <Field label="Notes" hint="Saved when you leave the box">
              <Textarea rows={5} value={open.notes ?? ""} onChange={(e) => setOpen({ ...open, notes: e.target.value })} onBlur={() => api.inquiries.upsert(open).then(() => (invalidate("inquiries"), toast.success("Notes saved")))} placeholder="Called at 11:20 — father asked about transport to Johar Town…" />
            </Field>
          </div>
        )}
      </Drawer>

      <Dialog
        open={!!create}
        onClose={() => setCreate(null)}
        title="Log an inquiry"
        footer={
          <>
            <Button variant="ghost" onClick={() => setCreate(null)}>
              Cancel
            </Button>
            <Button onClick={saveNew} disabled={!create?.childName.trim() || !create?.parentName.trim()}>
              Add to register
            </Button>
          </>
        }
      >
        {create && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Child's name" required>
              <Input autoFocus value={create.childName} onChange={(e) => setCreate({ ...create, childName: e.target.value })} />
            </Field>
            <Field label="Class applied for">
              <Select value={create.classApplied} onChange={(e) => setCreate({ ...create, classApplied: e.target.value })}>
                {CLASSES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Parent's name" required>
              <Input value={create.parentName} onChange={(e) => setCreate({ ...create, parentName: e.target.value })} />
            </Field>
            <Field label="Mobile" required>
              <Input value={create.phone} onChange={(e) => setCreate({ ...create, phone: e.target.value })} placeholder="0300 1234567" />
            </Field>
            <Field label="Source" className="sm:col-span-2">
              <div className="grid grid-cols-4 gap-2">
                {(Object.keys(SOURCE_LABEL) as Inquiry["source"][]).map((k) => (
                  <button key={k} onClick={() => setCreate({ ...create, source: k })} className={cn("rounded-lg border py-2 text-xs font-semibold", create.source === k ? "border-brand bg-brand-soft text-brand" : "border-line")}>
                    {SOURCE_LABEL[k]}
                  </button>
                ))}
              </div>
            </Field>
          </div>
        )}
      </Dialog>
    </>
  );
}
