"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Award, Flame, NotebookPen } from "lucide-react";
import { api, labelSection, staffName, TODAY } from "@/lib/data";
import { PERIODS } from "@/lib/data/seed";
import { useData } from "@/lib/hooks";
import { useStudentSelf } from "@/lib/student";
import { DAY_LONG, dayIndex, subjectColor, subjectName } from "@/lib/labels";
import { Avatar, Skeleton } from "@/components/ui/primitives";
import { formatDate } from "@/lib/utils";

export default function StudentHome() {
  const s = useStudentSelf();
  const day = dayIndex(TODAY) + 1;
  const tt = useData(["timetable", "section", s?.sectionId], () => api.timetable.section(s!.sectionId), { enabled: !!s });
  const diary = useData(["diary", "section", s?.sectionId], () => api.diary.list({ sectionId: s!.sectionId }), { enabled: !!s });
  const profile = useData(["student-profile", s?.id], () => api.students.profile(s!.id), { enabled: !!s });
  const today = (tt.data ?? []).filter((x) => x.day === day).sort((a, b) => a.period - b.period);
  const due = (diary.data ?? []).filter((d) => d.kind === "homework" && (d.dueDate ?? "") >= TODAY).slice(0, 4);
  const latest = profile.data?.results.filter((r) => r.published).at(-1);
  if (!s) return null;

  return (
    <div className="mx-auto max-w-5xl">
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mb-6 flex items-center gap-4 rounded-3xl bg-gradient-to-br from-brand to-brand-700 p-6 text-white">
        <Avatar name={s.name} src={s.photo} size={64} className="ring-4 ring-white/30" />
        <div className="mr-auto">
          <p className="text-sm text-white/70">
            {DAY_LONG[day - 1]}, {formatDate(TODAY)}
          </p>
          <h1 className="font-display text-3xl">Hi {s.name.split(" ")[0]}!</h1>
          <p className="text-sm text-white/80">
            {labelSection(s.sectionId)} · Roll {s.rollNo}
          </p>
        </div>
        {profile.data && (
          <div className="hidden text-right sm:block">
            <p className="flex items-center justify-end gap-1 font-display text-3xl">
              <Flame className="size-6 text-marigold" /> {profile.data.attendance.percent}%
            </p>
            <p className="text-xs text-white/70">attendance this year</p>
          </div>
        )}
      </motion.div>
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <section className="card p-5">
          <h2 className="mb-4 font-display text-lg">Today&apos;s classes</h2>
          {tt.isLoading ? (
            <Skeleton className="h-72" />
          ) : (
            <ul className="space-y-2">
              {today.map((x) => {
                const p = PERIODS.find((y) => y.no === x.period)!;
                return (
                  <li key={x.id} className="flex items-center gap-3 rounded-xl p-2.5" style={{ background: `color-mix(in srgb, ${subjectColor(x.subject)} 10%, transparent)` }}>
                    <span className="w-12 text-xs tabular text-muted">{p.start}</span>
                    <span className="h-8 w-1 rounded-full" style={{ background: subjectColor(x.subject) }} />
                    <span className="flex-1">
                      <span className="block text-[14px] font-semibold">{subjectName(x.subject)}</span>
                      <span className="text-xs text-muted">{staffName(x.teacherId)}</span>
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
        <div className="space-y-4">
          <section className="card p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-display text-lg">
                <NotebookPen className="size-4 text-brand" /> Homework due
              </h2>
              <Link href="/student/homework" className="text-brand">
                <ArrowRight className="size-4" />
              </Link>
            </div>
            {diary.isLoading ? (
              <Skeleton className="h-32" />
            ) : due.length ? (
              <ul className="space-y-2.5">
                {due.map((d) => (
                  <li key={d.id} className="text-[13px]">
                    <p className="font-semibold" dir="auto">
                      {d.title}
                    </p>
                    <p className="text-xs" style={{ color: subjectColor(d.subject) }}>
                      {subjectName(d.subject)}
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted">All caught up!</p>
            )}
          </section>
          <Link href="/student/results" className="card flex items-center gap-4 p-5 transition hover:shadow-lift">
            <Award className="size-8 text-marigold-500" />
            <div>
              <p className="text-xs text-muted">Latest result</p>
              <p className="font-display text-2xl">{latest ? `${latest.percent}% · ${latest.grade}` : "—"}</p>
              <p className="text-xs text-muted">{latest?.exam.name}</p>
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
}
