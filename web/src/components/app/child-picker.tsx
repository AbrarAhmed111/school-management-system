"use client";

import { useEffect, useMemo, useState } from "react";
import { labelSection } from "@/lib/data";
import { allStudents } from "@/lib/data/store";
import { seed } from "@/lib/data/seed";
import type { Student } from "@/lib/data/types";
import { useMe } from "@/lib/hooks";
import { Avatar } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

const KEY = "smis.child";

/** Children of the signed-in guardian, with the selected child remembered across pages. */
export function useChildren() {
  const me = useMe();
  const kids = useMemo(() => {
    const fam = seed().guardians.find((g) => g.id === me.guardianId)?.familyId;
    return allStudents()
      .filter((s) => s.familyId === fam && s.status === "active")
      .sort((a, b) => a.dob.localeCompare(b.dob));
  }, [me.guardianId]);
  const [id, setId] = useState<string | null>(null);
  useEffect(() => {
    const saved = localStorage.getItem(KEY);
    setId(saved && kids.some((k) => k.id === saved) ? saved : kids[0]?.id ?? null);
  }, [kids]);
  const select = (v: string) => {
    setId(v);
    localStorage.setItem(KEY, v);
  };
  return { kids, child: kids.find((k) => k.id === id) ?? kids[0] ?? null, select };
}

export function ChildPicker({ kids, child, onSelect }: { kids: Student[]; child: Student | null; onSelect: (id: string) => void }) {
  if (kids.length < 2) return null;
  return (
    <div className="mb-5 flex gap-2 overflow-x-auto pb-1">
      {kids.map((k) => (
        <button key={k.id} onClick={() => onSelect(k.id)} className={cn("flex shrink-0 items-center gap-2.5 rounded-2xl border py-1.5 pl-1.5 pr-4 text-left transition", child?.id === k.id ? "border-brand bg-brand-soft" : "border-line hover:bg-surface-2")}>
          <Avatar name={k.name} src={k.photo} size={34} />
          <span>
            <span className="block text-[13px] font-semibold leading-tight">{k.name.split(" ")[0]}</span>
            <span className="text-[11px] text-muted">{labelSection(k.sectionId)}</span>
          </span>
        </button>
      ))}
    </div>
  );
}

/** Shown when a guardian account has no active child linked (new account, or all children withdrawn). */
export function NoChildren({ title }: { title: string }) {
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="mb-5 font-display text-3xl">{title}</h1>
      <div className="card grid h-60 place-items-center px-6 text-center text-sm text-muted">No children are linked to this account yet. Please contact the school office to link your child.</div>
    </div>
  );
}
