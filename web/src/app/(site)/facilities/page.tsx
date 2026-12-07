import Image from "next/image";
import type { Metadata } from "next";
import { PageHero } from "@/components/site/page-hero";
import { Reveal, SectionHeading } from "@/components/site/site-chrome";
import { FacilitiesGallery } from "@/components/site/facilities-gallery";
import { FACILITIES, IMG } from "@/lib/site-content";

export const metadata: Metadata = { title: "Campus & facilities" };

export default function FacilitiesPage() {
  const care = FACILITIES.filter((f) => f.group === "Care & safety");
  return (
    <>
      <PageHero eyebrow="Inside our school" title={<>A campus built around <em className="text-brand">children</em></>} intro="Two and a half acres in Gulberg with labs, libraries, studios and sports grounds — clean, safe and full of light." image={IMG.campus} alt="Modern school building with large windows" />
      <section className="py-16">
        <div className="container">
          <FacilitiesGallery />
        </div>
      </section>
      <section className="bg-ink-900 py-24 text-white">
        <div className="container">
          <SectionHeading light eyebrow="Care & safety" title="The things parents ask about first" intro="Safety, hygiene and accessibility are not extras. Here is exactly how we handle them." />
          <div className="mt-14 space-y-6">
            {care.map((f, i) => (
              <Reveal key={f.key} className={`grid items-center gap-8 rounded-[28px] bg-white/[0.04] p-4 ring-1 ring-white/10 md:grid-cols-[320px_1fr] ${i % 2 ? "md:grid-cols-[1fr_320px]" : ""}`}>
                <div className={`relative aspect-[4/3] overflow-hidden rounded-3xl ${i % 2 ? "md:order-2" : ""}`}>
                  <Image src={f.image} alt={f.title} fill sizes="320px" className="object-cover" />
                </div>
                <div className="px-4 pb-4 md:px-6 md:pb-0">
                  <p className="text-[12px] font-semibold uppercase tracking-[0.2em] text-marigold">{f.caption}</p>
                  <h3 className="mt-2 font-display text-3xl">{f.title}</h3>
                  <p className="mt-3 max-w-2xl text-[15.5px] leading-relaxed text-white/70">{f.detail}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
      <section className="py-24">
        <div className="container grid items-center gap-12 lg:grid-cols-2">
          <Reveal>
            <SectionHeading eyebrow="Visit" title="See it for yourself" intro="Campus tours run Monday to Friday at 10:00 and 12:00. Bring your child — they can sit in on a lesson." />
            <a href="/contact" className="mt-8 inline-flex rounded-full bg-brand px-7 py-4 font-semibold text-white transition hover:bg-brand-700">
              Book a campus visit
            </a>
          </Reveal>
          <Reveal delay={100} className="grid grid-cols-2 gap-4">
            <div className="relative aspect-[3/4] overflow-hidden rounded-3xl">
              <Image src={IMG.hallway} alt="School corridor" fill sizes="300px" className="object-cover" />
            </div>
            <div className="relative mt-10 aspect-[3/4] overflow-hidden rounded-3xl">
              <Image src={IMG.libraryReading} alt="Reading together in the library" fill sizes="300px" className="object-cover" />
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
