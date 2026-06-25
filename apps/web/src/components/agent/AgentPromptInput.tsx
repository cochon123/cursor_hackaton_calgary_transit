"use client";

import { useState, type FormEvent, type KeyboardEvent } from "react";
import { CT_RED } from "@/lib/constants";
import { useAgent } from "@/context/AgentContext";

const DEFAULT_PLACEHOLDER =
  "Ask the agent to optimize the network — e.g. minimise wait time for riders…";

const FOLLOW_UP_PLACEHOLDER = "Ask a follow-up — refine the plan, try another corridor…";

interface AgentPromptInputProps {
  variant?: "dock" | "panel";
  disabled?: boolean;
  placeholder?: string;
}

export function AgentPromptInput({
  variant = "dock",
  disabled = false,
  placeholder,
}: AgentPromptInputProps) {
  const { runAgent } = useAgent();
  const [input, setInput] = useState("");

  const submit = () => {
    if (disabled) return;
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

  const isPanel = variant === "panel";
  const resolvedPlaceholder =
    placeholder ?? (isPanel ? FOLLOW_UP_PLACEHOLDER : DEFAULT_PLACEHOLDER);

  return (
    <form onSubmit={onSubmit} className={isPanel ? "w-full" : "pointer-events-auto w-full max-w-2xl animate-slide-up"}>
      <div
        className={`overflow-hidden border ${isPanel ? "rounded-xl" : "rounded-2xl shadow-2xl backdrop-blur-xl"}`}
        style={{
          borderColor: "var(--border)",
          background: isPanel ? "var(--panel-elevated)" : "var(--panel-overlay)",
          boxShadow: isPanel ? undefined : "0 24px 48px rgba(0,0,0,0.35)",
        }}
      >
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={onKeyDown}
          rows={isPanel ? 2 : 2}
          disabled={disabled}
          placeholder={resolvedPlaceholder}
          className="w-full resize-none border-0 bg-transparent px-4 py-3 text-sm outline-none disabled:opacity-50"
          style={{ color: "var(--foreground)" }}
        />
        <div
          className="flex items-center justify-between border-t px-3 py-2"
          style={{ borderColor: "var(--border)" }}
        >
          <span className="text-[10px]" style={{ color: "var(--muted-strong)" }}>
            {disabled ? "Agent is working…" : "Enter to send"}
          </span>
          <button
            type="submit"
            disabled={disabled || !input.trim()}
            className="rounded-lg px-3 py-1.5 text-xs font-semibold text-white transition disabled:opacity-40"
            style={{ backgroundColor: CT_RED }}
          >
            Send
          </button>
        </div>
      </div>
    </form>
  );
}
