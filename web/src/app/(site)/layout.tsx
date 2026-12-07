import type { ReactNode } from "react";
import { SiteFooter, SiteHeader } from "@/components/site/site-chrome";
import { ThemeScope } from "@/components/site/theme-scope";

export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grain min-h-screen bg-paper text-ink-900">
      <ThemeScope mode="public" />
      <SiteHeader />
      <main>{children}</main>
      <SiteFooter />
    </div>
  );
}
