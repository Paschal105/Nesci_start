// ─── HOOK: useAuth ──────────────────────────────────────────────────────────
//
// Gives any client component the signed-in user and their profile.
// Supabase keeps the session in the browser's localStorage, so this works
// across page reloads. onAuthStateChange fires on sign-in and sign-out.
//
// Every component shares one copy, so the profile is loaded once per page —
// not once per heart button.
// ────────────────────────────────────────────────────────────────────────────

"use client";

import { useSyncExternalStore } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "./supabase";
import type { Profile } from "./types";

interface AuthState {
  user: User | null;
  profile: Profile | null;
  loading: boolean;
}

let state: AuthState = { user: null, profile: null, loading: true };
let started = false;
const listeners = new Set<() => void>();

function set(next: Partial<AuthState>) {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
}

async function fetchProfile(u: User | null) {
  if (!u) return null;
  const { data } = await supabase.from("profiles").select("*").eq("id", u.id).maybeSingle();
  return data as Profile | null;
}

// Call after saving the profile so every page sees the change
export async function refreshProfile() {
  set({ profile: await fetchProfile(state.user) });
}

function start() {
  if (started) return;
  started = true;
  supabase.auth.getSession().then(async ({ data }) => {
    const user = data.session?.user ?? null;
    set({ user, profile: await fetchProfile(user), loading: false });
  });
  supabase.auth.onAuthStateChange((_event, session) => {
    const user = session?.user ?? null;
    if (user?.id === state.user?.id) return; // token refresh — nothing changed
    set({ user, loading: true });
    // Supabase advises against querying from inside this callback directly
    setTimeout(async () => set({ profile: await fetchProfile(user), loading: false }), 0);
  });
}

const serverState: AuthState = { user: null, profile: null, loading: true };

export function useAuth() {
  return useSyncExternalStore(
    (l) => {
      start();
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
    () => serverState
  );
}
