import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { BrandMark } from "@/components/brand";
import { LaunchResearch } from "@/components/research/launch-research";
import { modes } from "@/data/research";

export const metadata: Metadata = { title: "New research" };

export default function ResearchPage() {
  return (
    <section className="workspace-home" aria-labelledby="new-research-title">
      <BrandMark />
      <h1 id="new-research-title" className="display-title">What are you <em>curious about?</em></h1>
      <p>Type or dictate a question to start a research session.</p>
      <LaunchResearch compact />
      <div className="depth-guide" aria-label="Research depth options">
        {Object.values(modes).map((mode) => <div key={mode.label}><strong>{mode.label}</strong><span>{mode.description}</span></div>)}
      </div>
      <Link href="/library" className="text-link">Browse your research library <ArrowRight size={15} /></Link>
    </section>
  );
}
