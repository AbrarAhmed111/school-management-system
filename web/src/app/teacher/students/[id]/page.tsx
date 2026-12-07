"use client";

import Link from "next/link";
import { use } from "react";
import { ArrowLeft } from "lucide-react";
import { allStudents } from "@/lib/data/store";
import { useTeacher } from "@/lib/teacher";
import { StudentProfile } from "@/components/app/student-profile";
import { Skeleton } from "@/components/ui/primitives";

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { sections, classSection, slots } = useTeacher();
  // Teachers see students of the sections they teach (or class-teach) only; RLS enforces the same with Supabase.
  const student = allStudents().find((s) => s.id === id);
  if (slots.isLoading) return <Skeleton className="h-[560px] rounded-2xl" />;
  if (student && (student.sectionId === classSection || sections.includes(student.sectionId))) return <StudentProfile id={id} mode="teacher" />;
  return (
    <div className="card mx-auto grid max-w-xl place-items-center gap-3 p-10 text-center">
      <p className="font-display text-xl">{student ? "This student isn't in your classes" : "Student not found"}</p>
      <p className="text-sm text-muted">You can open profiles of students in the sections you teach.</p>
      <Link href="/teacher/students" className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand">
        <ArrowLeft className="size-4" /> My students
      </Link>
    </div>
  );
}
