"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, CalendarCheck2, CheckCircle2, FileSpreadsheet, Megaphone, NotebookPen } from "lucide-react";
import { api, labelSection, TODAY } from "@/lib/data";
import { PERIODS } from "@/lib/data/seed";
import { useData } from "@/lib/hooks";
import { useTeacher } from "@/lib/teacher";
import { DAY_LONG, dayIndex, subjectColor, subjectName } from "@/lib/labels";
import { Badge, Skeleton } from "@/components/ui/primitives";
import { cn, formatDate, relativeTime } from "@/lib/utils";

export default function TeacherToday() {
  const { me, slots, classSection, sections, subjects } = useTeacher();
  const day = dayIndex(TODAY) + 1;
  const today = (slots.data ?? []).filter((s) => s.day === day).sort((a, b) => a.period - b.period);
  const roster = useData(["roster", classSection, TODAY], () => api.attendance.roster(classSection!, TODAY), { enabled: !!classSection });
  const overview = useData(["sections-overview", "ex-m2"], () => api.academics.sectionsOverview("ex-m2"));
  const anns = useData(["announcements"], api.announcements.list);
  const mySheets = (overview.data ?? []).filter((r) => sections.includes(r.sectionId) && subjects.includes(r.subject) && r.state === "open");
  const now = "10:20"; // demo clock aligned with TODAY
  const hour = 10;

  return (
    <div className="mx-auto max-w-5xl">
      <div className="mb-6">
        <p className="text-sm text-muted">
          {DAY_LONG[day - 1]}, {formatDate(TODAY)}
        </p>
        <h1 className="font-display text-3xl">
          {hour < 12 ? "Good morning" : "Good afternoon"}, {me.name.split(" ").slice(1, 2).join(" ") || me.name}
        </h1>
      </div>

      {classSection && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className={cn("mb-6 flex flex-wrap items-center gap-4 rounded-2xl p-5", roster.data?.submitted ? "bg-success/10" : "bg-brand text-white")}>
          <CalendarCheck2 className="size-8" />
          <div className="mr-auto">
            {roster.isLoading ? (
              <Skeleton className="h-10 w-60" />
            ) : roster.data?.submitted ? (
              <>
                <p className="font-display text-xl text-success">Roll call done for {labelSection(classSection)}</p>
                <p className="text-sm text-muted">Submitted {relativeTime(roster.data.submitted.at)} · you can edit until 12:00</p>
              </>
            ) : (
              <>
                <p className="font-display text-xl">Take roll call for {labelSection(classSection)}</p>
                <p className="text-sm text-white/80">{roster.data?.rows.length} students · everyone starts present, tap only the absentees</p>
              </>
            )}
          </div>
          <Link href="/teacher/attendance" className={cn("flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold", roster.data?.submitted ? "bg-surface text-foreground" : "bg-white text-brand")}>
            {roster.data?.submitted ? "View" : "Start"} <ArrowRight className="size-4" />
          </Link>
        </motion.div>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <section className="card p-5">
          <h2 className="mb-4 font-display text-lg">Today&apos;s periods</h2>
          {slots.isLoading ? (
            <Skeleton className="h-72" />
          ) : today.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted">No periods today.</p>
          ) : (
            <ol className="relative space-y-2 before:absolute before:inset-y-2 before:left-[52px] before:w-px before:bg-line">
              {today.map((s) => {
                const p = PERIODS.find((x) => x.no === s.period)!;
                const current = p.start <= now && now < p.end;
                const past = p.end <= now;
                return (
                  <li key={s.id} className={cn("relative flex items-center gap-4 rounded-xl p-2.5", current && "bg-brand-soft/60")}>
                    <span className={cn("w-10 text-right text-xs tabular", past ? "text-muted/60" : "text-muted")}>{p.start}</span>
                    <span className={cn("relative z-10 size-2.5 rounded-full ring-4 ring-surface", current ? "bg-brand" : past ? "bg-line" : "bg-muted/40")} />
                    <div className={cn("min-w-0 flex-1", past && "opacity-60")}>
                      <p className="text-[14px] font-semibold">
                        {labelSection(s.sectionId)} · <span style={{ color: subjectColor(s.subject) }}>{subjectName(s.subject)}</span>
                      </p>
                      <p className="text-xs text-muted">Period {s.period}</p>
                    </div>
                    {current && <Badge tone="info" dot>Now</Badge>}
                  </li>
                );
              })}
            </ol>
          )}
        </section>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            {[
              { href: "/teacher/diary", label: "Post diary", icon: NotebookPen },
              { href: "/teacher/marks", label: "Enter marks", icon: FileSpreadsheet },
            ].map((a) => (
              <Link key={a.href} href={a.href} className="card flex flex-col items-start gap-3 p-4 transition hover:-translate-y-0.5 hover:shadow-lift">
                <span className="grid size-10 place-items-center rounded-xl bg-brand-soft text-brand">
                  <a.icon className="size-5" />
                </span>
                <span className="text-sm font-semibold">{a.label}</span>
              </Link>
            ))}
          </div>
          <section className="card p-4">
            <h3 className="mb-3 text-sm font-semibold">Award sheets to finish</h3>
            {overview.isLoading ? (
              <Skeleton className="h-24" />
            ) : mySheets.length ? (
              <ul className="space-y-2">
                {mySheets.slice(0, 5).map((r) => (
                  <li key={r.sectionId + r.subject}>
                    <Link href={`/teacher/marks?exam=ex-m2&section=${r.sectionId}&subject=${r.subject}`} className="flex items-center gap-2 rounded-lg p-2 text-[13px] hover:bg-surface-2">
                      <span className="font-semibold">{r.label}</span> {subjectName(r.subject)}
                      <span className="ml-auto text-xs tabular text-muted">
                        {r.entered}/{r.total}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="flex items-center gap-2 text-sm text-success">
                <CheckCircle2 className="size-4" /> All submitted
              </p>
            )}
          </section>
          <section className="card p-4">
            <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold">
              <Megaphone className="size-4 text-brand" /> Notices
            </h3>
            <ul className="space-y-3">
              {(anns.data ?? []).filter((a) => a.status === "published").slice(0, 3).map((a) => (
                <li key={a.id} className="text-[13px]">
                  <p className="font-semibold leading-snug">{a.title}</p>
                  <p className="text-xs text-muted">{relativeTime(a.publishedAt)}</p>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
