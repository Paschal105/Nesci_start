"use client";

// ─── Where to show events for ───────────────────────────────────────────────
//
// Where every page starts:
//   1. Signed in → the home city on their profile (e.g. Worcester)
//   2. Not signed in → their current location (the browser asks once)
//   3. They said no, or it's not available → Boston
// They can always pick another place; that choice is shared by Home, Map,
// For You and Calendar until they close the tab.
// ────────────────────────────────────────────────────────────────────────────

import { useEffect, useSyncExternalStore } from "react";
import { useAuth } from "./useAuth";
import { CITIES } from "./interests";

export interface Place {
  lat: number;
  lng: number;
  label: string;
}

export const BOSTON = CITIES.find((c) => c.label.startsWith("Boston"))!;
export const NEAR_YOU = "Near you";

let chosen: Place | null = null; // something they picked
let geo: Place | "asking" | "denied" | null = null; // the browser's answer
let version = 0;
const listeners = new Set<() => void>();
function emit() {
  version++;
  listeners.forEach((l) => l());
}
function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

function ask(onDone?: (p: Place | null) => void) {
  if (!navigator.geolocation) {
    geo = "denied";
    emit();
    return onDone?.(null);
  }
  geo = "asking";
  emit();
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      geo = { lat: pos.coords.latitude, lng: pos.coords.longitude, label: NEAR_YOU };
      emit();
      onDone?.(geo);
    },
    () => {
      geo = "denied";
      emit();
      onDone?.(null);
    },
    { timeout: 10_000, maximumAge: 10 * 60_000 }
  );
}

/** Switch to a city (or any place, e.g. from the map's search box) */
export function choosePlace(p: Place) {
  chosen = p;
  emit();
}

/** "Use my current location": ask the browser; false if they've turned it off */
export function chooseMyLocation(): Promise<boolean> {
  return new Promise((resolve) =>
    ask((p) => {
      if (p) choosePlace(p);
      resolve(!!p);
    })
  );
}

export function usePlace() {
  const { user, profile, loading } = useAuth();
  useSyncExternalStore(subscribe, () => version, () => 0);

  const home = user ? CITIES.find((c) => c.label === profile?.home_city) ?? null : null;
  const needGeo = !chosen && !loading && !home && geo === null;
  useEffect(() => {
    if (needGeo) ask();
  }, [needGeo]);

  const resolved: Place | null = chosen ?? home ?? (geo === "denied" ? BOSTON : geo && geo !== "asking" ? geo : null);
  return {
    /** null until we know where to start (so pages don't load twice) */
    place: resolved,
    /** for drawing before it's known */
    placeOrDefault: resolved ?? BOSTON,
    home,
  };
}
