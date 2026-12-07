"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowUpRight, Menu as MenuIcon, X, Phone, MapPin, Mail, Clock } from "lucide-react";
import { FaFacebookF, FaInstagram, FaLinkedinIn, FaYoutube, FaWhatsapp } from "react-icons/fa6";
import { AnimatePresence, motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { SCHOOL } from "@/lib/data/seed";

export function Crest({ className, light }: { className?: string; light?: boolean }) {
  return (
    <svg viewBox="0 0 48 56" className={className} aria-hidden>
      <path d="M24 2 44 9v17c0 14-8.6 23.4-20 28C12.6 49.4 4 40 4 26V9z" fill={light ? "#fff" : "#8A1D2F"} />
      <path d="M24 7.5 39.5 13v13c0 11.2-6.6 18.9-15.5 22.9C15.1 44.9 8.5 37.2 8.5 26V13z" fill="none" stroke="#E3A23B" strokeWidth="1.6" />
      <path d="M15 22.5c3-1.6 6-1.6 9 0 3-1.6 6-1.6 9 0v11c-3-1.6-6-1.6-9 0-3-1.6-6-1.6-9 0z" fill={light ? "#8A1D2F" : "#fff"} />
      <path d="M24 22.5v11" stroke={light ? "#fff" : "#8A1D2F"} strokeWidth="1.2" />
      <circle cx="24" cy="15.5" r="2.2" fill="#E3A23B" />
    </svg>
  );
}

export function Logo({ light, compact }: { light?: boolean; compact?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <Crest className="h-10 w-9 shrink-0" />
      {!compact && (
        <span className="leading-none">
          <span className={cn("block font-display text-[19px] font-semibold tracking-tight", light ? "text-white" : "text-ink-900 dark:text-white")}>The Smart School</span>
          <span className={cn("mt-1 block text-[10px] font-semibold uppercase tracking-[0.22em]", light ? "text-white/70" : "text-brand")}>Lahore · Est. 1998</span>
        </span>
      )}
    </span>
  );
}

const NAV = [
  { href: "/about", label: "About" },
  { href: "/academics", label: "Academics" },
  { href: "/facilities", label: "Campus" },
  { href: "/student-life", label: "Student life" },
  { href: "/admissions", label: "Admissions" },
  { href: "/news", label: "News & Events" },
  { href: "/contact", label: "Contact" },
];

export function SiteHeader() {
  const path = usePathname();
  const overHero = path === "/";
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  useEffect(() => setOpen(false), [path]);
  const solid = scrolled || !overHero;

  return (
    <>
      <div className="hidden bg-ink-900 text-[12px] text-white/75 lg:block">
        <div className="container flex h-9 items-center justify-between">
          <div className="flex items-center gap-5">
            <span className="flex items-center gap-1.5">
              <MapPin className="size-3.5 text-marigold" /> {SCHOOL.campus}
            </span>
            <span className="flex items-center gap-1.5">
              <Clock className="size-3.5 text-marigold" /> Office: Mon–Fri, 8:00–15:00
            </span>
          </div>
          <div className="flex items-center gap-5">
            <a href={`tel:${SCHOOL.phone.replace(/\D/g, "")}`} className="flex items-center gap-1.5 hover:text-white">
              <Phone className="size-3.5" /> {SCHOOL.phone}
            </a>
            <a href={`mailto:${SCHOOL.admissionsEmail}`} className="flex items-center gap-1.5 hover:text-white">
              <Mail className="size-3.5" /> {SCHOOL.admissionsEmail}
            </a>
            <SocialIcons size="sm" />
          </div>
        </div>
      </div>
      <header className={cn("sticky top-0 z-50 transition-[background,box-shadow,backdrop-filter] duration-300", solid ? "bg-paper/85 shadow-[0_1px_0_hsl(var(--line))] backdrop-blur-xl" : "bg-transparent")}>
        <div className="container flex h-[72px] items-center justify-between gap-6">
          <Link href="/" aria-label="The Smart School home">
            <Logo />
          </Link>
          <nav className="hidden items-center gap-0.5 xl:flex">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} className={cn("relative whitespace-nowrap rounded-full px-3 py-2 text-[14px] font-medium transition-colors", path.startsWith(n.href) ? "text-brand" : "text-ink-800/80 hover:text-ink-900 dark:text-white/80")}>
                {n.label}
                {path.startsWith(n.href) && <motion.span layoutId="nav-dot" className="absolute bottom-0.5 left-1/2 size-1 -translate-x-1/2 rounded-full bg-brand" />}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <Link href="/login" className="hidden whitespace-nowrap rounded-full px-4 py-2 text-[14px] font-semibold text-ink-800 transition hover:bg-ink-900/5 sm:inline-flex dark:text-white">
              Log in
            </Link>
            <Link href="/admissions#apply" className="group hidden items-center gap-1.5 whitespace-nowrap rounded-full bg-brand px-5 py-2.5 text-[14px] font-semibold text-white shadow-[0_8px_20px_-8px_rgb(138_29_47/.7)] transition hover:bg-brand-700 sm:inline-flex">
              <span className="2xl:hidden">Apply now</span>
              <span className="hidden 2xl:inline">Apply for 2027–28</span>
              <ArrowUpRight className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </Link>
            <button onClick={() => setOpen(true)} className="grid size-10 place-items-center rounded-full border border-line bg-surface xl:hidden" aria-label="Open menu">
              <MenuIcon className="size-5" />
            </button>
          </div>
        </div>
      </header>
      <AnimatePresence>
        {open && (
          <motion.div className="fixed inset-0 z-[90] bg-ink-900 text-white xl:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="container flex h-[72px] items-center justify-between">
              <Logo light />
              <button onClick={() => setOpen(false)} className="grid size-10 place-items-center rounded-full bg-white/10" aria-label="Close menu">
                <X className="size-5" />
              </button>
            </div>
            <nav className="container mt-6 flex flex-col">
              {[{ href: "/", label: "Home" }, ...NAV].map((n, i) => (
                <motion.div key={n.href} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.04 * i }}>
                  <Link href={n.href} className="block border-b border-white/10 py-4 font-display text-3xl">
                    {n.label}
                  </Link>
                </motion.div>
              ))}
              <div className="mt-8 flex gap-3">
                <Link href="/login" className="flex-1 rounded-full border border-white/20 py-3 text-center font-semibold">
                  Portal login
                </Link>
                <Link href="/admissions#apply" className="flex-1 rounded-full bg-brand py-3 text-center font-semibold">
                  Apply now
                </Link>
              </div>
              <div className="mt-8">
                <SocialIcons light />
              </div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

const SOCIALS = [
  { key: "facebook", label: "Facebook", Icon: FaFacebookF, color: "#1877F2" },
  { key: "instagram", label: "Instagram", Icon: FaInstagram, color: "#E4405F" },
  { key: "linkedin", label: "LinkedIn", Icon: FaLinkedinIn, color: "#0A66C2" },
  { key: "youtube", label: "YouTube", Icon: FaYoutube, color: "#FF0000" },
  { key: "whatsapp", label: "WhatsApp", Icon: FaWhatsapp, color: "#25D366" },
] as const;

/** Brand icons; URLs come from SCHOOL.social so they can be pointed at real accounts later. */
export function SocialIcons({ light, size = "md" }: { light?: boolean; size?: "sm" | "md" }) {
  return (
    <div className="flex items-center gap-2">
      {SOCIALS.map(({ key, label, Icon, color }) => (
        <a
          key={key}
          href={SCHOOL.social[key]}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`The Smart School on ${label}`}
          className={cn(
            "group relative grid place-items-center rounded-full transition-all duration-200 hover:-translate-y-0.5",
            size === "sm" ? "size-6 [&_svg]:size-3" : "size-10 border [&_svg]:size-[17px]",
            size === "md" && (light ? "border-white/15 bg-white/5 text-white" : "border-line bg-surface text-ink-800"),
          )}
          style={{ ["--brand-c" as string]: color }}
        >
          <span className={cn("absolute inset-0 scale-50 rounded-full opacity-0 transition-all duration-200 group-hover:scale-100 group-hover:opacity-100", size === "sm" && "hidden")} style={{ background: color }} />
          <Icon className={cn("relative transition-colors duration-200", size === "md" && "group-hover:text-white")} />
        </a>
      ))}
    </div>
  );
}

export function SiteFooter() {
  return (
    <footer className="relative overflow-hidden bg-ink-900 text-white">
      <div className="pointer-events-none absolute -right-40 -top-40 size-[520px] rounded-full bg-brand/25 blur-3xl" />
      <div className="container relative">
        <div className="grid gap-10 border-b border-white/10 py-16 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <Logo light />
            <p className="mt-5 max-w-sm text-[14px] leading-relaxed text-white/65">A Playgroup to Grade 10 school in the heart of Gulberg, raising thoughtful, capable young people since 1998 — with strong academics, real care, and room to grow.</p>
            <div className="mt-6">
              <SocialIcons light />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-5">
            <FooterCol title="School" links={[["About us", "/about"], ["Leadership", "/about#leadership"], ["Campus & facilities", "/facilities"], ["Student life", "/student-life"], ["News & events", "/news"], ["Careers", "/contact#careers"]]} />
            <FooterCol title="Admissions" links={[["How to apply", "/admissions"], ["Fee structure", "/admissions#fees"], ["Online pre-registration", "/admissions#apply"], ["Scholarships", "/admissions#scholarships"], ["FAQs", "/admissions#faq"], ["Book a visit", "/contact"]]} />
            <FooterCol title="Portals" links={[["Parent portal", "/login"], ["Student portal", "/login"], ["Staff login", "/login"], ["Pay fees online", "/login"], ["Academic calendar", "/news#calendar"]]} />
          </div>
          <div className="lg:col-span-3">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-marigold">Visit us</p>
            <ul className="mt-4 space-y-3 text-[14px] text-white/75">
              <li className="flex gap-3">
                <MapPin className="mt-0.5 size-4 shrink-0 text-white/40" />
                {SCHOOL.address}
              </li>
              <li className="flex gap-3">
                <Phone className="mt-0.5 size-4 shrink-0 text-white/40" />
                <span>
                  <a className="hover:text-white" href="tel:04235778800">
                    {SCHOOL.phone}
                  </a>
                  <br />
                  <a className="hover:text-white" href={SCHOOL.social.whatsapp}>
                    {SCHOOL.mobile} (WhatsApp)
                  </a>
                </span>
              </li>
              <li className="flex gap-3">
                <Mail className="mt-0.5 size-4 shrink-0 text-white/40" />
                <a className="hover:text-white" href={`mailto:${SCHOOL.email}`}>
                  {SCHOOL.email}
                </a>
              </li>
              <li className="flex gap-3">
                <Clock className="mt-0.5 size-4 shrink-0 text-white/40" />
                Mon–Thu 7:50–1:10 · Fri 7:50–12:00
              </li>
            </ul>
          </div>
        </div>
        <div className="flex flex-col items-start justify-between gap-3 py-6 text-[12.5px] text-white/50 sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} The Smart School, Lahore. All rights reserved.</p>
          <div className="flex gap-5">
            <Link href="/contact#privacy" className="hover:text-white">
              Privacy notice
            </Link>
            <Link href="/contact#safeguarding" className="hover:text-white">
              Safeguarding
            </Link>
            <span>Photography: Unsplash contributors</span>
          </div>
        </div>
      </div>
    </footer>
  );
}

function FooterCol({ title, links }: { title: string; links: [string, string][] }) {
  return (
    <div>
      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-marigold">{title}</p>
      <ul className="mt-4 space-y-2.5 text-[14px]">
        {links.map(([l, h]) => (
          <li key={l}>
            <Link href={h} className="link-underline text-white/70 transition-colors hover:text-white">
              {l}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Reveal-on-scroll with IntersectionObserver (CSS transition, no JS animation loop). */
export function Reveal({ children, className, delay = 0, as: Tag = "div" }: { children: ReactNode; className?: string; delay?: number; as?: "div" | "section" | "li" }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          el.classList.add("is-visible");
          io.disconnect();
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <Tag ref={ref as never} className={cn("reveal", className)} style={{ transitionDelay: `${delay}ms` }}>
      {children}
    </Tag>
  );
}

export function SectionHeading({ eyebrow, title, intro, align = "left", light }: { eyebrow: string; title: ReactNode; intro?: ReactNode; align?: "left" | "center"; light?: boolean }) {
  return (
    <div className={cn("max-w-2xl", align === "center" && "mx-auto text-center")}>
      <p className={cn("mb-4 inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.24em]", light ? "text-marigold" : "text-brand")}>
        <span className={cn("h-px w-6", light ? "bg-marigold" : "bg-brand")} />
        {eyebrow}
      </p>
      <h2 className={cn("font-display text-[34px] font-medium leading-[1.08] tracking-[-0.015em] sm:text-[44px]", light ? "text-white" : "text-ink-900 dark:text-white")}>{title}</h2>
      {intro && <p className={cn("mt-5 text-[16px] leading-relaxed", light ? "text-white/70" : "text-ink-700/80 dark:text-white/70")}>{intro}</p>}
    </div>
  );
}
