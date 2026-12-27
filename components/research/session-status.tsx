import { cn } from "@/lib/utils";
import type { ResearchStatus } from "@/types/research";

const labels = { running: "In progress", complete: "Complete", paused: "Paused", cancelled: "Cancelled", failed: "Retry needed" } satisfies Record<ResearchStatus, string>;

export function SessionStatus({ status }: { status: ResearchStatus }) {
  return <span className={cn("session-status", `status-${status}`)}><span />{labels[status]}</span>;
}
