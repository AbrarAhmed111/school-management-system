import Image from "next/image";
import type { ReactNode } from "react";

/** Interior page hero: photo panel with warm gradient overlay and a paper caption block. */
export function PageHero({ eyebrow, title, intro, image, alt, position = "center" }: { eyebrow: string; title: ReactNode; intro: ReactNode; image: string; alt: string; position?: string }) {
  return (
    <section className="relative -mt-[72px] pt-[72px]">
      <div className="container grid items-end gap-10 pb-16 pt-12 lg:grid-cols-[1fr_1.1fr] lg:pb-20">
        <div className="animate-fade-up">
          <p className="mb-5 inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.24em] text-brand">
            <span className="h-px w-6 bg-brand" />
            {eyebrow}
          </p>
          <h1 className="font-display text-[44px] font-medium leading-[1.04] tracking-[-0.02em] text-ink-900 sm:text-[60px]">{title}</h1>
          <p className="mt-6 max-w-xl text-[17px] leading-relaxed text-ink-700/80">{intro}</p>
        </div>
        <div className="relative aspect-[16/11] overflow-hidden rounded-[32px] shadow-[0_30px_60px_-30px_rgb(14_20_36/.4)]">
          <Image src={image} alt={alt} fill priority sizes="(min-width: 1024px) 55vw, 100vw" className="object-cover" style={{ objectPosition: position }} />
          <div className="absolute inset-0 bg-gradient-to-tr from-brand-900/30 via-transparent to-marigold/10" />
        </div>
      </div>
    </section>
  );
}
