"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Award, BookOpen, CalendarCheck2, Megaphone, Wallet } from "lucide-react";
import { api, labelSection, staffName, TODAY } from "@/lib/data";
import { seed } from "@/lib/data/seed";
import { useData } from "@/lib/hooks";
import { ATTENDANCE_LABEL } from "@/lib/domain/attendance";
import { subjectColor, subjectName } from "@/lib/labels";
import { Badge, Skeleton } from "@/components/ui/primitives";
import { ChildPicker, useChildren } from "@/components/app/child-picker";
import { cn, formatDate, formatPKR, relativeTime } from "@/lib/utils";

export default function ParentHome() {
  const { kids, child, select } = useChildren();
  const profile = useData(["student-profile", child?.id], () => api.students.profile(child!.id), { enabled: !!child });
  const diary = useData(["diary", "section", child?.sectionId], () => api.diary.list({ sectionId: child!.sectionId }), { enabled: !!child });
  const anns = useData(["announcements"], api.announcements.list);
  const month = useData(["student-month", child?.id], () => api.attendance.studentMonth(child!.id, TODAY.slice(0, 7)), { enabled: !!child });
  const familyDue = kids.reduce((a, k) => a + (k.id === child?.id ? profile.data?.balance ?? 0 : 0), 0);
  const p = profile.data;
  const todayStatus = month.data?.find((d) => d.date === TODAY)?.status;
  const latest = p?.results.filter((r) => r.published).at(-1);
  const sec = child && seed().sections.find((s) => s.id === child.sectionId);

  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="mb-1 font-display text-3xl">Assalam-o-Alaikum</h1>
      <p className="mb-5 text-sm text-muted">{formatDate(TODAY)} · everything about your children in one place</p>
      <ChildPicker kids={kids} child={child} onSelect={select} />
      {!child ? (
        <div className="card grid h-60 place-items-center text-sm text-muted">No children are linked to this account. Please contact the school office.</div>
      ) : (
        <>
          <motion.div key={child.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Link href="/parent/diary" className="card p-4 transition hover:shadow-lift">
              <CalendarCheck2 className="mb-3 size-5 text-brand" />
              <p className="text-xs text-muted">Today</p>
              <p className={cn("font-display text-xl", todayStatus === "A" ? "text-danger" : "text-success")}>{todayStatus ? ATTENDANCE_LABEL[todayStatus] : "Not marked yet"}</p>
              <p className="text-xs text-muted">{p ? `${p.attendance.percent}% this session` : "…"}</p>
            </Link>
            <Link href="/parent/fees" className={cn("card p-4 transition hover:shadow-lift", familyDue > 0 && "ring-1 ring-brand/30")}>
              <Wallet className="mb-3 size-5 text-brand" />
              <p className="text-xs text-muted">Fee due</p>
              <p className="font-display text-xl tabular">{p ? formatPKR(p.balance) : "…"}</p>
              <p className="text-xs text-muted">{p && p.balance > 0 ? "Due 10 December" : "All paid — thank you"}</p>
            </Link>
            <Link href="/parent/results" className="card p-4 transition hover:shadow-lift">
              <Award className="mb-3 size-5 text-brand" />
              <p className="text-xs text-muted">Latest result</p>
              <p className="font-display text-xl tabular">{latest ? `${latest.percent}%` : "—"}</p>
              <p className="truncate text-xs text-muted">{latest?.exam.name ?? "No results yet"}</p>
            </Link>
            <div className="card p-4">
              <BookOpen className="mb-3 size-5 text-brand" />
              <p className="text-xs text-muted">Class teacher</p>
              <p className="truncate font-display text-lg">{staffName(sec?.classTeacherId)}</p>
              <Link href="/parent/messages" className="text-xs font-semibold text-brand">
                Send a message
              </Link>
            </div>
          </motion.div>

          <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
            <section className="card p-5">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-display text-lg">Diary · {labelSection(child.sectionId)}</h2>
                <Link href="/parent/diary" className="flex items-center gap-1 text-xs font-semibold text-brand">
                  All <ArrowRight className="size-3.5" />
                </Link>
              </div>
              {diary.isLoading ? (
                <Skeleton className="h-60" />
              ) : (
                <ul className="space-y-3">
                  {(diary.data ?? []).slice(0, 5).map((d) => (
                    <li key={d.id} className="flex gap-3">
                      <span className="mt-1 size-2.5 shrink-0 rounded-full" style={{ background: subjectColor(d.subject) }} />
                      <div className="min-w-0">
                        <p className="text-[13.5px] font-semibold" dir="auto">
                          {d.title}
                        </p>
                        <p className="text-xs text-muted">
                          {subjectName(d.subject)} · {relativeTime(d.postedAt)}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
            <section className="card p-5">
              <h2 className="mb-4 flex items-center gap-2 font-display text-lg">
                <Megaphone className="size-4 text-brand" /> From the school
              </h2>
              <ul className="space-y-4">
                {(anns.data ?? [])
                  .filter((a) => a.status === "published")
                  .slice(0, 4)
                  .map((a) => (
                    <li key={a.id}>
                      <p className="text-[13.5px] font-semibold leading-snug">{a.title}</p>
                      <p className="mt-0.5 flex items-center gap-2 text-xs text-muted">
                        {relativeTime(a.publishedAt)}
                        {a.requiresAck && <Badge tone="warning">Needs your reply</Badge>}
                      </p>
                    </li>
                  ))}
              </ul>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
