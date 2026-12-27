import { agents, getSources, makeReport, modes } from "@/data/research";
import type { ResearchEvent, ResearchQuery, ResearchReport, ResearchSession } from "@/types/research";

export interface ResearchService {
  create(query: ResearchQuery): ResearchSession;
  readEvents(session: ResearchSession, elapsedMs: number): ResearchEvent[];
  getReport(session: ResearchSession): ResearchReport;
  getSources(session: ResearchSession): ReturnType<typeof getSources>;
}

const verificationCheckpoint = 0.48;

export function getElapsed(session: ResearchSession, now: number) {
  return session.elapsedMs + (session.startedAt === null ? 0 : Math.max(0, now - session.startedAt));
}

function getTimeline(session: ResearchSession): ResearchEvent[] {
  const duration = modes[session.mode].duration;
  const sources = getSources(session.question);
  const at = (fraction: number) => Math.round(fraction * duration);
  const timeline: ResearchEvent[] = [
    { at: 0, type: "agent.started", agentId: "planner", message: "Defining scope and identifying research objectives." },
    { at: at(0.16), type: "agent.started", agentId: "researcher", message: "Collecting example sources and tagging their relevance." },
    { at: at(0.23), type: "source.discovered", sourceId: sources[0].id },
    { at: at(0.34), type: "source.discovered", sourceId: sources[1].id },
    { at: at(0.43), type: "source.discovered", sourceId: sources[2].id },
    { at: at(verificationCheckpoint), type: "agent.started", agentId: "verifier", message: "Reviewing source notes and flagging open questions." },
    { at: at(0.57), type: "source.discovered", sourceId: sources[3].id },
    { at: at(0.65), type: "agent.started", agentId: "synthesizer", message: "Drafting the report and linking reference notes." },
  ];

  const sections = makeReport(session.question).sections;
  sections.forEach((section, index) => timeline.push({ at: at(0.7 + index * 0.28 / (sections.length - 1)), type: "report.section", sectionId: section.id }));
  timeline.push({ at: duration, type: "session.completed" });
  return timeline;
}

export const researchService: ResearchService = {
  create(query) {
    const now = Date.now();
    return { ...query, id: crypto.randomUUID(), title: query.question, status: "running", createdAt: now, startedAt: now, elapsedMs: 0, bookmarked: false, events: [] };
  },

  readEvents(session, elapsedMs) {
    const timeline = getTimeline(session);
    const failureAt = Math.round(modes[session.mode].duration * verificationCheckpoint);
    const willFail = session.mode === "expert" && !session.events.some((event) => event.type === "step.failed") && elapsedMs >= failureAt;
    const existing = new Set(session.events.map((event) => `${event.type}:${event.at}`));
    const next = timeline.filter((event) => event.at <= (willFail ? failureAt : elapsedMs) && !existing.has(`${event.type}:${event.at}`));

    if (willFail) next.push({ at: failureAt, type: "step.failed", agentId: "verifier", message: "The demo verifier hit a simulated interruption. Retry to continue." });
    return next;
  },

  getReport(session) {
    return makeReport(session.question);
  },

  getSources(session) {
    return getSources(session.question);
  },
};

export function getAgentStates(session: ResearchSession) {
  const activeAgent = session.events.findLast((event) => event.type === "agent.started");
  const activeIndex = agents.findIndex((agent) => activeAgent?.agentId === agent.id);
  return agents.map((agent, index) => {
    let status: import("@/types/research").AgentStatus = "queued";
    if (session.status === "complete" || index < activeIndex) status = "completed";
    else if (session.status === "failed" && index === activeIndex) status = "failed";
    else if (session.status === "running" && index === activeIndex) status = "working";
    else if (index === activeIndex) status = "idle";
    return { ...agent, status };
  });
}
