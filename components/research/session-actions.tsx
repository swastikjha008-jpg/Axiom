"use client";

import { useRef, useState } from "react";
import { Bookmark, Ellipsis, Pencil, Trash2 } from "lucide-react";
import { DropdownMenu } from "radix-ui";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { errorMessage } from "@/services/backend";
import { useResearch } from "@/stores/research";
import type { ResearchSession } from "@/types/research";

export function SessionActions({ session, allowDelete = false }: { session: ResearchSession; allowDelete?: boolean }) {
  const [dialog, setDialog] = useState<"rename" | "delete" | null>(null);
  const [title, setTitle] = useState(session.title);
  const [busy, setBusy] = useState(false);
  const menuTrigger = useRef<HTMLButtonElement>(null);
  const titleField = useRef<HTMLInputElement>(null);
  const bookmark = useResearch((state) => state.bookmark);
  const rename = useResearch((state) => state.rename);
  const remove = useResearch((state) => state.remove);

  async function run(action: () => Promise<void>, message: string) {
    setBusy(true);
    try {
      await action();
      setDialog(null);
      toast.success(message);
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="session-actions">
      <Button size="icon" variant="ghost" disabled={busy} aria-label={session.bookmarked ? "Remove bookmark" : "Bookmark session"} aria-pressed={session.bookmarked} title={session.bookmarked ? "Remove bookmark" : "Bookmark session"} onClick={() => void run(() => bookmark(session.id), session.bookmarked ? "Bookmark removed" : "Session bookmarked")}><Bookmark size={17} fill={session.bookmarked ? "currentColor" : "none"} /></Button>
      <DropdownMenu.Root>
        <DropdownMenu.Trigger asChild><Button ref={menuTrigger} size="icon" variant="ghost" aria-label="Session actions" title="Session actions"><Ellipsis size={21} /></Button></DropdownMenu.Trigger>
        <DropdownMenu.Portal><DropdownMenu.Content align="end" sideOffset={5} className="dropdown">
          <DropdownMenu.Item onSelect={() => { setTitle(session.title); setDialog("rename"); }}><Pencil size={15} /> Rename</DropdownMenu.Item>
          {allowDelete && <DropdownMenu.Item className="destructive-text" onSelect={() => setDialog("delete")}><Trash2 size={15} /> Delete</DropdownMenu.Item>}
        </DropdownMenu.Content></DropdownMenu.Portal>
      </DropdownMenu.Root>
      <Modal open={dialog === "rename"} onOpenChange={(open) => { if (!open) setDialog(null); }} title="Rename session" description="Use a title that helps you find this research later." initialFocusRef={titleField} returnFocusRef={menuTrigger}>
        <form onSubmit={(event) => { event.preventDefault(); if (!busy && title.trim()) void run(() => rename(session.id, title.trim()), "Session renamed"); }}>
          <label className="sr-only" htmlFor={`rename-${session.id}`}>Session title</label>
          <input ref={titleField} id={`rename-${session.id}`} className="field" value={title} onChange={(event) => setTitle(event.target.value)} maxLength={1000} required />
          <div className="dialog-actions"><Button variant="ghost" onClick={() => setDialog(null)}>Cancel</Button><Button type="submit" disabled={busy || !title.trim()}>Save title</Button></div>
        </form>
      </Modal>
      <Modal open={dialog === "delete"} onOpenChange={(open) => { if (!open) setDialog(null); }} title="Delete this session?" description="This removes the saved report, agent activity, and bookmark." returnFocusRef={menuTrigger}>
        <div className="dialog-actions"><Button variant="ghost" onClick={() => setDialog(null)}>Keep session</Button><Button variant="danger" disabled={busy} onClick={() => void run(() => remove(session.id), "Session deleted")}>Delete session</Button></div>
      </Modal>
    </div>
  );
}
