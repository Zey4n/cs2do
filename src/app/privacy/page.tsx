import type { Metadata } from "next";
import { HandbookPage } from "@/components/HandbookPage";

export const metadata: Metadata = {
  title: "Privacy Policy",
};

export default function PrivacyPage() {
  return <HandbookPage initialSection="privacy" />;
}
