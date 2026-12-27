"use client";

import { useEffect, useRef, type ComponentPropsWithRef } from "react";
import { LoaderCircle, Mic, Square } from "lucide-react";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";
import type { VoiceRecognition } from "@/hooks/use-voice-recognition";
import { useResearch } from "@/stores/research";
import "./glyph-mound-voice-input.css";

export type GlyphMoundVariant = "glyph" | "dots";

const glyphTiers = [".,:;~-=+'", "()/|1?ijltfrxvnuczj", "JUYXCLQ0Zmwqpdbkhao", "*#%&8$BMW@"];

function noise(column: number, row: number, frame: number) {
  const value = Math.sin(column * 12.9898 + row * 78.233 + frame * 37.719) * 43758.5453;
  return value - Math.floor(value);
}

function mound(x: number, time: number, energy: number) {
  const center = .52 + .036 * Math.sin(time * .9) + .022 * Math.sin(time * 2.3 + 1);
  const flank = Math.max(0, 1 - Math.abs(x - center) / .34) ** 1.15;
  const shoulder = Math.exp(-(((x - center) / .15) ** 2));
  const swell = .24 * Math.exp(-(((x - center - .11 * Math.sin(time * 1.3 + 1)) / .077) ** 2));
  return (.59 * flank + .41 * shoulder + swell) * energy;
}

function GlyphMound({ speaking, variant }: { speaking: boolean; variant: GlyphMoundVariant }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const reducedMotion = useResearch((state) => state.reducedMotion);
  const { resolvedTheme } = useTheme();

  useEffect(() => {
    const element = canvas.current;
    const ctx = element?.getContext("2d");
    if (!element || !ctx) return;
    const tint = getComputedStyle(element).getPropertyValue("--brand-text").trim();
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let lastDraw = -Infinity;
    let width = 0;
    let height = 0;

    function draw(now: number) {
      if (!element || !ctx || !width) return;
      const still = reducedMotion || media.matches;
      const time = still ? 0 : now / 1000;
      const energy = (speaking ? .8 : .39) + .15 * Math.sin(time * 8.3) ** 2;
      const columns = Math.max(1, Math.floor(width / 6));
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = tint;
      ctx.font = "600 8px monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      for (let column = 0; column < columns; column++) {
        const x = (column + .5) / columns;
        const peak = mound(x, time, energy) * (height - 3);
        for (let row = 0; row * 7 < peak; row++) {
          const y = height - 4 - row * 7;
          const density = Math.min(1, Math.max(.1, (peak - row * 7) / 31));
          const grain = noise(column, row, Math.floor(time * 10));
          ctx.globalAlpha = (.28 + .7 * density) * (.5 + .5 * grain);
          const position = x * width;
          if (variant === "dots") {
            ctx.beginPath();
            ctx.arc(position, y, .75 + density, 0, Math.PI * 2);
            ctx.fill();
          } else {
            const tier = glyphTiers[Math.min(3, Math.floor(density * 4))];
            ctx.fillText(tier[Math.floor(grain * tier.length)], position, y);
          }
        }
      }
      ctx.globalAlpha = 1;
    }

    function tick(now: number) {
      if (now - lastDraw >= 34 && !document.hidden) {
        draw(now);
        lastDraw = now;
      }
      frame = requestAnimationFrame(tick);
    }

    function resize() {
      if (!element || !ctx) return;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      ({ width, height } = element.getBoundingClientRect());
      element.width = Math.round(width * ratio);
      element.height = Math.round(height * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      draw(performance.now());
    }

    function syncMotion() {
      cancelAnimationFrame(frame);
      if (media.matches || reducedMotion) draw(0);
      else frame = requestAnimationFrame(tick);
    }

    const observer = new ResizeObserver(resize);
    observer.observe(element);
    media.addEventListener("change", syncMotion);
    resize();
    syncMotion();
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      media.removeEventListener("change", syncMotion);
    };
  }, [reducedMotion, resolvedTheme, speaking, variant]);

  return <canvas ref={canvas} className="glyph-mound-canvas" aria-hidden="true" />;
}

const statusLabels = { starting: "Starting microphone…", listening: "Listening…", finishing: "Finishing dictation…" };

export default function GlyphMoundVoiceInput({ voice, variant = "glyph", textarea }: { voice: VoiceRecognition; variant?: GlyphMoundVariant; textarea: ComponentPropsWithRef<"textarea"> }) {
  return (
    <div className="glyph-mound-input">
      <textarea {...textarea} />
      {voice.phase !== "idle" && (
        <div className="glyph-mound-panel">
          <GlyphMound speaking={voice.speaking} variant={variant} />
          <div className="glyph-mound-copy">
            <span className="glyph-mound-status" role="status"><span />{statusLabels[voice.phase]}</span>
            {voice.interim && <p className="glyph-mound-interim" aria-hidden="true">{voice.interim}</p>}
          </div>
        </div>
      )}
      {voice.issue && <p className="glyph-mound-feedback" role="alert">{voice.issue}</p>}
      {voice.message && <p className="glyph-mound-feedback" role="status">{voice.message}</p>}
    </div>
  );
}

export function VoiceInputButton({ voice }: { voice: VoiceRecognition }) {
  const active = voice.phase !== "idle";
  const label = voice.phase === "starting" ? "Cancel microphone request" : active ? "Stop dictation" : "Dictate question";
  const Icon = voice.phase === "finishing" ? LoaderCircle : active ? Square : Mic;
  return (
    <Button size="sm" variant="outline" className="voice-input-button" aria-label={label} aria-pressed={active} title={label} disabled={voice.phase === "finishing"} onClick={active ? voice.stop : voice.start}>
      <Icon size={15} /> <span>{voice.phase === "finishing" ? "Finishing" : active ? "Stop" : "Voice"}</span>
    </Button>
  );
}
