import type { MetadataRoute } from "next";
import { NEWS, slugify } from "@/lib/site-content";

const BASE = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ["", "/about", "/academics", "/facilities", "/student-life", "/admissions", "/news", "/contact"];
  return [
    ...pages.map((p) => ({ url: `${BASE}${p}`, changeFrequency: "monthly" as const, priority: p === "" ? 1 : 0.7 })),
    ...NEWS.map((n) => ({ url: `${BASE}/news/${slugify(n.title)}`, lastModified: n.date, changeFrequency: "yearly" as const, priority: 0.5 })),
  ];
}
