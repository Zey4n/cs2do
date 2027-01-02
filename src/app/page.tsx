import type { Metadata } from "next";
import { CS2DOBoard } from "@/components/CS2DOBoard";
import { getBoardSnapshot } from "@/lib/data/server-queries";
import {
  LINK_PREVIEW_ALT,
  LINK_PREVIEW_SIZE,
  normalizeLinkLook,
} from "@/lib/link-looks";
import { metadata as siteMetadata } from "@/app/layout";

export const dynamic = "force-dynamic";

interface HomePageProps {
  searchParams: Promise<{ auth_error?: string; look?: string }>;
}

/** `?look=sakura` only changes the link preview, never the visitor's theme. */
export async function generateMetadata({
  searchParams,
}: HomePageProps): Promise<Metadata> {
  const look = normalizeLinkLook((await searchParams).look);
  if (look === "classic") return {};
  const images = [
    {
      url: `/link-preview/${look}`,
      alt: LINK_PREVIEW_ALT,
      type: "image/png",
      ...LINK_PREVIEW_SIZE,
    },
  ];
  return {
    // No og:url: Next.js drops its `?look=`, and chat apps would then file every
    // look under the plain link. Without it they use the link that was posted.
    openGraph: { ...siteMetadata.openGraph, url: undefined, images },
    twitter: { ...siteMetadata.twitter, images },
  };
}

export default async function HomePage({ searchParams }: HomePageProps) {
  const params = await searchParams;
  const snapshot = await getBoardSnapshot(params.auth_error ?? null);
  return (
    <CS2DOBoard
      initialSnapshot={snapshot}
      initialNowIso={new Date().toISOString()}
    />
  );
}
