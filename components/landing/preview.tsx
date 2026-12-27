"use client";

import { createContext, useContext, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Tabs } from "radix-ui";
import { ArrowUpRight, BookOpen, Check, Circle, FileText, GitFork, Library, ListChecks, Play, Plus, Search, ShieldCheck } from "lucide-react";
import { BrandMark } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { agents, agentSources, examples } from "@/data/research";
import { useResearch } from "@/stores/research";

const tabs = [
  { id: "report", label: "Report", icon: FileText },
  { id: "sources", label: "Sources", icon: Library },
  { id: "graph", label: "Knowledge graph", icon: GitFork },
];

const agentIcons = [ListChecks, Search, ShieldCheck, FileText];
const exampleQuestion = examples[0].question;
const CitationContext = createContext<(id: string) => void>(() => {});

export function PreviewCitation({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  const openSource = useContext(CitationContext);
  return <button type="button" className="preview-citation" aria-label={`Open citation ${id}: ${title}`} onClick={() => openSource(id)}>{children}</button>;
}

export function InteractivePreview({ summary }: { summary: ReactNode }) {
  const [tab, setTab] = useState("report");
  const [selectedSource, setSelectedSource] = useState<string>();
  const triggers = useRef<Record<string, HTMLButtonElement | null>>({});
  const router = useRouter();
  const start = useResearch((state) => state.startDemo);

  function openDemo() {
    router.push(`/research/${start({ question: exampleQuestion, mode: "deep" })}`);
  }

  function openTab(id: string) {
    setTab(id);
    triggers.current[id]?.focus();
  }

  return (
    <section id="product" className="product-section site-container" aria-labelledby="product-preview-title">
      <h2 id="product-preview-title" className="sr-only">Interactive workspace preview</h2>
      <Tabs.Root value={tab} onValueChange={setTab} className="preview-window">
          <div className="preview-topbar">
            <div className="preview-wordmark"><BrandMark /> Axiom <span className="preview-slash">/</span> <span className="preview-breadcrumb">Research workspace</span></div>
            <div className="preview-topbar-actions">
              <span className="preview-demo"><span /> Demo session</span>
              <Button type="button" variant="outline" size="sm" onClick={openDemo}><Play size={14} /> Run this demo</Button>
            </div>
          </div>
          <div className="preview-body">
            <nav className="preview-sidebar" aria-label="Example workspace navigation">
              <Button size="sm" variant="outline" asChild><Link href="/research"><Plus size={14} /> New research</Link></Button>
              <Link href="/library" className="preview-library-link"><BookOpen size={14} /> Library</Link>
              <p>Sample research</p>
              <div className="preview-project"><Circle size={8} fill="currentColor" /> AI agents in software</div>
            </nav>
            <div className="preview-document">
              <div className="preview-document-head">
                <h3>AI agents in software engineering</h3>
              </div>
              <Tabs.List className="preview-tabs" aria-label="Preview views">
                {tabs.map(({ id, label, icon: Icon }) => <Tabs.Trigger key={id} value={id} ref={(element) => { triggers.current[id] = element; }}>
                  <Icon size={14} /> <span>{label}</span>
                </Tabs.Trigger>)}
              </Tabs.List>
              <Tabs.Content value="report" className="preview-tab-body">
                <CitationContext.Provider value={(id) => { setSelectedSource(id); openTab("sources"); }}>
                  {summary}
                </CitationContext.Provider>
                <button type="button" className="preview-finding" onClick={() => openTab("graph")}>
                  <span className="preview-finding-icon"><GitFork size={15} /></span>
                  <span><strong>Explore the research map</strong><small>See how planning, review, and testing relate to the question.</small></span>
                  <ArrowUpRight size={17} />
                </button>
              </Tabs.Content>
              <Tabs.Content value="sources" className="preview-tab-body">
                <h4>Example reference materials</h4>
                <ul className="preview-sources">{agentSources.map((source) => <li key={source.id} data-highlighted={source.id === selectedSource || undefined}>
                  {source.url ? <a href={source.url} target="_blank" rel="noreferrer"><FileText size={14} /><span>{source.title}<small>{source.domain}</small></span><ArrowUpRight size={14} /></a> : <div><FileText size={14} /><span>{source.title}<small>{source.domain}</small></span></div>}
                </li>)}</ul>
              </Tabs.Content>
              <Tabs.Content value="graph" className="preview-tab-body">
                <div className="preview-map" aria-label="Example topic map linking AI agents to planning, review, and testing">
                  <div className="preview-map-node map-center">AI agents</div>
                  <div className="preview-map-children"><span>Planning</span><span>Review</span><span>Testing</span></div>
                </div>
              </Tabs.Content>
            </div>
            <div className="preview-activity" role="group" aria-label="Example agent activity">
              <h4>Agent activity</h4>
              {agents.map((agent, index) => {
                const Icon = agentIcons[index];
                return <div key={agent.id} className="preview-agent"><span className="agent-icon"><Icon size={14} /></span><span>{agent.name}<small>Completed</small></span><Check size={13} className="preview-check" /></div>;
              })}
              <div className="preview-activity-note"><span /> 4 of 4 steps complete</div>
            </div>
          </div>
      </Tabs.Root>
    </section>
  );
}
