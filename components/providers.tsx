"use client";

import { useEffect, type ReactNode } from "react";
import { MotionConfig } from "motion/react";
import { usePathname } from "next/navigation";
import { ThemeProvider, useTheme } from "next-themes";
import { Toaster } from "sonner";
import { useResearch } from "@/stores/research";

function BrowserThemeColor() {
  const { resolvedTheme } = useTheme();
  const pathname = usePathname();

  useEffect(() => {
    if (!resolvedTheme) return;
    const frame = requestAnimationFrame(() => {
      const background = getComputedStyle(document.documentElement).getPropertyValue("--background").trim();
      document.querySelector('meta[name="theme-color"]')?.setAttribute("content", background);
    });
    return () => cancelAnimationFrame(frame);
  }, [pathname, resolvedTheme]);
  return null;
}

function Preferences({ children }: { children: ReactNode }) {
  const { resolvedTheme } = useTheme();
  const reducedMotion = useResearch((state) => state.reducedMotion);
  const running = useResearch((state) => state.sessions.some((session) => !session.backend && session.status === "running"));

  useEffect(() => {
    if (!running) return;
    const advance = () => useResearch.getState().advance(Date.now());
    advance();
    const timer = window.setInterval(advance, 180);
    return () => window.clearInterval(timer);
  }, [running]);

  return (
    <MotionConfig reducedMotion={reducedMotion ? "always" : "user"}>
      <div className="app-root" data-reduced-motion={reducedMotion || undefined}>
        <BrowserThemeColor />
        {children}
        <Toaster theme={resolvedTheme === "dark" ? "dark" : "light"} position="bottom-right" />
      </div>
    </MotionConfig>
  );
}

export function Providers({ children }: { children: ReactNode }) {
  return <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange><Preferences>{children}</Preferences></ThemeProvider>;
}
