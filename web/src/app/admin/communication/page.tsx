"use client";

import { useMemo, useState } from "react";
import { AlertOctagon, Mail, Megaphone, MessageCircle, Pin, Smartphone, Undo2 } from "lucide-react";
import toast from "react-hot-toast";
import { api } from "@/lib/data";
import { CLASSES } from "@/lib/data/seed";
import type { Announcement, Message } from "@/lib/data/types";
import { useData, useInvalidate, useMe } from "@/lib/hooks";
import { PageHeader, Section, StatCard, StatusPill } from "@/components/ui/blocks";
import { DataTable, type Column } from "@/components/ui/data-table";
import { Badge, Button, Checkbox, Field, Input, Progress, Segmented, Select, Skeleton, Switch, Textarea } from "@/components/ui/primitives";
import { ConfirmDialog, Dialog } from "@/components/ui/overlays";
import { Donut, SERIES } from "@/components/ui/charts";
import { cn, formatPKR, maskPhone, pct, relativeTime } from "@/lib/utils";

const CH_ICON = { app: Smartphone, whatsapp: MessageCircle, sms: Smartphone, email: Mail } as const;
const TEMPLATE_LABEL: Record<string, string> = { absent_alert: "Absent alert", fee_reminder: "Fee reminder", diary_digest: "Diary digest", announcement: "Announcement", receipt: "Receipt" };

export default function CommunicationPage() {
  const me = useMe();
  const invalidate = useInvalidate();
  const [tab, setTab] = useState<"announcements" | "messages">("announcements");
  const anns = useData(["announcements"], api.announcements.list);
  const msgs = useData(["messages"], api.messaging.list);
  const [compose, setCompose] = useState(false);
  const [retract, setRetract] = useState<Announcement | null>(null);
  const [draft, setDraft] = useState({ title: "", body: "", audience: "Whole school", classIds: [] as string[], channels: ["app", "whatsapp"] as Announcement["channels"], priority: "normal" as Announcement["priority"], pinned: false, requiresAck: false });

  const messages = useMemo(() => msgs.data ?? [], [msgs.data]);
  const delivered = messages.filter((m) => m.status === "delivered" || m.status === "read").length;
  const spend = messages.reduce((a, m) => a + m.cost, 0);
  const byChannel = useMemo(() => {
    const m: Record<string, number> = {};
    messages.forEach((x) => (m[x.channel] = (m[x.channel] ?? 0) + x.cost));
    return Object.entries(m).sort((a, b) => b[1] - a[1]);
  }, [messages]);
  const audienceSize = draft.audience === "Whole school" ? 2611 : draft.audience === "All staff" ? 108 : draft.classIds.length * 210;

  const publish = async () => {
    await api.announcements.create({ title: draft.title, body: draft.body, audience: draft.audience === "Classes" ? `Parents · ${draft.classIds.map((c) => CLASSES.find((x) => x.id === c)?.short).join(", ")}` : draft.audience, channels: draft.channels, author: me.name, pinned: draft.pinned, requiresAck: draft.requiresAck, acks: 0, audienceSize, priority: draft.priority });
    toast.success(draft.priority === "emergency" ? "Emergency broadcast sent — quiet hours overridden" : `Published to ${audienceSize.toLocaleString()} people`);
    setCompose(false);
    setDraft({ ...draft, title: "", body: "" });
    invalidate("announcements");
  };

  const columns: Column<Message>[] = [
    { key: "at", header: "When", width: "110px", sort: (m) => m.at, cell: (m) => <span className="text-xs text-muted">{relativeTime(m.at)}</span> },
    { key: "to", header: "To", width: "140px", cell: (m) => <span className="font-mono text-xs">{maskPhone(m.to)}</span> },
    {
      key: "ch",
      header: "Channel",
      width: "110px",
      cell: (m) => {
        const I = CH_ICON[m.channel];
        return (
          <span className="flex items-center gap-1.5 text-xs capitalize">
            <I className="size-3.5 text-muted" /> {m.channel}
          </span>
        );
      },
    },
    { key: "t", header: "Template", width: "130px", hideBelow: "md", cell: (m) => <Badge>{TEMPLATE_LABEL[m.template] ?? m.template}</Badge> },
    { key: "b", header: "Message", width: "minmax(200px,3fr)", hideBelow: "lg", cell: (m) => <span className="truncate text-xs text-muted">{m.body}</span> },
    { key: "s", header: "Status", width: "110px", cell: (m) => <StatusPill status={m.status} /> },
    { key: "c", header: "Cost", width: "80px", align: "right", cell: (m) => <span className="text-xs tabular">{m.cost.toFixed(1)}</span> },
  ];

  return (
    <>
      <PageHeader
        title="Announcements & messages"
        description="One notice reaches the app, WhatsApp and SMS together. Quiet hours 8 PM–8 AM, except emergencies."
        actions={
          <>
            <Segmented value={tab} onChange={setTab} options={[{ value: "announcements", label: "Announcements" }, { value: "messages", label: "Message log" }]} />
            <Button onClick={() => setCompose(true)}>
              <Megaphone className="size-4" /> New announcement
            </Button>
          </>
        }
      />
      <div className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard label="Live announcements" value={(anns.data ?? []).filter((a) => a.status === "published").length} loading={anns.isLoading} />
        <StatCard label="Messages (recent)" value={messages.length} loading={msgs.isLoading} hint={`${pct(delivered, messages.length, 0)}% delivered`} />
        <StatCard label="Failed" value={messages.filter((m) => m.status === "failed").length} loading={msgs.isLoading} hint="retried by SMS automatically" />
        <StatCard tone="ink" label="Spend" value={formatPKR(spend)} loading={msgs.isLoading} hint="WhatsApp + SMS" />
      </div>

      {tab === "announcements" ? (
        anns.isLoading ? (
          <Skeleton className="h-96" />
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {anns.data!.map((a) => (
              <article key={a.id} className={cn("card relative overflow-hidden p-5", a.status === "retracted" && "opacity-60", a.priority === "emergency" && "ring-1 ring-danger/40")}>
                {a.priority !== "normal" && <span className={cn("absolute inset-y-0 left-0 w-1", a.priority === "emergency" ? "bg-danger" : "bg-marigold-400")} />}
                <div className="mb-2 flex flex-wrap items-center gap-2 text-xs">
                  {a.pinned && <Pin className="size-3.5 text-brand" />}
                  {a.priority === "emergency" && (
                    <Badge tone="danger">
                      <AlertOctagon className="size-3" /> Emergency
                    </Badge>
                  )}
                  {a.status === "retracted" && <Badge>Retracted</Badge>}
                  <span className="text-muted">{a.audience}</span>
                  <span className="ml-auto text-muted">{relativeTime(a.publishedAt)}</span>
                </div>
                <h3 className="font-display text-lg leading-snug">{a.title}</h3>
                <p className="mt-1.5 text-[13.5px] text-muted">{a.body}</p>
                {a.requiresAck && (
                  <div className="mt-3">
                    <p className="mb-1 flex justify-between text-xs">
                      <span>Acknowledged</span>
                      <span className="tabular">
                        {a.acks ?? 0} / {a.audienceSize}
                      </span>
                    </p>
                    <Progress value={pct(a.acks ?? 0, a.audienceSize)} size="sm" />
                  </div>
                )}
                <div className="mt-4 flex items-center gap-2 text-xs text-muted">
                  {a.channels.map((c) => {
                    const I = CH_ICON[c];
                    return (
                      <span key={c} className="flex items-center gap-1 rounded-md bg-surface-2 px-2 py-0.5 capitalize">
                        <I className="size-3" /> {c}
                      </span>
                    );
                  })}
                  <span>· {a.author}</span>
                  {a.status === "published" && (
                    <Button size="xs" variant="ghost" className="ml-auto" onClick={() => setRetract(a)}>
                      <Undo2 className="size-3.5" /> Retract
                    </Button>
                  )}
                </div>
              </article>
            ))}
          </div>
        )
      ) : (
        <div className="grid gap-6 xl:grid-cols-[1fr_300px]">
          <DataTable rows={messages} columns={columns} rowKey={(m) => m.id} loading={msgs.isLoading} height={560} />
          <Section title="Spend by channel">
            {msgs.data ? (
              <>
                <Donut data={byChannel.map(([k, v]) => ({ label: k, value: v }))} format={(n) => formatPKR(n)} />
                <ul className="mt-4 space-y-1.5 text-[13px]">
                  {byChannel.map(([k, v], i) => (
                    <li key={k} className="flex items-center gap-2">
                      <span className="size-2.5 rounded-[3px]" style={{ background: SERIES[i] }} />
                      <span className="flex-1 capitalize text-muted">{k}</span>
                      <b className="tabular">{formatPKR(v)}</b>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <Skeleton className="h-48" />
            )}
          </Section>
        </div>
      )}

      <Dialog
        open={compose}
        onClose={() => setCompose(false)}
        size="lg"
        title="New announcement"
        footer={
          <>
            <span className="mr-auto text-xs text-muted">Reaches ~{audienceSize.toLocaleString()} people</span>
            <Button variant="ghost" onClick={() => setCompose(false)}>
              Cancel
            </Button>
            <Button variant={draft.priority === "emergency" ? "danger" : "primary"} disabled={!draft.title.trim() || !draft.body.trim() || !draft.channels.length || (draft.audience === "Classes" && !draft.classIds.length)} onClick={publish}>
              {draft.priority === "emergency" ? "Send emergency broadcast" : "Publish"}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field label="Title">
            <Input dir="auto" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} placeholder="e.g. School closed tomorrow due to smog" />
          </Field>
          <Field label="Message">
            <Textarea dir="auto" rows={4} value={draft.body} onChange={(e) => setDraft({ ...draft, body: e.target.value })} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Audience">
              <Select value={draft.audience} onChange={(e) => setDraft({ ...draft, audience: e.target.value })}>
                {["Whole school", "All parents", "All staff", "Classes"].map((a) => (
                  <option key={a}>{a}</option>
                ))}
              </Select>
            </Field>
            <Field label="Priority">
              <Segmented size="sm" value={draft.priority} onChange={(p) => setDraft({ ...draft, priority: p })} options={[{ value: "normal", label: "Normal" }, { value: "important", label: "Important" }, { value: "emergency", label: "Emergency" }]} className="w-full" />
            </Field>
          </div>
          {draft.audience === "Classes" && (
            <div className="flex flex-wrap gap-1.5">
              {CLASSES.map((c) => (
                <button key={c.id} onClick={() => setDraft({ ...draft, classIds: draft.classIds.includes(c.id) ? draft.classIds.filter((x) => x !== c.id) : [...draft.classIds, c.id] })} className={cn("rounded-lg border px-2.5 py-1 text-xs font-semibold", draft.classIds.includes(c.id) ? "border-brand bg-brand-soft text-brand" : "border-line text-muted")}>
                  {c.short}
                </button>
              ))}
            </div>
          )}
          <div className="flex flex-wrap items-center gap-4">
            {(["app", "whatsapp", "sms", "email"] as const).map((c) => (
              <Checkbox key={c} label={c === "app" ? "App" : c === "sms" ? "SMS" : c[0].toUpperCase() + c.slice(1)} checked={draft.channels.includes(c)} onChange={(v) => setDraft({ ...draft, channels: v ? [...draft.channels, c] : draft.channels.filter((x) => x !== c) })} />
            ))}
          </div>
          <div className="flex flex-wrap gap-6 text-[13px]">
            <label className="flex items-center gap-2">
              <Switch size="sm" checked={draft.pinned} onChange={(v) => setDraft({ ...draft, pinned: v })} /> Pin to top
            </label>
            <label className="flex items-center gap-2">
              <Switch size="sm" checked={draft.requiresAck} onChange={(v) => setDraft({ ...draft, requiresAck: v })} /> Ask parents to acknowledge
            </label>
          </div>
        </div>
      </Dialog>
      <ConfirmDialog
        open={!!retract}
        onClose={() => setRetract(null)}
        tone="danger"
        requireReason
        title="Retract this announcement?"
        body="It disappears from the portal. Messages already delivered can't be unsent; a short correction is sent instead."
        confirmLabel="Retract"
        onConfirm={async () => {
          await api.announcements.retract(retract!.id);
          toast.success("Announcement retracted");
          setRetract(null);
          invalidate("announcements");
        }}
      />
    </>
  );
}
