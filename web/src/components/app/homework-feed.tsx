"use client";

import { useEffect, useState } from "react";
import { Check, Paperclip } from "lucide-react";
import { api, staffName, TODAY } from "@/lib/data";
import { useData } from "@/lib/hooks";
import { subjectColor, subjectName } from "@/lib/labels";
import { Badge, Segmented, Skeleton } from "@/components/ui/primitives";
import { cn, formatDate, relativeTime } from "@/lib/utils";

/** Read-only diary for parents and students, with a personal "done" tick kept on the device. */
export function HomeworkFeed({ sectionId, storageKey }: { sectionId: string; storageKey: string }) {
  const diary = useData(["diary", "section", sectionId], () => api.diary.list({ sectionId }));
  const [done, setDone] = useState<string[]>([]);
  const [filter, setFilter] = useState<"open" | "all">("open");
  useEffect(() => setDone(JSON.parse(localStorage.getItem(storageKey) ?? "[]")), [storageKey]);
  const toggle = (id: string) => {
    const next = done.includes(id) ? done.filter((x) => x !== id) : [...done, id];
    setDone(next);
    localStorage.setItem(storageKey, JSON.stringify(next));
  };
  const rows = (diary.data ?? []).filter((d) => filter === "all" || (!done.includes(d.id) && d.kind === "homework"));

  return (
    <>
      <Segmented size="sm" className="mb-4" value={filter} onChange={setFilter} options={[{ value: "open", label: "To do" }, { value: "all", label: "Everything" }]} />
      {diary.isLoading ? (
        <Skeleton className="h-80" />
      ) : rows.length === 0 ? (
        <div className="card grid h-48 place-items-center text-sm text-muted">Nothing left to do. 🎉</div>
      ) : (
        <ul className="space-y-3">
          {rows.slice(0, 60).map((d) => {
            const isDone = done.includes(d.id);
            return (
              <li key={d.id} className={cn("card flex gap-3 p-4 transition", isDone && "opacity-60")}>
                <button onClick={() => toggle(d.id)} className={cn("mt-0.5 grid size-6 shrink-0 place-items-center rounded-full border-2 transition", isDone ? "border-success bg-success text-white" : "border-line hover:border-brand")} aria-label={isDone ? "Mark not done" : "Mark done"}>
                  {isDone && <Check className="size-3.5" />}
                </button>
                <div className="min-w-0 flex-1">
                  <p className="mb-0.5 flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-semibold" style={{ color: subjectColor(d.subject) }}>
                      {subjectName(d.subject)}
                    </span>
                    <span className="text-muted">· {staffName(d.teacherId)}</span>
                    {d.dueDate && d.kind === "homework" && <Badge tone={d.dueDate <= TODAY ? "warning" : undefined}>Due {d.dueDate === TODAY ? "today" : formatDate(d.dueDate)}</Badge>}
                  </p>
                  <p className={cn("text-[14.5px] font-semibold", isDone && "line-through")} dir="auto">
                    {d.title}
                  </p>
                  {d.body && <p className="mt-0.5 text-[13px] text-muted">{d.body}</p>}
                  {d.attachments?.map((a) => (
                    <p key={a.name} className="mt-1 flex items-center gap-1 text-xs text-info">
                      <Paperclip className="size-3.5" /> {a.name}
                    </p>
                  ))}
                  <p className="mt-1 text-[11px] text-muted">{relativeTime(d.postedAt)}</p>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
