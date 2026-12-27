// ─── HOOK: useSaved ─────────────────────────────────────────────────────────
//
// The signed-in user's saved events. All components share one copy, so
// saving on the map, in For You or on the Saved page updates everywhere.
// ────────────────────────────────────────────────────────────────────────────

"use client";

import { useEffect, useSyncExternalStore } from "react";
import { supabase } from "./supabase";
import { eventTime, type Event, type SavedEvent } from "./types";

let rows: SavedEvent[] = [];
let loadedFor: string | null = null;
let ready = false;
const listeners = new Set<() => void>();

function emit() {
  rows = [...rows];
  listeners.forEach((l) => l());
}

async function load(userId: string | null) {
  if (loadedFor === userId && ready) return;
  loadedFor = userId;
  if (!userId) {
    rows = [];
    ready = true;
    return emit();
  }
  const { data } = await supabase.from("saved_events").select("*").order("event_date", { nullsFirst: false });
  if (loadedFor !== userId) return; // signed out/in again meanwhile
  rows = (data as SavedEvent[]) ?? [];
  ready = true;
  emit();
}

// The moment the event starts, for the reminder query; null if undated
function eventDate(event: Event) {
  const t = eventTime(event);
  return t === Infinity ? null : new Date(t).toISOString();
}

export async function saveEvent(event: Event, status: SavedEvent["status"] = "saved") {
  const { data, error } = await supabase
    .from("saved_events")
    .upsert({ event_id: event.id, event, event_date: eventDate(event), status }, { onConflict: "user_id,event_id" })
    .select()
    .single();
  if (error) throw error;
  rows = [...rows.filter((r) => r.event_id !== event.id), data as SavedEvent];
  emit();
}

export async function unsaveEvent(eventId: string) {
  const { error } = await supabase.from("saved_events").delete().eq("event_id", eventId);
  if (error) throw error;
  rows = rows.filter((r) => r.event_id !== eventId);
  emit();
}

export async function setSavedStatus(eventId: string, status: SavedEvent["status"]) {
  const { error } = await supabase.from("saved_events").update({ status }).eq("event_id", eventId);
  if (error) throw error;
  rows = rows.map((r) => (r.event_id === eventId ? { ...r, status } : r));
  emit();
}

export function useSaved(userId: string | null | undefined, authLoading: boolean) {
  useEffect(() => {
    if (!authLoading) load(userId ?? null);
  }, [userId, authLoading]);

  const saved = useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => rows,
    () => rows
  );
  return { saved, ready: ready && loadedFor === (userId ?? null), isSaved: (id: string) => saved.some((r) => r.event_id === id) };
}
