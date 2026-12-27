import type { Metadata } from "next";
import { ResearchLibrary } from "@/components/research/library";

export const metadata: Metadata = { title: "Research library" };

export default function LibraryPage() {
  return <ResearchLibrary />;
}
