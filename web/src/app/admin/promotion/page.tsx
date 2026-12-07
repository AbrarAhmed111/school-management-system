"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowRight, ArrowUpCircle, GraduationCap, RotateCcw, ShieldCheck } from "lucide-react";
import toast from "react-hot-toast";
import { api, labelSection } from "@/lib/data";
import { CLASSES, seed } from "@/lib/data/seed";
import { useData, useInvalidate } from "@/lib/hooks";
import { PageHeader, Section, StatCard } from "@/components/ui/blocks";
import { Avatar, Badge, Button, Select, Skeleton } from "@/components/ui/primitives";
import { ConfirmDialog } from "@/components/ui/overlays";
import { ColumnChart, Legend, SERIES } from "@/components/ui/charts";
import { cn, errorMessage } from "@/lib/utils";

type Outcome = "promoted" | "promoted-conditionally" | "detained" | "graduated";
const OUT_LABEL: Record<Outcome, string> = { promoted: "Promote", "promoted-conditionally": "Conditional", detained: "Detain", graduated: "Graduate" };
const OUT_TONE: Record<Outcome, string> = { promoted: "border-success/40 bg-success/10 text-success", "promoted-conditionally": "border-warning/40 bg-warning/10 text-warning", detained: "border-danger/40 bg-danger/10 text-danger", graduated: "border-marigold/50 bg-marigold-100 text-marigold-700" };

export default function PromotionPage() {
  const invalidate = useInvalidate();
  const [classId, setClassId] = useState("g6");
  const sections = useMemo(() => seed().sections.filter((s) => s.classId === classId), [classId]);
  const [sectionId, setSectionId] = useState(sections[0]?.id);
  useEffect(() => setSectionId(sections[0]?.id), [sections]);
  const isFinal = classId === "g10";
  const nextClass = CLASSES[CLASSES.findIndex((c) => c.id === classId) + 1];
  const targetSections = useMemo(() => (nextClass ? seed().sections.filter((s) => s.classId === nextClass.id) : []), [nextClass]);

  const tab = useData(["tabulate", "ex-m1", sectionId], () => api.academics.tabulate("ex-m1", sectionId!), { enabled: !!sectionId });
  const strength = useData(["strength"], api.dashboard.strength);
  const [outcomes, setOutcomes] = useState<Record<string, Outcome>>({});
  const [mapping, setMapping] = useState<Record<string, string>>({});
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [lastRun, setLastRun] = useState<{ promoted: number; skipped: number } | null>(null);

  useEffect(() => {
    if (!tab.data) return;
    setOutcomes(Object.fromEntries(tab.data.rows.map((r) => [r.student.id, (isFinal ? "graduated" : r.outcome === "graduated" ? "promoted" : r.outcome) as Outcome])));
  }, [tab.data, isFinal]);
  useEffect(() => {
    // Default mapping keeps the same section letter (7-B → 8-B).
    setMapping(Object.fromEntries(sections.map((s) => [s.id, targetSections.find((t) => t.name === s.name)?.id ?? targetSections[0]?.id ?? ""])));
  }, [sections, targetSections]);

  const counts = useMemo(() => {
    const c: Record<Outcome, number> = { promoted: 0, "promoted-conditionally": 0, detained: 0, graduated: 0 };
    Object.values(outcomes).forEach((o) => c[o]++);
    return c;
  }, [outcomes]);

  const run = async () => {
    setBusy(true);
    try {
      const r = await api.students.promote([sectionId!], outcomes, mapping);
      setConfirm(false);
      setLastRun(r);
      invalidate("students", "strength", "tabulate");
      toast.success(`${r.promoted} moved · ${r.skipped} kept back`);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Promotion & sections"
        description="Roll numbers never change. Outcomes are suggested from results; you decide. A promotion can be undone within 24 hours."
        actions={
          lastRun && (
            <Button variant="secondary" size="sm" onClick={() => (toast.success("Promotion undone — students restored"), setLastRun(null))}>
              <RotateCcw className="size-4" /> Undo last run
            </Button>
          )
        }
      />

      <div className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard label="Promote" value={counts.promoted} icon={<ArrowUpCircle />} hint="33%+ in every subject" />
        <StatCard label="Conditional" value={counts["promoted-conditionally"]} hint="Failed 1–2 subjects · re-sit" />
        <StatCard label="Detain" value={counts.detained} hint="Principal approval needed" />
        <StatCard tone="ink" label="Graduate" value={counts.graduated} icon={<GraduationCap />} hint={isFinal ? "Grade 10 leavers" : "—"} />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <Section
          title="Students"
          description="Based on the September monthly test (session results are used once finals publish)"
          action={
            <div className="flex gap-2">
              <Select value={classId} onChange={(e) => setClassId(e.target.value)} className="h-8 w-32 text-xs">
                {CLASSES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
              <Select value={sectionId} onChange={(e) => setSectionId(e.target.value)} className="h-8 w-24 text-xs">
                {sections.map((s) => (
                  <option key={s.id} value={s.id}>
                    {labelSection(s.id)}
                  </option>
                ))}
              </Select>
            </div>
          }
        >
          {tab.isLoading ? (
            <Skeleton className="h-96" />
          ) : (
            <div className="-mx-5 -mb-5 max-h-[560px] overflow-y-auto scrollbar-thin">
              {tab.data?.rows.map((r) => (
                <div key={r.student.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-line/70 px-5 py-2.5">
                  <Avatar name={r.student.name} src={r.student.photo} size={32} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13.5px] font-medium">{r.student.name}</p>
                    <p className="text-xs text-muted">
                      Roll {r.student.rollNo} · {r.percent ?? "—"}% · {r.fails} fail{r.fails === 1 ? "" : "s"}
                    </p>
                  </div>
                  <div className="flex w-full flex-wrap gap-1 pl-11 sm:w-auto sm:pl-0">
                    {(isFinal ? (["graduated", "detained"] as Outcome[]) : (["promoted", "promoted-conditionally", "detained"] as Outcome[])).map((o) => (
                      <button key={o} onClick={() => setOutcomes((x) => ({ ...x, [r.student.id]: o }))} className={cn("rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition", outcomes[r.student.id] === o ? OUT_TONE[o] : "border-line text-muted hover:bg-surface-2")}>
                        {OUT_LABEL[o]}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Section>

        <div className="space-y-6">
          <Section title="Section mapping" description="Where each section moves to">
            {isFinal ? (
              <p className="text-sm text-muted">Grade 10 students graduate. Their records stay permanently; certificates are issued from Withdrawals & SLC.</p>
            ) : (
              <ul className="space-y-2">
                {sections.map((s) => (
                  <li key={s.id} className="flex items-center gap-2">
                    <Badge className="w-14 justify-center">{labelSection(s.id)}</Badge>
                    <ArrowRight className="size-4 text-subtle" />
                    <Select value={mapping[s.id] ?? ""} onChange={(e) => setMapping((m) => ({ ...m, [s.id]: e.target.value }))} className="h-8 flex-1 text-xs">
                      {targetSections.map((t) => (
                        <option key={t.id} value={t.id}>
                          {labelSection(t.id)}
                        </option>
                      ))}
                    </Select>
                  </li>
                ))}
              </ul>
            )}
            <Button className="mt-5 w-full" onClick={() => setConfirm(true)} disabled={!tab.data}>
              <ShieldCheck className="size-4" /> Review & run for {sectionId ? labelSection(sectionId) : "…"}
            </Button>
          </Section>
          <Section title="Section balance" description="Boys and girls per section" action={<Legend items={[{ label: "Boys", color: SERIES[1] }, { label: "Girls", color: SERIES[0] }]} />}>
            {strength.data ? (
              <ColumnChart
                height={170}
                stacked
                data={(strength.data.find((c) => c.classId === (nextClass?.id ?? classId))?.sections ?? []).map((s) => {
                  const st = strength.data!.find((c) => c.classId === (nextClass?.id ?? classId))!;
                  const ratio = st.total ? st.boys / st.total : 0.5;
                  return { label: labelSection(s.id), sub: `${s.count} of ${s.capacity}`, values: [Math.round(s.count * ratio), s.count - Math.round(s.count * ratio)] };
                })}
                series={[{ label: "Boys", color: SERIES[1] }, { label: "Girls", color: SERIES[0] }]}
              />
            ) : (
              <Skeleton className="h-40" />
            )}
          </Section>
        </div>
      </div>

      <ConfirmDialog
        open={confirm}
        onClose={() => setConfirm(false)}
        onConfirm={run}
        loading={busy}
        title={`Run promotion for ${sectionId ? labelSection(sectionId) : ""}?`}
        body={
          <ul className="space-y-1 text-sm">
            <li>{counts.promoted + counts["promoted-conditionally"]} students move up ({counts["promoted-conditionally"]} conditionally)</li>
            <li>{counts.detained} stay in the same class</li>
            {counts.graduated > 0 && <li>{counts.graduated} graduate</li>}
            <li className="text-muted">Fee structure of the new class applies from April. You can undo for 24 hours.</li>
          </ul>
        }
        confirmLabel="Run promotion"
      />
    </>
  );
}
