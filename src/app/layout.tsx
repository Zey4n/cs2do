import { Suspense } from "react";
import type { Metadata } from "next";
import localFont from "next/font/local";
import { MotionProvider } from "@/components/MotionProvider";
import { RouteProgressBar } from "@/components/RouteProgressBar";
import "./globals.css";

const sourceSerif = localFont({
  src: "./fonts/source-serif-4-latin.woff2",
  variable: "--font-serif",
  weight: "400 700",
  style: "normal",
  display: "swap",
});

const ibmPlexSans = localFont({
  src: "./fonts/ibm-plex-sans-latin.woff2",
  variable: "--font-sans-ui",
  weight: "400 700",
  style: "normal",
  display: "swap",
});

const plexMono = localFont({
  src: [
    { path: "./fonts/ibm-plex-mono-400.woff2", weight: "400", style: "normal" },
    { path: "./fonts/ibm-plex-mono-500.woff2", weight: "500", style: "normal" },
    { path: "./fonts/ibm-plex-mono-600.woff2", weight: "600", style: "normal" },
  ],
  variable: "--font-plex-mono",
  display: "swap",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://cs2do.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "CS2DO — UPM BSCS Shared Calendar & Deadlines",
    template: "%s | CS2DO",
  },
  description:
    "Shared calendar & deadlines for UP Manila BS Computer Science (Health Informatics and Statistical Computing).",
  openGraph: {
    title: "CS2DO — UPM BSCS Shared Calendar & Deadlines",
    description:
      "Shared calendar & deadlines for Health Informatics and Statistical Computing.",
    url: "https://cs2do.vercel.app",
    siteName: "CS2DO",
    locale: "en_PH",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "CS2DO — UPM BSCS Shared Calendar & Deadlines",
    description:
      "Shared calendar & deadlines for Health Informatics and Statistical Computing.",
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
      className={`${sourceSerif.variable} ${ibmPlexSans.variable} ${plexMono.variable}`}
    >
      <body className="min-h-[var(--cs2do-vh)] bg-[#F8F6F1] text-[#171B1F] antialiased">
        <MotionProvider>
          <Suspense fallback={null}>
            <RouteProgressBar />
          </Suspense>
          {children}
        </MotionProvider>
      </body>
    </html>
  );
}
