"use client";

import { useMemo } from "react";
import { api } from "@/lib/data";
import { seed } from "@/lib/data/seed";
import { useData, useMe } from "@/lib/hooks";

/** Teaching context for the signed-in teacher: own slots, sections taught and class-teacher section. */
export function useTeacher() {
  const me = useMe();
  const staffId = me.staffId ?? "st013";
  const slots = useData(["timetable", "teacher", staffId], () => api.timetable.teacher(staffId));
  const sections = useMemo(() => [...new Set((slots.data ?? []).map((s) => s.sectionId))].sort(), [slots.data]);
  const classSection = useMemo(() => seed().sections.find((s) => s.classTeacherId === staffId)?.id ?? null, [staffId]);
  const subjects = useMemo(() => [...new Set((slots.data ?? []).map((s) => s.subject))], [slots.data]);
  return { me, staffId, slots, sections, classSection, subjects };
}
