import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const pkr = new Intl.NumberFormat("en-PK", { maximumFractionDigits: 0 });

/** PKR 12,500 — whole rupees only (D3). */
export function formatPKR(amount: number, opts: { sign?: boolean; compact?: boolean } = {}) {
  const n = Math.round(amount);
  if (opts.compact) {
    const abs = Math.abs(n);
    const s = abs >= 10_000_000 ? `${(abs / 10_000_000).toFixed(2)} Cr` : abs >= 100_000 ? `${(abs / 100_000).toFixed(2)} L` : abs >= 1000 ? `${(abs / 1000).toFixed(1)}k` : `${abs}`;
    return `${n < 0 ? "−" : opts.sign && n > 0 ? "+" : ""}PKR ${s}`;
  }
  return `${n < 0 ? "−" : opts.sign && n > 0 ? "+" : ""}PKR ${pkr.format(Math.abs(n))}`;
}

export function formatNumber(n: number) {
  return pkr.format(n);
}

/** 13 digits stored, displayed 35202-1234567-1 */
export function formatCNIC(raw: string) {
  const d = (raw || "").replace(/\D/g, "");
  if (d.length !== 13) return raw;
  return `${d.slice(0, 5)}-${d.slice(5, 12)}-${d.slice(12)}`;
}

/** Normalise to 03XXXXXXXXX; returns null when ambiguous. */
export function normalizePhone(raw: string): string | null {
  let d = (raw || "").replace(/\D/g, "");
  if (d.startsWith("92") && d.length === 12) d = "0" + d.slice(2);
  if (d.length === 10 && d.startsWith("3")) d = "0" + d;
  return /^03\d{9}$/.test(d) ? d : null;
}

export function formatPhone(raw: string) {
  const d = normalizePhone(raw);
  return d ? `${d.slice(0, 4)}-${d.slice(4)}` : raw;
}

export function maskPhone(raw: string) {
  const d = normalizePhone(raw) ?? raw;
  return `${d.slice(0, 4)}-•••${d.slice(-4)}`;
}

const dateFmt = new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "Asia/Karachi" });
const shortFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "Asia/Karachi" });
const timeFmt = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hour12: true, timeZone: "Asia/Karachi" });

export const formatDate = (d: string | Date) => dateFmt.format(typeof d === "string" ? new Date(d) : d);
export const formatShortDate = (d: string | Date) => shortFmt.format(typeof d === "string" ? new Date(d) : d);
export const formatTime = (d: string | Date) => timeFmt.format(typeof d === "string" ? new Date(d) : d);

export function relativeTime(d: string | Date) {
  const t = typeof d === "string" ? new Date(d).getTime() : d.getTime();
  const diff = (Date.now() - t) / 1000;
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 86400 * 7) return `${Math.floor(diff / 86400)}d ago`;
  return formatShortDate(d);
}

export function initials(name: string) {
  return name
    .replace(/^(Muhammad|Mohammad|M\.)\s+/i, "")
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();
}

export function pct(n: number, d: number, digits = 1) {
  if (!d) return 0;
  return Math.round((n / d) * 100 * 10 ** digits) / 10 ** digits;
}

export function toISODate(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

/** Simple fuzzy normaliser for Muhammad / Mohammad / M. spelling variants. */
export function normalizeName(s: string) {
  return s
    .toLowerCase()
    .replace(/\b(muhammad|mohammad|mohammed|muhammed|m\.)\s*/g, "m ")
    .replace(/[^a-z0-9؀-ۿ ]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function downloadCSV(filename: string, rows: (string | number)[][]) {
  const csv = rows
    .map((r) => r.map((c) => (typeof c === "number" ? c : `"${String(c ?? "").replace(/"/g, '""')}"`)).join(","))
    .join("\n");
  const blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Human message for a failed save. Keeps technical detail out of the toast. */
export function errorMessage(e: unknown, fallback = "Couldn't save. Check your connection and try again.") {
  if (e && typeof e === "object" && "message" in e && typeof (e as { message: unknown }).message === "string") {
    const m = (e as { message: string }).message;
    if (m.length < 140 && !/fetch|network|undefined|null|TypeError/i.test(m)) return m;
  }
  return fallback;
}
