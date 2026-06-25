"use client";

import { useState, type FormEvent, type KeyboardEvent } from "react";
import { CT_RED } from "@/lib/constants";
import { useAgent } from "@/context/AgentContext";

const PLACEHOLDER =
  "Ask the agent to optimize the network — e.g. minimise wait time for riders…";

export function ChatDock() {
  const { phase, runAgent } = useAgent();
  const [input, setInput] = useState("");

  if (phase !== "idle") return null;

  const submit = () => {
    const text = input.trim();
    if (!text) return;
    runAgent(text);
    setInput("");
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    submit();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submit();
    }
  };

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-30 flex justify-center px-4 pb-8">
      <form
        onSubmit={onSubmit}
        className="pointer-events-auto w-full max-w-2xl animate-slide-up"
      >
        <div
          className="overflow-hidden rounded-2xl border shadow-2xl backdrop-blur-xl"
          style={{
            borderColor: "var(--border)",
            background: "var(--panel-overlay)",
            boxShadow: "0 24px 48px rgba(0,0,0,0.35)",
          }}
        >
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={onKeyDown}
            rows={2}
            placeholder={PLACEHOLDER}
            className="w-full resize-none border-0 bg-transparent px-5 py-4 text-sm outline-none"
            style={{ color: "var(--foreground)" }}
          />
          <div
            className="flex items-center justify-between border-t px-4 py-2.5"
            style={{ borderColor: "var(--border)" }}
          >
            <span className="text-[11px]" style={{ color: "var(--muted-strong)" }}>
              Enter to send · Shift+Enter for new line
            </span>
            <button
              type="submit"
              disabled={!input.trim()}
              className="rounded-xl px-4 py-2 text-xs font-semibold text-white transition disabled:opacity-40"
              style={{ backgroundColor: CT_RED }}
            >
              Send
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
