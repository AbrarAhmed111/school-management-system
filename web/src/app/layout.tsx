import "../assets/css/globals.css";
import type { Metadata, Viewport } from "next";
import { Fraunces, Plus_Jakarta_Sans, JetBrains_Mono, Noto_Nastaliq_Urdu } from "next/font/google";
import type { ReactNode } from "react";
import Providers from "@/store/Providers";

const sans = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-sans", display: "swap" });
const display = Fraunces({ subsets: ["latin"], variable: "--font-display", display: "swap", axes: ["SOFT", "opsz"] });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono", display: "swap" });
const urdu = Noto_Nastaliq_Urdu({ subsets: ["arabic"], variable: "--font-urdu", display: "swap", weight: ["400", "600"], preload: false });

export const metadata: Metadata = {
  title: { default: "The Smart School — Lahore", template: "%s · The Smart School" },
  description: "Playgroup to Grade 10 in Gulberg, Lahore. Strong academics, caring teachers, modern labs and a campus built for curious minds.",
  icons: { icon: "/favicon.svg" },
  manifest: "/manifest.webmanifest",
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  openGraph: { type: "website", locale: "en_PK", siteName: "The Smart School" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FAF7F2" },
    { media: "(prefers-color-scheme: dark)", color: "#0E1424" },
  ],
};

const themeScript = `try{if(['admin','teacher','parent','student','platform'].indexOf(location.pathname.split('/')[1])<0)throw 0;var u=JSON.parse(localStorage.getItem('smis.ui')||'{}');if(u.theme==='dark')document.documentElement.classList.add('dark');if(u.language==='ur'){document.documentElement.dir='rtl';document.documentElement.lang='ur'}}catch(e){}`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${sans.variable} ${display.variable} ${mono.variable} ${urdu.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body suppressHydrationWarning>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
