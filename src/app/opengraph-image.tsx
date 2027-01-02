import { renderLinkPreview } from "@/lib/brand/link-preview-image";
import { LINK_PREVIEW_ALT, LINK_PREVIEW_SIZE } from "@/lib/link-looks";

export const alt = LINK_PREVIEW_ALT;
export const size = LINK_PREVIEW_SIZE;
export const contentType = "image/png";

export default function OpenGraphImage() {
  return renderLinkPreview("classic");
}
