"use client";

import { useEffect, useState } from "react";
import { Check, Clock3, FileText, ListChecks, Pause, Play, RotateCcw, Search, ShieldCheck, Square, TriangleAlert } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import BoxLoader from "@/components/ui/box-loader";
import { modes } from "@/data/research";
import { getAgentStates, getElapsed } from "@/services/research";
import { errorMessage } from "@/services/backend";
import { useResearch } from "@/stores/research";
import type { ResearchSession } from "@/types/research";

const icons = [ListChecks, Search, ShieldCheck, FileText];

export function formatElapsed(milliseconds: number) {
  const seconds = Math.floor(milliseconds / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

function ExecutionProgress({ session }: { session: ResearchSession }) {
  const [now, setNow] = useState(0);

  useEffect(() => {
    if (session.status !== "running") return;
    const timer = window.setInterval(() => setNow(Date.now()), 160);
    return () => window.clearInterval(timer);
  }, [session.status]);

  const elapsed = getElapsed(session, now);
  const percent = session.backend?.progress ?? Math.min(100, Math.round(elapsed / modes[session.mode].duration * 100));
  const latestStep = session.events.findLast((event) => event.type === "agent.started");
  const failure = session.events.findLast((event) => event.type === "step.failed");
  const statusText = session.status === "running" ? "Research in progress" : session.status === "paused" ? "Research paused" : session.status === "failed" ? session.backend ? "Research interrupted" : "Verification interrupted" : "Research cancelled";

  return (
    <>
      <div className="execution-head">
        <div className="execution-indicator" aria-hidden="true">
          {session.status === "running" ? <BoxLoader /> : session.status === "failed" ? <TriangleAlert size={23} /> : session.status === "paused" ? <Pause size={23} /> : <Square size={20} />}
        </div>
        <div aria-live="polite" aria-atomic="true"><h2 id="execution-title">{statusText}</h2><p>{session.status === "failed" ? session.backend?.message ?? failure?.message : session.status === "running" ? latestStep?.message ?? "Preparing the research plan." : session.status === "paused" ? "Resume when you’re ready to continue." : "Any sources and sections collected so far are available below."}</p></div>
        <div className="execution-metrics"><span><Clock3 size={14} /> {formatElapsed(elapsed)}</span><strong>{percent}%</strong></div>
      </div>
      <div role="progressbar" aria-label="Research progress" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} className="execution-progress"><div style={{ transform: `scaleX(${percent / 100})` }} /></div>
    </>
  );
}

export function Execution({ session, sourceCount, onRemoteRetry }: { session: ResearchSession; sourceCount: number; onRemoteRetry: () => void }) {
  const control = useResearch((state) => state.control);
  const agents = getAgentStates(session);
  const [pending, setPending] = useState<string>();
  const [cancelling, setCancelling] = useState(false);

  async function run(action: Parameters<typeof control>[1]) {
    setPending(action);
    try {
      await control(session.id, action);
      if (session.backend && action === "retry") {
        setCancelling(false);
        onRemoteRetry();
      }
      if (session.backend && action === "cancel") setCancelling(true);
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setPending(undefined);
    }
  }

  return (
    <section className="execution-card" aria-labelledby="execution-title">
      <ExecutionProgress session={session} />
      <div className="execution-agents">
        {agents.map((agent, index) => {
          const Icon = icons[index];
          return <details key={agent.id} className={`execution-agent agent-${agent.status}`}><summary><span className="agent-icon"><Icon size={15} /></span><span>{agent.name}<small>{agent.status}</small></span>{agent.status === "completed" && <Check size={14} />}{agent.status === "working" && <span className="working-dot" />}</summary><p>{agent.responsibility}</p></details>;
        })}
      </div>
      <div className="execution-foot"><span>{sourceCount} {sourceCount === 1 ? "source" : "sources"} discovered</span><div>
        {(session.status === "failed" || (session.backend && session.status === "cancelled")) && <Button size="sm" disabled={Boolean(pending)} onClick={() => void run("retry")}><RotateCcw size={14} /> {session.backend ? "Retry research" : "Retry step"}</Button>}
        {session.status === "paused" && <Button size="sm" disabled={Boolean(pending)} onClick={() => void run("resume")}><Play size={14} /> Resume</Button>}
        {!session.backend && session.status === "running" && <Button size="sm" variant="outline" disabled={Boolean(pending)} onClick={() => void run("pause")}><Pause size={14} /> Pause</Button>}
        {(session.backend ? session.status === "running" : session.status !== "cancelled") && <Button size="sm" variant="ghost" disabled={Boolean(pending) || cancelling} onClick={() => void run("cancel")}>{cancelling ? "Cancelling…" : "Cancel research"}</Button>}
      </div></div>
    </section>
  );
}
