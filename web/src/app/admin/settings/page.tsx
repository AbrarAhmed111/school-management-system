"use client";

import { useMemo, useState } from "react";
import { History, Lock, Settings2, ToggleRight } from "lucide-react";
import toast from "react-hot-toast";
import { validateRules } from "@/lib/domain/rules";
import { useAppDispatch, useAppSelector } from "@/store/store";
import { setFeatures, setRules } from "@/store/slices/configSlice";
import { dependents, FEATURES, LOCKED_RULES, missingDeps, PRESETS, type FeatureDef } from "@/lib/features";
import { useMe } from "@/lib/hooks";
import { PageHeader, Section, Timeline } from "@/components/ui/blocks";
import { Badge, Button, Field, Input, Segmented, Select, Switch } from "@/components/ui/primitives";
import { ConfirmDialog } from "@/components/ui/overlays";
import { cn, formatDate, formatTime } from "@/lib/utils";

const AREAS = [...new Set(FEATURES.map((f) => f.area))];

export default function SettingsPage() {
  const me = useMe();
  const dispatch = useAppDispatch();
  const config = useAppSelector((s) => s.config);
  const [tab, setTab] = useState<"features" | "rules" | "history">("features");
  const [pending, setPending] = useState<{ changes: Record<string, boolean>; title: string; body: string } | null>(null);
  const [rules, setDraftRules] = useState(config.rules);
  const [ruleConfirm, setRuleConfirm] = useState(false);
  const on = config.enabled;
  const count = FEATURES.filter((f) => on[f.key]).length;
  const preset = useMemo(() => (Object.keys(PRESETS) as (keyof typeof PRESETS)[]).find((p) => FEATURES.every((f) => PRESETS[p].includes(f.key) === !!on[f.key])), [on]);

  const toggle = (f: FeatureDef, v: boolean) => {
    if (v) {
      const missing = missingDeps(f.key, on);
      const changes = Object.fromEntries([[f.key, true], ...missing.map((m) => [m, true])]);
      setPending({ changes, title: `Turn on ${f.label}?`, body: missing.length ? `This also turns on: ${missing.map((m) => FEATURES.find((x) => x.key === m)?.label).join(", ")}.` : "Its menu items and screens appear for the roles that use it." });
    } else {
      const deps = dependents(f.key, on);
      const changes = Object.fromEntries([[f.key, false], ...deps.map((d) => [d.key, false])]);
      setPending({ changes, title: `Turn off ${f.label}?`, body: `${deps.length ? `These depend on it and will also turn off: ${deps.map((d) => d.label).join(", ")}. ` : ""}No data is deleted — switching back on restores everything.` });
    }
  };
  const applyPreset = (p: keyof typeof PRESETS) => setPending({ changes: Object.fromEntries(FEATURES.map((f) => [f.key, PRESETS[p].includes(f.key)])), title: `Apply the ${p} preset?`, body: `${PRESETS[p].length} of ${FEATURES.length} modules will be on. No data is deleted.` });
  const ruleDirty = JSON.stringify(rules) !== JSON.stringify(config.rules);
  const ruleErrs = validateRules(rules);
  const ruleInvalid = Object.keys(ruleErrs).length > 0;

  return (
    <>
      <PageHeader
        title="Configuration center"
        description="Every module is a switch. Every rule has a value. Every change is versioned with who, when and why."
        actions={<Segmented value={tab} onChange={setTab} options={[{ value: "features", label: "Modules" }, { value: "rules", label: "Rules" }, { value: "history", label: `History · v${config.versions[0]?.version ?? 1}` }]} />}
      />

      {tab === "features" && (
        <>
          <div className="mb-6 flex flex-wrap items-center gap-3 rounded-2xl bg-ink-900 p-5 text-white">
            <ToggleRight className="size-6 text-marigold" />
            <div className="mr-auto">
              <p className="font-display text-lg">
                {count} of {FEATURES.length} modules on
              </p>
              <p className="text-xs text-white/60">Preset: {preset ? preset[0].toUpperCase() + preset.slice(1) : "Custom"}</p>
            </div>
            {(Object.keys(PRESETS) as (keyof typeof PRESETS)[]).map((p) => (
              <button key={p} onClick={() => applyPreset(p)} className={cn("rounded-xl border px-4 py-2 text-sm font-semibold capitalize transition", preset === p ? "border-marigold bg-marigold text-ink-900" : "border-white/20 hover:bg-white/10")}>
                {p}
              </button>
            ))}
          </div>
          <div className="space-y-6">
            {AREAS.map((area) => (
              <Section key={area} title={area}>
                <div className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
                  {FEATURES.filter((f) => f.area === area).map((f) => (
                    <div key={f.key} className={cn("rounded-xl border p-4 transition", on[f.key] ? "border-brand/30 bg-brand-soft/30" : "border-line")}>
                      <div className="flex items-start gap-3">
                        <div className="min-w-0 flex-1">
                          <p className="flex items-center gap-2 font-semibold">
                            {f.label} <span className="font-mono text-[10.5px] text-muted">{f.module}</span>
                          </p>
                          <p className="mt-0.5 text-xs text-muted">{f.description}</p>
                        </div>
                        <Switch checked={!!on[f.key]} onChange={(v) => toggle(f, v)} label={f.label} />
                      </div>
                      {(f.dependsOn?.length || f.subFeatures?.length) && (
                        <div className="mt-3 flex flex-wrap gap-1">
                          {f.dependsOn?.map((d) => (
                            <Badge key={d} tone={on[d] ? undefined : "warning"}>
                              needs {FEATURES.find((x) => x.key === d)?.label}
                            </Badge>
                          ))}
                          {f.subFeatures?.slice(0, 4).map((s) => (
                            <span key={s} className="rounded-md bg-surface-2 px-1.5 py-0.5 text-[10.5px] text-muted">
                              {s}
                            </span>
                          ))}
                          {(f.subFeatures?.length ?? 0) > 4 && <span className="text-[10.5px] text-muted">+{f.subFeatures!.length - 4}</span>}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </Section>
            ))}
            <Section title={<span className="flex items-center gap-2"><Lock className="size-4" /> Locked platform rules</span>} description="These protect the school and its families and can't be switched off">
              <ul className="grid gap-2 md:grid-cols-2">
                {LOCKED_RULES.map((r) => (
                  <li key={r.label} className="flex items-start gap-3 rounded-xl bg-surface-2 p-3 text-[13px]">
                    <Lock className="mt-0.5 size-4 shrink-0 text-muted" />
                    <span>
                      <b>{r.label}</b>
                      <span className="block text-xs text-muted">{r.reason}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </Section>
          </div>
        </>
      )}

      {tab === "rules" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Section title="Fees">
            <div className="grid grid-cols-2 gap-4">
              <Field label="Due day" error={ruleErrs.dueDay}>
                <Input type="number" min={1} max={28} value={rules.dueDay} onChange={(e) => setDraftRules({ ...rules, dueDay: Number(e.target.value) })} />
              </Field>
              <Field label="Late fine (flat)" error={ruleErrs.lateFineFlat}>
                <Input type="number" value={rules.lateFineFlat} onChange={(e) => setDraftRules({ ...rules, lateFineFlat: Number(e.target.value) })} />
              </Field>
              <Field label="Per day after" error={ruleErrs.lateFinePerDay}>
                <Input type="number" value={rules.lateFinePerDay} onChange={(e) => setDraftRules({ ...rules, lateFinePerDay: Number(e.target.value) })} />
              </Field>
              <Field label="Fine cap" error={ruleErrs.lateFineCap}>
                <Input type="number" value={rules.lateFineCap} onChange={(e) => setDraftRules({ ...rules, lateFineCap: Number(e.target.value) })} />
              </Field>
              <Field label="Sibling — 2nd child %" error={ruleErrs.siblingSecond}>
                <Input type="number" value={rules.siblingSecond} onChange={(e) => setDraftRules({ ...rules, siblingSecond: Number(e.target.value) })} />
              </Field>
              <Field label="Sibling — 3rd+ child %" error={ruleErrs.siblingThird}>
                <Input type="number" value={rules.siblingThird} onChange={(e) => setDraftRules({ ...rules, siblingThird: Number(e.target.value) })} />
              </Field>
              <Field label="Reminders per week (max)" error={ruleErrs.reminderCapPerWeek}>
                <Input type="number" min={1} max={5} value={rules.reminderCapPerWeek} onChange={(e) => setDraftRules({ ...rules, reminderCapPerWeek: Number(e.target.value) })} />
              </Field>
            </div>
          </Section>
          <Section title="Attendance">
            <div className="grid grid-cols-2 gap-4">
              <Field label="Mode" className="col-span-2">
                <Segmented size="sm" value={rules.attendanceMode} onChange={(v) => setDraftRules({ ...rules, attendanceMode: v })} options={[{ value: "daily", label: "Daily" }, { value: "twice", label: "Twice" }, { value: "period", label: "Period-wise" }, { value: "hybrid", label: "Hybrid" }]} />
              </Field>
              <Field label="Teacher edit cut-off">
                <Input type="time" value={rules.editCutoff} onChange={(e) => setDraftRules({ ...rules, editCutoff: e.target.value })} />
              </Field>
              <Field label="Chronic below %" error={ruleErrs.chronicPercent}>
                <Input type="number" value={rules.chronicPercent} onChange={(e) => setDraftRules({ ...rules, chronicPercent: Number(e.target.value) })} />
              </Field>
            </div>
          </Section>
          <Section title="Messaging">
            <div className="grid grid-cols-2 gap-4">
              <Field label="Quiet hours end (send from)" error={ruleErrs.quietStart}>
                <Input type="time" value={rules.quietStart} onChange={(e) => setDraftRules({ ...rules, quietStart: e.target.value })} />
              </Field>
              <Field label="Quiet hours start (stop at)">
                <Input type="time" value={rules.quietEnd} onChange={(e) => setDraftRules({ ...rules, quietEnd: e.target.value })} />
              </Field>
              <Field label="Diary digest at">
                <Input type="time" value={rules.digestTime} onChange={(e) => setDraftRules({ ...rules, digestTime: e.target.value })} />
              </Field>
            </div>
          </Section>
          <Section title="Academics & session">
            <div className="grid grid-cols-2 gap-4">
              <Field label="Pass percentage" error={ruleErrs.passPercent}>
                <Input type="number" value={rules.passPercent} onChange={(e) => setDraftRules({ ...rules, passPercent: Number(e.target.value) })} />
              </Field>
              <Field label="Session starts in">
                <Select value={rules.sessionStartMonth} onChange={(e) => setDraftRules({ ...rules, sessionStartMonth: Number(e.target.value) })}>
                  <option value={4}>April</option>
                  <option value={8}>August</option>
                  <option value={9}>September</option>
                </Select>
              </Field>
            </div>
          </Section>
          <div className="flex gap-2 lg:col-span-2">
            <Button disabled={!ruleDirty || ruleInvalid} onClick={() => setRuleConfirm(true)}>
              <Settings2 className="size-4" /> Save as v{(config.versions[0]?.version ?? 0) + 1}
            </Button>
            <Button variant="ghost" disabled={!ruleDirty} onClick={() => setDraftRules(config.rules)}>
              Discard
            </Button>
          </div>
        </div>
      )}

      {tab === "history" && (
        <Section title={<span className="flex items-center gap-2"><History className="size-4" /> Version history</span>} description="Roll back by re-applying an earlier value; the rollback itself becomes a new version">
          <Timeline
            items={config.versions.map((v) => ({
              title: (
                <span>
                  v{v.version} · {v.reason}
                </span>
              ),
              meta: `${v.by} · ${formatDate(v.at)} ${formatTime(v.at)}`,
              body: (
                <ul className="mt-1 list-inside list-disc text-xs text-muted">
                  {v.changes.map((c) => (
                    <li key={c}>{c}</li>
                  ))}
                </ul>
              ),
            }))}
          />
        </Section>
      )}

      <ConfirmDialog
        open={!!pending}
        onClose={() => setPending(null)}
        requireReason
        title={pending?.title ?? ""}
        body={pending?.body}
        confirmLabel="Apply"
        onConfirm={(reason) => {
          dispatch(setFeatures({ changes: pending!.changes, by: me.name, reason }));
          toast.success("Saved · menus updated for every role");
          setPending(null);
        }}
      />
      <ConfirmDialog
        open={ruleConfirm}
        onClose={() => setRuleConfirm(false)}
        requireReason
        title="Save rule changes?"
        body="New values apply from now on. Challans and results already issued are never recalculated."
        confirmLabel="Save"
        onConfirm={(reason) => {
          dispatch(setRules({ rules, by: me.name, reason }));
          toast.success("Rules saved");
          setRuleConfirm(false);
        }}
      />
    </>
  );
}
