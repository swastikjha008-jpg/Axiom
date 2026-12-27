"use client";

import { useRouter } from "next/navigation";
import { createContext, useContext, useState, type ComponentProps } from "react";
import { ArrowUpRight, Copy, Download, Printer } from "lucide-react";
import ReactMarkdown, { type Components } from "react-markdown";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { errorMessage } from "@/services/backend";
import { useResearch } from "@/stores/research";
import type { ReportSection, ResearchSession, ResearchSource } from "@/types/research";

type CitationHandler = (id: string, trigger?: HTMLButtonElement) => void;
const ReportCitations = createContext<{ discovered: ResearchSource[]; onCitation: CitationHandler } | null>(null);

function ReportCitation({ href, children }: ComponentProps<"a">) {
  const citations = useContext(ReportCitations);
  const sourceId = href?.match(/^#source-(S?\d+)$/)?.[1];
  const source = citations?.discovered.find((item) => item.id === sourceId);

  return citations && source ? <button type="button" className="citation" onClick={(event) => citations.onCitation(source.id, event.currentTarget)} aria-label={`Open citation ${source.id}: ${source.title}`}>{children}</button> : <span>{children}</span>;
}

const markdownComponents: Components = {
  a: ReportCitation,
  img: ({ alt }) => alt ? <span>{alt}</span> : null,
};

function reportLabel(session: ResearchSession) {
  return !session.backend ? "Illustrative demo report" : session.backend.provider === "fake" ? "Offline report with sample evidence" : "Research findings and evidence";
}

function toMarkdown(session: ResearchSession, sections: ReportSection[], discovered: ResearchSource[]) {
  const markdown = [`# ${session.title.replace(/[\r\n]+/g, " ")}`, `> ${reportLabel(session)}`, ...sections.map((section) => `## ${section.title}\n\n${section.markdown}`)].join("\n\n");
  return markdown.replace(/\]\(#source-(S?\d+)\)/g, (link, id: string) => {
    const url = discovered.find((source) => source.id === id)?.url;
    return url ? `](${url})` : link;
  });
}

async function copy(text: string, message: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(message);
  } catch {
    toast.error("Clipboard unavailable. You can select the text or download Markdown.");
  }
}

export function ReportView({ session, sections, discovered, onCitation }: { session: ResearchSession; sections: ReportSection[]; discovered: ResearchSource[]; onCitation: CitationHandler }) {
  const router = useRouter();
  const start = useResearch((state) => state.start);
  const startDemo = useResearch((state) => state.startDemo);
  const [followUp, setFollowUp] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const markdown = toMarkdown(session, sections, discovered);

  function download() {
    const url = URL.createObjectURL(new Blob([markdown], { type: "text/markdown;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    const slug = session.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 70);
    link.download = `${slug || "axiom-report"}.md`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <article className="research-report" aria-labelledby="report-title">
      <div className="report-head"><div><h2 id="report-title">Research report</h2><p>{reportLabel(session)}</p></div><div className="report-tools"><Button size="icon" variant="ghost" aria-label="Copy report" title="Copy report" onClick={() => void copy(markdown, "Report copied")}><Copy size={17} /></Button><Button size="icon" variant="ghost" aria-label="Download Markdown" title="Download Markdown" onClick={download}><Download size={17} /></Button><Button size="icon" variant="ghost" aria-label="Print or save PDF" title="Print or save PDF" onClick={() => window.print()}><Printer size={17} /></Button></div></div>
      <nav aria-label="Report contents" className="report-toc">{sections.map((section) => <a key={section.id} href={`#report-${section.id}`}>{section.title}</a>)}</nav>
      <ReportCitations.Provider value={{ discovered, onCitation }}>
        {sections.map((section) => <section id={`report-${section.id}`} key={section.id} className="report-section">
        <div className="report-section-head"><h3>{section.title}</h3><Button size="icon" variant="ghost" aria-label={`Copy ${section.title.toLowerCase()}`} title="Copy section" onClick={() => void copy(toMarkdown(session, [section], discovered).split("\n\n").slice(2).join("\n\n"), "Section copied")}><Copy size={14} /></Button></div>
        <div className="report-prose"><ReactMarkdown components={markdownComponents}>{section.markdown}</ReactMarkdown></div>
        </section>)}
      </ReportCitations.Provider>
      {session.status === "complete" && <form className="follow-up" onSubmit={async (event) => {
        event.preventDefault();
        const question = followUp.trim();
        if (question.length < 6 || submitting) return;
        setSubmitting(true);
        const query = { question, mode: session.mode, parentId: session.id };
        try {
          const id = session.backend ? await start(query) : startDemo(query);
          router.push(`/research/${id}`);
        } catch (error) {
          toast.error(errorMessage(error));
        } finally {
          setSubmitting(false);
        }
      }}><label htmlFor="follow-up-question">Ask a follow-up</label><div><input id="follow-up-question" className="field" value={followUp} onChange={(event) => setFollowUp(event.target.value)} placeholder="What would you like to explore next?" maxLength={1000} required /><Button type="submit" size="sm" disabled={submitting || followUp.trim().length < 6}>{submitting ? "Starting follow-up…" : "Start follow-up"} <ArrowUpRight size={15} /></Button></div></form>}
    </article>
  );
}
