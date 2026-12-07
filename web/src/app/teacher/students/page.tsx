"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Phone, Search } from "lucide-react";
import { labelSection } from "@/lib/data";
import { allStudents } from "@/lib/data/store";
import { useTeacher } from "@/lib/teacher";
import { PageHeader } from "@/components/ui/blocks";
import { Avatar, Input, Segmented, Skeleton } from "@/components/ui/primitives";
import { normalizeName } from "@/lib/utils";

export default function TeacherStudents() {
  const { sections, classSection, slots } = useTeacher();
  const all = useMemo(() => [...new Set([classSection, ...sections].filter(Boolean) as string[])], [sections, classSection]);
  const [section, setSection] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const current = section ?? classSection ?? all[0];
  const rows = useMemo(() => {
    const nq = normalizeName(q);
    return allStudents()
      .filter((s) => s.sectionId === current && s.status === "active" && (!nq || normalizeName(`${s.name} ${s.rollNo}`).includes(nq)))
      .sort((a, b) => a.rollNo - b.rollNo);
  }, [current, q]);

  return (
    <>
      <PageHeader title="My students" description="Profiles for the sections you teach. Fee details stay with the accounts office." />
      {slots.isLoading ? (
        <Skeleton className="h-96" />
      ) : (
        <>
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <Segmented size="sm" value={current ?? ""} onChange={setSection} options={all.map((s) => ({ value: s, label: labelSection(s) }))} />
            <Input value={q} onChange={(e) => setQ(e.target.value)} icon={<Search />} placeholder="Name or roll" className="ml-auto w-56" />
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {rows.map((s) => (
              <div key={s.id} className="card flex items-center gap-3 p-3">
                <Link href={`/teacher/students/${s.id}`} className="flex min-w-0 flex-1 items-center gap-3 hover:text-brand">
                  <Avatar name={s.name} src={s.photo} size={40} />
                  <span className="min-w-0">
                    <span className="block truncate text-[13.5px] font-semibold">{s.name}</span>
                    <span className="text-xs text-muted">
                      Roll {s.rollNo}
                      {s.allergies && <span className="ml-1 text-danger">· {s.allergies}</span>}
                    </span>
                  </span>
                </Link>
                <a href={`tel:${s.phone}`} className="grid size-8 place-items-center rounded-lg text-muted hover:bg-surface-2" aria-label={`Call ${s.name}'s parent`}>
                  <Phone className="size-4" />
                </a>
              </div>
            ))}
          </div>
        </>
      )}
    </>
  );
}
