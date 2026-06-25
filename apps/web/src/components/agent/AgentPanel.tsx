"use client";

import { useEffect, useRef } from "react";
import { CT_RED } from "@/lib/constants";
import { useAgent } from "@/context/AgentContext";
import { AgentPromptInput } from "@/components/agent/AgentPromptInput";
import {
  AffectedMetricsCard,
  HeadlineCard,
  SummaryCard,
  WaitTimeChart,
} from "@/components/agent/ResultCards";

function ToolRow({
  tool,
  detail,
  status,
}: {
  tool: string;
  detail: string;
  status: "running" | "done";
}) {
  return (
    <div
      className="rounded-lg border px-3 py-2.5"
      style={{
        borderColor: status === "running" ? "rgba(200,16,46,0.35)" : "var(--border)",
        background: status === "running" ? "rgba(200,16,46,0.06)" : "var(--surface-subtle)",
      }}
    >
      <div className="flex items-center gap-2">
        <span
          className={`h-1.5 w-1.5 shrink-0 rounded-full ${
            status === "running" ? "animate-pulse" : ""
          }`}
          style={{
            background: status === "done" ? "#22C55E" : CT_RED,
            boxShadow: status === "running" ? `0 0 8px ${CT_RED}` : undefined,
          }}
        />
        <code className="text-[11px] font-semibold" style={{ color: CT_RED }}>
          {tool}
        </code>
        {status === "done" && (
          <span className="ml-auto text-[10px] font-medium" style={{ color: "#22C55E" }}>
            done
          </span>
        )}
      </div>
      <p className="mt-1 text-xs leading-relaxed" style={{ color: "var(--muted)" }}>
        {detail}
      </p>
    </div>
  );
}

function MessageBubble({ role, text }: { role: "user" | "assistant"; text: string }) {
  const isUser = role === "user";
  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
      <div
        className="max-w-[95%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed"
        style={
          isUser
            ? { background: CT_RED, color: "#fff" }
            : {
                border: "1px solid var(--border)",
                background: "var(--surface-subtle)",
                color: "var(--foreground)",
              }
        }
      >
        {text}
      </div>
    </div>
  );
}

export function AgentPanel() {
  const { phase, messages, toolEvents, result, progress, reset } = useAgent();
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, toolEvents, result]);

  if (phase === "idle") return null;

  return (
    <aside
      className="flex w-[min(420px,38vw)] shrink-0 flex-col border-l animate-slide-in-right"
      style={{
        borderColor: "var(--border)",
        background: "var(--panel)",
      }}
    >
      <div
        className="flex items-center justify-between border-b px-4 py-3"
        style={{ borderColor: "var(--border)" }}
      >
        <div>
          <h2 className="text-sm font-semibold" style={{ color: "var(--foreground)" }}>
            Agent
          </h2>
          <p className="text-[11px]" style={{ color: "var(--muted)" }}>
            {phase === "running" ? "Working on your request…" : "Analysis complete"}
          </p>
        </div>
        {phase === "done" && (
          <button
            type="button"
            onClick={reset}
            className="rounded-lg border px-2.5 py-1 text-[11px] font-medium"
            style={{ borderColor: "var(--border)", color: "var(--muted)" }}
          >
            New chat
          </button>
        )}
      </div>

      {phase === "running" && (
        <div className="px-4 pt-3">
          <div
            className="h-1 overflow-hidden rounded-full"
            style={{ background: "var(--surface-subtle)" }}
          >
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${Math.round(progress * 100)}%`,
                background: CT_RED,
              }}
            />
          </div>
        </div>
      )}

      <div ref={scrollRef} className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-4">
        <div className="space-y-3">
          {messages.map((m) => (
            <MessageBubble key={m.id} role={m.role} text={m.text} />
          ))}
        </div>

        {toolEvents.length > 0 && (
          <div>
            <p
              className="mb-2 text-[10px] font-semibold uppercase tracking-wider"
              style={{ color: "var(--muted-strong)" }}
            >
              Tool calls
            </p>
            <div className="space-y-2">
              {toolEvents.map((e) => (
                <ToolRow key={e.id} tool={e.tool} detail={e.detail} status={e.status} />
              ))}
            </div>
          </div>
        )}

        {result && phase === "done" && (
          <div className="space-y-3 pb-2">
            <HeadlineCard result={result} />
            <WaitTimeChart stations={result.stations} />
            <AffectedMetricsCard metrics={result.affected} />
            <SummaryCard text={result.summary} />
          </div>
        )}
      </div>

      <div
        className="shrink-0 border-t p-3"
        style={{ borderColor: "var(--border)", background: "var(--panel)" }}
      >
        <AgentPromptInput variant="panel" disabled={phase === "running"} />
      </div>
    </aside>
  );
}
