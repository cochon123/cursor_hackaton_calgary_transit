"use client";

import { ThemeProvider } from "@/context/ThemeContext";
import { TransitProvider } from "@/context/TransitContext";
import { Dashboard } from "@/components/Dashboard";

export default function Home() {
  return (
    <ThemeProvider>
      <TransitProvider>
        <Dashboard />
      </TransitProvider>
    </ThemeProvider>
  );
}
