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

export const metadata: Metadata = {
  title: {
    default: "BSCS | To-Dos",
    template: "%s | BSCS To-Dos",
  },
  description:
    "Shared block deadline calendar and GC digest generator for UP Manila BS Computer Science (StatComp & HI tracks).",
  openGraph: {
    title: "CS2DO — Computer Sciences To Do's",
    description:
      "Track StatComp, HI, and shared major deadlines plus UPM 2nd Sem AY 2026–2027 academic dates.",
    type: "website",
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
