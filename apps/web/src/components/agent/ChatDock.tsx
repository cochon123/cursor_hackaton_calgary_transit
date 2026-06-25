"use client";

import { useAgent } from "@/context/AgentContext";
import { AgentPromptInput } from "@/components/agent/AgentPromptInput";

export function ChatDock() {
  const { phase } = useAgent();

  if (phase !== "idle") return null;

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-30 flex justify-center px-4 pb-8">
      <AgentPromptInput variant="dock" />
    </div>
  );
}
