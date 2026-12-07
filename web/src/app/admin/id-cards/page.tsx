"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import { Printer, RefreshCcw, ShieldOff } from "lucide-react";
import toast from "react-hot-toast";
import { api, labelSection } from "@/lib/data";
import { CLASSES, SCHOOL, seed } from "@/lib/data/seed";
import type { Student } from "@/lib/data/types";
import { useData } from "@/lib/hooks";
import { PageHeader } from "@/components/ui/blocks";
import { Avatar, Button, Segmented, Select, Skeleton, Switch } from "@/components/ui/primitives";
import { Crest } from "@/components/site/site-chrome";
import { QrMark } from "@/components/app/qr";
import { cn, formatPhone } from "@/lib/utils";

/** CR80 card: 85.6 × 54 mm. Printed 10 per A4 sheet or singly on a card printer. */
function IdCard({ s, back = false }: { s: Student; back?: boolean }) {
  if (back)
    return (
      <div className="relative flex aspect-[85.6/54] w-full flex-col justify-between overflow-hidden rounded-xl border border-ink-900/10 bg-white p-3 text-[9px] text-ink-800 shadow-card">
        <div>
          <p className="font-semibold">If found, please return to:</p>
          <p className="text-ink-700/70">{SCHOOL.name}, {SCHOOL.address}</p>
          <p className="text-ink-700/70">{SCHOOL.phone}</p>
        </div>
        <div className="grid grid-cols-2 gap-x-3 gap-y-0.5">
          <span className="text-ink-700/60">Emergency</span>
          <span className="font-semibold">{formatPhone(s.phone)}</span>
          <span className="text-ink-700/60">Blood group</span>
          <span className="font-semibold">{s.bloodGroup}</span>
          <span className="text-ink-700/60">Valid till</span>
          <span className="font-semibold">31 Mar 2027</span>
        </div>
        <p className="text-[8px] text-ink-700/50">The QR on the front holds a signed token only — no personal data. Revoked cards fail at the gate.</p>
      </div>
    );
  return (
    <div className="relative aspect-[85.6/54] w-full overflow-hidden rounded-xl bg-white text-ink-900 shadow-card ring-1 ring-ink-900/10">
      <div className="absolute inset-x-0 top-0 flex h-[30%] items-center gap-2 bg-brand px-3 text-white">
        <Crest className="h-6 w-5 shrink-0" />
        <div className="min-w-0 leading-tight">
          <p className="truncate font-display text-[12px]">{SCHOOL.name}</p>
          <p className="text-[7.5px] uppercase tracking-[0.18em] text-marigold">Student · {SCHOOL.session}</p>
        </div>
      </div>
      <div className="absolute inset-x-3 bottom-3 top-[36%] flex gap-3">
        <div className="relative -mt-6 h-[calc(100%+24px)] w-[26%] shrink-0 overflow-hidden rounded-lg ring-2 ring-white">
          <Avatar name={s.name} src={s.photo} size={64} className="!size-full !rounded-none" />
        </div>
        <div className="flex min-w-0 flex-1 flex-col justify-between">
          <div>
            <p className="truncate text-[12px] font-bold leading-tight">{s.name}</p>
            <p className="truncate text-[9px] text-ink-700/70">{s.gender === "F" ? "d/o" : "s/o"} {s.fatherName}</p>
          </div>
          <div className="grid grid-cols-2 gap-x-2 text-[8.5px]">
            <span className="text-ink-700/60">Roll no</span>
            <span className="font-mono font-bold">{s.rollNo}</span>
            <span className="text-ink-700/60">Class</span>
            <span className="font-semibold">{labelSection(s.sectionId)}</span>
          </div>
        </div>
        <QrMark value={`${s.id}:${s.rollNo}:2027`} size={52} className="shrink-0 self-end" />
      </div>
    </div>
  );
}

function IdCards() {
  const params = useSearchParams();
  const [classId, setClassId] = useState("g7");
  const sections = useMemo(() => seed().sections.filter((s) => s.classId === classId), [classId]);
  const [sectionId, setSectionId] = useState("g7-b");
  const [side, setSide] = useState<"front" | "back">("front");
  const [both, setBoth] = useState(false);
  const [single, setSingle] = useState<Student | null>(null);
  useEffect(() => {
    const id = params.get("student");
    if (id) api.students.get(id).then((s) => s && setSingle(s));
  }, [params]);
  useEffect(() => {
    if (!sections.some((s) => s.id === sectionId)) setSectionId(sections[0]?.id);
  }, [sections, sectionId]);

  const list = useData(["students", "section", sectionId], () => api.students.list({ sectionId }), { enabled: !single });
  const rows = single ? [single] : list.data?.rows ?? [];
  const missingPhoto = rows.filter((r) => !r.photo).length;

  return (
    <>
      <PageHeader
        title="ID cards"
        description="CR80 cards with a signed QR token. Print on a card printer or 10 per A4 sheet."
        actions={
          <>
            <Button variant="secondary" size="sm" onClick={() => toast.success(`${rows.length} cards re-issued · old QR tokens revoked`)}>
              <RefreshCcw className="size-4" /> Re-issue
            </Button>
            <Button variant="secondary" size="sm" onClick={() => toast.success("Card revoked — it will fail at the gate scanner")} disabled={!single}>
              <ShieldOff className="size-4" /> Revoke
            </Button>
            <Button size="sm" onClick={() => window.print()}>
              <Printer className="size-4" /> Print {rows.length} card{rows.length === 1 ? "" : "s"}
            </Button>
          </>
        }
      />
      <div className="no-print card mb-5 flex flex-wrap items-center gap-3 p-3">
        {single ? (
          <>
            <p className="text-sm">
              Single card for <b>{single.name}</b>
            </p>
            <Button size="xs" variant="ghost" onClick={() => setSingle(null)}>
              Show a whole section
            </Button>
          </>
        ) : (
          <>
            <Select value={classId} onChange={(e) => setClassId(e.target.value)} className="w-36">
              {CLASSES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
            <Select value={sectionId} onChange={(e) => setSectionId(e.target.value)} className="w-28">
              {sections.map((s) => (
                <option key={s.id} value={s.id}>
                  {labelSection(s.id)}
                </option>
              ))}
            </Select>
          </>
        )}
        <Segmented size="sm" value={side} onChange={setSide} options={[{ value: "front", label: "Front" }, { value: "back", label: "Back" }]} />
        <label className="flex items-center gap-2 text-[13px]">
          <Switch size="sm" checked={both} onChange={setBoth} /> Print both sides
        </label>
        {missingPhoto > 0 && <span className="ml-auto text-xs text-warning">{missingPhoto} without a photo — initials are printed</span>}
      </div>
      {list.isLoading && !single ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="aspect-[85.6/54] rounded-xl" />
          ))}
        </div>
      ) : (
        <div className={cn("print-area grid gap-4 sm:grid-cols-2 xl:grid-cols-4", single && "max-w-sm")}>
          {rows.map((s) => (
            <div key={s.id} className="space-y-3">
              {(side === "front" || both) && <IdCard s={s} />}
              {(side === "back" || both) && <IdCard s={s} back />}
            </div>
          ))}
        </div>
      )}
    </>
  );
}

export default function Page() {
  return (
    <Suspense>
      <IdCards />
    </Suspense>
  );
}
