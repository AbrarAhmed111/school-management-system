/** Timetable clash detection and substitution suggestions (M15). */

export interface Slot {
  id: string;
  sectionId: string;
  day: number; // 1 Mon … 5 Fri
  period: number;
  subject: string;
  teacherId: string | null;
  roomId: string | null;
}

export interface Clash {
  slotId: string;
  kind: "teacher" | "room" | "section" | "load" | "friday";
  message: string;
}

export function detectClashes(
  slots: Slot[],
  opts: { maxPerDay?: number; fridayPeriods?: number; teacherName?: (id: string) => string; roomName?: (id: string) => string } = {},
): Clash[] {
  const { maxPerDay = 7, fridayPeriods = 5, teacherName = (x) => x, roomName = (x) => x } = opts;
  const clashes: Clash[] = [];
  const byTeacher = new Map<string, Slot[]>();
  const byRoom = new Map<string, Slot[]>();
  const bySection = new Map<string, Slot[]>();
  const teacherDay = new Map<string, number>();

  for (const s of slots) {
    if (s.teacherId) {
      const k = `${s.teacherId}|${s.day}|${s.period}`;
      byTeacher.set(k, [...(byTeacher.get(k) ?? []), s]);
      const dk = `${s.teacherId}|${s.day}`;
      teacherDay.set(dk, (teacherDay.get(dk) ?? 0) + 1);
    }
    if (s.roomId) {
      const k = `${s.roomId}|${s.day}|${s.period}`;
      byRoom.set(k, [...(byRoom.get(k) ?? []), s]);
    }
    const sk = `${s.sectionId}|${s.day}|${s.period}`;
    bySection.set(sk, [...(bySection.get(sk) ?? []), s]);
    if (s.day === 5 && s.period > fridayPeriods) clashes.push({ slotId: s.id, kind: "friday", message: `Friday has only ${fridayPeriods} periods` });
  }

  byTeacher.forEach((list) => {
    if (list.length > 1) list.forEach((s) => clashes.push({ slotId: s.id, kind: "teacher", message: `${teacherName(s.teacherId!)} double-booked (${list.length} sections)` }));
  });
  byRoom.forEach((list) => {
    if (list.length > 1) list.forEach((s) => clashes.push({ slotId: s.id, kind: "room", message: `${roomName(s.roomId!)} double-booked` }));
  });
  bySection.forEach((list) => {
    if (list.length > 1) list.forEach((s) => clashes.push({ slotId: s.id, kind: "section", message: `Section has ${list.length} subjects in one period` }));
  });
  teacherDay.forEach((count, key) => {
    if (count > maxPerDay) {
      const [tid, day] = key.split("|");
      slots.filter((s) => s.teacherId === tid && String(s.day) === day).forEach((s) => clashes.push({ slotId: s.id, kind: "load", message: `${teacherName(tid)} over daily limit (${count}/${maxPerDay})` }));
    }
  });
  return clashes;
}

export interface TeacherLite {
  id: string;
  name: string;
  subjects: string[];
}

/**
 * Substitution suggestion: free teachers of the same subject first, then any free teacher,
 * balanced by substitution load taken so far.
 */
export function suggestSubstitutes(
  absentSlot: Slot,
  teachers: TeacherLite[],
  slots: Slot[],
  subLoad: Record<string, number>,
  excluded: string[] = [],
) {
  const busy = new Set(slots.filter((s) => s.day === absentSlot.day && s.period === absentSlot.period && s.teacherId).map((s) => s.teacherId!));
  return teachers
    .filter((t) => t.id !== absentSlot.teacherId && !busy.has(t.id) && !excluded.includes(t.id))
    .map((t) => ({ teacher: t, sameSubject: t.subjects.includes(absentSlot.subject), load: subLoad[t.id] ?? 0 }))
    .sort((a, b) => Number(b.sameSubject) - Number(a.sameSubject) || a.load - b.load || a.teacher.name.localeCompare(b.teacher.name));
}
