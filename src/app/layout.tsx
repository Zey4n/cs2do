import type { Metadata } from "next";
import { IBM_Plex_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  weight: ["400", "500", "600", "700"],
});

const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  variable: "--font-plex-mono",
  weight: ["400", "500", "600"],
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://cs2do.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "BSCS | To-Dos",
    template: "%s | BSCS To-Dos",
  },
  description:
    "Shared block deadline calendar and GC digest generator for UP Manila BS Computer Science (StatComp & HI tracks).",
  openGraph: {
    title: "CS2DO — UP Manila BSCS Block Deadlines",
    description:
      "Track StatComp, HI, and shared major deadlines plus UPM 2nd Sem AY 2026–2027 academic dates.",
    url: "https://cs2do.vercel.app",
    siteName: "CS2DO",
    locale: "en_PH",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "CS2DO — UP Manila BSCS Block Deadlines",
    description:
      "Track StatComp, HI, and shared major deadlines plus UPM 2nd Sem AY 2026–2027 academic dates.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${plexMono.variable}`}
    >
      <body className="min-h-screen bg-[#F4EDE1] text-[#101828] antialiased">
        {children}
      </body>
    </html>
  );
}
