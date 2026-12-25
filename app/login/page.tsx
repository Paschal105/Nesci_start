// ─── PAGE: Login / Sign up (/login) ─────────────────────────────────────────
//
// One form that does both. After signing in, users without any interests yet
// go to /onboarding (the taste quiz); everyone else goes home.
// ────────────────────────────────────────────────────────────────────────────

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { migrateGuestData } from "@/lib/guest";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"signin" | "signup">("signup");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage(null);

    const { data, error } =
      mode === "signup"
        ? await supabase.auth.signUp({ email, password })
        : await supabase.auth.signInWithPassword({ email, password });

    setBusy(false);
    if (error) {
      // "Failed to fetch" = the browser never reached Supabase. Say where it tried.
      const unreachable = /failed to fetch|network|load failed/i.test(error.message);
      setMessage(
        unreachable
          ? `Couldn't reach the database at ${process.env.NEXT_PUBLIC_SUPABASE_URL || "(no NEXT_PUBLIC_SUPABASE_URL set)"}. ` +
              "Check that address in .env.local, restart npm run dev, and turn off ad blockers for this page."
          : error.message
      );
      return;
    }

    // If email confirmation is on in Supabase, sign-up returns no session yet
    if (!data.session) {
      setMessage("Check your email to confirm your account, then sign in.");
      setMode("signin");
      return;
    }

    // Anything they did as a guest (quiz, profile, saved events) goes into the account first
    await migrateGuestData(data.session.user);
    const { data: profile } = await supabase
      .from("profiles")
      .select("interests")
      .eq("id", data.session.user.id)
      .maybeSingle();
    router.push(profile?.interests?.length ? "/" : "/onboarding");
  }

  return (
    <div className="pt-28 px-4 flex justify-center">
      <form onSubmit={handleSubmit} className="w-full max-w-sm bg-surface border border-line shadow-sm rounded-xl p-6 space-y-4">
        <h1 className="text-2xl font-bold text-brand">
          {mode === "signup" ? "Join Nesci" : "Welcome back"}
        </h1>
        <p className="text-sm text-muted">
          {mode === "signup"
            ? "Find something to do today, not months from now."
            : "Sign in to see what's happening near you."}
        </p>

        <input
          type="email"
          required
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full rounded-lg bg-sand border border-line px-3 py-2 text-sm outline-none focus:border-brand"
        />
        <input
          type="password"
          required
          minLength={6}
          placeholder="Password (6+ characters)"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full rounded-lg bg-sand border border-line px-3 py-2 text-sm outline-none focus:border-brand"
        />

        {message && <p className="text-sm text-alert">{message}</p>}

        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-lg bg-brand py-2 text-sm font-semibold text-white shadow-md shadow-brand/20 disabled:opacity-50"
        >
          {busy ? "…" : mode === "signup" ? "Create account" : "Sign in"}
        </button>

        <button
          type="button"
          onClick={() => setMode(mode === "signup" ? "signin" : "signup")}
          className="w-full text-xs text-muted hover:text-accent"
        >
          {mode === "signup" ? "Already have an account? Sign in" : "New here? Create an account"}
        </button>
      </form>
    </div>
  );
}
