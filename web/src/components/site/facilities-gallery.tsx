"use client";

import Image from "next/image";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, X } from "lucide-react";
import { FACILITIES, type Facility } from "@/lib/site-content";
import { cn } from "@/lib/utils";

const GROUPS = ["All", "Learning", "Sports & play", "Care & safety"] as const;

/**
 * "Inside Our School" — an editorial mosaic, not identical cards.
 * Tiles vary in size by importance; captions slide up on hover; click opens a detail lightbox.
 */
export function FacilitiesGallery({ limit }: { limit?: number }) {
  const [group, setGroup] = useState<(typeof GROUPS)[number]>("All");
  const [active, setActive] = useState<Facility | null>(null);
  const list = FACILITIES.filter((f) => group === "All" || f.group === group).slice(0, limit);
  const span = (i: number) => {
    if (group !== "All") return i === 0 ? "md:col-span-2 md:row-span-2" : "";
    return ["md:col-span-2 md:row-span-2", "", "md:row-span-2", "", "md:col-span-2", "", "", "md:col-span-2", "", "md:row-span-2", "", ""][i] ?? "";
  };

  return (
    <div>
      <div className="mb-8 flex flex-wrap gap-2">
        {GROUPS.map((g) => (
          <button key={g} onClick={() => setGroup(g)} className={cn("relative rounded-full px-4 py-2 text-[13px] font-semibold transition-colors", group === g ? "text-white" : "bg-white/60 text-ink-700 hover:bg-white dark:bg-white/5 dark:text-white/80")}>
            {group === g && <motion.span layoutId="fac-pill" className="absolute inset-0 rounded-full bg-ink-900 dark:bg-brand" transition={{ type: "spring", stiffness: 500, damping: 40 }} />}
            <span className="relative">{g}</span>
          </button>
        ))}
      </div>
      <motion.div layout className="grid auto-rows-[220px] grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-4">
        <AnimatePresence mode="popLayout">
          {list.map((f, i) => (
            <motion.button
              layout
              key={f.key}
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.35, ease: [0.2, 0.7, 0.2, 1] }}
              onClick={() => setActive(f)}
              className={cn("group relative overflow-hidden rounded-3xl text-left focus-visible:outline-offset-4", span(i))}
            >
              <Image src={f.image} alt={f.title} fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover transition-transform duration-[900ms] ease-out group-hover:scale-[1.06]" />
              <div className="absolute inset-0 bg-gradient-to-t from-ink-900/85 via-ink-900/20 to-transparent" />
              {f.stat && <span className="absolute left-4 top-4 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-ink-900 backdrop-blur">{f.stat}</span>}
              <div className="absolute inset-x-0 bottom-0 p-5 text-white">
                <p className="text-[10.5px] font-semibold uppercase tracking-[0.2em] text-marigold">{f.group}</p>
                <h3 className="mt-1 font-display text-[22px] leading-tight">{f.title}</h3>
                <p className="mt-1 max-h-0 overflow-hidden text-[13.5px] text-white/80 opacity-0 transition-all duration-500 group-hover:max-h-16 group-hover:opacity-100">{f.caption}</p>
              </div>
              <span className="absolute right-4 top-4 grid size-9 translate-y-2 place-items-center rounded-full bg-white text-ink-900 opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
                <ArrowRight className="size-4 -rotate-45" />
              </span>
            </motion.button>
          ))}
        </AnimatePresence>
      </motion.div>

      <AnimatePresence>
        {active && (
          <motion.div className="fixed inset-0 z-[95] flex items-center justify-center bg-ink-900/80 p-4 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setActive(null)}>
            <motion.div onClick={(e) => e.stopPropagation()} initial={{ y: 24, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 24, opacity: 0 }} transition={{ type: "spring", stiffness: 300, damping: 30 }} className="grid w-full max-w-4xl overflow-hidden rounded-3xl bg-paper md:grid-cols-[1.2fr_1fr]">
              <div className="relative aspect-[4/3] md:aspect-auto">
                <Image src={active.image} alt={active.title} fill sizes="600px" className="object-cover" />
              </div>
              <div className="relative p-8">
                <button onClick={() => setActive(null)} className="absolute right-4 top-4 grid size-9 place-items-center rounded-full bg-ink-900/5 hover:bg-ink-900/10" aria-label="Close">
                  <X className="size-4" />
                </button>
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-brand">{active.group}</p>
                <h3 className="mt-2 font-display text-3xl leading-tight text-ink-900">{active.title}</h3>
                <p className="mt-2 font-medium text-ink-700">{active.caption}</p>
                <p className="mt-4 text-[15px] leading-relaxed text-ink-700/80">{active.detail}</p>
                {active.stat && <p className="mt-6 inline-block rounded-full bg-brand-50 px-3 py-1 text-sm font-semibold text-brand">{active.stat}</p>}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
