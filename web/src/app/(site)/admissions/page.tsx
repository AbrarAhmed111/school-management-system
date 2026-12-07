import Image from "next/image";
import type { Metadata } from "next";
import { ClipboardList, FileCheck2, PhoneCall, School, Wallet } from "lucide-react";
import { PageHero } from "@/components/site/page-hero";
import { Reveal, SectionHeading } from "@/components/site/site-chrome";
import { PreRegistrationForm } from "@/components/site/forms";
import { FaqList } from "@/components/site/faq";
import { FAQ, IMG } from "@/lib/site-content";
import { CLASSES, FEE_STRUCTURE } from "@/lib/data/seed";
import { formatPKR } from "@/lib/utils";

export const metadata: Metadata = { title: "Admissions" };

const STEPS = [
  { icon: ClipboardList, t: "Pre-register online", b: "Ten minutes, on any phone. You'll get a reference number straight away." },
  { icon: PhoneCall, t: "We call you", b: "Within one working day, to book a campus visit and answer your questions." },
  { icon: School, t: "Visit & placement", b: "Grade 1 and above sit a short placement test; younger children meet us for an informal chat." },
  { icon: FileCheck2, t: "Documents", b: "B-Form, parents' CNICs, previous result and leaving certificate, and four photographs." },
  { icon: Wallet, t: "Confirm your seat", b: "Pay the admission challan at the bank, online, or at our counter — and you're in." },
];

export default function AdmissionsPage() {
  const groups = [
    { label: "Early Years", ids: ["pg", "nur", "prep"] },
    { label: "Primary", ids: ["g1", "g2", "g3", "g4", "g5"] },
    { label: "Secondary", ids: ["g6", "g7", "g8", "g9", "g10"] },
  ];
  return (
    <>
      <PageHero eyebrow="Admissions 2027–28" title={<>Joining us is <em className="text-brand">simple</em></>} intro="Admissions are open from Playgroup to Grade 9. Seats are limited in every section, so we recommend applying early." image={IMG.studentGirlUniform} alt="Student in school uniform" position="center 25%" />
      <section className="py-16">
        <div className="container">
          <ol className="grid gap-4 md:grid-cols-5">
            {STEPS.map((s, i) => (
              <Reveal as="li" key={s.t} delay={i * 70} className="relative rounded-3xl bg-white p-6 shadow-[0_1px_0_rgb(0_0_0/.04)]">
                <span className="absolute right-5 top-4 font-display text-4xl text-ink-900/[0.07]">{i + 1}</span>
                <s.icon className="size-6 text-brand" />
                <p className="mt-4 font-semibold text-ink-900">{s.t}</p>
                <p className="mt-1.5 text-[13.5px] leading-relaxed text-ink-700/70">{s.b}</p>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      <section id="apply" className="scroll-mt-24 bg-[#F3ECE2] py-24 dark:bg-ink-800">
        <div className="container grid gap-12 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <SectionHeading eyebrow="Online pre-registration" title="Tell us about your child" intro="This isn't a commitment — it simply reserves your place in the queue. Our admissions team reviews every form personally." />
            <div className="relative mt-10 hidden aspect-[4/5] max-w-sm overflow-hidden rounded-[999px_999px_28px_28px] lg:block">
              <Image src={IMG.portraitBoy} alt="Junior student" fill sizes="380px" className="object-cover object-top" />
            </div>
          </div>
          <PreRegistrationForm />
        </div>
      </section>

      <section id="fees" className="scroll-mt-24 py-24">
        <div className="container">
          <SectionHeading eyebrow="Fee structure 2026–27" title="Clear fees, no surprises" intro="Monthly tuition is billed April to March. June–July are billed together, and vacation months carry an automatic discount." />
          <div className="mt-12 grid gap-6 lg:grid-cols-3">
            {groups.map((g, gi) => (
              <Reveal key={g.label} delay={gi * 90} className="overflow-hidden rounded-[28px] border border-ink-900/10 bg-white">
                <div className={`px-7 py-5 ${gi === 1 ? "bg-brand text-white" : "bg-ink-900 text-white"}`}>
                  <p className="font-display text-2xl">{g.label}</p>
                </div>
                <table className="w-full text-[14px]">
                  <thead>
                    <tr className="text-left text-xs uppercase tracking-wider text-ink-700/50">
                      <th className="px-7 pb-2 pt-5 font-semibold">Class</th>
                      <th className="px-7 pb-2 pt-5 text-right font-semibold">Monthly tuition</th>
                    </tr>
                  </thead>
                  <tbody>
                    {g.ids.map((id) => {
                      const fs = FEE_STRUCTURE.find((f) => f.classId === id)!;
                      return (
                        <tr key={id} className="border-t border-ink-900/5">
                          <td className="px-7 py-3 text-ink-800">{CLASSES.find((c) => c.id === id)!.name}</td>
                          <td className="px-7 py-3 text-right font-semibold tabular text-ink-900">{formatPKR(fs.tuition)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                <p className="border-t border-ink-900/5 px-7 py-4 text-[12.5px] text-ink-700/60">Annual fund {formatPKR(FEE_STRUCTURE.find((f) => f.classId === g.ids[0])!.annualFund)} · Admission fee {formatPKR(FEE_STRUCTURE.find((f) => f.classId === g.ids[0])!.admissionFee)} · Refundable security {formatPKR(FEE_STRUCTURE.find((f) => f.classId === g.ids[0])!.security)}</p>
              </Reveal>
            ))}
          </div>
          <div id="scholarships" className="mt-12 grid scroll-mt-24 gap-4 md:grid-cols-4">
            {[
              ["Siblings", "10% for the 2nd child, 15% for the 3rd and later — on tuition."],
              ["Merit scholarship", "25% for 80–89.99%, 50% for 90% and above, renewed each year."],
              ["Orphans", "100% tuition waiver, with dignity and full confidentiality."],
              ["Need-based", "Assessed case by case by the Principal. Ask us in confidence."],
            ].map(([t, b]) => (
              <div key={t} className="rounded-3xl bg-marigold-50 p-6">
                <p className="font-semibold text-ink-900">{t}</p>
                <p className="mt-1.5 text-[13.5px] text-ink-700/75">{b}</p>
              </div>
            ))}
          </div>
          <p className="mt-6 text-[13px] text-ink-700/60">Vacation discount on tuition: May 25%, June 50%, July 50%, August 25%. Concessions do not stack — the single highest applies. Fees never hold back report cards or admit cards.</p>
        </div>
      </section>

      <section id="faq" className="scroll-mt-24 bg-paper pb-28">
        <div className="container grid gap-12 lg:grid-cols-[0.75fr_1.25fr]">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <SectionHeading eyebrow="Questions parents ask" title="Admissions FAQ" intro="Can't find your answer? Our admissions team replies on WhatsApp within the school day." />
            <div className="relative mt-10 hidden aspect-[5/4] overflow-hidden rounded-[28px] lg:block">
              <Image src={IMG.teacherGuiding} alt="A teacher helping a student" fill sizes="420px" className="object-cover" />
              <div className="absolute inset-x-4 bottom-4 rounded-2xl bg-white/90 p-4 text-[13.5px] text-ink-800 backdrop-blur">
                <span className="font-semibold">Visit any weekday</span> · campus tours at 10:00 and 12:00
              </div>
            </div>
          </div>
          <FaqList items={FAQ} />
        </div>
      </section>
    </>
  );
}
