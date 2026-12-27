"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { ArrowDownRight, ArrowUp, ChevronDown, Layers2, X } from "lucide-react";
import { examples, modes } from "@/data/research";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import GlyphMoundVoiceInput, { VoiceInputButton } from "@/components/ui/glyph-mound-voice-input";
import { useVoiceRecognition } from "@/hooks/use-voice-recognition";
import { errorMessage } from "@/services/backend";
import type { ResearchMode } from "@/types/research";

const queryLength = 1000;

export function Composer({ initialMode, onStart, compact = false, inputId: providedId }: { initialMode: ResearchMode; onStart: (question: string, mode: ResearchMode) => Promise<void>; compact?: boolean; inputId?: string }) {
  const [question, setQuestion] = useState("");
  const [selectedMode, setSelectedMode] = useState<ResearchMode>();
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const submitLock = useRef(false);
  const mode = selectedMode ?? initialMode;
  const textarea = useRef<HTMLTextAreaElement>(null);
  const generatedId = useId();
  const inputId = providedId ?? generatedId;
  const voice = useVoiceRecognition((transcript) => {
    setQuestion((text) => `${text}${text && !/\s$/.test(text) ? " " : ""}${transcript}`.slice(0, queryLength));
    setError("");
  });
  const dictating = voice.phase !== "idle";

  useEffect(() => {
    const field = textarea.current;
    if (!field) return;
    field.style.height = "auto";
    field.style.height = `${Math.min(field.scrollHeight, 180)}px`;
  }, [question]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (dictating || submitLock.current) return;
    const value = question.trim();
    if (value.length < 6) {
      setError("Enter a research question with at least 6 characters.");
      textarea.current?.focus();
      return;
    }
    setError("");
    submitLock.current = true;
    setSubmitting(true);
    try {
      await onStart(value, mode);
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      submitLock.current = false;
      setSubmitting(false);
    }
  }

  return (
    <div className={cn("composer-wrap", compact && "composer-compact")}>
      <form className="composer" onSubmit={submit} aria-busy={submitting}>
        <label htmlFor={inputId} className="sr-only">Research question</label>
        <GlyphMoundVoiceInput voice={voice} textarea={{
          id: inputId,
          name: "question",
          autoComplete: "off",
          ref: textarea,
          value: question,
          onChange: (event) => { setQuestion(event.target.value); setError(""); },
          rows: 2,
          maxLength: queryLength,
          "aria-invalid": Boolean(error),
          "aria-describedby": error ? `${inputId}-error` : undefined,
          placeholder: "Type a question or use your voice…",
          onKeyDown: (event) => {
            if (event.key === "Enter" && (event.metaKey || event.ctrlKey) && !event.nativeEvent.isComposing) {
              event.preventDefault();
              event.currentTarget.form?.requestSubmit();
            }
          },
        }} />
        <div className="composer-toolbar">
          <label className="mode-picker" title={modes[mode].description}>
            <Layers2 size={15} />
            <span className="sr-only">Research depth</span>
            <select name="mode" value={mode} onChange={(event) => setSelectedMode(event.target.value as ResearchMode)}>
              {Object.entries(modes).map(([value, item]) => <option key={value} value={value}>{item.label}</option>)}
            </select>
            <ChevronDown size={13} className="mode-chevron" />
          </label>
          <div className="composer-actions">
            {question && <Button variant="ghost" size="icon" className="clear-question" aria-label="Clear question" onClick={() => { setQuestion(""); setError(""); textarea.current?.focus(); }}><X size={16} /></Button>}
            <VoiceInputButton voice={voice} />
            <Button className="submit-research" type="submit" size="icon" title="Start research (Ctrl or Command + Enter)" aria-label={submitting ? "Starting research" : "Start research"} disabled={dictating || submitting}><ArrowUp size={19} /></Button>
          </div>
        </div>
      </form>
      {error && <p className="form-error" id={`${inputId}-error`} role="alert">{error}</p>}
      <div className="example-queries">
        <span>Try an example</span>
        {examples.map(({ label, question: example }) => <button title={example} key={label} type="button" onClick={() => { setQuestion(example); setError(""); textarea.current?.focus(); }}><ArrowDownRight size={13} />{label}</button>)}
      </div>
    </div>
  );
}
