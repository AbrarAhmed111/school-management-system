"use client";

import { useMemo, useState } from "react";
import { Download, Lock, Search, ShieldAlert } from "lucide-react";
import { api } from "@/lib/data";
import type { AuditEntry } from "@/lib/data/types";
import { useData } from "@/lib/hooks";
import { PageHeader, StatCard } from "@/components/ui/blocks";
import { DataTable, type Column } from "@/components/ui/data-table";
import { Badge, Button, Input, Segmented } from "@/components/ui/primitives";
import { Drawer } from "@/components/ui/overlays";
import { KeyValue } from "@/components/ui/blocks";
import { downloadCSV, formatDate, formatTime, normalizeName } from "@/lib/utils";

export default function AuditPage() {
  const log = useData(["audit"], api.audit.list);
  const [q, setQ] = useState("");
  const [only, setOnly] = useState<"all" | "sensitive">("all");
  const [open, setOpen] = useState<AuditEntry | null>(null);
  const rows = useMemo(() => {
    const nq = normalizeName(q);
    return (log.data ?? []).filter((a) => (only === "all" || a.sensitive) && (!nq || normalizeName(`${a.actor} ${a.action} ${a.entityId} ${a.reason ?? ""}`).includes(nq))).sort((a, b) => b.at.localeCompare(a.at));
  }, [log.data, q, only]);
  const all = log.data ?? [];

  const columns: Column<AuditEntry>[] = [
    { key: "at", header: "When", width: "150px", sort: (a) => a.at, cell: (a) => <span className="text-xs tabular text-muted">{formatDate(a.at)} {formatTime(a.at)}</span> },
    {
      key: "who",
      header: "Who",
      width: "minmax(160px,1.4fr)",
      cell: (a) => (
        <span className="min-w-0">
          <span className="block truncate text-[13px] font-semibold">{a.actor}</span>
          <span className="text-xs text-muted">{a.role}</span>
        </span>
      ),
    },
    {
      key: "act",
      header: "Action",
      width: "190px",
      cell: (a) => (
        <span className="flex items-center gap-1.5">
          {a.sensitive && <ShieldAlert className="size-3.5 text-danger" />}
          <code className="truncate rounded bg-surface-2 px-1.5 py-0.5 text-[11.5px]">{a.action}</code>
        </span>
      ),
    },
    { key: "e", header: "Record", width: "minmax(160px,1.4fr)", hideBelow: "md", cell: (a) => <span className="truncate text-[13px]">{a.entityId}</span> },
    { key: "c", header: "Change", width: "minmax(140px,1.2fr)", hideBelow: "lg", cell: (a) => <span className="truncate text-xs text-muted">{a.before ? `${a.before} → ` : ""}{a.after ?? ""}</span> },
    { key: "ip", header: "IP", width: "120px", hideBelow: "lg", cell: (a) => <span className="font-mono text-[11px] text-muted">{a.ip}</span> },
  ];

  return (
    <>
      <PageHeader
        title="Audit log"
        description={
          <span className="flex items-center gap-1.5">
            <Lock className="size-3.5" /> Append-only. Nobody — including the owner — can edit or delete an entry.
          </span>
        }
        actions={
          <Button variant="secondary" size="sm" onClick={() => downloadCSV("audit-log.csv", [["At", "Actor", "Role", "Action", "Entity", "Record", "Before", "After", "Reason", "IP"], ...rows.map((a) => [a.at, a.actor, a.role, a.action, a.entity, a.entityId, a.before ?? "", a.after ?? "", a.reason ?? "", a.ip])])}>
            <Download className="size-4" /> Export
          </Button>
        }
      />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatCard label="Entries" value={all.length} loading={log.isLoading} />
        <StatCard tone="brand" label="Sensitive events" value={all.filter((a) => a.sensitive).length} loading={log.isLoading} hint="emailed to the principal" />
        <StatCard label="Failed logins (24h)" value={all.filter((a) => a.action === "login.failed").length} loading={log.isLoading} />
      </div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Input value={q} onChange={(e) => setQ(e.target.value)} icon={<Search />} placeholder="Search person, action or record" className="w-80" />
        <Segmented size="sm" value={only} onChange={setOnly} options={[{ value: "all", label: "All" }, { value: "sensitive", label: "Sensitive only" }]} />
      </div>
      <DataTable rows={rows} columns={columns} rowKey={(a) => a.id} loading={log.isLoading} onRowClick={setOpen} height="calc(100vh - 380px)" rowHeight={56} />
      <Drawer open={!!open} onClose={() => setOpen(null)} title={open?.action} description={open ? `${formatDate(open.at)} ${formatTime(open.at)}` : ""}>
        {open && (
          <div className="space-y-4">
            {open.sensitive && <Badge tone="danger">Sensitive event</Badge>}
            <KeyValue
              items={[
                { label: "Actor", value: open.actor },
                { label: "Role", value: open.role },
                { label: "Entity", value: open.entity },
                { label: "Record", value: open.entityId },
                { label: "Before", value: open.before ?? "—" },
                { label: "After", value: open.after ?? "—" },
                { label: "IP address", value: open.ip },
              ]}
            />
            {open.reason && (
              <div className="rounded-xl bg-surface-2 p-4 text-[13px]">
                <p className="mb-1 text-xs text-muted">Reason given</p>
                <p className="italic">“{open.reason}”</p>
              </div>
            )}
          </div>
        )}
      </Drawer>
    </>
  );
}
