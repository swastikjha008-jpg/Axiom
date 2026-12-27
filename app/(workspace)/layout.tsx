import { WorkspaceShell } from "@/components/research/workspace-shell";
import "./workspace.css";

export default function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  return <WorkspaceShell>{children}</WorkspaceShell>;
}
