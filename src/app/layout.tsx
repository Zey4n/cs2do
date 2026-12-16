import type { Metadata } from "next";
import { IBM_Plex_Mono, IBM_Plex_Sans, Source_Serif_4 } from "next/font/google";
import { MotionProvider } from "@/components/MotionProvider";
import "./globals.css";

const sourceSerif = Source_Serif_4({
  subsets: ["latin"],
  variable: "--font-serif",
  weight: ["500", "600", "700"],
  display: "swap",
});

const ibmPlexSans = IBM_Plex_Sans({
  subsets: ["latin"],
  variable: "--font-sans-ui",
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  variable: "--font-plex-mono",
  weight: ["400", "500", "600"],
  display: "swap",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://cs2do.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "CS2DO — BSCS | To-Dos",
    template: "%s | CS2DO",
  },
  description:
    "Shared calendar & deadlines for UP Manila BS Computer Science (Health Informatics and Statistical Computing).",
  openGraph: {
    title: "CS2DO — BSCS | To-Dos",
    description:
      "Shared calendar & deadlines for Health Informatics and Statistical Computing.",
    url: "https://cs2do.vercel.app",
    siteName: "CS2DO",
    locale: "en_PH",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "CS2DO — BSCS | To-Dos",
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
      <body className="min-h-screen bg-[#F8F6F1] text-[#171B1F] antialiased">
        <MotionProvider>{children}</MotionProvider>
      </body>
    </html>
  );
}
