"use client";

// Morning / afternoon / evening / night from the person's own clock, updated
// every minute. Drives the welcome screen's headline and scene, and greetings.

import { useSyncExternalStore } from "react";

export type TimeOfDay = "morning" | "afternoon" | "evening" | "night";

export function timeOfDay(d = new Date()): TimeOfDay {
  const h = d.getHours();
  if (h >= 5 && h < 12) return "morning";
  if (h >= 12 && h < 17) return "afternoon";
  if (h >= 17 && h < 21) return "evening";
  return "night";
}

export const HEADLINE: Record<TimeOfDay, { kicker?: string; lines: string[]; sub: string; greeting: string }> = {
  morning: { lines: ["Something", "to do this", "morning."], sub: "Coffee, a class, a run club — find it today, not months from now.", greeting: "Good morning" },
  afternoon: { lines: ["Something", "to do this", "afternoon."], sub: "Markets, museums, games — find it today, not months from now.", greeting: "Good afternoon" },
  evening: { lines: ["Something", "to do", "tonight."], sub: "Worcester, Boston and New York — find it today, not months from now.", greeting: "Good evening" },
  night: { kicker: "Still up?", lines: ["Something", "to do", "tonight."], sub: "Late shows, night spots and tomorrow's plans — all nearby.", greeting: "Still up?" },
};

function subscribe(cb: () => void) {
  const t = setInterval(cb, 60_000);
  return () => clearInterval(t);
}

// "evening" while rendering on the server, so the first paint matches the old look
export function useTimeOfDay(): TimeOfDay {
  return useSyncExternalStore(subscribe, () => timeOfDay(), () => "evening");
}
