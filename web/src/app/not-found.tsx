import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft, Compass } from "lucide-react";
import { Crest } from "@/components/site/site-chrome";
import { IMG } from "@/lib/site-content";

export const metadata: Metadata = { title: "Page not found" };

const LINKS = [
  ["Admissions", "/admissions"],
  ["Campus & facilities", "/facilities"],
  ["News & events", "/news"],
  ["Contact us", "/contact"],
];

export default function NotFound() {
  return (
    <main className="grain grid min-h-screen bg-paper text-ink-900 lg:grid-cols-[1fr_0.9fr]">
      <div className="flex flex-col px-6 py-10 sm:px-14">
        <Link href="/" className="inline-flex items-center gap-2.5 self-start">
          <Crest className="h-10 w-9" />
          <span className="font-display text-xl">The Smart School</span>
        </Link>
        <div className="my-auto max-w-lg py-16">
          <p className="font-display text-[120px] leading-none text-brand/15 sm:text-[160px]">404</p>
          <h1 className="-mt-6 font-display text-[40px] leading-tight sm:text-[52px]">This corridor doesn&apos;t lead anywhere.</h1>
          <p className="mt-5 text-[17px] leading-relaxed text-ink-700/75">The page may have moved, or the link was mistyped. Here are the places most visitors are looking for.</p>
          <ul className="mt-8 grid gap-2 sm:grid-cols-2">
            {LINKS.map(([l, h]) => (
              <li key={h}>
                <Link href={h} className="group flex items-center justify-between rounded-2xl border border-ink-900/10 bg-white px-4 py-3.5 text-[14.5px] font-semibold transition hover:-translate-y-0.5 hover:border-brand/30">
                  {l}
                  <Compass className="size-4 text-ink-700/30 transition group-hover:rotate-45 group-hover:text-brand" />
                </Link>
              </li>
            ))}
          </ul>
          <Link href="/" className="mt-8 inline-flex items-center gap-2 rounded-full bg-brand px-6 py-3.5 font-semibold text-white transition hover:bg-brand-700">
            <ArrowLeft className="size-4" /> Back to the homepage
          </Link>
        </div>
      </div>
      <div className="relative hidden lg:block">
        <Image src={IMG.hallway} alt="An empty school corridor" fill priority sizes="45vw" className="object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink-900/60 via-transparent to-brand-900/20" />
      </div>
    </main>
  );
}
