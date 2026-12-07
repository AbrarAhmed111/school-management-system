import Image from "next/image";
import type { Metadata } from "next";
import { PageHero } from "@/components/site/page-hero";
import { Reveal, SectionHeading } from "@/components/site/site-chrome";
import { IMG } from "@/lib/site-content";

export const metadata: Metadata = { title: "About us" };

const MILESTONES = [
  ["1998", "Founded in a converted house on Main Boulevard with 64 students and 7 teachers."],
  ["2005", "Moved to the current Gulberg campus; first Matric batch scores 100% pass."],
  ["2012", "Science block opens with separate physics, chemistry and biology labs."],
  ["2019", "Second computer lab and a 2.5-acre sports ground added."],
  ["2024", "Digital diary, online fee payment and the parent app launched."],
  ["2026", "1,500+ students; first place at the Lahore Inter-School Science Olympiad."],
];

const LEADERS = [
  { name: "Dr. Sameena Akhtar", role: "Principal", photo: IMG.principal, bio: "Ph.D. Education. 24 years in Lahore schools, 9 as our Principal." },
  { name: "Ms. Amina Siddiqui", role: "Head of English", photo: IMG.teacher, bio: "M.A. English, CELTA. Leads our reading programme." },
  { name: "Mrs. Rubab Javed", role: "Head of Early Years", photo: IMG.teacherBooks, bio: "Montessori-trained; 15 years with young children." },
];

export default function AboutPage() {
  return (
    <>
      <PageHero eyebrow="About us" title={<>Twenty-eight years of <em className="text-brand">raising good people</em></>} intro="The Smart School began with a simple promise to Lahore's families: every child will be known, challenged and cared for. We still keep it." image={IMG.campusLawn} alt="The school building and front lawn" />
      <section className="py-20">
        <div className="container grid gap-14 lg:grid-cols-2">
          <Reveal>
            <SectionHeading eyebrow="Our mission" title="Strong minds, kind hearts, steady character" />
            <div className="mt-6 space-y-4 text-[16px] leading-relaxed text-ink-700/80">
              <p>We teach the national curriculum with depth and care, preparing students for the Lahore Board while building the habits that matter for life: reading, asking good questions, working hard, and treating people well.</p>
              <p>Our teachers are trained every term, our classes stay small, and our policies are written to support children and staff — never to punish them. Every decision, from homework load to how we handle fees, is made with families in mind.</p>
            </div>
          </Reveal>
          <Reveal delay={100} className="grid grid-cols-2 gap-4">
            {[
              ["Integrity", "We tell the truth, keep our word and own our mistakes."],
              ["Curiosity", "Questions are welcomed in every lesson."],
              ["Respect", "For every person, every language, every faith."],
              ["Excellence", "High standards, with the support to reach them."],
            ].map(([t, b], i) => (
              <div key={t} className={`rounded-3xl p-6 ${i === 0 ? "bg-brand text-white" : i === 3 ? "bg-ink-900 text-white" : "bg-white"}`}>
                <p className="font-display text-2xl">{t}</p>
                <p className={`mt-2 text-[14px] ${i === 0 || i === 3 ? "text-white/75" : "text-ink-700/75"}`}>{b}</p>
              </div>
            ))}
          </Reveal>
        </div>
      </section>
      <section className="bg-[#F3ECE2] py-20 dark:bg-ink-800">
        <div className="container">
          <SectionHeading eyebrow="Our story" title="From a house on Main Boulevard to 1,500 students" />
          <ol className="mt-12 grid gap-px overflow-hidden rounded-3xl bg-ink-900/10 sm:grid-cols-2 lg:grid-cols-3">
            {MILESTONES.map(([y, t], i) => (
              <Reveal as="li" key={y} delay={i * 60} className="bg-paper p-8">
                <p className="font-display text-4xl text-brand">{y}</p>
                <p className="mt-3 text-[15px] text-ink-700/80">{t}</p>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>
      <section id="leadership" className="py-20">
        <div className="container">
          <SectionHeading eyebrow="Leadership" title="The people who lead our school" />
          <div className="mt-12 grid gap-8 md:grid-cols-3">
            {LEADERS.map((l, i) => (
              <Reveal key={l.name} delay={i * 90} className="group">
                <div className="relative aspect-[4/5] overflow-hidden rounded-[999px_999px_28px_28px] bg-[#EADFD2]">
                  <Image src={l.photo} alt={l.name} fill sizes="(min-width: 768px) 33vw, 100vw" className="object-cover object-top transition-transform duration-700 group-hover:scale-105" />
                </div>
                <p className="mt-5 text-[12px] font-semibold uppercase tracking-[0.18em] text-brand">{l.role}</p>
                <p className="mt-1 font-display text-2xl text-ink-900">{l.name}</p>
                <p className="mt-1.5 text-[14.5px] text-ink-700/70">{l.bio}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
