"use client";

import { useSyncExternalStore } from "react";
import { create } from "zustand";
import { persist, type PersistStorage } from "zustand/middleware";
import { toast } from "sonner";
import { BackendError, backend, errorMessage, sessionFromBackend } from "@/services/backend";
import { getElapsed, researchService } from "@/services/research";
import type { ResearchMode, ResearchQuery, ResearchSession } from "@/types/research";

type ResearchState = {
  sessions: ResearchSession[];
  mode: ResearchMode;
  reducedMotion: boolean;
  start: (query: ResearchQuery) => Promise<string>;
  startDemo: (query: ResearchQuery) => string;
  upsert: (session: ResearchSession) => void;
  syncHistory: (signal: AbortSignal) => Promise<void>;
  historyError: string | null;
  historyLoading: boolean;
  advance: (now: number) => void;
  control: (id: string, action: "pause" | "resume" | "cancel" | "retry") => Promise<void>;
  rename: (id: string, title: string) => Promise<void>;
  bookmark: (id: string) => Promise<void>;
  remove: (id: string) => Promise<void>;
  clear: () => Promise<void>;
  setMode: (mode: ResearchMode) => void;
  setReducedMotion: (value: boolean) => void;
};

type ResearchPreferences = Pick<ResearchState, "sessions" | "mode" | "reducedMotion">;
let warnedAboutStorage = false;

const browserStorage: PersistStorage<ResearchPreferences> = {
  getItem(name) {
    if (typeof window === "undefined") return null;
    try {
      const value = window.localStorage.getItem(name);
      return value ? JSON.parse(value) : null;
    } catch {
      return null;
    }
  },
  setItem(name, value) {
    try {
      window.localStorage.setItem(name, JSON.stringify(value));
      warnedAboutStorage = false;
    } catch {
      if (warnedAboutStorage) return;
      warnedAboutStorage = true;
      toast.warning("Browser storage is unavailable. Changes will stay in this tab until you leave.");
    }
  },
  removeItem(name) {
    try {
      window.localStorage.removeItem(name);
    } catch {
      toast.warning("Browser storage is unavailable. Saved research could not be removed.");
    }
  },
};

export const useResearch = create<ResearchState>()(persist((set, get) => ({
  sessions: [],
  mode: "deep",
  reducedMotion: false,
  historyError: null,
  historyLoading: true,
  upsert: (session) => set((state) => ({
    sessions: state.sessions.some((item) => item.id === session.id)
      ? state.sessions.map((item) => item.id === session.id ? session : item)
      : [session, ...state.sessions],
  })),
  syncHistory: async (signal) => {
    const known = new Set(get().sessions.map((session) => session.id));
    set({ historyLoading: true, historyError: null });
    try {
      const records = await backend.history(signal);
      if (signal.aborted) return;
      set((state) => {
        const cache = new Map(state.sessions.map((session) => [session.id, session]));
        const ids = new Set(records.map((record) => record.id));
        return {
          historyLoading: false,
          sessions: [
            ...records.map((record) => {
              const existing = cache.get(record.id);
              const session = sessionFromBackend(record);
              return existing?.backend
                ? { ...existing, status: session.status, title: session.title, bookmarked: session.bookmarked }
                : session;
            }),
            ...state.sessions.filter((session) => !ids.has(session.id) && (!session.backend || !known.has(session.id))),
          ].sort((a, b) => b.createdAt - a.createdAt),
        };
      });
    } catch (error) {
      if (!signal.aborted) set({ historyLoading: false, historyError: errorMessage(error) });
    }
  },
  start: async (query) => {
    const record = await backend.create(query);
    get().upsert(sessionFromBackend(record));
    return record.id;
  },
  startDemo: (query) => {
    const session = researchService.create(query);
    set((state) => ({ sessions: [session, ...state.sessions] }));
    return session.id;
  },
  advance: (now) => {
    let changed = false;
    const sessions = get().sessions.map((session): ResearchSession => {
      if (session.backend || session.status !== "running") return session;
      const events = researchService.readEvents(session, getElapsed(session, now));
      if (!events.length) return session;
      changed = true;
      const last = events.at(-1);
      const status = last?.type === "session.completed" ? "complete" : last?.type === "step.failed" ? "failed" : "running";
      return { ...session, status, events: [...session.events, ...events], ...(status !== "running" && last ? { startedAt: null, elapsedMs: last.at } : {}) };
    });
    if (changed) set({ sessions });
  },
  control: async (id, action) => {
    const session = get().sessions.find((item) => item.id === id);
    if (session?.backend) {
      if (action === "cancel" || action === "retry") await backend.control(id, action);
      return;
    }
    const now = Date.now();
    get().advance(now);
    set((state) => ({ sessions: state.sessions.map((session): ResearchSession => {
      if (session.id !== id) return session;
      if (action === "pause" && session.status === "running") return { ...session, status: "paused", elapsedMs: getElapsed(session, now), startedAt: null };
      if (action === "cancel" && ["running", "paused", "failed"].includes(session.status)) return { ...session, status: "cancelled", elapsedMs: getElapsed(session, now), startedAt: null };
      if (action === "resume" && session.status === "paused") return { ...session, status: "running", startedAt: now };
      if (action === "retry" && session.status === "failed") return { ...session, status: "running", startedAt: now, events: [...session.events, { type: "step.retried", agentId: "verifier", at: session.elapsedMs }] };
      return session;
    }) }));
  },
  rename: async (id, title) => {
    if (get().sessions.find((session) => session.id === id)?.backend) await backend.edit(id, { title });
    set((state) => ({ sessions: state.sessions.map((session) => session.id === id ? { ...session, title } : session) }));
  },
  bookmark: async (id) => {
    const session = get().sessions.find((item) => item.id === id);
    if (!session) return;
    const bookmarked = !session.bookmarked;
    if (session.backend) await backend.edit(id, { bookmarked });
    set((state) => ({ sessions: state.sessions.map((item) => item.id === id ? { ...item, bookmarked } : item) }));
  },
  remove: async (id) => {
    if (get().sessions.find((session) => session.id === id)?.backend) await backend.remove(id);
    set((state) => ({ sessions: state.sessions.filter((session) => session.id !== id) }));
  },
  clear: async () => {
    const sessions = get().sessions.filter((session) => !session.backend || session.status !== "running");
    const changes = await Promise.allSettled(sessions.map((session) => get().remove(session.id)));
    if (changes.some((entry) => entry.status === "rejected")) {
      throw new BackendError("Some sessions could not be removed. Try again.", 409);
    }
  },
  setMode: (mode) => set({ mode }),
  setReducedMotion: (reducedMotion) => set({ reducedMotion }),
}), {
  name: "axiom-research-v1",
  storage: browserStorage,
  partialize: ({ sessions, mode, reducedMotion }) => ({ sessions: sessions.filter((session) => !session.backend), mode, reducedMotion }),
}));

function subscribeHydration(onChange: () => void) {
  return useResearch.persist?.onFinishHydration(onChange) ?? (() => {});
}

export function useResearchReady() {
  return useSyncExternalStore(subscribeHydration, () => useResearch.persist?.hasHydrated() ?? true, () => false);
}
