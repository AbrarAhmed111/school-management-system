"use client";

import { useState } from "react";
import { Check, Lock, Minus } from "lucide-react";
import toast from "react-hot-toast";
import { FEATURES, PRESETS, type Entitlement } from "@/lib/features";
import { PLANS, TENANTS } from "@/lib/platform";
import { PageHeader, Section } from "@/components/ui/blocks";
import { Badge, Button, Select } from "@/components/ui/primitives";
import { cn, formatPKR } from "@/lib/utils";

const PLAN_KEYS = { Essentials: PRESETS.essentials, Standard: PRESETS.standard, Complete: PRESETS.complete };
const ENT_LABEL: Record<Entitlement, string> = { granted: "Granted", locked_on: "Locked on", trial: "Trial", not_granted_visible: "Upsell (visible)", not_granted_hidden: "Hidden" };

export default function PlatformPlans() {
  const [tenant, setTenant] = useState(TENANTS[1].id);
  const t = TENANTS.find((x) => x.id === tenant)!;
  const [overrides, setOverrides] = useState<Record<string, Record<string, Entitlement>>>({});
  const ent = (key: string): Entitlement => overrides[tenant]?.[key] ?? (key === "audit" ? "locked_on" : PLAN_KEYS[t.plan].includes(key) ? "granted" : "not_granted_visible");

  return (
    <>
      <PageHeader title="Plans & entitlements" description="What each plan includes, and per-school overrides. The school's own switches work inside what you grant." />
      <div className="mb-8 grid gap-4 lg:grid-cols-3">
        {PLANS.map((p) => (
          <div key={p.name} className={cn("card p-6", p.name === "Standard" && "ring-2 ring-brand")}>
            <div className="flex items-center justify-between">
              <p className="font-display text-xl">{p.name}</p>
              {p.name === "Standard" && <Badge tone="info">Most schools</Badge>}
            </div>
            <p className="mt-2 font-display text-3xl">
              {formatPKR(p.price)}
              <span className="text-sm text-muted"> /student/month</span>
            </p>
            <p className="mt-2 text-[13px] text-muted">{p.blurb}</p>
            <p className="mt-4 text-xs text-muted">
              {PLAN_KEYS[p.name].length} modules · {p.messages.toLocaleString()} messages included
            </p>
            <p className="mt-1 text-xs text-muted">{TENANTS.filter((x) => x.plan === p.name).length} schools</p>
          </div>
        ))}
      </div>
      <Section
        title="Per-school entitlements"
        action={
          <Select value={tenant} onChange={(e) => setTenant(e.target.value)} className="h-8 w-64 text-xs">
            {TENANTS.map((x) => (
              <option key={x.id} value={x.id}>
                {x.name}
              </option>
            ))}
          </Select>
        }
      >
        <p className="mb-4 text-sm text-muted">
          {t.name} is on <b>{t.plan}</b>.
        </p>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-[13px]">
            <thead>
              <tr className="border-b border-line text-left text-[11.5px] uppercase tracking-wide text-muted">
                <th className="py-2 font-semibold">Module</th>
                {PLANS.map((p) => (
                  <th key={p.name} className="w-24 text-center font-semibold">
                    {p.name}
                  </th>
                ))}
                <th className="w-48 font-semibold">This school</th>
              </tr>
            </thead>
            <tbody>
              {FEATURES.map((f) => (
                <tr key={f.key} className="border-b border-line/60 last:border-0">
                  <td className="py-2">
                    <span className="font-medium">{f.label}</span> <span className="font-mono text-[10.5px] text-muted">{f.module}</span>
                  </td>
                  {PLANS.map((p) => (
                    <td key={p.name} className="text-center">
                      {f.key === "audit" ? <Lock className="mx-auto size-3.5 text-muted" /> : PLAN_KEYS[p.name].includes(f.key) ? <Check className="mx-auto size-4 text-success" /> : <Minus className="mx-auto size-4 text-muted/50" />}
                    </td>
                  ))}
                  <td>
                    {f.key === "audit" ? (
                      <Badge>Locked on</Badge>
                    ) : (
                      <Select value={ent(f.key)} onChange={(e) => setOverrides((o) => ({ ...o, [tenant]: { ...(o[tenant] ?? {}), [f.key]: e.target.value as Entitlement } }))} className="h-8 text-xs">
                        {(["granted", "trial", "not_granted_visible", "not_granted_hidden"] as Entitlement[]).map((x) => (
                          <option key={x} value={x}>
                            {ENT_LABEL[x]}
                          </option>
                        ))}
                      </Select>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Button className="mt-4" disabled={!overrides[tenant]} onClick={() => (toast.success(`Entitlements saved for ${t.name}`), setOverrides((o) => ({ ...o, [tenant]: o[tenant] })))}>
          Save entitlements
        </Button>
      </Section>
    </>
  );
}
