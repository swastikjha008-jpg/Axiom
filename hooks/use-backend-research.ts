"use client";

import { useEffect, useState } from "react";
import { BackendError, backend, completedResearch, errorMessage, projectResearch, sessionFromBackend, streamResearch } from "@/services/backend";
import { useResearch } from "@/stores/research";
import type { ResearchSession } from "@/types/research";

export function useBackendResearch(id: string, enabled: boolean) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ id: string; error?: string; missing?: boolean }>();

  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    const { signal } = controller;

    function publish(session: ResearchSession, preserveMetadata = false) {
      if (signal.aborted) return;
      const store = useResearch.getState();
      const previous = store.sessions.find((item) => item.id === id);
      store.upsert(preserveMetadata && previous
        ? { ...session, title: previous.title, bookmarked: previous.bookmarked }
        : session);
    }

    async function load() {
      try {
        let session = sessionFromBackend(await backend.detail(id, signal));
        const existing = useResearch.getState().sessions.find((item) => item.id === id);
        if (!existing?.backend || (session.status === "running" && existing.status !== "running")) publish(session);
        const projection = projectResearch(session);
        do {
          await streamResearch(id, projection.sequence, signal, (event) => {
            projection.apply(event);
            if (session.status === "running") publish(projection.snapshot(session), true);
          });
          session = sessionFromBackend(await backend.detail(id, signal));
          if (session.status !== "running") break;
          // If the connection closed early, continue with the last event sequence.
          await new Promise((resolve) => setTimeout(resolve, 500));
        } while (!signal.aborted);

        if (signal.aborted) return;
        const projected = projection.snapshot(session);
        if (projected.status === "complete" && projected.backend) {
          const artifacts = await completedResearch(projected, signal);
          projected.backend = { ...projected.backend, ...artifacts };
        }
        publish(projected, true);
        if (!signal.aborted) setResult({ id });
      } catch (error) {
        if (!signal.aborted) setResult({ id, error: errorMessage(error), missing: error instanceof BackendError && error.status === 404 });
      }
    }

    void load();
    return () => controller.abort();
  }, [id, enabled, attempt]);

  return {
    result: result?.id === id ? result : undefined,
    reconnect() {
      setResult(undefined);
      setAttempt((previous) => previous + 1);
    },
  };
}
