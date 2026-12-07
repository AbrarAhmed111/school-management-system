"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, ArrowLeftRight, CheckCircle2, UserRoundX } from "lucide-react";
import toast from "react-hot-toast";
import { api, labelSection, staffName, TODAY } from "@/lib/data";
import { PERIODS, ROOMS, seed, subjectsForClass } from "@/lib/data/seed";
import type { TimetableSlot } from "@/lib/data/types";
import { useData, useInvalidate } from "@/lib/hooks";
import { detectClashes, suggestSubstitutes } from "@/lib/domain/timetable";
import { DAY_LONG, dayIndex, subjectName } from "@/lib/labels";
import { PageHeader, Section, StatCard } from "@/components/ui/blocks";
import { Badge, Button, Field, Segmented, Select, Skeleton } from "@/components/ui/primitives";
import { Drawer } from "@/components/ui/overlays";
import { TimetableGrid } from "@/components/app/timetable-grid";
import { cn } from "@/lib/utils";

export default function TimetablePage() {
  const invalidate = useInvalidate();
  const all = useData(["timetable"], api.timetable.all);
  const staff = useData(["staff"], api.staff.list);
  const [view, setView] = useState<"section" | "teacher" | "subs">("section");
  const [sectionId, setSectionId] = useState("g7-b");
  const [teacherId, setTeacherId] = useState("st013");
  const [edit, setEdit] = useState<TimetableSlot | null>(null);
  const [swapFrom, setSwapFrom] = useState<string | null>(null);
  const [absent, setAbsent] = useState<string>("");
  const [assigned, setAssigned] = useState<Record<string, string>>({});
  const teachers = useMemo(() => (staff.data ?? []).filter((s) => s.roles.includes("teacher") && s.status !== "deactivated"), [staff.data]);
  const today = dayIndex(TODAY) + 1;

  const slots = useMemo(() => all.data ?? [], [all.data]);
  const clashes = useMemo(() => detectClashes(slots, { teacherName: staffName, roomName: (id) => ROOMS.find((r) => r.id === id)?.name ?? id }), [slots]);
  const clashIds = useMemo(() => new Set(clashes.map((c) => c.slotId)), [clashes]);
  const unassigned = slots.filter((s) => !s.teacherId).length;
  const shown = view === "teacher" ? slots.filter((s) => s.teacherId === teacherId) : slots.filter((s) => s.sectionId === sectionId);

  // Draft clash check for the drawer.
  const editClash = useMemo(() => {
    if (!edit) return [];
    const next = slots.map((s) => (s.id === edit.id ? edit : s));
    return detectClashes(next, { teacherName: staffName }).filter((c) => c.slotId === edit.id);
  }, [edit, slots]);

  const onSlot = async (s: TimetableSlot | null) => {
    if (!s) return;
    if (swapFrom) {
      if (swapFrom !== s.id) {
        await api.timetable.swap(swapFrom, s.id);
        toast.success("Periods swapped");
        invalidate("timetable");
      }
      setSwapFrom(null);
      return;
    }
    setEdit(s);
  };

  const absentSlots = slots.filter((s) => s.teacherId === absent && s.day === today).sort((a, b) => a.period - b.period);
  const subLoad = useMemo(() => {
    const m: Record<string, number> = {};
    Object.values(assigned).forEach((t) => (m[t] = (m[t] ?? 0) + 1));
    return m;
  }, [assigned]);

  return (
    <>
      <PageHeader
        title="Timetable"
        description="Weekly timetable with live clash detection. Click a period to change it; swap two periods in two clicks."
        actions={<Segmented value={view} onChange={setView} options={[{ value: "section", label: "By section" }, { value: "teacher", label: "By teacher" }, { value: "subs", label: "Substitutions" }]} />}
      />
      <div className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard label="Periods scheduled" value={slots.length.toLocaleString()} loading={all.isLoading} hint={`${seed().sections.length} sections`} />
        <StatCard tone={clashes.length ? "brand" : "neutral"} label="Clashes" value={clashes.length} loading={all.isLoading} icon={clashes.length ? <AlertTriangle /> : <CheckCircle2 />} />
        <StatCard label="Without a teacher" value={unassigned} loading={all.isLoading} hint="shown in red" />
        <StatCard tone="ink" label="Teachers" value={teachers.length} loading={staff.isLoading} hint="max 7 periods a day" />
      </div>

      {view !== "subs" ? (
        <div className="grid gap-6 2xl:grid-cols-[1fr_300px]">
          <Section
            title={view === "section" ? labelSection(sectionId) : staffName(teacherId)}
            description={view === "teacher" ? `${shown.length} periods a week` : `Class teacher: ${staffName(seed().sections.find((s) => s.id === sectionId)?.classTeacherId)}`}
            action={
              <div className="flex items-center gap-2">
                {view === "section" ? (
                  <Select value={sectionId} onChange={(e) => setSectionId(e.target.value)} className="h-8 w-28 text-xs">
                    {seed().sections.map((s) => (
                      <option key={s.id} value={s.id}>
                        {labelSection(s.id)}
                      </option>
                    ))}
                  </Select>
                ) : (
                  <Select value={teacherId} onChange={(e) => setTeacherId(e.target.value)} className="h-8 w-48 text-xs">
                    {teachers.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </Select>
                )}
                <Button size="sm" variant={swapFrom ? "primary" : "secondary"} onClick={() => setSwapFrom(swapFrom ? null : "pick")}>
                  <ArrowLeftRight className="size-4" /> {swapFrom ? "Cancel swap" : "Swap"}
                </Button>
              </div>
            }
          >
            {swapFrom && <p className="mb-3 rounded-lg bg-info/10 px-3 py-2 text-xs text-info">{swapFrom === "pick" ? "Click the first period to swap." : "Now click the period to swap it with."}</p>}
            {all.isLoading ? <Skeleton className="h-[480px]" /> : <TimetableGrid slots={shown} perspective={view === "teacher" ? "teacher" : "section"} clashIds={clashIds} highlightDay={today} onSlot={(s) => (swapFrom === "pick" ? s && setSwapFrom(s.id) : onSlot(s))} />}
          </Section>
          <Section title="Clashes" description={clashes.length ? "Fix these before publishing" : "None — ready to publish"}>
            {clashes.length ? (
              <ul className="max-h-[520px] space-y-2 overflow-y-auto">
                {clashes.slice(0, 40).map((c, i) => {
                  const s = slots.find((x) => x.id === c.slotId)!;
                  return (
                    <li key={i}>
                      <button onClick={() => (setView("section"), setSectionId(s.sectionId), setEdit(s))} className="w-full rounded-lg border border-danger/30 bg-danger/5 p-2.5 text-left text-xs hover:bg-danger/10">
                        <p className="font-semibold text-danger">{c.message}</p>
                        <p className="text-muted">
                          {labelSection(s.sectionId)} · {DAY_LONG[s.day - 1]} P{s.period}
                        </p>
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <div className="flex flex-col items-center gap-2 py-10 text-sm text-success">
                <CheckCircle2 className="size-8" /> No clashes
              </div>
            )}
            <Button className="mt-4 w-full" disabled={clashes.length > 0} onClick={() => toast.success("Timetable v7 published · teachers and parents notified")}>
              Publish timetable
            </Button>
          </Section>
        </div>
      ) : (
        <div className="grid gap-6 xl:grid-cols-[320px_1fr]">
          <Section title="Who is absent today?" description={DAY_LONG[today - 1] ?? "Today"}>
            <Select value={absent} onChange={(e) => (setAbsent(e.target.value), setAssigned({}))}>
              <option value="">Choose a teacher…</option>
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </Select>
            {absent && (
              <p className="mt-3 text-xs text-muted">
                {absentSlots.length} periods to cover · {Object.keys(assigned).length} assigned
              </p>
            )}
            {absent && absentSlots.length > 0 && Object.keys(assigned).length === absentSlots.length && (
              <Button className="mt-4 w-full" onClick={() => (toast.success("Substitutions published · teachers notified on the app"), setAbsent(""), setAssigned({}))}>
                Publish substitutions
              </Button>
            )}
          </Section>
          <Section title="Periods to cover" description="Free teachers of the same subject first, then the lightest substitution load">
            {!absent ? (
              <div className="flex flex-col items-center gap-2 py-14 text-sm text-muted">
                <UserRoundX className="size-8" /> Pick the absent teacher
              </div>
            ) : absentSlots.length === 0 ? (
              <p className="py-10 text-center text-sm text-muted">No periods today.</p>
            ) : (
              <div className="space-y-3">
                {absentSlots.map((s) => {
                  const options = suggestSubstitutes(s, teachers.map((t) => ({ id: t.id, name: t.name, subjects: t.subjects })), slots, subLoad, Object.entries(assigned).filter(([k]) => slots.find((x) => x.id === k)?.period === s.period).map(([, v]) => v)).slice(0, 4);
                  return (
                    <div key={s.id} className="rounded-xl border border-line p-3">
                      <p className="mb-2 text-[13px]">
                        <b>P{s.period}</b> · {PERIODS.find((p) => p.no === s.period)?.start} · {labelSection(s.sectionId)} · {subjectName(s.subject)}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {options.map((o) => (
                          <button key={o.teacher.id} onClick={() => setAssigned((a) => ({ ...a, [s.id]: o.teacher.id }))} className={cn("rounded-lg border px-3 py-1.5 text-left text-xs transition", assigned[s.id] === o.teacher.id ? "border-brand bg-brand-soft text-brand" : "border-line hover:bg-surface-2")}>
                            <span className="font-semibold">{o.teacher.name}</span>
                            <span className="ml-1.5 text-muted">{o.sameSubject ? "same subject" : "free"}</span>
                          </button>
                        ))}
                        {!options.length && <Badge tone="danger">No one free — combine classes</Badge>}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Section>
        </div>
      )}

      <Drawer
        open={!!edit}
        onClose={() => setEdit(null)}
        title={edit ? `${labelSection(edit.sectionId)} · ${DAY_LONG[edit.day - 1]} P${edit.period}` : ""}
        footer={
          <>
            <Button variant="ghost" onClick={() => setEdit(null)}>
              Cancel
            </Button>
            <Button
              onClick={async () => {
                await api.timetable.updateSlot(edit!.id, { subject: edit!.subject, teacherId: edit!.teacherId, roomId: edit!.roomId });
                toast.success(editClash.length ? "Saved with a clash — fix before publishing" : "Period updated");
                invalidate("timetable");
                setEdit(null);
              }}
            >
              Save
            </Button>
          </>
        }
      >
        {edit && (
          <div className="space-y-4">
            <Field label="Subject">
              <Select value={edit.subject} onChange={(e) => setEdit({ ...edit, subject: e.target.value })}>
                {subjectsForClass(seed().sections.find((s) => s.id === edit.sectionId)!.classId).map((s) => (
                  <option key={s} value={s}>
                    {subjectName(s)}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Teacher" hint="Teachers busy in this period are marked">
              <Select value={edit.teacherId ?? ""} onChange={(e) => setEdit({ ...edit, teacherId: e.target.value || null })}>
                <option value="">— Unassigned —</option>
                {teachers
                  .slice()
                  .sort((a, b) => Number(b.subjects.includes(edit.subject)) - Number(a.subjects.includes(edit.subject)))
                  .map((t) => {
                    const busy = slots.some((s) => s.id !== edit.id && s.teacherId === t.id && s.day === edit.day && s.period === edit.period);
                    return (
                      <option key={t.id} value={t.id}>
                        {t.name} {t.subjects.includes(edit.subject) ? "★" : ""} {busy ? "(busy)" : ""}
                      </option>
                    );
                  })}
              </Select>
            </Field>
            <Field label="Room">
              <Select value={edit.roomId ?? ""} onChange={(e) => setEdit({ ...edit, roomId: e.target.value || null })}>
                <option value="">Own classroom</option>
                {ROOMS.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </Select>
            </Field>
            {editClash.length > 0 ? (
              <div className="space-y-1 rounded-xl bg-danger/10 p-3 text-xs text-danger">
                {editClash.map((c, i) => (
                  <p key={i} className="flex items-center gap-1.5">
                    <AlertTriangle className="size-3.5" /> {c.message}
                  </p>
                ))}
              </div>
            ) : (
              <p className="flex items-center gap-1.5 rounded-xl bg-success/10 p-3 text-xs text-success">
                <CheckCircle2 className="size-3.5" /> No clash
              </p>
            )}
          </div>
        )}
      </Drawer>
    </>
  );
}
