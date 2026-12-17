import { Suspense } from "react";
import type { Metadata } from "next";
import localFont from "next/font/local";
import { CosmosBackdrop } from "@/components/CosmosBackdrop";
import { MotionProvider } from "@/components/MotionProvider";
import { RouteProgressBar } from "@/components/RouteProgressBar";
import {
  CS2DO_THEME_IDS,
  DEFAULT_THEME_ID,
  THEME_STORAGE_KEY,
} from "@/lib/constants/themes";
import "./globals.css";

const sourceSerif = localFont({
  src: [
    { path: "./fonts/source-serif-4-latin.woff2", weight: "400 700", style: "normal" },
    { path: "./fonts/source-serif-4-italic-latin.woff2", weight: "400 700", style: "italic" },
  ],
  variable: "--font-serif",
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
    default: "To-Dos | BSCS",
    template: "%s | CS2DO",
  },
  description:
    "Shared calendar & deadlines for UP Manila BS Computer Science (Health Informatics and Statistical Computing).",
  openGraph: {
    title: "To-Dos | BSCS",
    description:
      "Shared calendar & deadlines for Health Informatics and Statistical Computing.",
    url: "https://cs2do.vercel.app",
    siteName: "CS2DO",
    locale: "en_PH",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "To-Dos | BSCS",
    description:
      "Shared calendar & deadlines for Health Informatics and Statistical Computing.",
  },
};

const themeBootstrapScript = `(function(){try{var t=localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)});var valid=${JSON.stringify(CS2DO_THEME_IDS)};if(t&&valid.indexOf(t)!==-1){document.documentElement.dataset.theme=t;}}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-theme={DEFAULT_THEME_ID}
      suppressHydrationWarning
      className={`${sourceSerif.variable} ${ibmPlexSans.variable} ${plexMono.variable}`}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{ __html: themeBootstrapScript }}
        />
      </head>
      <body className="cs2do-page-canvas min-h-[var(--cs2do-vh)] text-ink antialiased">
        <MotionProvider>
          <CosmosBackdrop />
          <Suspense fallback={null}>
            <RouteProgressBar />
          </Suspense>
          {children}
        </MotionProvider>
      </body>
    </html>
  );
}
