import type { Metadata } from "next";
import { HandbookPage } from "@/components/HandbookPage";

export const metadata: Metadata = {
  title: "About",
};

export default function AboutPage() {
  return <HandbookPage initialSection="about" />;
}
