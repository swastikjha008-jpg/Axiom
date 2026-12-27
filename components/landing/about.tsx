import Link from "next/link";
import { ArrowDown, ArrowUpRight, BookOpen, ChevronDown, Compass, Download, FileText, Info, Link2, Search, ShieldCheck } from "lucide-react";
import { agents } from "@/data/research";

const stages = [
  { icon: Compass, title: "Plan the inquiry", detail: "Turn a broad question into smaller questions and define the scope before gathering evidence." },
  { icon: Search, title: "Gather references", detail: "Group references by relevance and surface their titles, source types, and excerpts for inspection." },
  { icon: ShieldCheck, title: "Check the evidence", detail: "Track competing claims, the sources behind them, and questions that need more evidence." },
  { icon: FileText, title: "Build the report", detail: "Organize findings into a readable report with inline citations, a summary, and a record of uncertainties." },
];

const outputs = [
  { icon: Link2, title: "Traceable references", description: "Open citations alongside the report or use the knowledge graph to see how findings relate to their sources.", href: "#product", action: "Explore the sample" },
  { icon: BookOpen, title: "A personal research library", description: "Bookmark useful reports, revisit earlier questions, and pick up with a follow-up in your workspace.", href: "/library", action: "Open your library" },
  { icon: Download, title: "Reports you can take with you", description: "Copy an individual section, download the full report as Markdown, or save a printable PDF.", href: "#start", action: "Start a report" },
];

export function AboutAxiom() {
  return (
    <section id="about" className="about-section site-container" aria-labelledby="about-title">
      <div className="about-grid">
        <div className="about-heading">
          <h2 id="about-title">A clear trail from <em>question to conclusion.</em></h2>
          <p className="about-lede">Axiom is a research workspace for students, analysts, and anyone trying to understand a complex question. It keeps the plan, sources, and final report together so you can check how a conclusion was reached.</p>
          <div className="about-note"><Info size={18} /><p><strong>Try a sample run.</strong> The homepage demo uses sample references. When you submit your own question, Axiom runs the research pipeline and saves it to your workspace.</p></div>
          <a href="#start" className="text-link">Try your own question <ArrowDown size={15} /></a>
        </div>

        <div className="workflow-panel" id="how-it-works">
          <h3 className="workflow-panel-heading">How a run unfolds</h3>
          {agents.map((agent, index) => {
            const { icon: Icon, title, detail } = stages[index];
            return (
              <details key={agent.id} name="axiom-research-stages" className="workflow-stage" open={index === 0}>
                <summary>
                  <span className="workflow-icon"><Icon size={19} strokeWidth={1.75} /></span>
                  <span className="workflow-stage-label"><strong>{title}</strong><small>{agent.name}</small></span>
                  <ChevronDown size={17} className="workflow-chevron" />
                </summary>
                <p>{detail}</p>
              </details>
            );
          })}
        </div>
      </div>

      <div className="about-outputs" aria-label="What you can do with a report">
        {outputs.map(({ icon: Icon, title, description, href, action }) => (
          <article key={title}>
            <Icon size={22} strokeWidth={1.65} />
            <h3>{title}</h3>
            <p>{description}</p>
            <Link href={href} className="text-link">{action} <ArrowUpRight size={14} /></Link>
          </article>
        ))}
      </div>
    </section>
  );
}
