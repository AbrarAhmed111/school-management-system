"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Banknote, CheckCircle2, CornerDownLeft, CreditCard, Landmark, Printer, Receipt, Search, Smartphone, Wallet } from "lucide-react";
import toast from "react-hot-toast";
import { api, labelSection, TODAY } from "@/lib/data";
import { SCHOOL } from "@/lib/data/seed";
import type { PaymentMethod } from "@/lib/data/types";
import { useData, useInvalidate, useMe } from "@/lib/hooks";
import { PageHeader, Section, StatusPill } from "@/components/ui/blocks";
import { Avatar, Badge, Button, Checkbox, EmptyState, Input, Kbd } from "@/components/ui/primitives";
import { Dialog } from "@/components/ui/overlays";
import { Crest } from "@/components/site/site-chrome";
import { QrMark } from "@/components/app/qr";
import { MONTH_SHORT } from "@/lib/domain/fees";
import { METHOD_LABEL } from "@/lib/labels";
import { cn, formatDate, formatPKR, formatTime, errorMessage } from "@/lib/utils";

const METHODS: { key: PaymentMethod; icon: typeof Banknote; key2: string }[] = [
  { key: "cash", icon: Banknote, key2: "F1" },
  { key: "cheque", icon: Landmark, key2: "F2" },
  { key: "bank", icon: Wallet, key2: "F3" },
  { key: "card", icon: CreditCard, key2: "F4" },
  { key: "easypaisa", icon: Smartphone, key2: "F5" },
];

type Lookup = NonNullable<Awaited<ReturnType<typeof api.fees.counter>>>;
type ReceiptT = Awaited<ReturnType<typeof api.fees.collect>> & { names: string[]; balanceAfter: number };

function Counter() {
  const me = useMe();
  const params = useSearchParams();
  const invalidate = useInvalidate();
  const rollRef = useRef<HTMLInputElement>(null);
  const amountRef = useRef<HTMLInputElement>(null);
  const [roll, setRoll] = useState(params.get("roll") ?? "");
  const [data, setData] = useState<Lookup | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [family, setFamily] = useState<Set<string>>(new Set());
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<PaymentMethod>("cash");
  const [reference, setReference] = useState("");
  const [busy, setBusy] = useState(false);
  const [receipt, setReceipt] = useState<ReceiptT | null>(null);
  const today = useData(["payments", TODAY], () => api.fees.payments({ date: TODAY }));
  const counter = me.activeRole === "cashier" ? "C1" : "C2";

  const lookup = useCallback(async (r: string) => {
    const n = Number(r.trim());
    if (!r.trim()) return;
    if (!Number.isInteger(n) || n <= 0) {
      setData(null);
      return setNotFound(true);
    }
    const res = await api.fees.counter(n).catch(() => null);
    setNotFound(!res);
    setData(res);
    if (res) {
      setFamily(new Set([res.student.id]));
      setAmount(String(res.balance));
      setTimeout(() => amountRef.current?.select(), 30);
    }
  }, []);

  useEffect(() => {
    if (params.get("roll")) lookup(params.get("roll")!);
    else rollRef.current?.focus();
  }, [params, lookup]);

  const due = useMemo(() => {
    if (!data) return 0;
    return data.balance + data.siblings.filter((x) => family.has(x.student.id)).reduce((a, x) => a + x.balance, 0);
  }, [data, family]);

  const toggleSibling = (id: string) => {
    setFamily((f) => {
      const n = new Set(f);
      n.has(id) ? n.delete(id) : n.add(id);
      const total = (data?.balance ?? 0) + (data?.siblings.filter((x) => n.has(x.student.id)).reduce((a, x) => a + x.balance, 0) ?? 0);
      setAmount(String(total));
      return n;
    });
  };

  const collect = async () => {
    if (!data) return;
    const amt = Math.round(Number(amount));
    if (!Number.isFinite(amt) || amt <= 0) return toast.error("Enter an amount above zero");
    if (amt > Math.max(due * 12, 500000)) return toast.error("That amount is far above what is due. Check for an extra zero.");
    if (method !== "cash" && !reference.trim()) return toast.error(`Enter the ${method === "cheque" ? "cheque number" : "transaction reference"}`);
    setBusy(true);
    try {
      const ids = [data.student.id, ...data.siblings.filter((x) => family.has(x.student.id)).map((x) => x.student.id)];
      const res = await api.fees.collect({ studentIds: ids, amount: amt, method, counter, cashier: me.name, reference });
      setReceipt({ ...res, names: [data.student.name, ...data.siblings.filter((x) => family.has(x.student.id)).map((x) => x.student.name)], balanceAfter: Math.max(0, due - amt) });
      invalidate("payments", "fees-summary", "student-profile");
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const reset = () => {
    setReceipt(null);
    setData(null);
    setRoll("");
    setAmount("");
    setReference("");
    setMethod("cash");
    setTimeout(() => rollRef.current?.focus(), 30);
  };

  // Keyboard-first: F1–F5 choose method, Esc clears, "/" jumps to roll number.
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      const m = METHODS.find((x) => x.key2 === e.key);
      if (m) {
        e.preventDefault();
        setMethod(m.key);
      } else if (e.key === "Escape" && !receipt) reset();
      else if (e.key === "/" && document.activeElement?.tagName !== "INPUT") {
        e.preventDefault();
        rollRef.current?.focus();
      }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  });

  const todayTotal = (today.data ?? []).filter((p) => p.status !== "reversed").reduce((a, p) => a + p.amount, 0);
  const open = data?.challans.filter((c) => c.total - c.paid > 0 && !["cancelled", "superseded"].includes(c.status)) ?? [];

  return (
    <>
      <PageHeader
        title="Cash counter"
        description={
          <span className="flex flex-wrap items-center gap-2">
            Counter {counter} · {me.name} · <Kbd>/</Kbd> roll no <Kbd>↵</Kbd> look up <Kbd>F1</Kbd>–<Kbd>F5</Kbd> method <Kbd>Esc</Kbd> clear
          </span>
        }
        actions={
          <div className="flex items-center gap-3 rounded-xl border border-line bg-surface px-4 py-2">
            <span className="text-xs text-muted">Today at this counter</span>
            <span className="font-display text-lg font-semibold tabular">{formatPKR(todayTotal)}</span>
            <Badge>{today.data?.length ?? 0} receipts</Badge>
          </div>
        }
      />

      <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <div className="card p-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                lookup(roll);
              }}
              className="flex gap-3"
            >
              <Input ref={rollRef} value={roll} onChange={(e) => setRoll(e.target.value.replace(/\D/g, ""))} inputMode="numeric" icon={<Search />} placeholder="Roll number" className="h-14 flex-1 font-mono text-2xl tracking-wider" />
              <Button size="lg" className="h-14 px-8">
                Look up <CornerDownLeft className="size-4" />
              </Button>
            </form>
            {notFound && <p className="mt-3 text-sm text-danger">No student with roll number {roll}. Check the challan or search by name in the directory.</p>}
          </div>

          <AnimatePresence mode="wait">
            {data ? (
              <motion.div key={data.student.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-6">
                <div className="card flex flex-wrap items-center gap-4 p-5">
                  <Avatar name={data.student.name} src={data.student.photo} size={64} />
                  <div className="min-w-0 flex-1">
                    <p className="font-display text-2xl font-semibold">{data.student.name}</p>
                    <p className="text-sm text-muted">
                      Roll <span className="font-mono font-semibold text-foreground">{data.student.rollNo}</span> · {labelSection(data.student.sectionId)} · {data.student.gender === "F" ? "d/o" : "s/o"} {data.student.fatherName}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-muted">Outstanding</p>
                    <p className={cn("font-display text-3xl font-semibold tabular", data.balance > 0 ? "text-danger" : "text-success")}>{data.balance > 0 ? formatPKR(data.balance) : "Clear"}</p>
                  </div>
                </div>

                <Section title="Unpaid challans" description="Payment is applied to the oldest month first">
                  {open.length === 0 ? (
                    <p className="flex items-center gap-2 text-sm text-success">
                      <CheckCircle2 className="size-4" /> Nothing due. Any payment becomes advance credit.
                    </p>
                  ) : (
                    <ul className="divide-y divide-line">
                      {open.map((c) => (
                        <li key={c.id} className="flex items-center gap-4 py-2.5">
                          <span className="w-24 font-semibold">{c.months.map((m) => MONTH_SHORT[Number(m.slice(5))]).join(" + ")}</span>
                          <span className="font-mono text-xs text-muted">{c.number}</span>
                          <span className="text-xs text-muted">due {formatDate(c.dueDate)}</span>
                          {c.fine > 0 && <Badge tone="warning">fine {formatPKR(c.fine)}</Badge>}
                          <StatusPill status={c.status} />
                          <span className="ml-auto font-semibold tabular">{formatPKR(c.total - c.paid)}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </Section>

                {data.siblings.length > 0 && (
                  <Section title="Pay for the family" description="One receipt covers every child you tick">
                    <ul className="space-y-2">
                      {data.siblings.map((x) => (
                        <li key={x.student.id} className="flex items-center gap-3 rounded-xl border border-line p-3">
                          <Checkbox checked={family.has(x.student.id)} onChange={() => toggleSibling(x.student.id)} />
                          <Avatar name={x.student.name} src={x.student.photo} size={32} />
                          <span className="flex-1 text-[13.5px] font-medium">
                            {x.student.name} <span className="text-muted">· {labelSection(x.student.sectionId)} · {x.student.rollNo}</span>
                          </span>
                          <span className={cn("font-semibold tabular", x.balance > 0 ? "text-danger" : "text-success")}>{x.balance > 0 ? formatPKR(x.balance) : "Clear"}</span>
                        </li>
                      ))}
                    </ul>
                  </Section>
                )}
              </motion.div>
            ) : (
              <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="card">
                <EmptyState icon={<Receipt />} title="Type a roll number and press Enter" description="Example: 9001 (Ayesha Imran, 7-B) or 9002 (her brother Hamza, 3-A)." />
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Payment panel */}
        <div className="xl:sticky xl:top-24 xl:self-start">
          <div className="card overflow-hidden">
            <div className="bg-ink-800 p-5 text-white">
              <p className="text-xs text-white/60">Amount due{family.size > 1 ? ` · ${family.size} children` : ""}</p>
              <p className="mt-1 font-display text-4xl font-semibold tabular">{formatPKR(due)}</p>
            </div>
            <div className="space-y-4 p-5">
              <div>
                <p className="mb-2 text-[13px] font-medium">Method</p>
                <div className="grid grid-cols-5 gap-1.5">
                  {METHODS.map((m) => (
                    <button key={m.key} onClick={() => setMethod(m.key)} className={cn("flex flex-col items-center gap-1 rounded-xl border py-2 text-[10.5px] font-semibold transition", method === m.key ? "border-brand bg-brand-soft text-brand" : "border-line text-muted hover:bg-surface-2")}>
                      <m.icon className="size-4" />
                      {METHOD_LABEL[m.key].split(" ")[0]}
                      <span className="text-[9px] font-normal opacity-60">{m.key2}</span>
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <p className="mb-2 text-[13px] font-medium">Amount received</p>
                <Input
                  ref={amountRef}
                  value={amount}
                  onChange={(e) => setAmount(e.target.value.replace(/\D/g, ""))}
                  onKeyDown={(e) => e.key === "Enter" && collect()}
                  inputMode="numeric"
                  disabled={!data}
                  className="h-14 text-right font-display text-2xl tabular"
                  icon={<span className="text-xs font-semibold">PKR</span>}
                />
                <div className="mt-2 flex gap-1.5">
                  {[due, Math.ceil(due / 2), 5000, 10000].filter((v, i, a) => v > 0 && a.indexOf(v) === i).map((v) => (
                    <button key={v} disabled={!data} onClick={() => setAmount(String(v))} className="rounded-lg bg-surface-2 px-2 py-1 text-[11px] font-semibold tabular text-muted hover:text-foreground disabled:opacity-40">
                      {formatPKR(v, { compact: true })}
                    </button>
                  ))}
                </div>
                {data && Number(amount) > due && <p className="mt-2 text-xs text-info">{formatPKR(Number(amount) - due)} will be kept as advance credit.</p>}
                {data && Number(amount) > 0 && Number(amount) < due && <p className="mt-2 text-xs text-warning">Part payment — {formatPKR(due - Number(amount))} stays outstanding.</p>}
              </div>
              {method !== "cash" && (
                <div>
                  <p className="mb-2 text-[13px] font-medium">{method === "cheque" ? "Cheque number & bank" : "Transaction reference"}</p>
                  <Input value={reference} onChange={(e) => setReference(e.target.value)} placeholder={method === "cheque" ? "004512 · HBL" : "TID / slip no."} />
                </div>
              )}
              <Button size="lg" className="w-full" disabled={!data || !amount} loading={busy} onClick={collect}>
                Collect & print receipt <Kbd>↵</Kbd>
              </Button>
            </div>
          </div>

          <Section title="Recent receipts" className="mt-6">
            <ul className="-my-2 divide-y divide-line">
              {(today.data ?? []).slice(0, 6).map((p) => (
                <li key={p.id} className="flex items-center gap-3 py-2 text-[13px]">
                  <span className="font-mono text-xs">{p.receiptNo}</span>
                  <span className="text-xs text-muted">{formatTime(p.at)}</span>
                  <span className="ml-auto font-semibold tabular">{formatPKR(p.amount)}</span>
                </li>
              ))}
              {today.data?.length === 0 && <li className="py-3 text-sm text-muted">No receipts yet today.</li>}
            </ul>
          </Section>
        </div>
      </div>

      <Dialog
        open={!!receipt}
        onClose={reset}
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={reset}>
              Next student
            </Button>
            <Button onClick={() => window.print()}>
              <Printer className="size-4" /> Print
            </Button>
          </>
        }
      >
        {receipt && (
          <div className="print-area rounded-xl border border-dashed border-line p-5 font-mono text-[12px]">
            <div className="text-center font-sans">
              <Crest className="mx-auto h-9 w-8" />
              <p className="mt-1 font-display text-base">{SCHOOL.name}</p>
              <p className="text-[10px] text-muted">Fee receipt · Counter {receipt.payment.counter}</p>
            </div>
            <div className="my-4 border-y border-dashed border-line py-3">
              <Row k="Receipt" v={receipt.payment.receiptNo} />
              <Row k="Date" v={`${formatDate(receipt.payment.at)} ${formatTime(receipt.payment.at)}`} />
              <Row k="Student" v={receipt.names.join(", ")} />
              <Row k="Method" v={METHOD_LABEL[receipt.payment.method]} />
            </div>
            {receipt.allocations.map((a, i) => (
              <Row key={i} k={`${MONTH_SHORT[Number(a.monthKey.slice(5))]} ${a.monthKey.slice(0, 4)}`} v={formatPKR(a.amount)} />
            ))}
            {receipt.advanceCredit > 0 && <Row k="Advance credit" v={formatPKR(receipt.advanceCredit)} />}
            <div className="mt-3 border-t border-dashed border-line pt-3 text-sm font-bold">
              <Row k="Received" v={formatPKR(receipt.payment.amount)} />
            </div>
            <Row k="Balance after" v={formatPKR(receipt.balanceAfter)} />
            <div className="mt-4 flex items-center justify-between font-sans text-[10px] text-muted">
              <span>
                Cashier: {receipt.payment.collectedBy}
                <br />
                Receipt also sent on WhatsApp
              </span>
              <QrMark value={receipt.payment.receiptNo} size={52} />
            </div>
          </div>
        )}
      </Dialog>
    </>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <p className="flex justify-between gap-4 py-0.5">
      <span className="text-muted">{k}</span>
      <span className="text-right">{v}</span>
    </p>
  );
}

export default function Page() {
  return (
    <Suspense>
      <Counter />
    </Suspense>
  );
}

