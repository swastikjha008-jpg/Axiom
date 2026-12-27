"use client";

import { useRouter } from "next/navigation";
import { Composer } from "@/components/research/composer";
import { useResearch } from "@/stores/research";

export function LaunchResearch({ compact = false, inputId }: { compact?: boolean; inputId?: string }) {
  const router = useRouter();
  const mode = useResearch((state) => state.mode);
  const start = useResearch((state) => state.start);

  return <Composer compact={compact} inputId={inputId} initialMode={mode} onStart={async (question, selectedMode) => {
    const id = await start({ question, mode: selectedMode });
    router.push(`/research/${id}`);
  }} />;
}
