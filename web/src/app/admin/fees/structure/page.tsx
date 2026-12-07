"use client";

import { useState } from "react";
import { ArrowRight, Percent, Plus, ShieldCheck, TrendingUp } from "lucide-react";
import toast from "react-hot-toast";
import { validateConcession, validateRules } from "@/lib/domain/rules";
import { api } from "@/lib/data";
import { CLASSES, FEE_HEADS, FEE_STRUCTURE } from "@/lib/data/seed";
import { useMe } from "@/lib/hooks";
import { PageHeader, Section, StatCard } from "@/components/ui/blocks";
import { Badge, Button, Field, Input, Segmented, Select, Switch } from "@/components/ui/primitives";
import { ConfirmDialog, Dialog, Tab, TabList, Tabs } from "@/components/ui/overlays";
import { ColumnChart, SERIES } from "@/components/ui/charts";
import { DEFAULT_CONCESSIONS, DEFAULT_FEE_SETTINGS, MONTH_LONG, type ConcessionRule } from "@/lib/domain/fees";
import { cn, formatNumber, formatPKR } from "@/lib/utils";

type Preview = Awaited<ReturnType<typeof api.fees.previewRevision>>;
const FREQ: Record<string, string> = { monthly: "Monthly", annual: "Annual", one_time: "One-time", on_demand: "On demand" };

export default function FeeStructurePage() {
  const me = useMe();
  const [tab, setTab] = useState("structure");
  const [mode, setMode] = useState<"percent" | "fixed">("percent");
  const [value, setValue] = useState("8");
  const [classIds, setClassIds] = useState<string[]>(CLASSES.map((c) => c.id));
  const [preview, setPreview] = useState<Preview | null>(null);
  const [applyOpen, setApplyOpen] = useState(false);
  const [rules, setRules] = useState<ConcessionRule[]>(DEFAULT_CONCESSIONS);
  const [ruleOpen, setRuleOpen] = useState(false);
  const [draft, setDraft] = useState<ConcessionRule>({ id: "", type: "need_based", label: "", mode: "percent", value: 20, heads: ["TUITION"] });
  const [settings, setSettings] = useState(DEFAULT_FEE_SETTINGS);
  const canEdit = ["principal", "super_admin", "accountant"].includes(me.activeRole);

  const runPreview = async () => {
    const n = Number(value);
    if (!n) return toast.error("Enter a revision amount");
    setPreview(await api.fees.previewRevision({ classIds, mode, value: n }));
  };
  const impact = preview?.reduce((a, r) => a + r.monthlyImpact, 0) ?? 0;
  const avgTuition = Math.round(FEE_STRUCTURE.reduce((a, f) => a + f.tuition, 0) / FEE_STRUCTURE.length);

  return (
    <>
      <PageHeader title="Fee structure" description="Heads, class-wise amounts, concessions and the rules every challan is computed from. Changes are versioned; issued challans are never rewritten." />
      <div className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard label="Fee heads" value={FEE_HEADS.length} hint={`${FEE_HEADS.filter((h) => h.frequency === "monthly").length} monthly`} />
        <StatCard label="Average tuition" value={formatPKR(avgTuition)} hint={`${formatPKR(FEE_STRUCTURE[0].tuition)} – ${formatPKR(FEE_STRUCTURE.at(-1)!.tuition)}`} />
        <StatCard label="Concession rules" value={rules.length} icon={<Percent />} hint="Best single rule per head wins" />
        <StatCard tone="ink" label="Due day" value={`${settings.dueDay}th`} hint={`Fine ${formatPKR(settings.lateFineFlat)} + ${formatPKR(settings.lateFinePerDay)}/day`} />
      </div>

      <Tabs value={tab} onChange={setTab}>
        <TabList className="mb-5">
          <Tab value="structure">Class-wise fees</Tab>
          <Tab value="revision">Annual revision</Tab>
          <Tab value="concessions" count={rules.length}>
            Concessions
          </Tab>
          <Tab value="heads" count={FEE_HEADS.length}>
            Fee heads
          </Tab>
          <Tab value="rules">Billing rules</Tab>
        </TabList>
      </Tabs>

      {tab === "structure" && (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[760px] text-[13px]">
            <thead>
              <tr className="border-b border-line text-left text-[11.5px] uppercase tracking-wide text-muted">
                <th className="px-4 py-3 font-semibold">Class</th>
                {["Tuition / mo", "Computer / mo", "Lab / mo", "Exam", "Annual fund", "Admission", "Security"].map((h) => (
                  <th key={h} className="px-4 py-3 text-right font-semibold">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {FEE_STRUCTURE.map((f) => {
                const c = CLASSES.find((x) => x.id === f.classId)!;
                return (
                  <tr key={f.classId} className="border-b border-line/60 last:border-0 hover:bg-surface-2/60">
                    <td className="px-4 py-2.5 font-semibold">{c.name}</td>
                    {[f.tuition, f.computerFee, f.labFee, f.examFee, f.annualFund, f.admissionFee, f.security].map((v, i) => (
                      <td key={i} className={cn("px-4 py-2.5 text-right tabular", i === 0 ? "font-semibold" : v ? "" : "text-muted/60")}>
                        {v ? formatNumber(v) : "—"}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {tab === "revision" && (
        <div className="grid gap-6 xl:grid-cols-[380px_1fr]">
          <Section title="Plan a revision" description="Takes effect from the next session's first challan">
            <div className="space-y-4">
              <Segmented value={mode} onChange={setMode} options={[{ value: "percent", label: "Percent" }, { value: "fixed", label: "Fixed PKR" }]} className="w-full" />
              <Field label={mode === "percent" ? "Increase by (%)" : "Increase by (PKR)"}>
                <Input value={value} onChange={(e) => setValue(e.target.value.replace(/[^\d.]/g, ""))} inputMode="decimal" />
              </Field>
              <div>
                <div className="mb-2 flex justify-between text-[13px] font-medium">
                  Classes
                  <button className="text-xs font-semibold text-brand" onClick={() => setClassIds(classIds.length === CLASSES.length ? [] : CLASSES.map((c) => c.id))}>
                    {classIds.length === CLASSES.length ? "Clear" : "All"}
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {CLASSES.map((c) => (
                    <button key={c.id} onClick={() => setClassIds((x) => (x.includes(c.id) ? x.filter((y) => y !== c.id) : [...x, c.id]))} className={cn("rounded-lg border px-2.5 py-1 text-xs font-semibold transition", classIds.includes(c.id) ? "border-brand bg-brand-soft text-brand" : "border-line text-muted")}>
                      {c.short}
                    </button>
                  ))}
                </div>
              </div>
              <Button className="w-full" variant="secondary" disabled={!classIds.length} onClick={runPreview}>
                <TrendingUp className="size-4" /> Preview impact
              </Button>
            </div>
          </Section>
          <Section
            title="Impact preview"
            description={preview ? `${formatPKR(impact)} more per month · ${formatPKR(impact * 12, { compact: true })} a year before concessions` : "Run a preview to see every class"}
            action={
              preview &&
              canEdit && (
                <Button size="sm" onClick={() => setApplyOpen(true)}>
                  Schedule revision
                </Button>
              )
            }
          >
            {preview ? (
              <>
                <ColumnChart height={200} data={preview.map((r) => ({ label: CLASSES.find((c) => c.id === r.classId)!.short, sub: CLASSES.find((c) => c.id === r.classId)!.name, values: [r.current, r.next - r.current] }))} series={[{ label: "Current tuition", color: SERIES[1] }, { label: "Increase", color: SERIES[0] }]} stacked format={(n) => formatPKR(n, { compact: true })} />
                <div className="mt-4 max-h-64 overflow-y-auto rounded-xl border border-line">
                  {preview.map((r) => (
                    <div key={r.classId} className="flex items-center gap-3 border-b border-line/60 px-4 py-2 text-[13px] last:border-0">
                      <span className="w-24 font-semibold">{CLASSES.find((c) => c.id === r.classId)!.name}</span>
                      <span className="tabular text-muted">{formatNumber(r.current)}</span>
                      <ArrowRight className="size-3.5 text-muted" />
                      <span className="font-semibold tabular">{formatNumber(r.next)}</span>
                      <span className="ml-auto text-xs text-muted">{r.students} students</span>
                      <span className="w-28 text-right font-semibold tabular text-success">+{formatPKR(r.monthlyImpact, { compact: true })}</span>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="grid h-60 place-items-center rounded-xl border border-dashed border-line text-sm text-muted">No preview yet</div>
            )}
          </Section>
        </div>
      )}

      {tab === "concessions" && (
        <Section
          title="Concession rules"
          description="Only one rule applies per head — the most generous. Sibling order follows date of birth among active siblings."
          action={
            canEdit && (
              <Button size="sm" onClick={() => (setDraft({ id: "", type: "need_based", label: "", mode: "percent", value: 20, heads: ["TUITION"] }), setRuleOpen(true))}>
                <Plus className="size-4" /> New rule
              </Button>
            )
          }
        >
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {rules.map((r) => (
              <button key={r.id} onClick={() => canEdit && (setDraft(r), setRuleOpen(true))} className="group rounded-xl border border-line p-4 text-left transition hover:border-brand/40 hover:shadow-card">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="font-semibold">{r.label}</p>
                    <p className="text-xs capitalize text-muted">{r.type.replace("_", " ")}</p>
                  </div>
                  <span className="font-display text-2xl text-brand">{r.mode === "percent" ? `${r.value}%` : formatPKR(r.value, { compact: true })}</span>
                </div>
                <div className="mt-3 flex flex-wrap gap-1">
                  {r.heads.map((h) => (
                    <Badge key={h}>{FEE_HEADS.find((x) => x.code === h)?.name ?? h}</Badge>
                  ))}
                </div>
              </button>
            ))}
          </div>
        </Section>
      )}

      {tab === "heads" && (
        <div className="card divide-y divide-line">
          {FEE_HEADS.map((h) => (
            <div key={h.code} className="flex flex-wrap items-center gap-3 px-4 py-3 text-[13.5px]">
              <span className="w-24 font-mono text-xs font-semibold text-muted">{h.code}</span>
              <span className="min-w-40 flex-1 font-semibold">{h.name}</span>
              <Badge tone={h.frequency === "monthly" ? "info" : undefined}>{FREQ[h.frequency]}</Badge>
              {h.refundable && <Badge tone="success">Refundable</Badge>}
              <span className="w-28 text-right font-mono text-xs text-muted">GL {h.account}</span>
            </div>
          ))}
        </div>
      )}

      {tab === "rules" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Section title="Due date & late fine">
            <div className="grid grid-cols-2 gap-4">
              <Field label="Due day of month">
                <Input type="number" min={1} max={28} value={settings.dueDay} onChange={(e) => setSettings({ ...settings, dueDay: Number(e.target.value) })} />
              </Field>
              <Field label="Flat fine (PKR)">
                <Input type="number" value={settings.lateFineFlat} onChange={(e) => setSettings({ ...settings, lateFineFlat: Number(e.target.value) })} />
              </Field>
              <Field label="Per day after (PKR)">
                <Input type="number" value={settings.lateFinePerDay} onChange={(e) => setSettings({ ...settings, lateFinePerDay: Number(e.target.value) })} />
              </Field>
              <Field label="Fine cap (PKR)">
                <Input type="number" value={settings.lateFineCap} onChange={(e) => setSettings({ ...settings, lateFineCap: Number(e.target.value) })} />
              </Field>
            </div>
            <p className="mt-3 text-xs text-muted">If the due day falls on a holiday it moves to the next working day.</p>
          </Section>
          <Section title="Vacation discounts on tuition">
            <div className="space-y-2">
              {[5, 6, 7, 8].map((m) => (
                <div key={m} className="flex items-center gap-3 text-[13.5px]">
                  <span className="w-24">{MONTH_LONG[m]}</span>
                  <input type="range" min={0} max={100} step={5} value={settings.vacationDiscounts[m] ?? 0} onChange={(e) => setSettings({ ...settings, vacationDiscounts: { ...settings.vacationDiscounts, [m]: Number(e.target.value) } })} className="flex-1 accent-[hsl(var(--brand))]" />
                  <span className="w-12 text-right font-semibold tabular">{settings.vacationDiscounts[m] ?? 0}%</span>
                </div>
              ))}
            </div>
          </Section>
          <Section title="Mid-month joining & leaving">
            <div className="grid grid-cols-2 gap-4">
              <Field label="Admitted after day" hint={`pays ${settings.midMonthAdmissionRate}% of first month`}>
                <Input type="number" value={settings.midMonthAdmissionCutoff} onChange={(e) => setSettings({ ...settings, midMonthAdmissionCutoff: Number(e.target.value) })} />
              </Field>
              <Field label="Withdrawn on/before day" hint="last month not billed">
                <Input type="number" value={settings.midMonthWithdrawalCutoff} onChange={(e) => setSettings({ ...settings, midMonthWithdrawalCutoff: Number(e.target.value) })} />
              </Field>
            </div>
          </Section>
          <Section title="Rounding & combined months">
            <div className="space-y-3 text-[13.5px]">
              <div className="flex items-center justify-between">
                Round discounted lines to
                <Segmented size="sm" value={String(settings.rounding) as "1" | "5" | "10"} onChange={(v) => setSettings({ ...settings, rounding: Number(v) as 1 | 5 | 10 })} options={[{ value: "1", label: "1" }, { value: "5", label: "5" }, { value: "10", label: "10" }]} />
              </div>
              <label className="flex items-center justify-between">
                Bill June + July on one challan <Switch checked onChange={() => toast("Locked by the school's policy (D7)")} />
              </label>
              <p className="flex items-center gap-2 text-xs text-muted">
                <ShieldCheck className="size-3.5" /> Rule changes apply to challans generated after saving.
              </p>
            </div>
          </Section>
          <div className="lg:col-span-2">
            <Button
              disabled={!canEdit}
              onClick={() => {
                const errs = Object.values(validateRules(settings));
                if (errs.length) return toast.error(errs[0]);
                toast.success("Billing rules saved as version 4 · audit logged");
              }}
            >
              Save billing rules
            </Button>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={applyOpen}
        onClose={() => setApplyOpen(false)}
        requireReason
        reasonLabel="Board approval reference"
        title="Schedule this revision?"
        body={`New tuition applies from April 2027 for ${preview?.length ?? 0} classes. Parents are told 30 days before. Current-session challans are unchanged.`}
        confirmLabel="Schedule"
        onConfirm={() => {
          toast.success("Revision scheduled for April 2027");
          setApplyOpen(false);
          setPreview(null);
        }}
      />

      <Dialog
        open={ruleOpen}
        onClose={() => setRuleOpen(false)}
        title={draft.id ? "Edit concession" : "New concession"}
        footer={
          <>
            {draft.id && (
              <Button variant="ghost" className="mr-auto text-danger" onClick={() => (setRules((r) => r.filter((x) => x.id !== draft.id)), setRuleOpen(false), toast.success("Rule retired · existing grants stay until session end"))}>
                Retire
              </Button>
            )}
            <Button variant="ghost" onClick={() => setRuleOpen(false)}>
              Cancel
            </Button>
            <Button
              disabled={!draft.label.trim() || !!validateConcession(draft.mode, draft.value)}
              onClick={() => {
                setRules((r) => (draft.id ? r.map((x) => (x.id === draft.id ? draft : x)) : [...r, { ...draft, id: `r${Date.now()}` }]));
                setRuleOpen(false);
                toast.success("Concession saved");
              }}
            >
              Save
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field label="Name">
            <Input value={draft.label} onChange={(e) => setDraft({ ...draft, label: e.target.value })} placeholder="e.g. Need-based (committee)" />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Type">
              <Select value={draft.type} onChange={(e) => setDraft({ ...draft, type: e.target.value as ConcessionRule["type"] })}>
                {["sibling", "staff_child", "orphan", "kinship", "merit", "need_based", "custom"].map((t) => (
                  <option key={t} value={t}>
                    {t.replace("_", " ")}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label={draft.mode === "percent" ? "Percent" : "Amount (PKR)"} error={validateConcession(draft.mode, draft.value) ?? undefined}>
              <div className="flex gap-2">
                <Input type="number" min={0} max={draft.mode === "percent" ? 100 : undefined} value={draft.value} onChange={(e) => setDraft({ ...draft, value: Number(e.target.value) })} aria-invalid={!!validateConcession(draft.mode, draft.value)} />
                <Segmented size="sm" value={draft.mode} onChange={(m) => setDraft({ ...draft, mode: m })} options={[{ value: "percent", label: "%" }, { value: "fixed", label: "Rs" }]} />
              </div>
            </Field>
          </div>
          <div>
            <p className="mb-2 text-[13px] font-medium">Applies to</p>
            <div className="flex flex-wrap gap-1.5">
              {FEE_HEADS.filter((h) => h.frequency !== "on_demand").map((h) => (
                <button key={h.code} onClick={() => setDraft({ ...draft, heads: draft.heads.includes(h.code) ? draft.heads.filter((x) => x !== h.code) : [...draft.heads, h.code] })} className={cn("rounded-lg border px-2.5 py-1 text-xs font-semibold", draft.heads.includes(h.code) ? "border-brand bg-brand-soft text-brand" : "border-line text-muted")}>
                  {h.name}
                </button>
              ))}
            </div>
          </div>
        </div>
      </Dialog>
    </>
  );
}
