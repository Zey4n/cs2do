import { Suspense } from "react";
import type { Metadata } from "next";
import localFont from "next/font/local";
import { CosmosBackdrop } from "@/components/CosmosBackdrop";
import { MotionProvider } from "@/components/MotionProvider";
import { RouteProgressBar } from "@/components/RouteProgressBar";
import {
  DEFAULT_THEME_ID,
  buildThemeBootstrapScript,
} from "@/lib/constants/themes";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import "./globals.css";

const besley = localFont({
  src: "./fonts/besley-latin.woff2",
  variable: "--font-serif",
  weight: "400 900",
  style: "normal",
  display: "swap",
  adjustFontFallback: "Times New Roman",
});

const asap = localFont({
  src: "./fonts/asap-latin.woff2",
  variable: "--font-sans-ui",
  weight: "400 800",
  style: "normal",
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

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const themeBootstrapScript = buildThemeBootstrapScript(isSupabaseConfigured());

  return (
    <html
      lang="en"
      data-theme={DEFAULT_THEME_ID}
      suppressHydrationWarning
      className={`${besley.variable} ${asap.variable}`}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{ __html: themeBootstrapScript }}
        />
      </head>
      <body className="cs2do-page-canvas min-h-[var(--cs2do-svh)] text-ink antialiased">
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
