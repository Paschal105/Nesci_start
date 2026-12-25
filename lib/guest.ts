// ─── GUEST MODE ─────────────────────────────────────────────────────────────
//
// Without an account, people can browse the map and For You (unfiltered) and
// save events. Filters, the taste quiz, the profile and personal picks need
// an account.
//
// A guest's saved events are kept in this browser (localStorage). When they
// sign up or sign in, migrateGuestData() copies them into the account and
// clears them from the browser.
// ────────────────────────────────────────────────────────────────────────────

import type { User } from "@supabase/supabase-js";
import { supabase } from "./supabase";
import type { SavedEvent } from "./types";

const SAVED_KEY = "nesci-guest-saved";

export function readGuestSaved(): SavedEvent[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(SAVED_KEY) ?? "[]") as SavedEvent[];
  } catch {
    return [];
  }
}

export function writeGuestSaved(rows: SavedEvent[]) {
  localStorage.setItem(SAVED_KEY, JSON.stringify(rows));
}

// Runs once per sign-in, even if called from several places at the same time
let running: Promise<void> | null = null;

export function migrateGuestData(user: User): Promise<void> {
  running ??= doMigrate(user).finally(() => (running = null));
  return running;
}

async function doMigrate(user: User) {
  const saved = readGuestSaved();
  if (!saved.length) return;
  const { error } = await supabase.from("saved_events").upsert(
    saved.map((r) => ({ user_id: user.id, event_id: r.event_id, event: r.event, event_date: r.event_date, status: r.status })),
    { onConflict: "user_id,event_id", ignoreDuplicates: true }
  );
  // On failure keep them in the browser and try again next sign-in
  if (error) return console.error("Couldn't move saved events into the account:", error.message);
  localStorage.removeItem(SAVED_KEY);
}
