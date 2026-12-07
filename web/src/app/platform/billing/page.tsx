"use client";

import { Download, Send } from "lucide-react";
import toast from "react-hot-toast";
import { PLANS, TENANTS } from "@/lib/platform";
import { PageHeader, Section, StatCard, StatusPill } from "@/components/ui/blocks";
import { Button } from "@/components/ui/primitives";
import { BarList, ColumnChart, SERIES } from "@/components/ui/charts";
import { downloadCSV, formatPKR } from "@/lib/utils";

export default function PlatformBilling() {
  const billable = TENANTS.filter((t) => t.status === "active");
  const invoices = billable.map((t, i) => {
    const plan = PLANS.find((p) => p.name === t.plan)!;
    const overage = Math.max(0, t.messagesThisMonth - plan.messages) * 2;
    return { tenant: t, base: t.students * plan.price, overage, total: t.students * plan.price + overage, status: i === 3 ? "overdue" : i === 1 ? "issued" : "paid" };
  });
  const total = invoices.reduce((a, i) => a + i.total, 0);

  return (
    <>
      <PageHeader
        title="Billing & usage"
        description="December 2026 invoices. Messaging above the plan allowance is billed at cost + PKR 2."
        actions={
          <Button variant="secondary" size="sm" onClick={() => downloadCSV("platform-invoices-2026-12.csv", [["School", "Plan", "Students", "Base", "Overage", "Total", "Status"], ...invoices.map((i) => [i.tenant.name, i.tenant.plan, i.tenant.students, i.base, i.overage, i.total, i.status])])}>
            <Download className="size-4" /> Export
          </Button>
        }
      />
      <div className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard tone="brand" label="Invoiced (Dec)" value={formatPKR(total, { compact: true })} />
        <StatCard label="Collected" value={formatPKR(invoices.filter((i) => i.status === "paid").reduce((a, i) => a + i.total, 0), { compact: true })} />
        <StatCard label="Overdue" value={invoices.filter((i) => i.status === "overdue").length} hint="reminder sent day 7" />
        <StatCard label="Message overage" value={formatPKR(invoices.reduce((a, i) => a + i.overage, 0))} />
      </div>
      <div className="mb-6 grid gap-6 xl:grid-cols-2">
        <Section title="Invoice by school">
          <ColumnChart height={210} data={invoices.map((i) => ({ label: i.tenant.name.split(" ")[0], sub: i.tenant.name, values: [i.base, i.overage] }))} series={[{ label: "Plan", color: SERIES[0] }, { label: "Overage", color: SERIES[2] }]} stacked format={(n) => formatPKR(n, { compact: true })} />
        </Section>
        <Section title="Messages this month">
          <BarList items={[...TENANTS].sort((a, b) => b.messagesThisMonth - a.messagesThisMonth).slice(0, 6).map((t) => ({ label: t.name, value: t.messagesThisMonth }))} format={(n) => n.toLocaleString()} />
        </Section>
      </div>
      <div className="card divide-y divide-line">
        {invoices.map((i) => (
          <div key={i.tenant.id} className="flex flex-wrap items-center gap-4 px-5 py-3 text-[13px]">
            <span className="min-w-48 flex-1 font-semibold">{i.tenant.name}</span>
            <span className="text-muted">
              {i.tenant.students.toLocaleString()} × {formatPKR(PLANS.find((p) => p.name === i.tenant.plan)!.price)}
            </span>
            <span className="w-28 text-right font-semibold tabular">{formatPKR(i.total)}</span>
            <StatusPill status={i.status} />
            {i.status !== "paid" && (
              <Button size="xs" variant="ghost" onClick={() => toast.success(`Reminder sent to ${i.tenant.owner}`)}>
                <Send className="size-3.5" /> Remind
              </Button>
            )}
          </div>
        ))}
      </div>
    </>
  );
}
