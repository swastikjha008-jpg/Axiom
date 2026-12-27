"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { ArrowRight, FileText, GitFork, PanelRightClose, PanelRightOpen } from "lucide-react";
import { Tabs } from "radix-ui";
import { Execution, formatElapsed } from "@/components/agents/execution";
import { ReportView } from "@/components/reports/report-view";
import { SessionActions } from "@/components/research/session-actions";
import { SessionStatus } from "@/components/research/session-status";
import { ContextPanel } from "@/components/sources/context-panel";
import BoxLoader from "@/components/ui/box-loader";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { useBackendResearch } from "@/hooks/use-backend-research";
import { modes } from "@/data/research";
import { researchService } from "@/services/research";
import { useResearch, useResearchReady } from "@/stores/research";

const Graph = dynamic(() => import("@/components/graph/knowledge-graph"), { ssr: false, loading: () => <div className="workspace-loading"><BoxLoader /><p>Opening knowledge graph…</p></div> });

export function SessionView({ id }: { id: string }) {
  const ready = useResearchReady();
  const session = useResearch((state) => state.sessions.find((entry) => entry.id === id));
  const parent = useResearch((state) => state.sessions.find((entry) => entry.id === session?.parentId));
  const backend = useBackendResearch(id, ready && (!session || Boolean(session.backend)));
  const [view, setView] = useState("report");
  const [tab, setTab] = useState("sources");
  const [selection, setSelection] = useState<string | null>(null);
  const [panel, setPanel] = useState(true);
  const [mobilePanel, setMobilePanel] = useState(false);
  const [citation, setCitation] = useState<{ id: string; inDrawer: boolean } | null>(null);
  const desktopSource = useRef<HTMLButtonElement>(null);
  const drawerSource = useRef<HTMLButtonElement>(null);
  const drawerTrigger = useRef<HTMLElement | null>(null);

  const { discovered, sections } = useMemo(() => {
    if (!session) return { discovered: [], sections: [] };
    if (session.backend) return { discovered: session.backend.sources, sections: session.backend.sections };
    const sourceIds = new Set(session.events.filter((event) => event.type === "source.discovered").map((event) => event.sourceId));
    const sectionIds = new Set(session.events.filter((event) => event.type === "report.section").map((event) => event.sectionId));
    return {
      discovered: researchService.getSources(session).filter((source) => sourceIds.has(source.id)),
      sections: researchService.getReport(session).sections.filter((section) => sectionIds.has(section.id)),
    };
  }, [session]);

  const showCitation = useCallback((sourceId: string, trigger?: HTMLButtonElement) => {
    const inDrawer = window.matchMedia("(max-width: 1090px)").matches;
    setCitation({ id: sourceId, inDrawer });
    setSelection(sourceId);
    setTab("sources");
    setPanel(true);
    if (inDrawer) {
      const focused = document.activeElement;
      drawerTrigger.current = trigger ?? (focused instanceof HTMLElement ? focused : null);
      setMobilePanel(true);
    }
  }, []);

  useEffect(() => {
    if (!citation || citation.inDrawer) return;
    const source = desktopSource.current;
    source?.focus({ preventScroll: true });
    source?.scrollIntoView({ block: "nearest", behavior: "instant" });
  }, [citation]);

  if (!ready || (!session && !backend.result)) return <div className="workspace-loading"><BoxLoader /><p>Opening research…</p></div>;
  if (!session || backend.result?.missing) return <div className="workspace-empty"><FileText size={26} /><h1>Research session unavailable</h1><p>{backend.result?.error ?? "Open a saved session or start a new one."}</p>{backend.result?.missing ? <Button asChild><Link href="/library">Open research library <ArrowRight size={15} /></Link></Button> : <Button onClick={backend.reconnect}>Try again</Button>}</div>;

  const contextProps = { session, discovered, tab, onTab: setTab, selection, onSelect: setSelection };

  return (
    <div className={`session-layout${panel ? " context-open" : ""}`}>
      <div className="session-main">
        <header className="session-head">
          {parent && <Link className="text-link parent-session" href={`/research/${parent.id}`}>Follow-up to {parent.title}</Link>}
          <div className="session-title-row"><h1 className="display-title">{session.title}</h1><SessionActions session={session} /></div>
          <div className="session-meta"><SessionStatus status={session.status} /><span>{session.backend ? session.backend.provider === "fake" ? "Offline" : "Live" : "Simulated"} {modes[session.mode].label.toLowerCase()} research</span><span>·</span> {discovered.length} {discovered.length === 1 ? "source" : "sources"}{session.status === "complete" && <> <span>·</span> {formatElapsed(session.elapsedMs)} elapsed</>}</div>
        </header>
        {backend.result?.error && <div className="report-placeholder" role="alert"><p>{backend.result.error}</p><Button size="sm" variant="outline" onClick={backend.reconnect}>Reconnect</Button></div>}
        {session.status !== "complete" && <Execution session={session} sourceCount={discovered.length} onRemoteRetry={backend.reconnect} />}
        <Tabs.Root value={view} onValueChange={setView}>
          <div className="session-tabbar">
            <Tabs.List aria-label="Research views"><Tabs.Trigger value="report"><FileText size={16} /> Report</Tabs.Trigger><Tabs.Trigger value="graph"><GitFork size={16} /> Knowledge graph</Tabs.Trigger></Tabs.List>
            <Button className="context-toggle-desktop" size="icon" variant="ghost" aria-label={panel ? "Hide research context" : "Show research context"} title={panel ? "Hide research context" : "Show research context"} onClick={() => setPanel(!panel)}>{panel ? <PanelRightClose size={17} /> : <PanelRightOpen size={17} />}</Button>
            <Button className="context-toggle-mobile" size="icon" variant="ghost" aria-label="Open sources and activity" aria-haspopup="dialog" aria-expanded={mobilePanel} title="Sources and activity" onClick={(event) => { drawerTrigger.current = event.currentTarget; setCitation(null); setMobilePanel(true); }}><PanelRightOpen size={17} /></Button>
          </div>
          <Tabs.Content value="report">
            {sections.length ? <ReportView session={session} sections={sections} discovered={discovered} onCitation={showCitation} /> : <div className="report-placeholder"><FileText size={21} /><p>{session.status === "cancelled" ? "Research stopped before a report was available." : session.status === "complete" ? "Opening the saved report…" : "Draft sections will appear as the synthesizer finishes them."}</p></div>}
          </Tabs.Content>
          <Tabs.Content value="graph">{session.backend && !session.backend.graph ? <div className="report-placeholder"><GitFork size={21} /><p>The knowledge graph is available after research completes.</p></div> : <Graph question={session.question} discovered={discovered} evidenceGraph={session.backend?.graph} onCitation={showCitation} />}</Tabs.Content>
        </Tabs.Root>
      </div>
      {panel && <aside className="session-context" aria-label="Research context"><ContextPanel {...contextProps} focusSourceId={citation?.id} focusSourceRef={desktopSource} /></aside>}
      <Modal open={mobilePanel} onOpenChange={(open) => { setMobilePanel(open); if (!open) setCitation(null); }} title="Research context" description="Review references and agent activity." className="context-drawer" initialFocusRef={citation?.inDrawer ? drawerSource : undefined} returnFocusRef={drawerTrigger}><ContextPanel {...contextProps} focusSourceId={citation?.id} focusSourceRef={drawerSource} /></Modal>
    </div>
  );
}
