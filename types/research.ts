export type ResearchMode = "quick" | "deep" | "expert";
export type ResearchStatus = "running" | "paused" | "complete" | "cancelled" | "failed";
export type AgentStatus = "idle" | "queued" | "working" | "completed" | "failed";
export type ResearchAgent = { id: string; name: string; responsibility: string };
export type ResearchQuery = { question: string; mode: ResearchMode; parentId?: string };

export type ResearchSource = {
  id: string;
  title: string;
  domain: string;
  type: "Research paper" | "Documentation" | "Article" | "Website";
  excerpt: string;
  url?: string;
  verification: "Illustrative" | "Collected";
};

export type ReportSection = { id: string; title: string; markdown: string };
export type ResearchReport = { sections: ReportSection[] };

type EventTime = { at: number };
export type ResearchEvent = EventTime & (
  | { type: "agent.started"; agentId: string; message: string }
  | { type: "source.discovered"; sourceId: string }
  | { type: "step.failed"; agentId: string; message: string }
  | { type: "step.retried"; agentId: string }
  | { type: "report.section"; sectionId: string }
  | { type: "pipeline.activity"; message: string }
  | { type: "session.completed" }
);

export type ResearchSession = ResearchQuery & {
  id: string;
  title: string;
  status: ResearchStatus;
  createdAt: number;
  startedAt: number | null;
  elapsedMs: number;
  bookmarked: boolean;
  events: ResearchEvent[];
  backend?: {
    provider: "fake" | "live";
    progress: number;
    message?: string;
    sources: ResearchSource[];
    sections: ReportSection[];
    graph?: KnowledgeGraph;
  };
};

export type KnowledgeNodeType = "Query" | "Topic" | "Subtopic" | "Claim" | "Finding" | "Source";
export type KnowledgeNode = { id: string; label: string; type: KnowledgeNodeType; description: string; x: number; y: number; sourceId?: string };
export type KnowledgeEdge = { from: string; to: string; label: string };
export type KnowledgeGraph = { nodes: KnowledgeNode[]; edges: KnowledgeEdge[] };
