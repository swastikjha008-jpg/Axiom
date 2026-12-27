"use client";

import { useEffect, useRef, useState } from "react";

type VoicePhase = "idle" | "starting" | "listening" | "finishing";

type RecognitionResult = { isFinal: boolean; 0: { transcript: string } };
type Recognition = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onspeechstart: (() => void) | null;
  onspeechend: (() => void) | null;
  onresult: ((event: { resultIndex: number; results: ArrayLike<RecognitionResult> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};

type SpeechWindow = Window & {
  SpeechRecognition?: new () => Recognition;
  webkitSpeechRecognition?: new () => Recognition;
};

const errors: Record<string, string> = {
  "not-allowed": "Microphone access was blocked. Allow access in your browser or type your question.",
  "service-not-allowed": "Your browser blocked its dictation service. You can type your question.",
  "audio-capture": "No microphone is available. Connect one or type your question.",
  "no-speech": "No speech was detected. Try again or type your question.",
  "network": "Your browser could not reach its dictation service. Try again or type your question.",
  "language-not-supported": "Your browser does not support dictation in this language. You can type your question.",
};

export function useVoiceRecognition(onTranscript: (text: string) => void) {
  const current = useRef<Recognition | null>(null);
  const [phase, setPhase] = useState<VoicePhase>("idle");
  const [speaking, setSpeaking] = useState(false);
  const [interim, setInterim] = useState("");
  const [message, setMessage] = useState("");
  const [issue, setIssue] = useState("");

  useEffect(() => () => {
    const recognition = current.current;
    current.current = null;
    recognition?.abort();
  }, []);

  function stop() {
    const recognition = current.current;
    if (!recognition || phase === "finishing") return;
    if (phase === "starting") {
      current.current = null;
      recognition.abort();
      setPhase("idle");
      setInterim("");
      setMessage("");
      return;
    }
    setPhase("finishing");
    setSpeaking(false);
    recognition.stop();
  }

  function start() {
    if (current.current) return;
    setMessage("");
    setIssue("");
    const { SpeechRecognition, webkitSpeechRecognition } = window as SpeechWindow;
    const BrowserRecognition = SpeechRecognition ?? webkitSpeechRecognition;

    if (!BrowserRecognition) {
      setIssue("Voice dictation is unavailable in this browser. You can type your question.");
      return;
    }

    let recognition: Recognition;
    try {
      recognition = new BrowserRecognition();
    } catch {
      setIssue("Voice dictation could not start. You can type your question.");
      return;
    }

    current.current = recognition;
    setPhase("starting");
    recognition.lang = navigator.language || "en-US";
    recognition.continuous = true;
    recognition.interimResults = true;

    let heardWords = false;
    const emitted = new Set<number>();

    function finish() {
      current.current = null;
      setInterim("");
      setSpeaking(false);
      setPhase("idle");
    }

    recognition.onstart = () => {
      if (current.current === recognition) setPhase("listening");
    };
    recognition.onspeechstart = () => {
      if (current.current === recognition) setSpeaking(true);
    };
    recognition.onspeechend = () => {
      if (current.current === recognition) setSpeaking(false);
    };
    recognition.onresult = ({ results, resultIndex }) => {
      if (current.current !== recognition) return;
      const final: string[] = [];
      const pending: string[] = [];
      for (let i = 0; i < results.length; i++) {
        const result = results[i];
        const text = result[0]?.transcript.trim();
        if (!text) continue;
        if (!result.isFinal) pending.push(text);
        else if (i >= resultIndex && !emitted.has(i)) {
          emitted.add(i);
          final.push(text);
        }
      }
      setInterim(pending.join(" "));
      if (final.length) {
        heardWords = true;
        onTranscript(final.join(" "));
      }
    };
    recognition.onerror = ({ error }) => {
      if (current.current !== recognition) return;
      finish();
      if (error !== "aborted") setIssue(errors[error] ?? "Dictation ended unexpectedly. You can type your question.");
    };
    recognition.onend = () => {
      if (current.current !== recognition) return;
      finish();
      setMessage(heardWords ? "Dictation ended. You can edit your question." : "No words were captured. Try again or type your question.");
    };

    try {
      recognition.start();
    } catch {
      finish();
      setIssue("Voice dictation could not start. You can type your question.");
    }
  }

  return { phase, speaking, interim, issue, message, start, stop };
}

export type VoiceRecognition = ReturnType<typeof useVoiceRecognition>;
