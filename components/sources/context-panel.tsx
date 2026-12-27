"use client";

import { useId, useState, type Ref } from "react";
import { ArrowUpRight, ChevronDown, FileText, Search } from "lucide-react";
import { Tabs } from "radix-ui";
import { agents } from "@/data/research";
import { formatElapsed } from "@/components/agents/execution";
import type { ResearchEvent, ResearchSession, ResearchSource } from "@/types/research";

function eventLabel(event: ResearchEvent, sources: ResearchSource[]) {
  const name = "agentId" in event ? agents.find((agent) => agent.id === event.agentId)?.name : undefined;
  switch (event.type) {
    case "agent.started": return `${name} started`;
    case "source.discovered": return `Source added · ${sources.find((source) => source.id === event.sourceId)?.title ?? event.sourceId}`;
    case "step.failed": return "Verification interrupted";
    case "step.retried": return "Verification retried";
    case "report.section": return "Report section added";
    case "pipeline.activity": return event.message;
    case "session.completed": return "Report completed";
  }
}

export function ContextPanel({ session, discovered, tab, onTab, selection, onSelect, focusSourceId, focusSourceRef }: { session: ResearchSession; discovered: ResearchSource[]; tab: string; onTab: (value: string) => void; selection: string | null; onSelect: (id: string | null) => void; focusSourceId?: string; focusSourceRef?: Ref<HTMLButtonElement> }) {
  const [search, setSearch] = useState("");
  const [type, setType] = useState("all");
  const sourcePrefix = useId();
  const visible = discovered.filter((source) => source.id === selection || ((type === "all" || source.type === type) && `${source.title} ${source.domain}`.toLowerCase().includes(search.trim().toLowerCase())));

  return (
    <Tabs.Root value={tab} onValueChange={onTab}>
      <Tabs.List className="context-tabs" aria-label="Research context"><Tabs.Trigger value="sources">Sources <span>{discovered.length}</span></Tabs.Trigger><Tabs.Trigger value="activity">Activity</Tabs.Trigger></Tabs.List>
      <Tabs.Content value="sources" className="context-content">
        <p className="context-note">{session.backend?.provider === "live" ? "Evidence gathered for this research." : "Illustrative references for this run."}</p>
        {discovered.length > 0 && <div className="source-filters"><label className="search-field"><Search size={15} /><input value={search} onChange={(event) => { setSearch(event.target.value); onSelect(null); }} type="search" placeholder="Find a source" aria-label="Search sources" /></label><select className="field" aria-label="Filter sources by type" value={type} onChange={(event) => { setType(event.target.value); onSelect(null); }}><option value="all">All source types</option>{Array.from(new Set(discovered.map((source) => source.type))).map((item) => <option key={item}>{item}</option>)}</select></div>}
        {!visible.length && <p className="context-empty">{discovered.length ? "No sources match these filters." : "References appear as the researcher discovers them."}</p>}
        <div className="source-list">
          {visible.map((source) => <article className="source-card" key={source.id}>
            <button ref={source.id === focusSourceId ? focusSourceRef : undefined} type="button" aria-expanded={selection === source.id} aria-controls={selection === source.id ? `${sourcePrefix}-${source.id}` : undefined} className="source-summary" onClick={() => onSelect(selection === source.id ? null : source.id)}><span className="source-id">{source.id.padStart(2, "0")}</span><span><strong>{source.title}</strong><small>{source.domain}</small></span><ChevronDown size={14} /></button>
            {selection === source.id && <div id={`${sourcePrefix}-${source.id}`} className="source-detail"><span className="source-type"><FileText size={13} /> {source.type} · {source.verification}</span><p>{source.excerpt}</p>{source.url && <a className="text-link" href={source.url} target="_blank" rel="noreferrer">Open original <ArrowUpRight size={13} /></a>}</div>}
          </article>)}
        </div>
      </Tabs.Content>
      <Tabs.Content value="activity" className="context-content">
        <p className="context-note">{session.backend ? "Research activity" : "Simulated execution timeline"}</p>
        {session.events.length ? <ol className="timeline">{session.events.map((event, index) => <li key={`${event.type}-${index}`}><div><span>{eventLabel(event, discovered)}</span><time>{formatElapsed(event.at)}</time></div>{(event.type === "agent.started" || event.type === "step.failed") && <p>{event.message}</p>}</li>)}</ol> : <p className="context-empty">Research activity will appear here.</p>}
      </Tabs.Content>
    </Tabs.Root>
  );
}
