// ─── PAGE: About you (/profile) ─────────────────────────────────────────────
//
// Goals, relationship, relationship with God and the 5-year vision. All
// optional and private (only the user can read their profile row). Nesci uses
// the answers only to recommend events — see lib/recommend.ts.
// Shown after the interests quiz on sign-up, and from "Profile" in the navbar.
// ────────────────────────────────────────────────────────────────────────────

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import DeleteAccount, { JUST_DELETED } from "@/components/DeleteAccount";
import { refreshProfile, useAuth } from "@/lib/useAuth";
import { CITIES, INTERESTS } from "@/lib/interests";
import { FAITH_OPTIONS, GOALS, RELATIONSHIP_OPTIONS } from "@/lib/profileOptions";

function Choice({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      className={`rounded-full px-4 py-2 text-sm border transition-colors ${
        on ? "border-brand bg-brand text-white" : "border-line bg-surface text-ink hover:border-accent"
      }`}
    >
      {children}
    </button>
  );
}

export default function ProfilePage() {
  const router = useRouter();
  const { user, profile, loading } = useAuth();
  const [welcome, setWelcome] = useState(false);
  const [goals, setGoals] = useState<string[]>([]);
  const [relationship, setRelationship] = useState<string | null>(null);
  const [faith, setFaith] = useState<string | null>(null);
  const [vision, setVision] = useState("");
  const [homeCity, setHomeCity] = useState("Worcester, MA");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    setWelcome(new URLSearchParams(window.location.search).has("welcome"));
  }, []);

  useEffect(() => {
    if (!loading && !user) router.replace(sessionStorage.getItem(JUST_DELETED) ? "/" : "/login");
  }, [loading, user, router]);

  useEffect(() => {
    if (!profile) return;
    setGoals(profile.goals ?? []);
    setRelationship(profile.relationship);
    setFaith(profile.faith);
    setVision(profile.five_year_vision ?? "");
    setHomeCity(profile.home_city ?? "Worcester, MA");
  }, [profile]);

  async function save() {
    if (!user) return;
    setSaving(true);
    setMessage(null);
    const { error } = await supabase
      .from("profiles")
      .update({ goals, relationship, faith, five_year_vision: vision.trim() || null, home_city: homeCity })
      .eq("id", user.id);
    setSaving(false);
    if (error) return setMessage({ ok: false, text: error.message });
    await refreshProfile();
    if (welcome) return router.push("/feed");
    setMessage({ ok: true, text: "Saved. Your For You feed now uses this." });
  }

  const interests = INTERESTS.filter((i) => profile?.interests?.includes(i.id));

  return (
    <div className="pt-24 px-4 pb-16 max-w-2xl mx-auto">
      <h1 className="font-display text-4xl font-extrabold uppercase leading-none tracking-tight text-ink">{welcome ? "Tell us a little about you" : "Your profile"}</h1>
      <p className="text-sm text-muted mt-1">
        Everything here is optional and private — only you can see it. Nesci uses it to pick events that fit
        where you&apos;re headed.
      </p>

      {!welcome && (
        <section className="mt-8">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Your interests</h2>
            <Link href="/onboarding" className="text-sm text-accent hover:underline">
              Change
            </Link>
          </div>
          <p className="text-sm text-muted mt-1">
            {interests.length ? interests.map((i) => `${i.emoji} ${i.label}`).join(" · ") : "None picked yet"}
          </p>
        </section>
      )}

      <section className="mt-8">
        <h2 className="font-semibold">Home city</h2>
        <p className="text-xs text-muted">Where Nesci opens for you. You can still look at other places any time.</p>
        <div className="flex flex-wrap gap-2 mt-3">
          {CITIES.map((c) => (
            <Choice key={c.label} on={homeCity === c.label} onClick={() => setHomeCity(c.label)}>
              🏙️ {c.label}
            </Choice>
          ))}
        </div>
      </section>

      <section className="mt-8">
        <h2 className="font-semibold">What are your goals right now?</h2>
        <p className="text-xs text-muted">Pick as many as you like.</p>
        <div className="flex flex-wrap gap-2 mt-3">
          {GOALS.map((g) => (
            <Choice
              key={g.id}
              on={goals.includes(g.id)}
              onClick={() => setGoals((prev) => (prev.includes(g.id) ? prev.filter((x) => x !== g.id) : [...prev, g.id]))}
            >
              {g.emoji} {g.label}
            </Choice>
          ))}
        </div>
      </section>

      <section className="mt-8">
        <h2 className="font-semibold">Relationship</h2>
        <div className="flex flex-wrap gap-2 mt-3">
          {RELATIONSHIP_OPTIONS.map((o) => (
            <Choice key={o.id} on={relationship === o.id} onClick={() => setRelationship(relationship === o.id ? null : o.id)}>
              {o.label}
            </Choice>
          ))}
        </div>
      </section>

      <section className="mt-8">
        <h2 className="font-semibold">Your relationship with God</h2>
        <div className="flex flex-wrap gap-2 mt-3">
          {FAITH_OPTIONS.map((o) => (
            <Choice key={o.id} on={faith === o.id} onClick={() => setFaith(faith === o.id ? null : o.id)}>
              {o.label}
            </Choice>
          ))}
        </div>
      </section>

      <section className="mt-8">
        <h2 className="font-semibold">Where do you see yourself in 5 years?</h2>
        <textarea
          value={vision}
          onChange={(e) => setVision(e.target.value)}
          maxLength={1000}
          rows={4}
          placeholder="e.g. Running my own fashion brand in New York, married, closer to God, and fit."
          className="mt-3 w-full rounded-lg border border-line bg-surface p-3 text-sm focus:border-accent outline-none"
        />
      </section>

      {message && <p className={`text-sm mt-4 ${message.ok ? "text-accent" : "text-alert"}`}>{message.text}</p>}

      <button
        onClick={save}
        disabled={saving || loading}
        className="mt-6 w-full rounded-lg bg-brand py-3 font-semibold text-white shadow-md shadow-brand/20 disabled:opacity-40"
      >
        {saving ? "Saving…" : welcome ? "Show me my events" : "Save"}
      </button>
      {!welcome && (
        <div className="mt-10 grid grid-cols-2 gap-3">
          <Link href="/host" className="rounded-3xl border border-line bg-surface p-4 hover:bg-sand">
            <span className="text-2xl">🎤</span>
            <p className="mt-1 font-display font-semibold">Host page</p>
            <p className="text-xs text-muted">Post events as your group</p>
          </Link>
          <Link href="/submit" className="rounded-3xl border border-line bg-surface p-4 hover:bg-sand">
            <span className="text-2xl">➕</span>
            <p className="mt-1 font-display font-semibold">Share an event</p>
            <p className="text-xs text-muted">Know something good?</p>
          </Link>
        </div>
      )}
      {!welcome && (
        <button
          onClick={async () => {
            await supabase.auth.signOut();
            router.push("/");
          }}
          className="mt-10 w-full text-sm text-muted hover:text-alert"
        >
          Sign out
        </button>
      )}
      {!welcome && <DeleteAccount />}
      {welcome && (
        <button onClick={() => router.push("/feed")} className="mt-3 w-full text-sm text-muted hover:text-ink">
          Skip for now
        </button>
      )}
    </div>
  );
}
