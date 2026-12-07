import Image from "next/image";
import type { Metadata } from "next";
import { PageHero } from "@/components/site/page-hero";
import { Reveal, SectionHeading } from "@/components/site/site-chrome";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { IMG, NEWS, slugify } from "@/lib/site-content";
import { seed } from "@/lib/data/seed";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "News & events" };

const KIND: Record<string, string> = { holiday: "bg-sage-50 text-sage-700", exam: "bg-brand-50 text-brand", ptm: "bg-marigold-50 text-marigold-700", sports: "bg-[#E7EEFB] text-[#2F5DA8]", event: "bg-[#F1E4EF] text-[#6B2D5C]", vacation: "bg-sage-50 text-sage-700" };

export default function NewsPage() {
  const events = [...seed().events].filter((e) => e.date >= "2026-12-01").sort((a, b) => a.date.localeCompare(b.date));
  return (
    <>
      <PageHero eyebrow="News & events" title={<>What&apos;s happening <em className="text-brand">at school</em></>} intro="Achievements, celebrations and the dates every family should know." image={IMG.assembly} alt="Students at a school event" />
      <section className="py-16">
        <div className="container grid gap-8 md:grid-cols-2">
          {NEWS.map((n, i) => (
            <Reveal key={n.title} delay={i * 70} className="group overflow-hidden rounded-[28px] bg-white transition-shadow hover:shadow-[0_24px_50px_-28px_rgb(14_20_36/.35)]">
              <Link href={`/news/${slugify(n.title)}`} className="block">
              <div className="relative aspect-[16/9] overflow-hidden">
                <Image src={n.image} alt={n.title} fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover transition-transform duration-700 group-hover:scale-105" />
              </div>
              <div className="p-7">
                <p className="text-[12px] font-semibold uppercase tracking-wider text-brand">
                  {n.tag} · <span className="text-ink-700/60">{formatDate(n.date)}</span>
                </p>
                <h2 className="mt-2 font-display text-2xl leading-snug text-ink-900">{n.title}</h2>
                <p className="mt-2 text-[15px] text-ink-700/75">{n.excerpt}</p>
                <span className="mt-5 inline-flex items-center gap-1.5 text-[14px] font-semibold text-brand">
                  Read the story <ArrowUpRight className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </span>
              </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>
      <section id="calendar" className="scroll-mt-24 bg-[#F3ECE2] py-24 dark:bg-ink-800">
        <div className="container">
          <SectionHeading eyebrow="School calendar" title="Dates for your diary" />
          <ul className="mt-10 divide-y divide-ink-900/10 overflow-hidden rounded-[28px] bg-paper">
            {events.map((e) => {
              const d = new Date(e.date);
              return (
                <li key={e.id} className="flex items-center gap-6 px-6 py-5 transition-colors hover:bg-white sm:px-8">
                  <div className="w-16 shrink-0 text-center">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-brand">{d.toLocaleString("en", { month: "short" })}</p>
                    <p className="font-display text-3xl leading-none text-ink-900">{d.getDate()}</p>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-ink-900">{e.title}</p>
                    <p className="text-[13.5px] text-ink-700/65">{e.endDate ? `${formatDate(e.date)} – ${formatDate(e.endDate)}` : formatDate(e.date)}{e.description ? ` · ${e.description}` : ""}</p>
                  </div>
                  <span className={`hidden rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wider sm:inline ${KIND[e.kind]}`}>{e.kind}</span>
                </li>
              );
            })}
          </ul>
        </div>
      </section>
    </>
  );
}
