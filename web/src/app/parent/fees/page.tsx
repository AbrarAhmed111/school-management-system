"use client";

import { useState } from "react";
import { CheckCircle2, CreditCard, Loader2, Lock, Receipt, Smartphone } from "lucide-react";
import toast from "react-hot-toast";
import { api } from "@/lib/data";
import type { PaymentMethod } from "@/lib/data/types";
import { useData, useInvalidate } from "@/lib/hooks";
import { MONTH_LONG } from "@/lib/domain/fees";
import { PageHeader, StatusPill } from "@/components/ui/blocks";
import { Button, Skeleton } from "@/components/ui/primitives";
import { Dialog } from "@/components/ui/overlays";
import { ChildPicker, NoChildren, useChildren } from "@/components/app/child-picker";
import { cn, formatDate, formatPKR } from "@/lib/utils";

const METHODS: { v: PaymentMethod; label: string; hint: string }[] = [
  { v: "1bill", label: "1Bill / PSID", hint: "Any bank app — use the consumer number" },
  { v: "easypaisa", label: "Easypaisa", hint: "Wallet or OTC" },
  { v: "jazzcash", label: "JazzCash", hint: "Wallet or OTC" },
  { v: "card", label: "Debit / credit card", hint: "Secure gateway page" },
];

export default function ParentFees() {
  const { kids, child, select } = useChildren();
  const invalidate = useInvalidate();
  const challans = useData(["challans", child?.id], () => api.fees.challans(child!.id), { enabled: !!child });
  const [pay, setPay] = useState(false);
  const [method, setMethod] = useState<PaymentMethod>("1bill");
  const [stage, setStage] = useState<"choose" | "processing" | "done">("choose");
  const [receipt, setReceipt] = useState<string | null>(null);

  const list = [...(challans.data ?? [])].filter((c) => !["cancelled", "superseded"].includes(c.status)).reverse();
  const due = list.filter((c) => c.status === "issued" || c.status === "partially_paid");
  const total = due.reduce((a, c) => a + c.total - c.paid, 0);

  const doPay = async () => {
    if (!child || total <= 0 || stage === "processing") return;
    setStage("processing");
    try {
      await new Promise((r) => setTimeout(r, 1400));
      const r = await api.fees.collect({ studentIds: [child.id], amount: total, method, counter: "ON", cashier: "Online gateway" });
      setReceipt(r.payment.receiptNo);
      setStage("done");
      invalidate("challans", "student-profile", "fees-summary", "payments");
      toast.success("Payment received");
    } catch {
      setStage("choose");
      toast.error("The payment didn't go through. No money was taken — please try again.");
    }
  };

  if (!child) return <NoChildren title="Fees" />;
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Fees" description="Challans, payments and receipts. Fees never stop your child's result or admit card." />
      <ChildPicker kids={kids} child={child} onSelect={select} />
      <div className={cn("mb-6 rounded-2xl p-6", total > 0 ? "bg-brand text-white" : "bg-success/10")}>
        {challans.isLoading ? (
          <Skeleton className="h-16 bg-white/20" />
        ) : total > 0 ? (
          <div className="flex flex-wrap items-end gap-4">
            <div className="mr-auto">
              <p className="text-sm text-white/80">Amount due for {child?.name.split(" ")[0]}</p>
              <p className="font-display text-4xl tabular">{formatPKR(total)}</p>
              <p className="text-sm text-white/80">
                {due.length} challan{due.length > 1 ? "s" : ""} · due {formatDate(due[0].dueDate)}
              </p>
            </div>
            <Button className="bg-white text-brand hover:bg-white/90" onClick={() => (setStage("choose"), setPay(true))}>
              <CreditCard className="size-4" /> Pay now
            </Button>
          </div>
        ) : (
          <p className="flex items-center gap-2 font-display text-xl text-success">
            <CheckCircle2 className="size-6" /> All fees paid. Thank you!
          </p>
        )}
      </div>
      <h2 className="mb-3 font-display text-lg">Challans</h2>
      {challans.isLoading ? (
        <Skeleton className="h-60" />
      ) : (
        <ul className="card divide-y divide-line">
          {list.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
              <Receipt className="size-4 text-muted" />
              <div className="min-w-0 flex-1">
                <p className="text-[14px] font-semibold">{c.months.map((m) => MONTH_LONG[Number(m.slice(5))]).join(" + ")}</p>
                <p className="font-mono text-[11px] text-muted">
                  {c.number} · 1Bill {c.consumerNo}
                </p>
              </div>
              <span className="font-semibold tabular">{formatPKR(c.total)}</span>
              <StatusPill status={c.status} />
            </li>
          ))}
        </ul>
      )}

      <Dialog open={pay} onClose={() => stage !== "processing" && setPay(false)} title={stage === "done" ? "Payment successful" : `Pay ${formatPKR(total)}`} description={stage === "choose" ? "You'll finish on the payment provider's secure page. We never see your card or PIN." : undefined}>
        {stage === "choose" && (
          <div className="space-y-2">
            {METHODS.map((m) => (
              <button key={m.v} onClick={() => setMethod(m.v)} className={cn("flex w-full items-center gap-3 rounded-xl border p-3 text-left transition", method === m.v ? "border-brand bg-brand-soft" : "border-line hover:bg-surface-2")}>
                <Smartphone className="size-5 text-muted" />
                <span className="flex-1">
                  <span className="block text-[14px] font-semibold">{m.label}</span>
                  <span className="text-xs text-muted">{m.hint}</span>
                </span>
                <span className={cn("size-4 rounded-full border-2", method === m.v ? "border-brand bg-brand" : "border-line")} />
              </button>
            ))}
            <Button className="mt-3 w-full" onClick={doPay}>
              <Lock className="size-4" /> Continue to secure payment
            </Button>
            <p className="text-center text-[11px] text-muted">Demo mode: no money moves. Connect a gateway in Settings to go live.</p>
          </div>
        )}
        {stage === "processing" && (
          <div className="flex flex-col items-center gap-3 py-10 text-sm text-muted">
            <Loader2 className="size-8 animate-spin text-brand" /> Waiting for confirmation from the provider…
          </div>
        )}
        {stage === "done" && (
          <div className="flex flex-col items-center gap-2 py-6 text-center">
            <CheckCircle2 className="size-12 text-success" />
            <p className="font-display text-xl">{formatPKR(total || 0)} received</p>
            <p className="text-sm text-muted">Receipt {receipt} · also sent on WhatsApp</p>
            <Button className="mt-4" onClick={() => setPay(false)}>
              Done
            </Button>
          </div>
        )}
      </Dialog>
    </div>
  );
}
