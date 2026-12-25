// ─── HOOK: useAuth ──────────────────────────────────────────────────────────
//
// Gives any client component the signed-in user and their profile.
// Supabase keeps the session in the browser's localStorage, so this works
// across page reloads. onAuthStateChange fires on sign-in and sign-out.
//
// On sign-in, anything saved as a guest is moved into the account before
// anything else loads (see lib/guest.ts).
//
// Every component shares one copy, so the profile is loaded once per page —
// not once per heart button.
// ────────────────────────────────────────────────────────────────────────────

"use client";

import { useSyncExternalStore } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "./supabase";
import { migrateGuestData } from "./guest";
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

export function getAuthState() {
  return state;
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

async function signedIn(user: User | null) {
  if (user) await migrateGuestData(user);
  set({ user, profile: await fetchProfile(user), loading: false });
}

function start() {
  if (started) return;
  started = true;
  supabase.auth.getSession().then(({ data }) => signedIn(data.session?.user ?? null));
  supabase.auth.onAuthStateChange((_event, session) => {
    const user = session?.user ?? null;
    if (user?.id === state.user?.id) return; // token refresh — nothing changed
    set({ loading: true });
    // Supabase advises against querying from inside this callback directly
    setTimeout(() => signedIn(user), 0);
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
