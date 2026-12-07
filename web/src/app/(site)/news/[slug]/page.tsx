import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArrowLeft, ArrowRight, CalendarDays, Clock, PenLine } from "lucide-react";
import { Reveal, SocialIcons } from "@/components/site/site-chrome";
import { NEWS, NEWS_BODY, slugify } from "@/lib/site-content";
import { formatDate } from "@/lib/utils";

export function generateStaticParams() {
  return NEWS.map((n) => ({ slug: slugify(n.title) }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const n = NEWS.find((x) => slugify(x.title) === slug);
  if (!n) return { title: "News" };
  return { title: n.title, description: n.excerpt, openGraph: { title: n.title, description: n.excerpt, images: [n.image] } };
}

export default async function ArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const idx = NEWS.findIndex((x) => slugify(x.title) === slug);
  if (idx < 0) notFound();
  const n = NEWS[idx];
  const body = NEWS_BODY[slug];
  const next = NEWS[(idx + 1) % NEWS.length];

  return (
    <article>
      <header className="relative -mt-[72px] pt-[72px]">
        <div className="container max-w-4xl pb-10 pt-12">
          <Link href="/news" className="group flex w-fit items-center gap-1.5 text-[13px] font-semibold text-ink-700/70 hover:text-brand">
            <ArrowLeft className="size-4 transition-transform group-hover:-translate-x-0.5" /> All news
          </Link>
          <p className="mt-8 inline-flex rounded-full bg-brand/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.18em] text-brand">{n.tag}</p>
          <h1 className="mt-5 animate-fade-up font-display text-[38px] font-medium leading-[1.08] tracking-[-0.02em] text-ink-900 sm:text-[54px]">{n.title}</h1>
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-[13.5px] text-ink-700/65">
            <span className="inline-flex items-center gap-1.5"><CalendarDays className="size-4" /> {formatDate(n.date)}</span>
            {body && <span className="inline-flex items-center gap-1.5"><PenLine className="size-4" /> {body.author}</span>}
            {body && <span className="inline-flex items-center gap-1.5"><Clock className="size-4" /> {body.read}</span>}
          </div>
        </div>
        <div className="container max-w-6xl">
          <div className="relative aspect-[21/10] overflow-hidden rounded-[32px] shadow-[0_30px_60px_-30px_rgb(14_20_36/.45)]">
            <Image src={n.image} alt={n.title} fill priority sizes="(min-width: 1280px) 1150px, 100vw" className="object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-ink-900/30 to-transparent" />
          </div>
        </div>
      </header>

      <div className="container grid max-w-6xl gap-12 py-16 lg:grid-cols-[1fr_260px]">
        <div className="max-w-2xl">
          <p className="font-display text-[22px] leading-relaxed text-ink-900">{n.excerpt}</p>
          <div className="mt-8 space-y-5 text-[17px] leading-[1.75] text-ink-700/85">
            {(body?.body ?? []).map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
          {body && (
            <div className="mt-12 grid grid-cols-3 gap-3">
              {body.gallery.map((g, i) => (
                <Reveal key={g} delay={i * 70} className={`relative overflow-hidden rounded-2xl ${i === 0 ? "col-span-2 row-span-2 aspect-[4/3]" : "aspect-square"}`}>
                  <Image src={g} alt="" fill sizes="(min-width: 768px) 400px, 50vw" className="object-cover transition-transform duration-700 hover:scale-105" />
                </Reveal>
              ))}
            </div>
          )}
        </div>
        <aside className="space-y-6 lg:sticky lg:top-28 lg:self-start">
          <div className="rounded-3xl bg-white p-6">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-brand">Follow the school</p>
            <p className="mt-2 text-[14px] text-ink-700/70">Photos and updates from every event.</p>
            <div className="mt-4">
              <SocialIcons />
            </div>
          </div>
          <div className="rounded-3xl bg-ink-900 p-6 text-white">
            <p className="font-display text-xl">Join us in 2027–28</p>
            <p className="mt-2 text-[14px] text-white/70">Pre-registration is open for Playgroup to Grade 9.</p>
            <Link href="/admissions#apply" className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-marigold px-4 py-2.5 text-[13px] font-semibold text-ink-900 transition hover:bg-marigold-300">
              Apply online <ArrowRight className="size-4" />
            </Link>
          </div>
        </aside>
      </div>

      <Link href={`/news/${slugify(next.title)}`} className="group block border-t border-ink-900/10 bg-[#F3ECE2]">
        <div className="container flex max-w-6xl items-center gap-6 py-10">
          <div className="relative hidden size-24 shrink-0 overflow-hidden rounded-2xl sm:block">
            <Image src={next.image} alt="" fill sizes="96px" className="object-cover" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-brand">Next story</p>
            <p className="mt-1 font-display text-2xl leading-snug text-ink-900 sm:text-3xl">{next.title}</p>
          </div>
          <ArrowRight className="size-6 shrink-0 text-brand transition-transform group-hover:translate-x-1" />
        </div>
      </Link>
    </article>
  );
}
