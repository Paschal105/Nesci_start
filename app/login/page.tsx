// ─── PAGE: Login / Sign up (/login) ─────────────────────────────────────────
//
// One form that does both. After signing in, users without any interests yet
// go to /onboarding (the taste quiz); everyone else goes home.
// ────────────────────────────────────────────────────────────────────────────

"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import CityScene from "@/components/CityScene";
import { ArrowIcon } from "@/components/Icons";
import Logo from "@/components/Logo";
import { HEADLINE, useTimeOfDay } from "@/lib/timeOfDay";
import { supabase } from "@/lib/supabase";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"signin" | "signup">("signup");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const time = useTimeOfDay();
  const words = HEADLINE[time];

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

    const { data: profile } = await supabase
      .from("profiles")
      .select("interests")
      .eq("id", data.session.user.id)
      .maybeSingle();
    router.push(profile?.interests?.length ? "/" : "/onboarding");
  }

  const input =
    "w-full rounded-2xl bg-sand border border-line px-4 py-3 text-sm outline-none focus:border-brand focus:bg-white transition-colors";

  return (
    <div className="min-h-screen md:grid md:grid-cols-2 bg-white">
      {/* ── The scene, with the big headline ── */}
      <div className="relative h-[52vh] md:h-screen overflow-hidden">
        <CityScene time={time} className="absolute inset-0 h-full w-full" />
        <div
          className={`absolute inset-0 bg-gradient-to-b ${
            time === "morning" || time === "afternoon" ? "from-black/10 via-transparent to-black/70" : "from-black/30 via-black/25 to-black/85"
          }`}
        />
        <div className="absolute top-0 inset-x-0 flex items-center justify-between p-5">
          <Link href="/" aria-label="Nesci home">
            <Logo tone="white" />
          </Link>
          <Link href="/" className="rounded-full glass-dark px-3.5 py-1.5 text-xs font-semibold">
            Look around first →
          </Link>
        </div>
        <div className="absolute bottom-10 md:bottom-16 left-6 right-6 text-white">
          {words.kicker && <p className="mb-2 text-lg font-semibold text-white/90 [text-shadow:0_1px_10px_rgba(0,0,0,0.9)]">{words.kicker}</p>}
          <h1 data-testid="welcome-headline" className="font-display text-[44px] md:text-7xl font-extrabold uppercase leading-[0.92] tracking-tight drop-shadow-lg">
            {words.lines.map((line, i) => (
              <span key={i} className="block">
                {line}
              </span>
            ))}
          </h1>
          <p className="mt-3 text-sm md:text-base font-medium text-white max-w-sm [text-shadow:0_1px_10px_rgba(0,0,0,0.9)]">{words.sub}</p>
        </div>
      </div>

      {/* ── The form, on a white sheet ── */}
      <div className="relative -mt-8 md:mt-0 rounded-t-[32px] md:rounded-none bg-white px-6 pt-8 pb-12 md:flex md:items-center md:justify-center">
        <form onSubmit={handleSubmit} className="w-full max-w-sm mx-auto space-y-3">
          <h2 className="font-display text-3xl font-bold text-ink">{mode === "signup" ? "Join Nesci" : "Welcome back"}</h2>
          <p className="text-sm text-muted pb-2">
            {mode === "signup" ? "Save events, get picks made for you, and see who's going." : "Sign in to see what's happening near you."}
          </p>
          <input type="email" required placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} className={input} />
          <input
            type="password"
            required
            minLength={6}
            placeholder="Password (6+ characters)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={input}
          />

          {message && <p className="text-sm text-alert">{message}</p>}

          <button
            type="submit"
            disabled={busy}
            className="w-full flex items-center justify-center gap-2 rounded-full bg-brand py-3.5 text-sm font-semibold text-white shadow-lg shadow-brand/25 disabled:opacity-50"
          >
            {busy ? "…" : mode === "signup" ? "Create account" : "Sign in"}
            {!busy && <ArrowIcon className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={() => setMode(mode === "signup" ? "signin" : "signup")}
            className="w-full py-2 text-sm font-medium text-brand hover:underline"
          >
            {mode === "signup" ? "Already have an account? Sign in" : "New here? Create an account"}
          </button>
        </form>
      </div>
    </div>
  );
}
