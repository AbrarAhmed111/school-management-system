"use client";

import { useState } from "react";
import { Activity, AlertTriangle, CheckCircle2, CloudUpload, Construction, Database, HardDrive, History, KeyRound, Mail, MessageCircle, MessageSquare, Plug, RefreshCw, ShieldCheck, Wallet, XCircle } from "lucide-react";
import toast from "react-hot-toast";
import { api } from "@/lib/data";
import type { Integration, MaintenanceWindow, RetentionRule, ServiceHealth } from "@/lib/data/types";
import { useData, useInvalidate } from "@/lib/hooks";
import { RequireRole, useActor } from "@/components/app/require-role";
import { PageHeader, Section } from "@/components/ui/blocks";
import { Badge, Button, Field, Input, Progress, Segmented, Skeleton, Switch, Textarea } from "@/components/ui/primitives";
import { Dialog, Tab, TabList, Tabs } from "@/components/ui/overlays";
import { cn, errorMessage, formatDate, formatTime, relativeTime } from "@/lib/utils";

type TabKey = "health" | "backups" | "integrations" | "maintenance";
const STATUS = {
  operational: { tone: "success", label: "Operational", icon: CheckCircle2 },
  degraded: { tone: "warning", label: "Degraded", icon: AlertTriangle },
  down: { tone: "danger", label: "Down", icon: XCircle },
} as const;
const KIND_ICON = { sms: MessageSquare, whatsapp: MessageCircle, email: Mail, payment: Wallet };

/** datetime-local value in the browser's zone. */
const toLocalInput = (iso: string | null) => {
  if (!iso) return "";
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};
const fromLocalInput = (v: string) => (v ? new Date(v).toISOString() : null);

export default function Page() {
  return (
    <RequireRole roles={[]}>
      <SystemPage />
    </RequireRole>
  );
}

function SystemPage() {
  const [tab, setTab] = useState<TabKey>("health");
  const env = api.system.environment();
  return (
    <>
      <PageHeader
        title="System administration"
        description="Health, backups, integrations and maintenance. Secrets stay on the server — this screen only ever shows the last four characters."
        actions={<Badge tone={env === "production" ? "success" : env === "staging" ? "warning" : "info"} dot>Environment: {env}</Badge>}
      />
      <Tabs value={tab} onChange={(v) => setTab(v as TabKey)}>
        <TabList className="mb-5">
          <Tab value="health">Health</Tab>
          <Tab value="backups">Backups & restore</Tab>
          <Tab value="integrations">Integrations</Tab>
          <Tab value="maintenance">Maintenance & retention</Tab>
        </TabList>
      </Tabs>
      {tab === "health" ? <HealthTab /> : tab === "backups" ? <BackupsTab /> : tab === "integrations" ? <IntegrationsTab /> : <MaintenanceTab />}
    </>
  );
}

function HealthTab() {
  const health = useData(["system", "health"], api.system.health);
  const storage = useData(["system", "storage"], api.system.storage);
  const groups: { kind: ServiceHealth["kind"]; label: string }[] = [
    { kind: "core", label: "Core" },
    { kind: "messaging", label: "Messaging" },
    { kind: "payments", label: "Payment gateways" },
  ];
  const list = health.data ?? [];
  const worst = list.some((s) => s.status === "down") ? "down" : list.some((s) => s.status === "degraded") ? "degraded" : "operational";
  const W = STATUS[worst];
  return (
    <div className="space-y-5">
      <div className={cn("flex flex-wrap items-center gap-3 rounded-2xl px-4 py-3 text-[13px] font-semibold", worst === "operational" ? "bg-success/10 text-success" : worst === "degraded" ? "bg-warning/10 text-warning" : "bg-danger/10 text-danger")}>
        <W.icon className="size-4" />
        <span className="min-w-0 flex-1">{health.isLoading ? "Checking services…" : worst === "operational" ? "All systems operational" : `${list.filter((s) => s.status !== "operational").length} service(s) need attention`}</span>
        <Button size="xs" variant="ghost" onClick={() => health.refetch()} loading={health.isFetching}>
          <RefreshCw className="size-3.5" /> Check again
        </Button>
      </div>
      <div className="grid gap-5 xl:grid-cols-[1fr_340px]">
        <div className="space-y-5">
          {groups.map((g) => (
            <Section key={g.kind} title={g.label}>
              {health.isLoading ? (
                <Skeleton className="h-28" />
              ) : (
                <ul className="divide-y divide-line">
                  {list.filter((s) => s.kind === g.kind).map((s) => {
                    const S = STATUS[s.status];
                    return (
                      <li key={s.key} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2.5 first:pt-0 last:pb-0">
                        <S.icon className={cn("size-4 shrink-0", s.status === "operational" ? "text-success" : s.status === "degraded" ? "text-warning" : "text-danger")} />
                        <div className="min-w-0 flex-1">
                          <p className="text-[13.5px] font-semibold">{s.name}</p>
                          <p className="text-xs text-muted">{s.note}</p>
                        </div>
                        <span className="w-16 text-right text-xs tabular text-muted">{s.latencyMs !== null ? `${s.latencyMs} ms` : "—"}</span>
                        <Badge tone={S.tone}>{S.label}</Badge>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Section>
          ))}
        </div>
        <Section title="Storage" description="Files in object storage. Database size is shown under Backups.">
          {storage.data ? (
            <div className="space-y-4">
              <div>
                <p className="font-display text-3xl tabular">{storage.data.usedGb.toFixed(1)} <span className="text-base text-muted">/ {storage.data.quotaGb} GB</span></p>
                <Progress className="mt-2" value={(storage.data.usedGb / storage.data.quotaGb) * 100} tone={storage.data.usedGb / storage.data.quotaGb > 0.85 ? "danger" : "brand"} />
              </div>
              <ul className="space-y-2 text-[13px]">
                {storage.data.parts.map((p) => (
                  <li key={p.label} className="flex justify-between gap-2">
                    <span className="flex items-center gap-2 text-muted"><HardDrive className="size-3.5" /> {p.label}</span>
                    <span className="tabular font-medium">{p.gb.toFixed(1)} GB</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <Skeleton className="h-40" />
          )}
        </Section>
      </div>
    </div>
  );
}

function BackupsTab() {
  const actor = useActor();
  const invalidate = useInvalidate();
  const data = useData(["system", "backups"], api.system.backups);
  const [running, setRunning] = useState(false);
  const [restoreOpen, setRestoreOpen] = useState(false);
  const runBackup = async () => {
    setRunning(true);
    try {
      await api.system.runBackup(actor);
      toast.success("Backup finished, encrypted and copied off-site");
      invalidate("system", "audit");
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setRunning(false);
    }
  };
  const t = data.data?.lastRestoreTest;
  const daysSinceTest = t ? Math.floor((Date.now() - Date.parse(t.at)) / 86_400_000) : 0;
  return (
    <div className="space-y-5">
      <div className="grid gap-4 md:grid-cols-3">
        <div className="card p-5">
          <p className="eyebrow">Schedule</p>
          <p className="mt-2 font-semibold">Daily at 02:00 · kept 30 days</p>
          <p className="mt-1 text-xs text-muted">AES-256 encrypted, copied off-site. Point-in-time recovery to any minute in the last 30 days.</p>
        </div>
        <div className="card p-5">
          <p className="eyebrow">Last restore test</p>
          {t ? (
            <>
              <p className="mt-2 flex items-center gap-1.5 font-semibold">{t.ok ? <CheckCircle2 className="size-4 text-success" /> : <XCircle className="size-4 text-danger" />} {formatDate(t.at)} · {t.minutes} min</p>
              <p className={cn("mt-1 text-xs", daysSinceTest > 31 ? "text-danger" : "text-muted")}>{daysSinceTest > 31 ? `Overdue — tested ${daysSinceTest} days ago. Tests are due monthly.` : `By ${t.by}. Next test due within ${Math.max(0, 31 - daysSinceTest)} days.`}</p>
            </>
          ) : (
            <Skeleton className="mt-2 h-10" />
          )}
        </div>
        <div className="card flex flex-col gap-2 p-5">
          <p className="eyebrow">Actions</p>
          <Button variant="secondary" size="sm" loading={running} onClick={runBackup}>
            <CloudUpload className="size-4" /> Back up now
          </Button>
          <Button variant="secondary" size="sm" onClick={() => setRestoreOpen(true)}>
            <History className="size-4" /> Restore…
          </Button>
        </div>
      </div>
      <Section title="Recent backups">
        {data.isLoading ? (
          <Skeleton className="h-64" />
        ) : (
          <ul className="divide-y divide-line">
            {(data.data?.backups ?? []).map((b) => (
              <li key={b.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2.5 text-[13px] first:pt-0 last:pb-0">
                <Database className="size-4 shrink-0 text-muted" />
                <span className="min-w-36 flex-1 font-medium tabular">{formatDate(b.at)} {formatTime(b.at)}</span>
                <Badge tone={b.kind === "daily" ? "neutral" : b.kind === "manual" ? "info" : "warning"}>{b.kind === "pre_restore" ? "Before restore" : b.kind}</Badge>
                <span className="w-20 text-right text-xs tabular text-muted">{b.sizeMb} MB</span>
                <span className="hidden text-xs text-muted sm:inline">{b.location}</span>
                {b.verified && <Badge tone="success"><ShieldCheck /> Verified</Badge>}
              </li>
            ))}
          </ul>
        )}
      </Section>
      <RestoreDialog open={restoreOpen} onClose={() => setRestoreOpen(false)} />
    </div>
  );
}

function RestoreDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const actor = useActor();
  const invalidate = useInvalidate();
  const [target, setTarget] = useState<"staging" | "production">("staging");
  const [at, setAt] = useState("");
  const [reason, setReason] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const canProd = actor.roles?.some((r) => r === "super_admin" || r === "principal");
  const close = () => (onClose(), setAt(""), setReason(""), setConfirm(""), setTarget("staging"));
  const submit = async () => {
    setBusy(true);
    try {
      const r = await api.system.restore({ at: fromLocalInput(at) ?? "", target, reason, confirm }, actor);
      toast.success(`Restored ${target} to ${formatDate(fromLocalInput(at)!)} ${formatTime(fromLocalInput(at)!)} · ${r.replayedJobs} job(s) marked replayed, not re-sent`);
      invalidate("system", "audit");
      close();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  const min = toLocalInput(new Date(Date.now() - 30 * 86_400_000).toISOString());
  const max = toLocalInput(new Date().toISOString());
  return (
    <Dialog
      open={open}
      onClose={close}
      title="Restore to a point in time"
      description="A safety backup is taken first. Messages and payments after the restore point are marked replayed — never sent or charged twice."
      footer={
        <>
          <Button variant="ghost" onClick={close}>Cancel</Button>
          <Button variant={target === "production" ? "danger" : "primary"} loading={busy} disabled={!at || reason.trim().length < 4 || (target === "production" && confirm !== "RESTORE")} onClick={submit}>
            <History className="size-4" /> Restore {target}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Restore into">
          <Segmented value={target} onChange={setTarget} options={[{ value: "staging", label: "Staging copy (inspect first)" }, ...(canProd ? [{ value: "production" as const, label: "Production" }] : [])]} />
        </Field>
        <Field label="Restore point" required hint="Any minute in the last 30 days.">
          <Input type="datetime-local" value={at} min={min} max={max} onChange={(e) => setAt(e.target.value)} />
        </Field>
        <Field label="Reason (logged, principal is emailed)" required>
          <Textarea value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Bulk fee-structure edit applied to the wrong session" />
        </Field>
        {target === "production" && (
          <div className="space-y-2 rounded-xl border border-danger/30 bg-danger/5 p-4">
            <p className="flex items-center gap-2 text-[13px] font-semibold text-danger"><AlertTriangle className="size-4" /> Everyone is signed out and work after this point is rolled back.</p>
            <Field label='Type "RESTORE" to confirm'>
              <Input value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="off" />
            </Field>
          </div>
        )}
      </div>
    </Dialog>
  );
}

function IntegrationsTab() {
  const actor = useActor();
  const invalidate = useInvalidate();
  const ints = useData(["system", "integrations"], api.system.integrations);
  const [testing, setTesting] = useState<string | null>(null);
  const [rotate, setRotate] = useState<Integration | null>(null);
  const test = async (i: Integration) => {
    setTesting(i.key);
    try {
      const r = await api.system.testIntegration(i.key);
      toast.success(`${i.name}: ${r.message}`);
      invalidate("system");
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setTesting(null);
    }
  };
  const toggle = async (i: Integration, v: boolean) => {
    try {
      await api.system.setIntegration(i.key, v, actor);
      toast.success(`${i.name} turned ${v ? "on" : "off"}`);
      invalidate("system", "audit");
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };
  if (ints.isLoading) return <Skeleton className="h-96 rounded-2xl" />;
  return (
    <>
      <div className="grid gap-4 md:grid-cols-2">
        {(ints.data ?? []).map((i) => {
          const I = KIND_ICON[i.kind];
          const grace = i.previousValidUntil && Date.parse(i.previousValidUntil) > Date.now();
          return (
            <div key={i.key} className={cn("card flex flex-col gap-4 p-5", !i.enabled && "opacity-80")}>
              <div className="flex items-start gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-surface-2"><I className="size-5 text-muted" /></span>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{i.name}</p>
                  <p className="truncate text-xs text-muted">{i.provider}</p>
                </div>
                <Switch checked={i.enabled} onChange={(v) => toggle(i, v)} label={`${i.name} on`} />
              </div>
              <dl className="grid grid-cols-2 gap-3 text-[13px]">
                <div>
                  <dt className="text-xs text-muted">API key</dt>
                  <dd className="font-mono">••••{i.keyHint}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted">Rotated</dt>
                  <dd>{relativeTime(i.rotatedAt)}</dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-xs text-muted">Last test</dt>
                  <dd className={cn("flex items-center gap-1.5", i.lastTest ? (i.lastTest.ok ? "text-success" : "text-danger") : "text-muted")}>
                    {i.lastTest ? (<>{i.lastTest.ok ? <CheckCircle2 className="size-3.5 shrink-0" /> : <XCircle className="size-3.5 shrink-0" />}<span className="truncate">{i.lastTest.message} · {relativeTime(i.lastTest.at)}</span></>) : "Never tested"}
                  </dd>
                </div>
              </dl>
              {grace && <p className="rounded-lg bg-info/10 px-3 py-2 text-xs text-info">Old key still accepted until {formatTime(i.previousValidUntil!)} {formatDate(i.previousValidUntil!)} so callbacks in flight don&apos;t fail.</p>}
              <div className="mt-auto flex flex-wrap gap-2">
                <Button size="sm" variant="secondary" loading={testing === i.key} onClick={() => test(i)}>
                  <Activity className="size-4" /> Test
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setRotate(i)}>
                  <KeyRound className="size-4" /> Rotate key
                </Button>
              </div>
            </div>
          );
        })}
      </div>
      <RotateDialog integration={rotate} onClose={() => setRotate(null)} />
    </>
  );
}

function RotateDialog({ integration: i, onClose }: { integration: Integration | null; onClose: () => void }) {
  const actor = useActor();
  const invalidate = useInvalidate();
  const [secret, setSecret] = useState("");
  const [busy, setBusy] = useState(false);
  const close = () => (onClose(), setSecret(""));
  const submit = async () => {
    if (!i) return;
    setBusy(true);
    try {
      await api.system.rotateSecret(i.key, secret, actor);
      toast.success(`${i.name} key rotated · old key valid for 24 hours`);
      invalidate("system", "audit");
      close();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Dialog
      open={!!i}
      onClose={close}
      size="sm"
      title={`Rotate ${i?.name ?? ""} key`}
      description="No downtime: the old key keeps working for 24 hours while queued jobs and callbacks finish."
      footer={
        <>
          <Button variant="ghost" onClick={close}>Cancel</Button>
          <Button loading={busy} disabled={!secret.trim()} onClick={submit}><Plug className="size-4" /> Save new key</Button>
        </>
      }
    >
      <Field label="New API key or secret" hint="Sent straight to the server. It's never shown again — only its last 4 characters.">
        <Input type="password" value={secret} onChange={(e) => setSecret(e.target.value)} autoComplete="off" spellCheck={false} />
      </Field>
    </Dialog>
  );
}

function MaintenanceTab() {
  const actor = useActor();
  const invalidate = useInvalidate();
  const current = useData(["maintenance"], api.system.maintenance);
  const retention = useData(["system", "retention"], api.system.retention);
  const [draft, setDraft] = useState<MaintenanceWindow | null>(null);
  const [ret, setRet] = useState<RetentionRule | null>(null);
  const [busy, setBusy] = useState(false);
  const w = draft ?? current.data ?? { mode: "off" as const, start: null, end: null, message: "" };
  const r = ret ?? retention.data;

  const save = async () => {
    setBusy(true);
    try {
      const next = await api.system.setMaintenance(w, actor);
      toast.success(next.mode === "off" ? "Maintenance mode off" : next.mode === "on" ? "Maintenance mode on — banner shown to everyone" : "Maintenance window scheduled");
      invalidate("maintenance", "system", "audit");
      setDraft(null);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  const saveRet = async () => {
    if (!r) return;
    setBusy(true);
    try {
      await api.system.setRetention(r, actor);
      toast.success("Retention rules saved");
      invalidate("system", "audit");
      setRet(null);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  const live = current.data;

  return (
    <div className="grid gap-5 xl:grid-cols-2">
      <Section
        title="Maintenance mode"
        description="Shows a banner across every portal so staff, parents and students know before and during the window."
        action={live && live.mode !== "off" ? <Badge tone={live.mode === "on" ? "danger" : "warning"} dot>{live.mode === "on" ? "On now" : `Scheduled ${formatDate(live.start!)} ${formatTime(live.start!)}`}</Badge> : <Badge>Off</Badge>}
      >
        {current.isLoading ? (
          <Skeleton className="h-48" />
        ) : (
          <div className="space-y-4">
            <Segmented value={w.mode} onChange={(mode) => setDraft({ ...w, mode })} options={[{ value: "off", label: "Off" }, { value: "scheduled", label: "Schedule a window" }, { value: "on", label: "Turn on now" }]} />
            {w.mode === "scheduled" && (
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Starts" required>
                  <Input type="datetime-local" value={toLocalInput(w.start)} min={toLocalInput(new Date().toISOString())} onChange={(e) => setDraft({ ...w, start: fromLocalInput(e.target.value) })} />
                </Field>
                <Field label="Ends" required hint="12 hours at most">
                  <Input type="datetime-local" value={toLocalInput(w.end)} min={toLocalInput(w.start)} onChange={(e) => setDraft({ ...w, end: fromLocalInput(e.target.value) })} />
                </Field>
              </div>
            )}
            {w.mode === "on" && (
              <Field label="Expected back (optional)">
                <Input type="datetime-local" value={toLocalInput(w.end)} onChange={(e) => setDraft({ ...w, end: fromLocalInput(e.target.value) })} />
              </Field>
            )}
            {w.mode !== "off" && (
              <Field label="Banner message" required hint={`${w.message.length}/160`}>
                <Textarea value={w.message} maxLength={160} onChange={(e) => setDraft({ ...w, message: e.target.value })} placeholder="The portal is being upgraded on Sunday 7–9 AM. Fee payments will work again after 9 AM." />
              </Field>
            )}
            <div className="flex justify-end gap-2">
              {draft && <Button variant="ghost" onClick={() => setDraft(null)}>Discard</Button>}
              <Button onClick={save} loading={busy} disabled={!draft} variant={w.mode === "on" ? "danger" : "primary"}>
                <Construction className="size-4" /> {w.mode === "off" ? (live && live.mode !== "off" ? "Turn off" : "Save") : w.mode === "on" ? "Turn on now" : "Schedule"}
              </Button>
            </div>
          </div>
        )}
      </Section>

      <Section title="Data retention" description="Old sessions move to the archive but stay searchable. Feature flags per module live in the Configuration center.">
        {!r ? (
          <Skeleton className="h-48" />
        ) : (
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Sessions kept online" hint="1–5">
                <Input type="number" min={1} max={5} value={r.onlineSessions} onChange={(e) => setRet({ ...r, onlineSessions: Number(e.target.value) })} />
              </Field>
              <Field label="Message log (months)" hint="3–36">
                <Input type="number" min={3} max={36} value={r.messageLogMonths} onChange={(e) => setRet({ ...r, messageLogMonths: Number(e.target.value) })} />
              </Field>
              <Field label="Audit log (years)" hint="5–10">
                <Input type="number" min={5} max={10} value={r.auditYears} onChange={(e) => setRet({ ...r, auditYears: Number(e.target.value) })} />
              </Field>
            </div>
            <div className="flex justify-end gap-2">
              {ret && <Button variant="ghost" onClick={() => setRet(null)}>Discard</Button>}
              <Button onClick={saveRet} loading={busy} disabled={!ret}>Save rules</Button>
            </div>
          </div>
        )}
      </Section>
    </div>
  );
}
