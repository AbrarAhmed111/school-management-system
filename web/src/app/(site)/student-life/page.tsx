import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, Bus, HeartPulse, Shirt, Utensils } from "lucide-react";
import { PageHero } from "@/components/site/page-hero";
import { Reveal, SectionHeading } from "@/components/site/site-chrome";
import { CLUBS, HOUSES, IMG, SCHOOL_DAY } from "@/lib/site-content";

export const metadata: Metadata = { title: "Student life", description: "Clubs, houses, sports and a day in the life of a student at The Smart School, Lahore." };

const CARE = [
  { icon: Bus, image: IMG.transport, t: "Transport", b: "Eight routes with a female attendant on every van and pickup/drop alerts to parents." },
  { icon: Utensils, image: IMG.cafeteria, t: "Cafeteria", b: "Fresh, nutritionist-planned meals and a weekly menu shared on the parent portal." },
  { icon: HeartPulse, image: IMG.clinic, t: "Health room", b: "A qualified nurse on campus, allergy alerts on every child's record and parents called at once." },
  { icon: Shirt, image: IMG.studentGirlUniform, t: "Uniform shop", b: "On campus, 8:00 AM–1:00 PM, with second-hand uniforms at a token price." },
];

export default function StudentLifePage() {
  return (
    <>
      <PageHero
        eyebrow="Student life"
        title={
          <>
            School is more than <em className="text-brand">lessons</em>
          </>
        }
        intro="Clubs, houses, sport, stage and service — every child finds something they love here, and someone who notices when they do."
        image={IMG.tug}
        alt="Students taking part in a tug of war on sports day"
        position="center 40%"
      />

      {/* A day in the life — timeline with a sticky photo stack */}
      <section className="py-20">
        <div className="container grid gap-14 lg:grid-cols-[1fr_1.05fr]">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <SectionHeading eyebrow="A day at school" title="From the morning bell to clubs" intro="A typical Monday for a Grade 6 student. Early Years follow a gentler rhythm with more play." />
            <div className="relative mt-10 hidden h-[420px] lg:block">
              <div className="absolute left-0 top-0 h-[300px] w-[62%] overflow-hidden rounded-[28px] shadow-[0_30px_60px_-30px_rgb(14_20_36/.4)]">
                <Image src={IMG.assembly} alt="Morning assembly" fill sizes="360px" className="object-cover" />
              </div>
              <div className="absolute bottom-0 right-0 h-[280px] w-[52%] overflow-hidden rounded-[999px_999px_28px_28px] ring-8 ring-paper">
                <Image src={IMG.studentWriting} alt="A student writing in class" fill sizes="300px" className="object-cover" />
              </div>
            </div>
          </div>
          <ol className="relative border-l border-ink-900/10 pl-10">
            {SCHOOL_DAY.map((s, i) => (
              <Reveal as="li" key={s.time} delay={i * 60} className="relative pb-12 last:pb-0">
                <span className="absolute -left-[49px] top-1 grid size-[17px] place-items-center rounded-full bg-paper ring-1 ring-ink-900/15">
                  <span className="size-[7px] rounded-full bg-brand" />
                </span>
                <p className="font-display text-[40px] leading-none text-brand/90 tabular">{s.time}</p>
                <p className="mt-3 text-[19px] font-semibold text-ink-900">{s.title}</p>
                <p className="mt-1.5 max-w-lg text-[15.5px] leading-relaxed text-ink-700/75">{s.body}</p>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      {/* Clubs mosaic */}
      <section className="bg-ink-900 py-24 text-white">
        <div className="container">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <SectionHeading light eyebrow="Clubs & activities" title="Something for every child" intro="Clubs run three afternoons a week from Grade 3. Every student joins at least one, and they can switch each term." />
            <p className="max-w-xs text-[14px] text-white/55">22 clubs · 600+ members · 4 inter-school trophies this year</p>
          </div>
          <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {CLUBS.map((c, i) => (
              <Reveal key={c.name} delay={i * 70} className="group relative aspect-[4/5] overflow-hidden rounded-[28px] sm:aspect-[4/4.4]">
                <Image src={c.image} alt={c.name} fill sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" className="object-cover transition-transform duration-700 group-hover:scale-[1.06]" />
                <div className="absolute inset-0 bg-gradient-to-t from-ink-900 via-ink-900/35 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-7">
                  <p className="font-display text-[26px] leading-tight">{c.name}</p>
                  <p className="mt-2 max-h-0 overflow-hidden text-[14.5px] text-white/75 opacity-0 transition-all duration-500 group-hover:max-h-24 group-hover:opacity-100 max-lg:max-h-24 max-lg:opacity-100">{c.body}</p>
                </div>
                <span className="absolute right-5 top-5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider backdrop-blur">0{i + 1}</span>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Houses */}
      <section className="py-24">
        <div className="container">
          <SectionHeading align="center" eyebrow="The house system" title="Four houses, one school" intro="Every student and teacher belongs to a house. Points come from sport, debates, good conduct and service, and the House Cup is lifted on Prize Day." />
          <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {HOUSES.map((h, i) => (
              <Reveal key={h.name} delay={i * 80} className="group relative overflow-hidden rounded-[28px] bg-white p-8 transition-transform duration-300 hover:-translate-y-1">
                <span className="absolute inset-x-0 top-0 h-1.5" style={{ background: h.color }} />
                <svg viewBox="0 0 40 48" className="h-14 w-12" aria-hidden>
                  <path d="M20 2 L37 8 V24 C37 35 29 42 20 46 C11 42 3 35 3 24 V8 Z" fill={h.color} />
                  <path d="M20 12 L23 20 H31 L24.5 25 L27 33 L20 28 L13 33 L15.5 25 L9 20 H17 Z" fill="#fff" opacity=".9" />
                </svg>
                <p className="mt-6 font-display text-3xl text-ink-900">{h.name}</p>
                <p className="mt-1.5 text-[14.5px] text-ink-700/70">{h.motto}</p>
                <div className="pointer-events-none absolute -bottom-16 -right-16 size-40 rounded-full opacity-[0.07] transition-transform duration-500 group-hover:scale-125" style={{ background: h.color }} />
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Sport split */}
      <section className="bg-[#F3ECE2] py-24">
        <div className="container grid items-center gap-12 lg:grid-cols-2">
          <Reveal className="grid grid-cols-5 grid-rows-2 gap-4">
            <div className="relative col-span-3 row-span-2 aspect-[3/4] overflow-hidden rounded-[28px]">
              <Image src={IMG.cricketKid} alt="A young batsman playing a shot" fill sizes="(min-width: 1024px) 30vw, 60vw" className="object-cover" />
            </div>
            <div className="relative col-span-2 overflow-hidden rounded-[28px]">
              <Image src={IMG.cricket} alt="Inter-school cricket match" fill sizes="20vw" className="object-cover" />
            </div>
            <div className="relative col-span-2 overflow-hidden rounded-[28px]">
              <Image src={IMG.playground} alt="Junior playground" fill sizes="20vw" className="object-cover" />
            </div>
          </Reveal>
          <Reveal delay={100}>
            <SectionHeading eyebrow="Sport & wellbeing" title="Every child plays" intro="Two PE periods a week for everyone, coached academies after school, and an annual sports gala the whole family comes to." />
            <dl className="mt-10 grid grid-cols-3 gap-6">
              {[
                ["2.5", "acres of grounds"],
                ["9", "sports coached"],
                ["14", "trophies in 2026"],
              ].map(([n, l]) => (
                <div key={l}>
                  <dt className="font-display text-[44px] leading-none text-brand">{n}</dt>
                  <dd className="mt-2 text-[13.5px] text-ink-700/70">{l}</dd>
                </div>
              ))}
            </dl>
          </Reveal>
        </div>
      </section>

      {/* Everyday care */}
      <section className="py-24">
        <div className="container">
          <SectionHeading eyebrow="Everyday care" title="The details that make the day work" />
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {CARE.map((c, i) => (
              <Reveal key={c.t} delay={i * 60} className="group overflow-hidden rounded-[28px] border border-ink-900/10 bg-white transition-shadow hover:shadow-[0_24px_50px_-28px_rgb(14_20_36/.35)]">
                <div className="relative aspect-[4/3] overflow-hidden">
                  <Image src={c.image} alt={c.t} fill sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw" className="object-cover transition-transform duration-700 group-hover:scale-105" />
                  <span className="absolute bottom-3 left-3 grid size-11 place-items-center rounded-2xl bg-white/90 text-brand shadow-sm backdrop-blur">
                    <c.icon className="size-5" />
                  </span>
                </div>
                <div className="p-6">
                  <p className="text-[18px] font-semibold text-ink-900">{c.t}</p>
                  <p className="mt-2 text-[14.5px] leading-relaxed text-ink-700/70">{c.b}</p>
                </div>
              </Reveal>
            ))}
          </div>
          <div className="mt-14 flex flex-col items-start justify-between gap-6 rounded-[32px] bg-brand p-10 text-white sm:flex-row sm:items-center">
            <div>
              <p className="font-display text-3xl">Come and see a school day</p>
              <p className="mt-2 text-white/75">Tours Monday to Friday at 10:00 and 12:00 — bring your child along.</p>
            </div>
            <Link href="/contact" className="group inline-flex shrink-0 items-center gap-2 rounded-full bg-white px-6 py-3.5 font-semibold text-brand transition hover:bg-marigold hover:text-ink-900">
              Book a visit <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
