"use client";

import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";

const subscribe = () => () => {};

export function useThemeReady() {
  return useSyncExternalStore(subscribe, () => true, () => false);
}

export function ThemeToggle() {
  const ready = useThemeReady();
  const { resolvedTheme, setTheme } = useTheme();
  const dark = ready && resolvedTheme === "dark";
  return (
    <Button className="theme-toggle" variant="outline" size="sm" aria-label={dark ? "Switch to light mode" : "Switch to dark mode"} title={dark ? "Switch to light mode" : "Switch to dark mode"} disabled={!ready} onClick={() => setTheme(dark ? "light" : "dark")}>
      <span data-selected={!dark || undefined}><Sun size={15} /></span>
      <span data-selected={dark || undefined}><Moon size={15} /></span>
    </Button>
  );
}
