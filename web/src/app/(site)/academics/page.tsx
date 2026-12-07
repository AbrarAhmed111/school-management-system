import Image from "next/image";
import type { Metadata } from "next";
import { BookMarked, Calculator, FlaskConical, Globe2, Languages, Monitor, Palette, Trophy } from "lucide-react";
import { PageHero } from "@/components/site/page-hero";
import { Reveal, SectionHeading } from "@/components/site/site-chrome";
import { IMG, STAGES } from "@/lib/site-content";

export const metadata: Metadata = { title: "Academics" };

const SUBJECTS = [
  { icon: Languages, name: "English & Urdu", body: "Phonics to literature, with debating and creative writing." },
  { icon: Calculator, name: "Mathematics", body: "Concept-first teaching with weekly problem-solving clinics." },
  { icon: FlaskConical, name: "Sciences", body: "Physics, chemistry and biology with practicals from Grade 6." },
  { icon: Monitor, name: "Computing", body: "Typing, Scratch, Python and responsible digital citizenship." },
  { icon: BookMarked, name: "Islamiat & Nazra", body: "Taught with understanding, respect and good character." },
  { icon: Globe2, name: "Social & Pakistan Studies", body: "Our history, geography and civic life — explored through projects." },
  { icon: Palette, name: "Art, music & drama", body: "Weekly studio time and a stage for every child each year." },
  { icon: Trophy, name: "Sports & PE", body: "Football, cricket, athletics, badminton and an annual gala." },
];

export default function AcademicsPage() {
  return (
    <>
      <PageHero eyebrow="Academics" title={<>Deep foundations, <em className="text-brand">wide horizons</em></>} intro="We follow the Punjab curriculum and prepare students for the Lahore Board — taught by specialists, in small classes, with lots of practice and feedback." image={IMG.teacherClass} alt="A teacher with children in class" />
      {STAGES.map((s, i) => (
        <section key={s.key} className={i % 2 ? "bg-[#F3ECE2] py-20 dark:bg-ink-800" : "py-20"}>
          <div className={`container grid items-center gap-12 lg:grid-cols-2 ${i % 2 ? "lg:[&>*:first-child]:order-2" : ""}`}>
            <Reveal className="relative aspect-[5/4] overflow-hidden rounded-[32px]">
              <Image src={s.image} alt={s.title} fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
            </Reveal>
            <Reveal delay={100}>
              <p className="text-[12px] font-semibold uppercase tracking-[0.2em] text-brand">
                {s.range} · {s.age}
              </p>
              <h2 className="mt-3 font-display text-[44px] leading-tight text-ink-900">{s.title}</h2>
              <p className="mt-4 text-[16px] leading-relaxed text-ink-700/80">{s.body}</p>
              <ul className="mt-6 grid gap-3 sm:grid-cols-2">
                {s.points.map((p) => (
                  <li key={p} className="rounded-2xl bg-white/80 px-4 py-3 text-[14px] font-medium text-ink-800 shadow-[0_1px_0_rgb(0_0_0/.04)]">
                    {p}
                  </li>
                ))}
              </ul>
            </Reveal>
          </div>
        </section>
      ))}
      <section className="py-24">
        <div className="container">
          <SectionHeading eyebrow="What we teach" title="A broad, balanced curriculum" align="center" />
          <div className="mt-14 grid gap-px overflow-hidden rounded-[28px] bg-ink-900/10 sm:grid-cols-2 lg:grid-cols-4">
            {SUBJECTS.map((s, i) => (
              <Reveal key={s.name} delay={i * 50} className="group bg-paper p-7 transition-colors hover:bg-white">
                <s.icon className="size-7 text-brand transition-transform group-hover:-translate-y-1" />
                <p className="mt-5 text-[17px] font-semibold text-ink-900">{s.name}</p>
                <p className="mt-1.5 text-[14px] text-ink-700/70">{s.body}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
      <section className="pb-24">
        <div className="container grid gap-6 md:grid-cols-3">
          {[
            ["Assessment", "Monthly tests (10%), mid-term (30%) and final term (60%) build each year's result. Pre-primary children receive descriptive reports, never marks."],
            ["Report cards & PTMs", "Results publish to the parent portal with a plain-language summary. Parent–teacher meetings follow every term exam."],
            ["Support for every learner", "Weekly remedial clinics, a learning-support coordinator and a quiet room for children who need one."],
          ].map(([t, b], i) => (
            <Reveal key={t} delay={i * 80} className="rounded-[28px] border border-ink-900/10 p-8">
              <p className="font-display text-2xl text-ink-900">{t}</p>
              <p className="mt-3 text-[15px] leading-relaxed text-ink-700/75">{b}</p>
            </Reveal>
          ))}
        </div>
      </section>
    </>
  );
}
