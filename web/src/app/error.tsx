"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Home, RotateCcw, TriangleAlert } from "lucide-react";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="grid min-h-[70vh] place-items-center bg-background px-6 py-16">
      <div className="w-full max-w-md text-center">
        <span className="mx-auto grid size-16 place-items-center rounded-2xl bg-danger/10 text-danger">
          <TriangleAlert className="size-7" />
        </span>
        <h1 className="mt-6 font-display text-[32px] font-semibold leading-tight">Something went wrong</h1>
        <p className="mt-3 text-[15px] text-muted">Nothing you entered has been lost. Try again, and if it keeps happening, tell the office with the reference below.</p>
        {error.digest && <p className="mx-auto mt-4 inline-block rounded-lg bg-surface-2 px-3 py-1.5 font-mono text-xs text-muted">Ref: {error.digest}</p>}
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <button onClick={reset} className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand px-5 py-3 font-semibold text-white transition hover:bg-brand/90">
            <RotateCcw className="size-4" /> Try again
          </button>
          <Link href="/" className="inline-flex items-center justify-center gap-2 rounded-xl border border-line bg-surface px-5 py-3 font-semibold transition hover:bg-surface-2">
            <Home className="size-4" /> Go home
          </Link>
        </div>
      </div>
    </main>
  );
}
