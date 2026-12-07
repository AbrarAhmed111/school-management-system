"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { BookOpen, Eye, NotebookPen, Paperclip, Plus } from "lucide-react";
import toast from "react-hot-toast";
import { api, labelSection, staffName, TODAY } from "@/lib/data";
import { seed, subjectsForClass } from "@/lib/data/seed";
import type { DiaryPost } from "@/lib/data/types";
import { useData, useInvalidate, useMe } from "@/lib/hooks";
import { subjectColor, subjectName } from "@/lib/labels";
import { Badge, Button, Field, Input, Segmented, Select, Skeleton, Textarea } from "@/components/ui/primitives";
import { Dialog } from "@/components/ui/overlays";
import { cn, formatDate, pct, relativeTime } from "@/lib/utils";

const KIND_LABEL: Record<DiaryPost["kind"], string> = { homework: "Homework", classwork: "Classwork", note: "Note", no_homework: "No homework" };

/**
 * Diary feed with composer. Admin sees every section; a teacher sees their own posts
 * and can post to the sections they teach (multi-section posting in one go).
 */
export function DiaryBoard({ teacherId, sections }: { teacherId?: string; sections: string[] }) {
  const me = useMe();
  const invalidate = useInvalidate();
  const [section, setSection] = useState<string>("");
  const posts = useData(["diary", teacherId ?? "all", section], () => api.diary.list({ teacherId, sectionId: section || undefined }));
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState({ sectionIds: [sections[0]].filter(Boolean) as string[], subject: "ENG", kind: "homework" as DiaryPost["kind"], title: "", body: "", dueDate: TODAY, files: [] as string[] });
  const subjectOptions = useMemo(() => [...new Set(draft.sectionIds.flatMap((s) => subjectsForClass(seed().sections.find((x) => x.id === s)!.classId)))], [draft.sectionIds]);

  const grouped = useMemo(() => {
    const m = new Map<string, DiaryPost[]>();
    (posts.data ?? []).slice(0, 120).forEach((p) => {
      const d = p.postedAt.slice(0, 10);
      m.set(d, [...(m.get(d) ?? []), p]);
    });
    return [...m.entries()];
  }, [posts.data]);

  const save = async () => {
    await api.diary.create({ sectionIds: draft.sectionIds, subject: draft.subject, teacherId: teacherId ?? me.staffId ?? "st001", kind: draft.kind, title: draft.title || "No homework today", body: draft.body, dueDate: draft.dueDate, attachments: draft.files.map((f) => ({ name: f, size: "240 KB" })) });
    toast.success(`Posted to ${draft.sectionIds.map(labelSection).join(", ")} · parents notified`);
    setOpen(false);
    setDraft((d) => ({ ...d, title: "", body: "", files: [] }));
    invalidate("diary");
  };

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Select value={section} onChange={(e) => setSection(e.target.value)} className="w-40">
          <option value="">All sections</option>
          {sections.map((s) => (
            <option key={s} value={s}>
              {labelSection(s)}
            </option>
          ))}
        </Select>
        <span className="text-xs text-muted">{posts.data?.length ?? 0} posts</span>
        <Button className="ml-auto" onClick={() => setOpen(true)}>
          <Plus className="size-4" /> New post
        </Button>
      </div>

      {posts.isLoading ? (
        <Skeleton className="h-96" />
      ) : grouped.length === 0 ? (
        <div className="card grid h-60 place-items-center text-sm text-muted">Nothing posted yet.</div>
      ) : (
        <div className="space-y-6">
          {grouped.map(([day, list]) => (
            <div key={day}>
              <p className="sticky top-16 z-10 mb-2 inline-block rounded-full bg-surface/90 px-3 py-1 text-xs font-semibold text-muted backdrop-blur">{day === TODAY ? "Today" : formatDate(day)}</p>
              <div className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
                <AnimatePresence initial={false}>
                  {list.map((p) => (
                    <motion.article layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} key={p.id} className="card relative overflow-hidden p-4">
                      <span className="absolute inset-y-0 left-0 w-1" style={{ background: subjectColor(p.subject) }} />
                      <div className="mb-2 flex items-center gap-2 text-xs">
                        <span className="font-semibold" style={{ color: subjectColor(p.subject) }}>
                          {subjectName(p.subject)}
                        </span>
                        <span className="text-muted">· {p.sectionIds.map(labelSection).join(", ")}</span>
                        <Badge tone={p.kind === "homework" ? "info" : undefined} className="ml-auto">
                          {KIND_LABEL[p.kind]}
                        </Badge>
                      </div>
                      <h3 className="text-[14.5px] font-semibold leading-snug" dir="auto">
                        {p.title}
                      </h3>
                      {p.body && <p className="mt-1 line-clamp-2 text-[13px] text-muted">{p.body}</p>}
                      {p.attachments?.length ? (
                        <p className="mt-2 flex items-center gap-1 text-xs text-info">
                          <Paperclip className="size-3.5" /> {p.attachments.map((a) => a.name).join(", ")}
                        </p>
                      ) : null}
                      <div className="mt-3 flex items-center gap-3 text-[11.5px] text-muted">
                        <span>{staffName(p.teacherId)}</span>
                        <span>· {relativeTime(p.postedAt)}</span>
                        <span className="ml-auto flex items-center gap-1" title="Parents who opened it">
                          <Eye className="size-3.5" /> {pct(p.seenCount, p.audience, 0)}%
                        </span>
                      </div>
                    </motion.article>
                  ))}
                </AnimatePresence>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        size="lg"
        title="New diary post"
        description="Parents see it in the app instantly and get one digest message at 5 PM."
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button disabled={!draft.sectionIds.length || (draft.kind !== "no_homework" && !draft.title.trim())} onClick={save}>
              <NotebookPen className="size-4" /> Post
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <p className="mb-2 text-[13px] font-medium">Sections</p>
            <div className="flex flex-wrap gap-1.5">
              {sections.map((s) => (
                <button key={s} onClick={() => setDraft((d) => ({ ...d, sectionIds: d.sectionIds.includes(s) ? d.sectionIds.filter((x) => x !== s) : [...d.sectionIds, s] }))} className={cn("rounded-lg border px-2.5 py-1 text-xs font-semibold", draft.sectionIds.includes(s) ? "border-brand bg-brand-soft text-brand" : "border-line text-muted")}>
                  {labelSection(s)}
                </button>
              ))}
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Subject">
              <Select value={draft.subject} onChange={(e) => setDraft({ ...draft, subject: e.target.value })}>
                {subjectOptions.map((s) => (
                  <option key={s} value={s}>
                    {subjectName(s)}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Type">
              <Segmented size="sm" value={draft.kind} onChange={(k) => setDraft({ ...draft, kind: k })} options={[{ value: "homework", label: "Homework" }, { value: "classwork", label: "Classwork" }, { value: "no_homework", label: "None" }]} className="w-full" />
            </Field>
          </div>
          {draft.kind !== "no_homework" && (
            <>
              <Field label="Title">
                <Input dir="auto" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} placeholder="e.g. Ex 4.2 — Q1 to Q10" />
              </Field>
              <Field label="Details" hint="Optional">
                <Textarea dir="auto" rows={3} value={draft.body} onChange={(e) => setDraft({ ...draft, body: e.target.value })} />
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Due">
                  <Input type="date" min={TODAY} value={draft.dueDate} onChange={(e) => setDraft({ ...draft, dueDate: e.target.value })} />
                </Field>
                <Field label="Attachment">
                  <label className="flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-dashed border-line px-3 text-[13px] text-muted hover:bg-surface-2">
                    <BookOpen className="size-4" /> {draft.files[0] ?? "Add worksheet (PDF / photo)"}
                    <input type="file" className="hidden" accept="image/*,application/pdf" onChange={(e) => e.target.files?.[0] && setDraft({ ...draft, files: [e.target.files[0].name] })} />
                  </label>
                </Field>
              </div>
            </>
          )}
        </div>
      </Dialog>
    </>
  );
}
