"use client";

import { useMemo } from "react";
import { allStudents } from "@/lib/data/store";
import { useMe } from "@/lib/hooks";

/** The signed-in student's own record (student portal never shows fee data). */
export function useStudentSelf() {
  const me = useMe();
  return useMemo(() => allStudents().find((s) => s.id === (me.studentId ?? "s9001")) ?? null, [me.studentId]);
}
