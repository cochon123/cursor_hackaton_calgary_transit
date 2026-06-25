"use client";

import { ThemeProvider } from "@/context/ThemeContext";
import { TransitProvider } from "@/context/TransitContext";
import { AgentProvider } from "@/context/AgentContext";
import { Dashboard } from "@/components/Dashboard";

export default function Home() {
  return (
    <ThemeProvider>
      <TransitProvider>
        <AgentProvider>
          <Dashboard />
        </AgentProvider>
      </TransitProvider>
    </ThemeProvider>
  );
}
