import type { Metadata } from "next";
import { Clock, Mail, MapPin, Navigation, Phone } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa6";
import { SectionHeading, SocialIcons } from "@/components/site/site-chrome";
import { ContactForm } from "@/components/site/forms";
import { SCHOOL } from "@/lib/data/seed";

export const metadata: Metadata = { title: "Contact" };

export default function ContactPage() {
  const cards = [
    { icon: Phone, t: "Call the front office", v: SCHOOL.phone, href: "tel:04235778800" },
    { icon: FaWhatsapp, t: "WhatsApp admissions", v: SCHOOL.mobile, href: SCHOOL.social.whatsapp },
    { icon: Mail, t: "Email", v: SCHOOL.email, href: `mailto:${SCHOOL.email}` },
    { icon: Clock, t: "Office hours", v: "Mon–Fri, 8:00 AM – 3:00 PM" },
  ];
  return (
    <section className="py-16 sm:py-24">
      <div className="container grid gap-14 lg:grid-cols-2">
        <div>
          <SectionHeading eyebrow="Contact" title={<>We&apos;d love to <em className="text-brand">hear from you</em></>} intro="Questions about admissions, fees or transport? Want to visit? Send us a message and the right person will call you back." />
          <div className="mt-10 grid gap-4 sm:grid-cols-2">
            {cards.map((c) => (
              <a key={c.t} href={c.href} className="group rounded-3xl bg-white p-6 transition hover:-translate-y-0.5 hover:shadow-lift">
                <c.icon className="size-5 text-brand" />
                <p className="mt-4 text-[13px] text-ink-700/60">{c.t}</p>
                <p className="font-semibold text-ink-900">{c.v}</p>
              </a>
            ))}
          </div>
          <a href="https://maps.google.com/?q=Gulberg+III+Lahore" target="_blank" rel="noopener noreferrer" className="group relative mt-4 flex h-56 items-end overflow-hidden rounded-3xl bg-[#E9E2D6] p-6">
            {/* stylised map: streets as strokes, no third-party embed */}
            <svg className="absolute inset-0 size-full text-white" preserveAspectRatio="none" viewBox="0 0 400 220" aria-hidden>
              <g stroke="currentColor" strokeWidth="10" fill="none" opacity=".9">
                <path d="M-10 160 L410 60" />
                <path d="M120 -10 L180 230" />
                <path d="M260 -10 L300 230" />
              </g>
              <g stroke="currentColor" strokeWidth="4" fill="none" opacity=".7">
                <path d="M-10 90 L410 120" />
                <path d="M40 -10 L60 230" />
                <path d="M350 -10 L340 230" />
              </g>
              <circle cx="216" cy="110" r="40" fill="#8A1D2F" opacity=".1" />
            </svg>
            <span className="absolute left-[54%] top-[42%] grid size-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-brand text-white shadow-lift ring-8 ring-brand/15">
              <MapPin className="size-5" />
            </span>
            <span className="relative flex w-full items-center justify-between rounded-2xl bg-white/90 px-4 py-3 text-[14px] backdrop-blur">
              <span>
                <span className="block font-semibold text-ink-900">{SCHOOL.address}</span>
              </span>
              <Navigation className="size-4 text-brand transition-transform group-hover:translate-x-0.5" />
            </span>
          </a>
          <div className="mt-8">
            <SocialIcons />
          </div>
        </div>
        <div className="lg:pt-24">
          <ContactForm />
          <div id="privacy" className="mt-10 scroll-mt-24 text-[13.5px] leading-relaxed text-ink-700/70">
            <p className="font-semibold text-ink-900">Privacy notice</p>
            <p className="mt-1">We collect only what we need to educate and care for your child. Records are stored securely, access is limited by role, and we never sell or share your data.</p>
          </div>
          <div id="safeguarding" className="mt-6 scroll-mt-24 text-[13.5px] leading-relaxed text-ink-700/70">
            <p className="font-semibold text-ink-900">Safeguarding</p>
            <p className="mt-1">Our Principal is the designated safeguarding lead. Any concern about a child&apos;s safety can be raised in confidence at the front office.</p>
          </div>
          <div id="careers" className="mt-6 scroll-mt-24 text-[13.5px] leading-relaxed text-ink-700/70">
            <p className="font-semibold text-ink-900">Careers</p>
            <p className="mt-1">We hire subject specialists every spring. Email your CV to {SCHOOL.email} with the subject in the title.</p>
          </div>
        </div>
      </div>
    </section>
  );
}
