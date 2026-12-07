import type { Config } from "tailwindcss";
import animate from "tailwindcss-animate";

const withAlpha = (v: string) => `hsl(var(${v}) / <alpha-value>)`;

const config: Config = {
  darkMode: "class",
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    container: { center: true, padding: { DEFAULT: "1.25rem", lg: "2rem" }, screens: { "2xl": "1320px" } },
    extend: {
      colors: {
        background: withAlpha("--background"),
        foreground: withAlpha("--foreground"),
        surface: withAlpha("--surface"),
        "surface-2": withAlpha("--surface-2"),
        line: withAlpha("--line"),
        muted: withAlpha("--muted"),
        subtle: withAlpha("--subtle"),
        paper: withAlpha("--paper"),
        ink: {
          DEFAULT: withAlpha("--ink"),
          900: "#0E1424",
          800: "#151D33",
          700: "#1E2944",
          600: "#2B3858",
        },
        brand: {
          DEFAULT: withAlpha("--brand"),
          fg: withAlpha("--brand-fg"),
          soft: withAlpha("--brand-soft"),
          50: "#FBF1F2",
          100: "#F5DDE0",
          200: "#EAB8BF",
          300: "#D98896",
          400: "#C2566A",
          500: "#A6324A",
          600: "#8A1D2F",
          700: "#721628",
          800: "#5A1220",
          900: "#3F0D17",
        },
        marigold: {
          DEFAULT: "#E3A23B",
          50: "#FDF6E9",
          100: "#FAE9C8",
          200: "#F4D08E",
          300: "#EDB95B",
          400: "#E3A23B",
          500: "#C9851F",
          600: "#A26716",
          700: "#7A4D12",
        },
        sage: { DEFAULT: "#3E7A63", 50: "#EEF6F2", 100: "#D5EAE0", 500: "#3E7A63", 600: "#2F6150", 700: "#234A3D" },
        success: withAlpha("--success"),
        warning: withAlpha("--warning"),
        danger: withAlpha("--danger"),
        info: withAlpha("--info"),
      },
      fontFamily: {
        sans: ["var(--font-sans)", "ui-sans-serif", "system-ui", "sans-serif"],
        display: ["var(--font-display)", "ui-serif", "Georgia", "serif"],
        mono: ["var(--font-mono)", "ui-monospace", "SFMono-Regular", "monospace"],
        urdu: ["var(--font-urdu)", "serif"],
      },
      borderRadius: { xl: "0.875rem", "2xl": "1.125rem", "3xl": "1.5rem", "4xl": "2rem" },
      boxShadow: {
        card: "0 1px 0 0 hsl(var(--line) / 0.9), 0 1px 3px -1px rgb(20 24 40 / 0.06)",
        lift: "0 10px 30px -12px rgb(20 24 40 / 0.18), 0 2px 6px -2px rgb(20 24 40 / 0.08)",
        pop: "0 24px 60px -20px rgb(14 20 36 / 0.35), 0 8px 18px -8px rgb(14 20 36 / 0.18)",
        ring: "0 0 0 4px hsl(var(--brand) / 0.14)",
      },
      fontSize: {
        "2xs": ["0.6875rem", { lineHeight: "1rem" }],
      },
      keyframes: {
        "fade-up": { from: { opacity: "0", transform: "translateY(8px)" }, to: { opacity: "1", transform: "none" } },
        "fade-in": { from: { opacity: "0" }, to: { opacity: "1" } },
        "scale-in": { from: { opacity: "0", transform: "scale(.97)" }, to: { opacity: "1", transform: "none" } },
        "slide-in-right": { from: { transform: "translateX(100%)" }, to: { transform: "none" } },
        shimmer: { "100%": { transform: "translateX(100%)" } },
        marquee: { from: { transform: "translateX(0)" }, to: { transform: "translateX(-50%)" } },
        "pulse-dot": { "0%,100%": { opacity: "1" }, "50%": { opacity: ".35" } },
      },
      animation: {
        "fade-up": "fade-up .45s cubic-bezier(.2,.7,.2,1) both",
        "fade-in": "fade-in .3s ease both",
        "scale-in": "scale-in .18s cubic-bezier(.2,.7,.2,1) both",
        "slide-in-right": "slide-in-right .28s cubic-bezier(.2,.7,.2,1) both",
        shimmer: "shimmer 1.4s infinite",
        marquee: "marquee 40s linear infinite",
        "pulse-dot": "pulse-dot 1.6s ease-in-out infinite",
      },
    },
  },
  plugins: [animate],
};

export default config;
