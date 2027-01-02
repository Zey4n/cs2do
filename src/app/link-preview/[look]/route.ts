import { renderLinkPreview } from "@/lib/brand/link-preview-image";
import { LINK_LOOKS, normalizeLinkLook } from "@/lib/link-looks";

export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return LINK_LOOKS.map((look) => ({ look }));
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ look: string }> }
) {
  const { look } = await params;
  return renderLinkPreview(normalizeLinkLook(look));
}
