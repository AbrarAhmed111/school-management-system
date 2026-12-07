"use client";

import { useEffect } from "react";
import { useAppSelector } from "@/store/store";

/**
 * Applies the user's theme/language on <html> while mounted in a portal,
 * or forces light + English LTR on public pages and the login screen.
 */
export function ThemeScope({ mode }: { mode: "portal" | "public" }) {
  const ui = useAppSelector((s) => s.ui);
  useEffect(() => {
    const el = document.documentElement;
    if (mode === "public") {
      el.classList.remove("dark");
      el.lang = "en";
      el.dir = "ltr";
    } else {
      el.classList.toggle("dark", ui.theme === "dark");
      el.lang = ui.language;
      el.dir = ui.language === "ur" ? "rtl" : "ltr";
    }
  }, [mode, ui.theme, ui.language]);
  return null;
}
