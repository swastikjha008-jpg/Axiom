"use client";

import { useEffect, useRef, useState } from "react";
import { Background, Controls, Handle, Position, ReactFlow, type Edge, type Node, type NodeChange, type NodeProps, type XYPosition } from "@xyflow/react";
import { CircleDot, FileText, GitBranch, Lightbulb, Maximize2, Minimize2, Search, Waypoints } from "lucide-react";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import type { KnowledgeEdge, KnowledgeGraph, KnowledgeNode, KnowledgeNodeType, ResearchSource } from "@/types/research";
import "@xyflow/react/dist/style.css";

type FlowNode = Node<KnowledgeNode & { dimmed: boolean }, "knowledge">;
const nodeTypes: KnowledgeNodeType[] = ["Query", "Topic", "Subtopic", "Claim", "Finding", "Source"];
const nodeIcons = { Query: CircleDot, Topic: Waypoints, Subtopic: GitBranch, Claim: FileText, Finding: Lightbulb, Source: FileText };

function NodeCard({ data, selected }: NodeProps<FlowNode>) {
  const Icon = nodeIcons[data.type];
  return <div className={`knowledge-node node-${data.type.toLowerCase()}${selected ? " node-selected" : ""}${data.dimmed ? " node-dimmed" : ""}`}>
    {data.type !== "Query" && <Handle type="target" position={Position.Top} isConnectable={false} />}
    <span><Icon size={13} /> {data.type}</span><strong title={data.label}>{data.label}</strong>
    <Handle type="source" position={Position.Bottom} isConnectable={false} />
  </div>;
}

const renderers = { knowledge: NodeCard };

function getGraph(question: string, discovered: ResearchSource[]): { nodes: KnowledgeNode[]; edges: KnowledgeEdge[] } {
  return {
    nodes: [
      { id: "query", label: question, type: "Query", description: "The research question submitted for this simulated run.", x: 320, y: 0 },
      { id: "scope", label: "Research scope", type: "Topic", description: "Defines which settings, time periods, and outcomes to include.", x: 85, y: 125 },
      { id: "evidence", label: "Evidence review", type: "Topic", description: "Tracks how a future investigation might collect and review evidence.", x: 525, y: 125 },
      { id: "terms", label: "Key terms", type: "Subtopic", description: "Terms that a researcher would define before screening material.", x: 0, y: 250 },
      { id: "claim", label: "Scope of claims", type: "Claim", description: "An example of the kind of claim whose scope would need verification.", x: 225, y: 250 },
      { id: "finding", label: "Open questions", type: "Finding", description: "An illustrative finding category for unresolved issues and gaps in evidence.", x: 525, y: 250 },
      ...discovered.map((source, index) => ({ id: `source-${source.id}`, label: source.title, type: "Source" as const, description: source.excerpt, x: 145 + index * 177, y: 382, sourceId: source.id })),
    ],
    edges: [
      { from: "query", to: "scope", label: "defines" },
      { from: "query", to: "evidence", label: "guides" },
      { from: "scope", to: "terms", label: "includes" },
      { from: "scope", to: "claim", label: "bounds" },
      { from: "evidence", to: "finding", label: "identifies" },
      ...discovered.map((source, index) => ({ from: index < 2 ? "claim" : "finding", to: `source-${source.id}`, label: index < 2 ? "method" : "reference" })),
    ],
  };
}

export default function KnowledgeGraph({ question, discovered, evidenceGraph, onCitation }: { question: string; discovered: ResearchSource[]; evidenceGraph?: KnowledgeGraph; onCitation: (id: string) => void }) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [selected, setSelected] = useState<string | null>(null);
  const [positions, setPositions] = useState<Record<string, XYPosition>>({});
  const [fullscreen, setFullscreen] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  const { resolvedTheme } = useTheme();
  const graph = evidenceGraph ?? getGraph(question, discovered);
  const visible = graph.nodes.filter((node) => (filter === "all" || node.type === filter) && `${node.label} ${node.type}`.toLowerCase().includes(search.trim().toLowerCase()));
  const ids = new Set(visible.map((node) => node.id));
  const focus = visible.find((node) => node.id === selected);
  const connections = new Set(graph.edges.flatMap(({ from, to }) => from === focus?.id ? [to] : to === focus?.id ? [from] : []));
  const nodes: FlowNode[] = visible.map((node) => ({ id: node.id, type: "knowledge", position: positions[node.id] ?? { x: node.x, y: node.y }, data: { ...node, dimmed: Boolean(focus && node.id !== focus.id && !connections.has(node.id)) }, selected: node.id === focus?.id, ariaLabel: `${node.type}: ${node.label}` }));
  const edges: Edge[] = graph.edges.filter(({ from, to }) => ids.has(from) && ids.has(to)).map(({ from, to, label }) => ({
    id: `${from}-${to}`,
    source: from,
    target: to,
    label,
    style: { stroke: focus && (from === focus.id || to === focus.id) ? "var(--brand-text)" : "var(--input)", strokeWidth: 1.5 },
    labelStyle: { fill: "var(--muted-foreground)", fontSize: 11 },
    labelBgStyle: { fill: "var(--card)" },
    labelBgPadding: [3, 2],
  }));

  useEffect(() => {
    const onChange = () => setFullscreen(document.fullscreenElement === container.current);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  function changeNodes(changes: NodeChange<FlowNode>[]) {
    for (const change of changes) {
      if (change.type === "select") setSelected(change.selected ? change.id : null);
      if (change.type === "position" && change.position) {
        const position = change.position;
        setPositions((current) => ({ ...current, [change.id]: position }));
      }
    }
  }

  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (container.current?.requestFullscreen) await container.current.requestFullscreen();
      else toast.error("Fullscreen is unavailable in this browser.");
    } catch {
      toast.error("Fullscreen is unavailable in this view.");
    }
  }

  return (
    <div ref={container} className="graph-card">
      <div className="graph-toolbar"><label className="search-field"><Search size={16} /><input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Find nodes" aria-label="Search graph nodes" /></label>
        <select className="field" value={filter} onChange={(event) => setFilter(event.target.value)} aria-label="Filter by node type"><option value="all">All node types</option>{nodeTypes.map((type) => <option key={type}>{type}</option>)}</select>
        <Button size="icon" variant="ghost" aria-label={fullscreen ? "Exit fullscreen" : "Fullscreen graph"} title={fullscreen ? "Exit fullscreen" : "Fullscreen graph"} onClick={() => void toggleFullscreen()}>{fullscreen ? <Minimize2 size={17} /> : <Maximize2 size={17} />}</Button>
      </div>
      <div className="graph-canvas" aria-label={evidenceGraph ? "Interactive research knowledge graph" : "Interactive example knowledge graph"}>
        <ReactFlow<FlowNode> nodes={nodes} edges={edges} nodeTypes={renderers} fitView fitViewOptions={{ padding: 0.14, maxZoom: 1.05 }} colorMode={resolvedTheme === "dark" ? "dark" : "light"} minZoom={0.25} maxZoom={2} nodesConnectable={false} onNodesChange={changeNodes} onNodeClick={(_, node) => setSelected(node.id)} onPaneClick={() => setSelected(null)} deleteKeyCode={null}>
          <Background gap={19} size={1.2} color="var(--input)" /><Controls showInteractive={false} />
        </ReactFlow>
        {!nodes.length && <div className="graph-empty">No nodes match your filters.</div>}
      </div>
      {focus ? <div className="graph-detail"><div><span className="eyebrow">{focus.type}</span><strong>{focus.label}</strong><p>{focus.description}</p></div>{focus.sourceId && <Button size="sm" variant="outline" onClick={() => { if (document.fullscreenElement) void document.exitFullscreen(); onCitation(focus.sourceId!); }}>Open source</Button>}</div> : <p className="graph-help">Select a node to inspect its relationships. Drag to rearrange the map.</p>}
    </div>
  );
}
