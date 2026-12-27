"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, ChevronRight, FileText, Menu, PanelLeftClose, PanelLeftOpen, Plus, Settings2 } from "lucide-react";
import { Brand, BrandMark } from "@/components/brand";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { useResearch, useResearchReady } from "@/stores/research";
import { cn } from "@/lib/utils";

const routes = [
  { path: "/library", label: "Research library", icon: BookOpen },
  { path: "/settings", label: "Settings", icon: Settings2 },
];

function WorkspaceLinks({ collapsed = false, onNavigate }: { collapsed?: boolean; onNavigate?: () => void }) {
  const path = usePathname();
  const sessions = useResearch((state) => state.sessions);
  const ready = useResearchReady();

  return (
    <nav className="workspace-nav" aria-label="Workspace">
      <Button asChild className="workspace-new" variant="primary"><Link href="/research" onClick={onNavigate} aria-label="New research" title="New research"><Plus size={17} />{!collapsed && "New research"}</Link></Button>
      {routes.map(({ path: href, label, icon: Icon }) => <Link key={href} href={href} aria-current={path === href ? "page" : undefined} className="workspace-nav-link" onClick={onNavigate} title={label} aria-label={label}><Icon size={17} />{!collapsed && label}</Link>)}
      {!collapsed && <div className="workspace-recents"><p>Recent research</p>
        {ready && sessions.length ? sessions.slice(0, 7).map((session) => <Link key={session.id} className="workspace-nav-link recent-link" href={`/research/${session.id}`} onClick={onNavigate} title={session.title} aria-current={path === `/research/${session.id}` ? "page" : undefined}><FileText size={15} /><span>{session.title}</span></Link>) : <div className="workspace-no-recent">{ready ? "Your sessions will appear here." : "Loading sessions…"}</div>}
      </div>}
    </nav>
  );
}

export function WorkspaceShell({ children }: { children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const path = usePathname();
  const ready = useResearchReady();
  const inLibrary = path === "/library";
  useEffect(() => {
    if (!ready) return;
    const controller = new AbortController();
    void useResearch.getState().syncHistory(controller.signal);
    return () => controller.abort();
  }, [ready, inLibrary]);
  const label = path === "/research" ? "New research" : path === "/library" ? "Research library" : path === "/settings" ? "Settings" : "Research session";

  return (
    <div className={cn("workspace", collapsed && "workspace-collapsed")}>
      <a className="skip-link" href="#workspace-main">Skip to content</a>
      <aside className="workspace-sidebar" aria-label="Sidebar">
        <div className="workspace-sidebar-top">
          {collapsed ? <Link href="/" aria-label="Axiom home"><BrandMark /></Link> : <Brand />}
          <Button size="icon" variant="ghost" aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} title={collapsed ? "Expand sidebar" : "Collapse sidebar"} onClick={() => setCollapsed(!collapsed)}>{collapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}</Button>
        </div>
        <WorkspaceLinks collapsed={collapsed} />
      </aside>
      <div className="workspace-body">
        <header className="workspace-header">
          <div className="workspace-crumb"><Button className="mobile-menu" variant="ghost" size="icon" aria-label="Open workspace menu" aria-haspopup="dialog" aria-expanded={mobileOpen} onClick={() => setMobileOpen(true)}><Menu size={20} /></Button><Link href="/research" className="workspace-crumb-home">Workspace</Link><ChevronRight size={14} className="workspace-crumb-home" /><span>{label}</span></div>
          <ThemeToggle />
        </header>
        <main id="workspace-main" tabIndex={-1}>{children}</main>
      </div>
      <Modal open={mobileOpen} onOpenChange={setMobileOpen} title="Axiom workspace" description="Navigate your research and preferences." className="workspace-drawer"><WorkspaceLinks onNavigate={() => setMobileOpen(false)} /><Link href="/" className="text-link drawer-home" onClick={() => setMobileOpen(false)}>Axiom home</Link></Modal>
    </div>
  );
}
