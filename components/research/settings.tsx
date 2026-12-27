"use client";

import { useState } from "react";
import { Monitor, Moon, Sun, Trash2 } from "lucide-react";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import { Switch } from "radix-ui";
import { useThemeReady } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { modes } from "@/data/research";
import { errorMessage } from "@/services/backend";
import { useResearch } from "@/stores/research";
import type { ResearchMode } from "@/types/research";

const themes = [{ id: "light", label: "Light", icon: Sun }, { id: "dark", label: "Dark", icon: Moon }, { id: "system", label: "System", icon: Monitor }];

export function Settings() {
  const ready = useThemeReady();
  const { theme, setTheme } = useTheme();
  const mode = useResearch((state) => state.mode);
  const setMode = useResearch((state) => state.setMode);
  const reducedMotion = useResearch((state) => state.reducedMotion);
  const setReducedMotion = useResearch((state) => state.setReducedMotion);
  const count = useResearch((state) => state.sessions.length);
  const clearable = useResearch((state) => state.sessions.some((item) => !item.backend || item.status !== "running"));
  const clear = useResearch((state) => state.clear);
  const [confirm, setConfirm] = useState(false);
  const [clearing, setClearing] = useState(false);

  async function clearHistory() {
    setClearing(true);
    try {
      await clear();
      setConfirm(false);
      toast.success("Research history cleared");
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setClearing(false);
    }
  }

  return (
    <section className="workspace-page settings-page" aria-labelledby="settings-title">
      <div className="workspace-page-heading"><div><h1 id="settings-title" className="display-title">Settings</h1><p>Customize Axiom on this device.</p></div></div>
      <section className="settings-section" aria-labelledby="appearance-title"><h2 id="appearance-title">Appearance</h2>
        <div className="settings-row"><div><h3>Theme</h3><p>Choose a color theme for every Axiom page.</p></div><div className="theme-options" role="group" aria-label="Color theme">{themes.map(({ id, label, icon: Icon }) => <Button key={id} size="sm" disabled={!ready} variant={ready && theme === id ? "secondary" : "ghost"} aria-pressed={ready && theme === id} onClick={() => setTheme(id)}><Icon size={15} /> {label}</Button>)}</div></div>
        <div className="settings-row"><div><h3 id="motion-title">Reduce motion</h3><p>Use simpler transitions and a static loader.</p></div><Switch.Root className="settings-switch" aria-labelledby="motion-title" checked={reducedMotion} onCheckedChange={setReducedMotion}><Switch.Thumb /></Switch.Root></div>
      </section>
      <section className="settings-section" aria-labelledby="defaults-title"><h2 id="defaults-title">Research defaults</h2><div className="settings-row"><div><h3 id="default-depth-title">Default research depth</h3><p>{modes[mode].description}</p></div><select className="field" aria-labelledby="default-depth-title" value={mode} onChange={(event) => setMode(event.target.value as ResearchMode)}>{Object.entries(modes).map(([id, item]) => <option key={id} value={id}>{item.label}</option>)}</select></div></section>
      <section className="settings-section" aria-labelledby="data-title"><h2 id="data-title">Workspace data</h2><div className="settings-row"><div><h3>Research history</h3><p>{count} {count === 1 ? "session" : "sessions"} in this workspace.</p></div><Button variant="outline" size="sm" className="destructive-text" disabled={!clearable} onClick={() => setConfirm(true)}><Trash2 size={15} /> Clear history</Button></div></section>
      <Modal open={confirm} onOpenChange={setConfirm} title="Clear research history?" description="This deletes saved reports and bookmarks. Backend research that is still running stays in the library."><div className="dialog-actions"><Button variant="ghost" onClick={() => setConfirm(false)}>Keep history</Button><Button variant="danger" disabled={clearing} onClick={() => void clearHistory()}>Clear history</Button></div></Modal>
    </section>
  );
}
