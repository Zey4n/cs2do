import type { Metadata } from "next";
import { HandbookPage } from "@/components/HandbookPage";

export const metadata: Metadata = {
  title: "Terms of Use",
};

export default function TermsPage() {
  return <HandbookPage initialSection="terms" />;
}
