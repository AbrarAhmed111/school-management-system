import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, BookOpen, CalendarDays, FlaskConical, HeartHandshake, Quote, ShieldCheck, Sparkles, Trophy, Users } from "lucide-react";
import { Reveal, SectionHeading } from "@/components/site/site-chrome";
import { FacilitiesGallery } from "@/components/site/facilities-gallery";
import { IMG, NEWS, STAGES, TESTIMONIALS, slugify } from "@/lib/site-content";
import { formatDate } from "@/lib/utils";

export default function HomePage() {
  return (
    <>
      <Hero />
      <ValuesMarquee />
      <WhyUs />
      <section className="relative py-24 sm:py-32">
        <div className="container">
          <div className="mb-12 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <SectionHeading eyebrow="Inside our school" title={<>A campus designed for <em className="text-brand">curious</em> minds</>} intro="Walk through the spaces where our students learn, play and grow every day — from the science labs to the reading corner." />
            <Link href="/facilities" className="group inline-flex items-center gap-2 self-start rounded-full border border-ink-900/15 px-5 py-3 text-sm font-semibold transition hover:border-ink-900 hover:bg-ink-900 hover:text-white lg:self-auto">
              Take the full campus tour <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </div>
          <FacilitiesGallery limit={8} />
        </div>
      </section>
      <Stages />
      <BeyondClassroom />
      <PrincipalMessage />
      <Numbers />
      <News />
      <Testimonials />
      <AdmissionsCTA />
    </>
  );
}

function Hero() {
  return (
    <section className="relative -mt-[72px] overflow-hidden pt-[72px]">
      {/* warm wash + maroon orb echoing the uniform */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,#F4E3D3_0%,transparent_55%)]" />
      <div className="pointer-events-none absolute -left-32 top-40 size-[420px] rounded-full bg-marigold-100/70 blur-3xl" />
      <div className="container relative grid items-center gap-12 pb-20 pt-10 lg:grid-cols-[1.02fr_1fr] lg:pb-28 lg:pt-16">
        <div className="relative z-10">
          <p className="mb-6 inline-flex animate-fade-up items-center gap-2 rounded-full border border-brand/15 bg-white/70 py-1.5 pl-1.5 pr-4 text-[13px] font-medium text-ink-800 shadow-sm backdrop-blur">
            <span className="rounded-full bg-brand px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-white">Open</span>
            Admissions for session 2027–28 · Playgroup to Grade 9
          </p>
          <h1 className="animate-fade-up font-display text-[46px] font-medium leading-[1.02] tracking-[-0.025em] text-ink-900 [animation-delay:80ms] sm:text-[64px] xl:text-[76px]">
            Where curious children grow into <span className="relative whitespace-nowrap italic text-brand">confident<svg viewBox="0 0 300 18" className="absolute -bottom-2 left-0 h-3 w-full text-marigold" preserveAspectRatio="none" aria-hidden><path d="M2 13C70 4 180 2 298 9" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" /></svg></span> young people.
          </h1>
          <p className="mt-7 max-w-xl animate-fade-up text-[17px] leading-relaxed text-ink-700/85 [animation-delay:160ms]">
            For 28 years, The Smart School in Gulberg has paired strong academics with real care — small classes, devoted teachers and a campus where every child is known by name.
          </p>
          <div className="mt-9 flex animate-fade-up flex-wrap items-center gap-3 [animation-delay:240ms]">
            <Link href="/admissions#apply" className="group inline-flex items-center gap-2 rounded-full bg-brand px-7 py-4 text-[15px] font-semibold text-white shadow-[0_14px_30px_-12px_rgb(138_29_47/.8)] transition hover:bg-brand-700">
              Start your application <ArrowUpRight className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </Link>
            <Link href="/contact" className="inline-flex items-center gap-2 rounded-full border border-ink-900/15 bg-white/60 px-7 py-4 text-[15px] font-semibold text-ink-900 backdrop-blur transition hover:bg-white">
              <CalendarDays className="size-4 text-brand" /> Book a campus visit
            </Link>
          </div>
          <dl className="mt-12 grid max-w-lg animate-fade-up grid-cols-3 gap-6 border-t border-ink-900/10 pt-7 [animation-delay:320ms]">
            {[
              ["1,500+", "students"],
              ["98.6%", "board pass rate"],
              ["1 : 18", "teacher ratio"],
            ].map(([v, l]) => (
              <div key={l}>
                <dt className="font-display text-[30px] font-semibold leading-none text-ink-900">{v}</dt>
                <dd className="mt-1.5 text-[13px] text-ink-700/70">{l}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="relative mx-auto w-full max-w-[600px] lg:mx-0">
          <div className="relative aspect-[4/4.6] overflow-hidden rounded-[999px_999px_40px_40px] shadow-[0_40px_80px_-30px_rgb(14_20_36/.45)] ring-[10px] ring-white/70">
            <Image src={IMG.hero} alt="Smiling students in maroon ties at their desks during a lesson" fill priority sizes="(min-width: 1024px) 600px, 92vw" className="object-cover object-[45%_center]" />
            <div className="absolute inset-0 bg-gradient-to-t from-brand-900/35 via-transparent to-transparent" />
          </div>
          {/* inset portrait in its own arch — reads like a cut-out against the paper */}
          <div className="absolute -bottom-6 -left-4 w-[38%] animate-scale-in [animation-delay:400ms] sm:-left-10">
            <div className="relative aspect-[3/4] overflow-hidden rounded-[999px_999px_24px_24px] border-[6px] border-paper bg-brand-100 shadow-lift">
              <Image src={IMG.portraitGirl} alt="Junior school student in uniform" fill sizes="240px" className="object-cover object-top" />
            </div>
          </div>
          <div className="absolute -right-2 top-10 animate-fade-up rounded-2xl border border-white/60 bg-white/85 p-4 shadow-lift backdrop-blur [animation-delay:520ms] sm:-right-8">
            <div className="flex items-center gap-3">
              <span className="grid size-10 place-items-center rounded-xl bg-sage-50 text-sage-600">
                <Trophy className="size-5" />
              </span>
              <div>
                <p className="text-[13px] font-semibold text-ink-900">Science Olympiad 2026</p>
                <p className="text-xs text-ink-700/70">1st place · Lahore inter-school</p>
              </div>
            </div>
          </div>
          <div className="absolute -right-3 bottom-16 hidden animate-fade-up items-center gap-3 rounded-2xl bg-ink-900 px-4 py-3 text-white shadow-pop [animation-delay:640ms] sm:flex">
            <div className="flex -space-x-2">
              {[IMG.teacher, IMG.principal, IMG.teacherBooks].map((s) => (
                <span key={s} className="relative size-8 overflow-hidden rounded-full ring-2 ring-ink-900">
                  <Image src={s} alt="" fill sizes="32px" className="object-cover object-top" />
                </span>
              ))}
            </div>
            <p className="text-[12.5px] leading-tight">
              <span className="font-semibold">84 qualified teachers</span>
              <br />
              <span className="text-white/60">avg. 11 years experience</span>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

function ValuesMarquee() {
  const items = ["Integrity", "Curiosity", "Respect", "Excellence", "Compassion", "Discipline", "Creativity", "Service"];
  return (
    <div className="relative overflow-hidden border-y border-ink-900/10 bg-brand py-5 text-white">
      <div className="flex w-max animate-marquee gap-12 whitespace-nowrap font-display text-2xl italic">
        {[...items, ...items, ...items].map((v, i) => (
          <span key={i} className="flex items-center gap-12">
            {v} <Sparkles className="size-4 not-italic text-marigold" />
          </span>
        ))}
      </div>
    </div>
  );
}

function WhyUs() {
  const pillars = [
    { icon: Users, title: "Known by name", body: "Classes of 26–32 and a class teacher who stays with each section all year, so no child slips through." },
    { icon: FlaskConical, title: "Learning by doing", body: "Three science labs, two computer labs and weekly practicals — concepts become experiences." },
    { icon: HeartHandshake, title: "Parents as partners", body: "Daily diary, attendance alerts before 9 AM, results and fees — all on your phone in English or Urdu." },
    { icon: ShieldCheck, title: "Safe every minute", body: "Gated campus, verified pickup, an on-site nurse and a safeguarding lead who knows every family." },
  ];
  return (
    <section className="py-24 sm:py-32">
      <div className="container grid items-center gap-16 lg:grid-cols-2">
        <Reveal className="relative">
          <div className="relative aspect-[5/4] overflow-hidden rounded-[32px]">
            <Image src={IMG.teacherGuiding} alt="A teacher guiding a student through a workbook" fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
          </div>
          <div className="absolute -bottom-10 right-6 w-[46%] overflow-hidden rounded-3xl border-[6px] border-paper shadow-lift sm:right-10">
            <div className="relative aspect-[4/3]">
              <Image src={IMG.scienceKids} alt="Students during a science practical" fill sizes="300px" className="object-cover" />
            </div>
          </div>
          <div className="absolute -left-4 top-8 rounded-2xl bg-marigold px-5 py-4 text-ink-900 shadow-lift sm:-left-8">
            <p className="font-display text-4xl font-semibold leading-none">28</p>
            <p className="mt-1 text-[12px] font-semibold uppercase tracking-wider">years in Gulberg</p>
          </div>
        </Reveal>
        <div>
          <SectionHeading eyebrow="Why families choose us" title={<>Serious about learning. <span className="italic text-brand">Gentle</span> with children.</>} intro="We believe children learn best when they feel safe, seen and stretched. Everything about our school — from timetables to teacher training — is built around that idea." />
          <div className="mt-10 grid gap-x-8 gap-y-8 sm:grid-cols-2">
            {pillars.map((p, i) => (
              <Reveal key={p.title} delay={i * 80}>
                <span className="grid size-11 place-items-center rounded-2xl bg-brand-50 text-brand">
                  <p.icon className="size-5" />
                </span>
                <h3 className="mt-4 text-[17px] font-semibold text-ink-900">{p.title}</h3>
                <p className="mt-1.5 text-[14.5px] leading-relaxed text-ink-700/75">{p.body}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function Stages() {
  return (
    <section className="bg-[#F3ECE2] py-24 sm:py-32 dark:bg-ink-800">
      <div className="container">
        <SectionHeading eyebrow="Academics" title="Three stages, one continuous journey" intro="From a child's first day in Playgroup to their Matric board exams, each stage builds deliberately on the last." align="center" />
        <div className="mt-16 grid gap-6 lg:grid-cols-3">
          {STAGES.map((s, i) => (
            <Reveal key={s.key} delay={i * 100} className="group flex flex-col overflow-hidden rounded-[28px] bg-paper shadow-[0_1px_0_rgb(0_0_0/.04)] transition-shadow duration-500 hover:shadow-pop">
              <div className="relative aspect-[16/11] overflow-hidden">
                <Image src={s.image} alt={s.title} fill sizes="(min-width: 1024px) 33vw, 100vw" className="object-cover transition-transform duration-700 group-hover:scale-105" />
                <span className="absolute left-5 top-5 rounded-full bg-paper/90 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-ink-900 backdrop-blur">{s.age}</span>
              </div>
              <div className="flex flex-1 flex-col p-7">
                <p className="text-[12px] font-semibold uppercase tracking-[0.18em] text-brand">{s.range}</p>
                <h3 className="mt-2 font-display text-[28px] leading-tight text-ink-900">{s.title}</h3>
                <p className="mt-3 text-[14.5px] leading-relaxed text-ink-700/75">{s.body}</p>
                <ul className="mt-5 space-y-2 border-t border-ink-900/10 pt-5 text-[14px] text-ink-800">
                  {s.points.map((p) => (
                    <li key={p} className="flex gap-2.5">
                      <span className="mt-2 size-1.5 shrink-0 rounded-full bg-marigold" />
                      {p}
                    </li>
                  ))}
                </ul>
                <Link href="/academics" className="mt-6 inline-flex items-center gap-1.5 text-[14px] font-semibold text-brand">
                  Explore {s.title.toLowerCase()} <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
                </Link>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function BeyondClassroom() {
  const tiles = [
    { img: IMG.music, label: "Music & Qawwali", span: "lg:col-span-2 lg:row-span-2" },
    { img: IMG.robotics, label: "STEM & robotics", span: "" },
    { img: IMG.cricketKid, label: "Cricket academy", span: "lg:row-span-2" },
    { img: IMG.readingClub, label: "Readers' Circle", span: "" },
  ];
  return (
    <section className="py-24 sm:py-32">
      <div className="container">
        <div className="mb-12 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <SectionHeading eyebrow="Beyond the classroom" title={<>22 clubs. Four houses. <em className="text-brand">One</em> school.</>} intro="Every child joins at least one club, competes for their house and performs on our stage before they leave us." />
          <Link href="/student-life" className="group inline-flex items-center gap-2 self-start rounded-full border border-ink-900/15 px-5 py-3 text-sm font-semibold transition hover:border-ink-900 hover:bg-ink-900 hover:text-white lg:self-auto">
            Explore student life <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
          </Link>
        </div>
        <div className="grid auto-rows-[220px] grid-cols-2 gap-4 lg:grid-cols-4">
          {tiles.map((t, i) => (
            <Reveal key={t.label} delay={i * 80} className={`group relative overflow-hidden rounded-[28px] ${t.span} ${i === 0 ? "col-span-2" : ""}`}>
              <Link href="/student-life" className="absolute inset-0">
                <Image src={t.img} alt={t.label} fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover transition-transform duration-700 group-hover:scale-105" />
                <span className="absolute inset-0 bg-gradient-to-t from-ink-900/70 via-transparent to-transparent" />
                <span className="absolute bottom-5 left-5 flex items-center gap-2 font-display text-[22px] text-white">
                  {t.label}
                  <ArrowUpRight className="size-5 -translate-x-1 opacity-0 transition-all group-hover:translate-x-0 group-hover:opacity-100" />
                </span>
              </Link>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function PrincipalMessage() {
  return (
    <section className="py-24 sm:py-32">
      <div className="container grid items-center gap-14 lg:grid-cols-[0.9fr_1.1fr]">
        <Reveal className="relative mx-auto w-full max-w-md">
          <div className="absolute inset-0 translate-x-5 translate-y-5 rounded-[999px_999px_32px_32px] bg-brand" />
          <div className="relative aspect-[4/5] overflow-hidden rounded-[999px_999px_32px_32px] bg-[#EADFD2]">
            <Image src={IMG.principal} alt="Portrait of the Principal" fill sizes="440px" className="object-cover object-top" />
          </div>
        </Reveal>
        <Reveal>
          <Quote className="size-12 text-marigold" />
          <blockquote className="mt-6 font-display text-[28px] leading-[1.3] text-ink-900 sm:text-[34px]">
            “A good school does not only prepare children for exams. It prepares them to be honest, kind and brave when no one is watching. That is the school we try to be — every single day.”
          </blockquote>
          <div className="mt-8 flex items-center gap-4">
            <span className="h-px w-10 bg-brand" />
            <div>
              <p className="font-semibold text-ink-900">Dr. Sameena Akhtar</p>
              <p className="text-[14px] text-ink-700/70">Principal · Ph.D. Education, University of the Punjab</p>
            </div>
          </div>
          <Link href="/about#leadership" className="mt-8 inline-flex items-center gap-2 text-[14px] font-semibold text-brand">
            Meet our leadership <ArrowRight className="size-4" />
          </Link>
        </Reveal>
      </div>
    </section>
  );
}

function Numbers() {
  const stats = [
    ["98.6%", "Matric board pass rate (2026)"],
    ["41", "A+ grades in Grade 10 boards"],
    ["11,000", "books in our two libraries"],
    ["26", "clubs, teams and societies"],
  ];
  return (
    <section className="relative overflow-hidden bg-ink-900 py-20 text-white">
      <Image src={IMG.campus} alt="" fill sizes="100vw" className="object-cover opacity-[0.14]" />
      <div className="absolute inset-0 bg-gradient-to-r from-ink-900 via-ink-900/90 to-brand-900/80" />
      <div className="container relative grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map(([v, l], i) => (
          <Reveal key={l} delay={i * 90} className="border-l border-white/15 pl-6">
            <p className="font-display text-[52px] font-medium leading-none tracking-tight">{v}</p>
            <p className="mt-3 max-w-[14rem] text-[14px] text-white/65">{l}</p>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

function News() {
  const [lead, ...rest] = NEWS;
  return (
    <section className="py-24 sm:py-32">
      <div className="container">
        <div className="mb-12 flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <SectionHeading eyebrow="News & events" title="Life at The Smart School" />
          <Link href="/news" className="inline-flex items-center gap-2 text-[14px] font-semibold text-brand">
            All news & the school calendar <ArrowRight className="size-4" />
          </Link>
        </div>
        <div className="grid gap-8 lg:grid-cols-[1.25fr_1fr]">
          <Reveal className="group">
            <Link href={`/news/${slugify(lead.title)}`} className="block">
              <div className="relative aspect-[16/10] overflow-hidden rounded-[28px]">
                <Image src={lead.image} alt={lead.title} fill sizes="(min-width: 1024px) 55vw, 100vw" className="object-cover transition-transform duration-700 group-hover:scale-105" />
                <span className="absolute left-5 top-5 rounded-full bg-marigold px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-ink-900">{lead.tag}</span>
              </div>
              <p className="mt-5 text-[13px] text-ink-700/60">{formatDate(lead.date)}</p>
              <h3 className="mt-1 font-display text-[28px] leading-tight text-ink-900 group-hover:text-brand">{lead.title}</h3>
              <p className="mt-2 max-w-xl text-[15px] text-ink-700/75">{lead.excerpt}</p>
            </Link>
          </Reveal>
          <div className="divide-y divide-ink-900/10">
            {rest.map((n, i) => (
              <Reveal key={n.title} delay={i * 80} className="group py-5 first:pt-0">
                <Link href={`/news/${slugify(n.title)}`} className="flex gap-5">
                  <div className="relative aspect-square w-28 shrink-0 overflow-hidden rounded-2xl">
                    <Image src={n.image} alt={n.title} fill sizes="112px" className="object-cover transition-transform duration-500 group-hover:scale-110" />
                  </div>
                  <div>
                    <p className="text-[12px] font-semibold uppercase tracking-wider text-brand">
                      {n.tag} · <span className="text-ink-700/60">{formatDate(n.date)}</span>
                    </p>
                    <h4 className="mt-1.5 text-[17px] font-semibold leading-snug text-ink-900 group-hover:text-brand">{n.title}</h4>
                    <p className="mt-1 line-clamp-2 text-[14px] text-ink-700/70">{n.excerpt}</p>
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function Testimonials() {
  return (
    <section className="bg-[#F3ECE2] py-24 sm:py-28 dark:bg-ink-800">
      <div className="container">
        <SectionHeading eyebrow="From our parents" title="In their words" align="center" />
        <div className="mt-14 grid gap-6 md:grid-cols-3">
          {TESTIMONIALS.map((t, i) => (
            <Reveal key={t.name} delay={i * 100} className={i === 1 ? "md:-translate-y-6" : ""}>
              <figure className={`flex h-full flex-col rounded-[28px] p-8 ${i === 1 ? "bg-brand text-white" : "bg-paper text-ink-900"}`}>
                <Quote className={`size-8 ${i === 1 ? "text-marigold" : "text-brand/30"}`} />
                <blockquote className={`mt-5 flex-1 text-[16px] leading-relaxed ${i === 1 ? "text-white/90" : "text-ink-700"}`}>{t.quote}</blockquote>
                <figcaption className="mt-8 border-t border-current/10 pt-5">
                  <p className="font-semibold">{t.name}</p>
                  <p className={`text-[13px] ${i === 1 ? "text-white/65" : "text-ink-700/60"}`}>{t.meta}</p>
                </figcaption>
              </figure>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function AdmissionsCTA() {
  return (
    <section className="py-24 sm:py-28">
      <div className="container">
        <div className="relative overflow-hidden rounded-[36px] bg-ink-900">
          <Image src={IMG.studentsGroup} alt="Group of students in school uniform" fill sizes="100vw" className="object-cover object-center opacity-60" />
          <div className="absolute inset-0 bg-gradient-to-r from-ink-900 via-ink-900/85 to-brand-900/30" />
          <div className="relative grid gap-10 p-10 sm:p-16 lg:grid-cols-[1.3fr_1fr] lg:items-center">
            <div>
              <p className="text-[12px] font-semibold uppercase tracking-[0.24em] text-marigold">Admissions 2027–28</p>
              <h2 className="mt-4 font-display text-[40px] leading-[1.05] text-white sm:text-[56px]">
                Give your child a place <span className="italic text-marigold">to belong.</span>
              </h2>
              <p className="mt-5 max-w-lg text-[16px] text-white/75">Pre-register online in ten minutes. Our admissions team will call you within one working day to arrange a visit and placement test.</p>
            </div>
            <div className="space-y-3">
              <Link href="/admissions#apply" className="group flex items-center justify-between rounded-2xl bg-white p-5 text-ink-900 transition hover:-translate-y-0.5">
                <span>
                  <span className="block font-semibold">Pre-register online</span>
                  <span className="text-[13px] text-ink-700/70">Takes about 10 minutes</span>
                </span>
                <ArrowUpRight className="size-5 text-brand transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </Link>
              <Link href="/admissions#fees" className="group flex items-center justify-between rounded-2xl border border-white/20 bg-white/5 p-5 text-white backdrop-blur transition hover:bg-white/10">
                <span>
                  <span className="block font-semibold">See fees & scholarships</span>
                  <span className="text-[13px] text-white/60">Sibling, merit and need-based support</span>
                </span>
                <BookOpen className="size-5 text-marigold" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
