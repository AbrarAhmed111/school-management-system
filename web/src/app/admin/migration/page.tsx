"use client";

import { useRef, useState } from "react";
import { Archive, ArrowRight, CheckCircle2, CircleAlert, Database, FileUp, FlaskConical, Info, Loader2, RotateCcw, ScanSearch, Table2, Trash2, Upload, XCircle } from "lucide-react";
import toast from "react-hot-toast";
import { api } from "@/lib/data";
import { TARGET_FIELDS } from "@/lib/data/admin-api";
import type { MigrationIssue, MigrationTarget } from "@/lib/data/types";
import { useData, useInvalidate } from "@/lib/hooks";
import { RequireRole, useActor } from "@/components/app/require-role";
import { PageHeader, Section } from "@/components/ui/blocks";
import { Badge, Button, Checkbox, Input, Select, Skeleton } from "@/components/ui/primitives";
import { ConfirmDialog } from "@/components/ui/overlays";
import { cn, errorMessage, formatDate, formatPKR, formatTime } from "@/lib/utils";

type Step = 1 | 2 | 3 | 4 | 5;
const STEPS: { n: Step; label: string; icon: typeof Upload }[] = [
  { n: 1, label: "Upload", icon: Upload },
  { n: 2, label: "Map columns", icon: Table2 },
  { n: 3, label: "Clean data", icon: ScanSearch },
  { n: 4, label: "Trial run", icon: FlaskConical },
  { n: 5, label: "Reconcile & go live", icon: CheckCircle2 },
];
const fmtSize = (b: number) => (b > 1024 * 1024 ? `${(b / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);

export default function Page() {
  return (
    <RequireRole roles={["registrar", "accountant"]}>
      <MigrationPage />
    </RequireRole>
  );
}

function MigrationPage() {
  const actor = useActor();
  const invalidate = useInvalidate();
  const st = useData(["migration"], api.migration.state);
  const [step, setStep] = useState<Step>(1);
  const [resetOpen, setResetOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const d = st.data;

  const done: Record<Step, boolean> = {
    1: !!d?.files.length,
    2: !!d?.files.length && !d.mappingProblems.length,
    3: !!d && d.unresolved === 0,
    4: !!d?.trial,
    5: !!d?.signedOff,
  };

  const reset = async () => {
    setBusy(true);
    try {
      await api.migration.reset(actor);
      toast.success("Migration reset — staging is empty again");
      invalidate("migration", "audit");
      setResetOpen(false);
      setStep(1);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Legacy data migration"
        description="Bring the MS Access records across: upload, map, clean, trial into staging, then reconcile before go-live. Repeatable — nothing touches live data until sign-off."
        actions={
          d && (d.files.length > 0 || d.trial) && !d.signedOff ? (
            <Button variant="secondary" size="sm" onClick={() => setResetOpen(true)}>
              <RotateCcw className="size-4" /> Start over
            </Button>
          ) : undefined
        }
      />

      {d?.signedOff && (
        <div className="mb-5 flex flex-wrap items-center gap-3 rounded-2xl border border-success/30 bg-success/10 px-4 py-3 text-[13px] text-success">
          <Archive className="size-4 shrink-0" />
          <p className="min-w-0 flex-1">
            Signed off for go-live by {d.signedOff.by} on {formatDate(d.signedOff.at)}. Legacy files are archived read-only for reference; legacy roll numbers are now permanent.
          </p>
        </div>
      )}

      <ol className="no-scroll mb-6 flex gap-2 overflow-x-auto pb-1">
        {STEPS.map((s) => {
          const I = s.icon;
          const active = step === s.n;
          return (
            <li key={s.n} className="shrink-0">
              <button onClick={() => setStep(s.n)} className={cn("flex items-center gap-2 rounded-xl border px-3 py-2 text-[13px] font-semibold transition", active ? "border-brand bg-brand-soft text-brand" : "border-line bg-surface text-muted hover:text-foreground")} aria-current={active ? "step" : undefined}>
                <span className={cn("grid size-6 place-items-center rounded-full text-[11px]", done[s.n] ? "bg-success text-white" : active ? "bg-brand text-white" : "bg-surface-2")}>{done[s.n] ? <CheckCircle2 className="size-3.5" /> : s.n}</span>
                <I className="hidden size-4 sm:block" />
                {s.label}
              </button>
            </li>
          );
        })}
      </ol>

      {st.isLoading || !d ? (
        <Skeleton className="h-96 rounded-2xl" />
      ) : step === 1 ? (
        <UploadStep files={d.files} locked={!!d.signedOff} onNext={() => setStep(2)} />
      ) : step === 2 ? (
        <MapStep state={d} onNext={() => setStep(3)} />
      ) : step === 3 ? (
        <CleanStep issues={d.issues} decisions={d.decisions} locked={!!d.signedOff} unresolved={d.unresolved} onNext={() => setStep(4)} />
      ) : step === 4 ? (
        <TrialStep trial={d.trial} problems={[...d.mappingProblems, ...(d.unresolved ? [`${d.unresolved} blocking issue${d.unresolved > 1 ? "s" : ""} in the cleaning report.`] : [])]} locked={!!d.signedOff} onNext={() => setStep(5)} />
      ) : (
        <ReconcileStep trial={!!d.trial} parallelMonth={d.parallelMonth} parallelChecked={d.parallelChecked} signedOff={!!d.signedOff} />
      )}

      <ConfirmDialog open={resetOpen} onClose={() => setResetOpen(false)} loading={busy} tone="danger" title="Start the migration over?" body="Uploaded files, column mappings, cleaning decisions and the trial import are cleared. Live data is not touched." confirmLabel="Start over" onConfirm={reset} />
    </>
  );
}

function UploadStep({ files, locked, onNext }: { files: { name: string; size: number; uploadedAt: string; tables: { name: string; rows: number; columns: string[] }[] }[]; locked: boolean; onNext: () => void }) {
  const actor = useActor();
  const invalidate = useInvalidate();
  const input = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState<string | null>(null);
  const [drag, setDrag] = useState(false);

  const handle = async (list: FileList | null) => {
    if (!list?.length) return;
    for (const f of Array.from(list)) {
      setUploading(f.name);
      try {
        const text = f.name.toLowerCase().endsWith(".csv") && f.size <= 200 * 1024 * 1024 ? await f.text() : null;
        const tables = await api.migration.upload({ name: f.name, size: f.size, text }, actor);
        toast.success(`${f.name}: ${tables.length} table${tables.length > 1 ? "s" : ""} found`);
      } catch (e) {
        toast.error(errorMessage(e));
      }
    }
    setUploading(null);
    invalidate("migration", "audit");
    if (input.current) input.current.value = "";
  };

  const remove = async (name: string) => {
    try {
      await api.migration.removeFile(name);
      invalidate("migration");
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
      <Section title="Legacy files" description="The Access database (.mdb / .accdb) or one CSV export per table.">
        {!locked && (
          <label
            onDragOver={(e) => (e.preventDefault(), setDrag(true))}
            onDragLeave={() => setDrag(false)}
            onDrop={(e) => (e.preventDefault(), setDrag(false), void handle(e.dataTransfer.files))}
            className={cn("mb-5 flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 border-dashed px-6 py-10 text-center transition", drag ? "border-brand bg-brand-soft/40" : "border-line hover:bg-surface-2/60")}
          >
            {uploading ? <Loader2 className="size-7 animate-spin text-brand" /> : <FileUp className="size-7 text-muted" />}
            <p className="text-[14px] font-semibold">{uploading ? `Reading ${uploading}…` : "Drop files here or click to choose"}</p>
            <p className="text-xs text-muted">.mdb, .accdb or .csv · up to 200 MB each</p>
            <input ref={input} type="file" multiple accept=".mdb,.accdb,.csv" className="sr-only" disabled={!!uploading} onChange={(e) => void handle(e.target.files)} />
          </label>
        )}
        {files.length === 0 ? (
          <p className="text-center text-sm text-muted">No files yet.</p>
        ) : (
          <ul className="space-y-3">
            {files.map((f) => (
              <li key={f.name} className="rounded-xl border border-line">
                <div className="flex flex-wrap items-center gap-3 border-b border-line px-4 py-3">
                  <Database className="size-4 text-muted" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{f.name}</p>
                    <p className="text-xs text-muted">{fmtSize(f.size)} · uploaded {formatDate(f.uploadedAt)} {formatTime(f.uploadedAt)}</p>
                  </div>
                  {!locked && (
                    <Button size="icon-sm" variant="ghost" onClick={() => remove(f.name)} aria-label={`Remove ${f.name}`}>
                      <Trash2 />
                    </Button>
                  )}
                </div>
                <ul className="grid grid-cols-[repeat(auto-fill,minmax(210px,1fr))] gap-x-6 px-4 py-2 text-[13px]">
                  {f.tables.map((t) => (
                    <li key={t.name} className="flex justify-between gap-2 py-1">
                      <span className="truncate font-mono text-xs">{t.name}</span>
                      <span className="tabular text-xs text-muted">{t.rows.toLocaleString()} rows</span>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        )}
        {files.length > 0 && (
          <div className="mt-5 flex justify-end">
            <Button onClick={onNext}>
              Map columns <ArrowRight className="size-4" />
            </Button>
          </div>
        )}
      </Section>
      <div className="card space-y-3 p-5 text-[13px] text-muted">
        <p className="flex items-center gap-2 font-semibold text-foreground">
          <Info className="size-4" /> What gets imported
        </p>
        <p>Students (active and withdrawn), guardians, classes and sections, fee structures, concessions, challan and receipt history, arrears and results where available.</p>
        <p>Legacy roll numbers are kept as permanent roll numbers. Missing months become one opening balance per student — never invented challans.</p>
        <p>After sign-off the original files are archived read-only.</p>
      </div>
    </div>
  );
}

function MapStep({ state, onNext }: { state: { files: { tables: { name: string; rows: number; columns: string[] }[] }[]; mapping: Record<string, { target: MigrationTarget | null; columns: Record<string, string | null> }>; mappingProblems: string[]; signedOff: unknown }; onNext: () => void }) {
  const invalidate = useInvalidate();
  const tables = state.files.flatMap((f) => f.tables);
  const locked = !!state.signedOff;
  const save = async (table: string, target: MigrationTarget | null, columns?: Record<string, string | null>) => {
    try {
      await api.migration.setMapping(table, target, columns);
      invalidate("migration");
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  if (!tables.length) return <EmptyStep text="Upload the legacy files first." />;
  return (
    <div className="space-y-5">
      <Problems items={state.mappingProblems} ok="Every table is mapped. Mappings are saved and reused on the next run." />
      {tables.map((t) => {
        const m = state.mapping[t.name] ?? { target: null, columns: {} };
        const fields = m.target ? TARGET_FIELDS[m.target] : null;
        return (
          <Section
            key={t.name}
            title={<span className="font-mono">{t.name}</span>}
            description={`${t.rows.toLocaleString()} rows · ${t.columns.length} columns`}
            action={
              <Select value={m.target ?? ""} disabled={locked} onChange={(e) => save(t.name, (e.target.value || null) as MigrationTarget | null)} className="w-56" aria-label={`Import ${t.name} as`}>
                <option value="">Don&apos;t import</option>
                {(Object.keys(TARGET_FIELDS) as MigrationTarget[]).map((k) => (
                  <option key={k} value={k}>{TARGET_FIELDS[k].label}</option>
                ))}
              </Select>
            }
          >
            {fields ? (
              <div className="grid gap-x-6 gap-y-2 sm:grid-cols-2 xl:grid-cols-3">
                {t.columns.map((c) => {
                  const v = m.columns[c] ?? "";
                  const dup = !!v && Object.entries(m.columns).some(([k, x]) => k !== c && x === v);
                  return (
                    <div key={c} className="flex items-center gap-2">
                      <span className="w-28 shrink-0 truncate font-mono text-xs" title={c}>{c}</span>
                      <ArrowRight className="size-3.5 shrink-0 text-muted" />
                      <Select value={v} disabled={locked} onChange={(e) => save(t.name, m.target, { ...m.columns, [c]: e.target.value || null })} className={cn("h-9 min-w-0 flex-1 text-[13px]", dup && "border-danger")} aria-label={`${c} maps to`}>
                        <option value="">Skip column</option>
                        {fields.fields.map((f) => (
                          <option key={f} value={f}>{f.replace(/_/g, " ")}{fields.required.includes(f) ? " *" : ""}</option>
                        ))}
                      </Select>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-sm text-muted">This table is skipped.</p>
            )}
          </Section>
        );
      })}
      <div className="flex justify-end">
        <Button onClick={onNext} disabled={state.mappingProblems.length > 0}>
          Clean data <ArrowRight className="size-4" />
        </Button>
      </div>
    </div>
  );
}

function CleanStep({ issues, decisions, locked, unresolved, onNext }: { issues: MigrationIssue[]; decisions: Record<string, { choice: string; roll?: number }>; locked: boolean; unresolved: number; onNext: () => void }) {
  const invalidate = useInvalidate();
  const [rolls, setRolls] = useState<Record<string, string>>({});
  const decide = async (id: string, choice: string, roll?: number) => {
    try {
      await api.migration.decide(id, choice, roll);
      invalidate("migration");
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };
  const groups: { kind: MigrationIssue["kind"]; title: string; hint: string }[] = [
    { kind: "duplicate", title: "Possible duplicates", hint: "Same child entered twice with different spellings. Merge or keep both." },
    { kind: "roll_clash", title: "Roll number clashes", hint: "Never renumbered silently. Pick who keeps the roll and type the other's new roll." },
    { kind: "class_name", title: "Inconsistent class names", hint: "Map each spelling to one class." },
    { kind: "negative_balance", title: "Negative balances", hint: "Money in the student's favour." },
  ];
  const info = issues.filter((i) => !i.blocking);

  return (
    <div className="space-y-5">
      <div className={cn("flex items-center gap-2 rounded-2xl px-4 py-3 text-[13px] font-semibold", unresolved ? "bg-warning/10 text-warning" : "bg-success/10 text-success")}>
        {unresolved ? <CircleAlert className="size-4" /> : <CheckCircle2 className="size-4" />}
        {unresolved ? `${unresolved} blocking issue${unresolved > 1 ? "s" : ""} to resolve before the trial run` : "All blocking issues resolved"}
      </div>
      {groups.map((g) => {
        const list = issues.filter((i) => i.kind === g.kind);
        if (!list.length) return null;
        return (
          <Section key={g.kind} title={`${g.title} (${list.length})`} description={g.hint}>
            <ul className="divide-y divide-line">
              {list.map((i) => {
                const dec = decisions[i.id];
                const open = !dec || (i.needsRoll && !dec.roll);
                return (
                  <li key={i.id} className="flex flex-col gap-3 py-3 first:pt-0 last:pb-0 lg:flex-row lg:items-center">
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-2 font-semibold">
                        {open ? <CircleAlert className="size-4 shrink-0 text-warning" /> : <CheckCircle2 className="size-4 shrink-0 text-success" />}
                        <span className="min-w-0 break-words">{i.title}</span>
                      </p>
                      <p className="mt-0.5 pl-6 text-xs text-muted">{i.detail}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 pl-6 lg:pl-0">
                      {i.kind === "class_name" ? (
                        <Select value={dec?.choice ?? ""} disabled={locked} onChange={(e) => e.target.value && decide(i.id, e.target.value)} className="h-9 w-44 text-[13px]" aria-label={`Class for ${i.title}`}>
                          <option value="">Choose class…</option>
                          {i.options.map((o, k) => (
                            <option key={o.value} value={o.value}>{o.label}{k === 0 ? " (suggested)" : ""}</option>
                          ))}
                        </Select>
                      ) : (
                        i.options.map((o) => (
                          <Button key={o.value} size="xs" variant={dec?.choice === o.value ? "primary" : "secondary"} disabled={locked} onClick={() => decide(i.id, o.value, dec?.roll)}>
                            {o.label}
                          </Button>
                        ))
                      )}
                      {i.needsRoll && dec && (
                        <form
                          className="flex items-center gap-1.5"
                          onSubmit={(e) => {
                            e.preventDefault();
                            const n = Number(rolls[i.id]);
                            void decide(i.id, dec.choice, Number.isFinite(n) && rolls[i.id]?.trim() ? n : NaN);
                          }}
                        >
                          <Input value={rolls[i.id] ?? (dec.roll ? String(dec.roll) : "")} onChange={(e) => setRolls({ ...rolls, [i.id]: e.target.value.replace(/\D/g, "").slice(0, 6) })} placeholder="New roll" inputMode="numeric" className="h-7 w-24 text-xs" disabled={locked} aria-label="New roll number for the other student" />
                          <Button size="xs" type="submit" variant="soft" disabled={locked || !rolls[i.id]}>Save</Button>
                        </form>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </Section>
        );
      })}
      <Section title="Imported with a flag" description="Don't block the import; they land on follow-up lists.">
        <ul className="space-y-3">
          {info.map((i) => (
            <li key={i.id} className="flex gap-2 text-[13px]">
              <Info className="mt-0.5 size-4 shrink-0 text-info" />
              <div>
                <p className="font-semibold">{i.title}</p>
                <p className="text-xs text-muted">{i.detail}</p>
              </div>
            </li>
          ))}
        </ul>
      </Section>
      <div className="flex justify-end">
        <Button onClick={onNext} disabled={unresolved > 0}>
          Trial run <ArrowRight className="size-4" />
        </Button>
      </div>
    </div>
  );
}

function TrialStep({ trial, problems, locked, onNext }: { trial: { at: string; by: string; counts: Record<string, number> } | null; problems: string[]; locked: boolean; onNext: () => void }) {
  const actor = useActor();
  const invalidate = useInvalidate();
  const [busy, setBusy] = useState(false);
  const run = async () => {
    setBusy(true);
    try {
      await api.migration.runTrial(actor);
      toast.success("Trial import finished in staging");
      invalidate("migration", "jobs", "audit", "reconciliation");
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="space-y-5">
      <Problems items={problems} ok="Ready. The trial imports into the staging copy — live data is untouched." />
      <Section
        title="Trial migration into staging"
        description="Run it as often as you like. Each run replaces the previous staging import, so the school can check samples."
        action={
          !locked && (
            <Button onClick={run} loading={busy} disabled={problems.length > 0}>
              <FlaskConical className="size-4" /> {trial ? "Run again" : "Run trial"}
            </Button>
          )
        }
      >
        {busy ? (
          <div className="flex items-center gap-3 py-6 text-sm text-muted">
            <Loader2 className="size-5 animate-spin text-brand" /> Importing into staging…
          </div>
        ) : trial ? (
          <>
            <p className="mb-4 text-xs text-muted">Last run {formatDate(trial.at)} {formatTime(trial.at)} by {trial.by}. Mapping or decision changes clear it.</p>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {Object.entries(trial.counts).map(([k, v]) => (
                <div key={k} className="rounded-xl bg-surface-2 p-4">
                  <p className="text-xs text-muted">{k}</p>
                  <p className="font-display text-2xl tabular">{v.toLocaleString()}</p>
                </div>
              ))}
            </div>
            <div className="mt-5 flex justify-end">
              <Button onClick={onNext}>
                Reconcile <ArrowRight className="size-4" />
              </Button>
            </div>
          </>
        ) : (
          <p className="py-6 text-center text-sm text-muted">No trial run yet.</p>
        )}
      </Section>
    </div>
  );
}

const MONTHS = ["2026-12", "2027-01"];
const monthLabel = (m: string) => new Date(`${m}-01T12:00:00Z`).toLocaleString("en-GB", { month: "long", year: "numeric" });

function ReconcileStep({ trial, parallelMonth, parallelChecked, signedOff }: { trial: boolean; parallelMonth: string | null; parallelChecked: boolean; signedOff: boolean }) {
  const actor = useActor();
  const invalidate = useInvalidate();
  const rec = useData(["reconciliation", trial], api.migration.reconciliation, { enabled: trial });
  const month = parallelMonth ?? MONTHS[0];
  const par = useData(["reconciliation", "parallel", month], () => api.migration.parallel(month), { enabled: trial });
  const [signOpen, setSignOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  if (!trial) return <EmptyStep text="Run a trial migration first." />;
  const r = rec.data;
  const setPar = async (m: string | null, checked: boolean) => {
    try {
      await api.migration.setParallel(m, checked, actor);
      invalidate("migration");
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };
  const signOff = async (reason: string) => {
    setBusy(true);
    try {
      await api.migration.signOff(reason, actor);
      toast.success("Signed off — legacy files archived read-only");
      invalidate("migration", "audit");
      setSignOpen(false);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  const parMatch = (par.data ?? []).every((p) => p.legacy === p.system);

  return (
    <div className="space-y-5">
      <Section title="Students and balances per class" description="Student counts and outstanding fees must match the legacy system. Differences need an explanation.">
        {rec.isLoading || !r ? (
          <Skeleton className="h-64" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-[13px]">
              <thead>
                <tr className="border-b border-line text-left text-xs text-muted">
                  <th className="py-2 pr-3 font-medium">Class</th>
                  <th className="py-2 pr-3 text-right font-medium">Legacy</th>
                  <th className="py-2 pr-3 text-right font-medium">Merged</th>
                  <th className="py-2 pr-3 text-right font-medium">Imported</th>
                  <th className="py-2 pr-3 text-right font-medium">Outstanding (legacy)</th>
                  <th className="py-2 pr-3 text-right font-medium">Outstanding (new)</th>
                  <th className="py-2 font-medium">Result</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line tabular">
                {r.classes.map((c) => {
                  const ok = c.expected === c.imported && c.legacyOutstanding === c.newOutstanding;
                  return (
                    <tr key={c.classId}>
                      <td className="py-2 pr-3 font-medium">{c.name}</td>
                      <td className="py-2 pr-3 text-right">{c.legacy}</td>
                      <td className="py-2 pr-3 text-right text-muted">{c.merged || "—"}</td>
                      <td className="py-2 pr-3 text-right">{c.imported}</td>
                      <td className="py-2 pr-3 text-right">{formatPKR(c.legacyOutstanding)}</td>
                      <td className="py-2 pr-3 text-right">{formatPKR(c.newOutstanding)}</td>
                      <td className="py-2">{ok ? <Badge tone="success">Match</Badge> : c.explained ? <Badge tone="info" title={c.explained}>Explained</Badge> : <Badge tone="danger">Differs</Badge>}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {r.classes.some((c) => c.explained) && <p className="mt-3 text-xs text-muted">Explained differences come from write-off decisions in the cleaning report.</p>}
          </div>
        )}
      </Section>

      <Section title="Collections per month" description="Receipts total by month, legacy vs imported.">
        {r ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
            {r.months.map((m) => (
              <div key={m.month} className="rounded-xl border border-line p-3">
                <p className="text-xs text-muted">{monthLabel(m.month)}</p>
                <p className="font-semibold tabular">{formatPKR(m.imported, { compact: true })}</p>
                <p className={cn("mt-1 flex items-center gap-1 text-[11px] font-semibold", m.legacy === m.imported ? "text-success" : "text-danger")}>
                  {m.legacy === m.imported ? <CheckCircle2 className="size-3" /> : <XCircle className="size-3" />}
                  {m.legacy === m.imported ? "Matches" : `Legacy ${formatPKR(m.legacy)}`}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <Skeleton className="h-24" />
        )}
      </Section>

      <Section
        title="Parallel billing month"
        description="Run one month in both systems and compare challans before switching off Access."
        action={
          <Select value={month} disabled={signedOff} onChange={(e) => setPar(e.target.value, false)} className="w-48" aria-label="Parallel month">
            {MONTHS.map((m) => (
              <option key={m} value={m}>{monthLabel(m)}</option>
            ))}
          </Select>
        }
      >
        {par.isLoading ? (
          <Skeleton className="h-40" />
        ) : (
          <>
            <div className="grid gap-2 sm:grid-cols-2 2xl:grid-cols-3">
              {(par.data ?? []).map((p) => (
                <div key={p.classId} className="flex items-center gap-2 rounded-lg bg-surface-2 px-3 py-2 text-xs">
                  <span className="min-w-0 flex-1 truncate font-medium">{p.name}</span>
                  <span className="whitespace-nowrap text-muted">{p.challans} challans</span>
                  <span className={cn("flex items-center gap-1 whitespace-nowrap tabular font-semibold", p.legacy === p.system ? "text-success" : "text-danger")}>
                    {p.legacy === p.system ? <CheckCircle2 className="size-3" /> : <XCircle className="size-3" />}
                    {formatPKR(p.system, { compact: true })}
                  </span>
                </div>
              ))}
            </div>
            <div className="mt-4">
              <Checkbox checked={parallelChecked && parallelMonth === month} onChange={(v) => setPar(month, v)} label={`${monthLabel(month)} challans matched in both systems`} className={cn(signedOff && "pointer-events-none opacity-60")} />
              {!parMatch && <p className="mt-2 text-xs text-danger">Some classes differ — investigate before confirming.</p>}
            </div>
          </>
        )}
      </Section>

      {!signedOff && (
        <div className="card flex flex-wrap items-center gap-3 p-5">
          <div className="min-w-0 flex-1 text-[13px]">
            <p className="font-semibold">Sign off for go-live</p>
            <p className="text-muted">{!r?.allMatch ? "Reconciliation has unexplained differences." : !parallelChecked ? "Confirm the parallel month first." : "Counts, balances and collections match. Access becomes read-only."}</p>
          </div>
          <Button disabled={!r?.allMatch || !parallelChecked} onClick={() => setSignOpen(true)}>
            <CheckCircle2 className="size-4" /> Sign off
          </Button>
        </div>
      )}
      <ConfirmDialog open={signOpen} onClose={() => setSignOpen(false)} loading={busy} requireReason reasonLabel="Sign-off note" title="Sign off the migration?" body="The staging import is promoted to live. Legacy files are archived read-only and the migration can no longer be reset." confirmLabel="Sign off" onConfirm={signOff} />
    </div>
  );
}

function Problems({ items, ok }: { items: string[]; ok: string }) {
  return items.length ? (
    <div className="rounded-2xl bg-warning/10 px-4 py-3 text-[13px] text-warning">
      <p className="mb-1 flex items-center gap-2 font-semibold">
        <CircleAlert className="size-4" /> Before you continue
      </p>
      <ul className="list-disc space-y-0.5 pl-10">
        {items.map((p) => (
          <li key={p}>{p}</li>
        ))}
      </ul>
    </div>
  ) : (
    <div className="flex items-center gap-2 rounded-2xl bg-success/10 px-4 py-3 text-[13px] font-semibold text-success">
      <CheckCircle2 className="size-4" /> {ok}
    </div>
  );
}

function EmptyStep({ text }: { text: string }) {
  return <div className="card grid h-60 place-items-center px-6 text-center text-sm text-muted">{text}</div>;
}
