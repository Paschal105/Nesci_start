// ─── PAGE: Host dashboard (/host) ───────────────────────────────────────────
//
// For promoters, campus groups, churches, venues and community groups.
// Create a host page, edit it, and see your events with how many people are
// going. You (the Nesci owner) verify a host by setting verified = true in the
// Supabase Table Editor ("hosts" table); verified hosts' events go live
// immediately.
// ────────────────────────────────────────────────────────────────────────────

"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/useAuth";
import { useGoingCounts } from "@/lib/useGoingCounts";
import { rowToEvent, type CommunityRow } from "@/lib/community";
import { eventWhen, type Host } from "@/lib/types";
import { HOST_KINDS } from "@/lib/hosts";

const inputClass = "w-full rounded-2xl bg-sand border border-line px-4 py-2.5 text-sm outline-none focus:border-brand";

// "Worcester Jazz Collective" → "worcester-jazz-collective"
function toSlug(name: string) {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);
}

export default function HostDashboard() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [host, setHost] = useState<Host | null>(null);
  const [rows, setRows] = useState<CommunityRow[]>([]);
  const [ready, setReady] = useState(false);
  const [form, setForm] = useState({ name: "", slug: "", kind: "community" as Host["kind"], city: "", bio: "", website: "", instagram: "" });
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [loading, user, router]);

  const load = useCallback(async () => {
    if (!user) return;
    const { data: h } = await supabase.from("hosts").select("*").eq("owner", user.id).maybeSingle();
    setHost(h as Host | null);
    if (h) {
      setForm({ name: h.name, slug: h.slug, kind: h.kind, city: h.city ?? "", bio: h.bio ?? "", website: h.website ?? "", instagram: h.instagram ?? "" });
      const { data: ev } = await supabase
        .from("community_events")
        .select("*")
        .eq("host_id", h.id)
        .order("starts_at", { nullsFirst: false });
      setRows((ev as CommunityRow[]) ?? []);
    }
    setReady(true);
  }, [user]);

  useEffect(() => {
    load();
  }, [load]);

  const events = useMemo(() => rows.map((r) => ({ row: r, event: rowToEvent(r) })), [rows]);
  const going = useGoingCounts(useMemo(() => events.map((e) => e.event.id), [events]));

  function set<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((f) => ({ ...f, [key]: value, ...(key === "name" && !host ? { slug: toSlug(String(value)) } : {}) }));
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    const details = {
      name: form.name.trim(),
      kind: form.kind,
      city: form.city.trim() || null,
      bio: form.bio.trim() || null,
      website: form.website.trim() || null,
      instagram: form.instagram.trim().replace(/^@/, "") || null,
    };
    const { error } = host
      ? await supabase.from("hosts").update(details).eq("id", host.id)
      : await supabase.from("hosts").insert({ ...details, slug: form.slug });
    setBusy(false);
    if (error) {
      const taken = /duplicate|unique/i.test(error.message);
      return setMessage({ ok: false, text: taken ? "That page address is taken — try another." : error.message });
    }
    setMessage({ ok: true, text: host ? "Saved." : "Your host page is ready!" });
    load();
  }

  if (!ready) return <div className="pt-24 px-4 text-sm text-muted max-w-2xl mx-auto">Loading…</div>;

  return (
    <div className="pt-24 px-4 pb-16 max-w-2xl mx-auto">
      <h1 className="font-display text-4xl font-extrabold uppercase leading-none tracking-tight text-ink">{host ? "Your host page" : "Become a host"}</h1>
      <p className="text-sm text-muted mt-1">
        {host
          ? "Post events as your page and see how many people are going."
          : "Promoters, campus groups, churches, venues and community groups: get a page on Nesci and reach people looking for something to do today."}
      </p>

      {host && (
        <div className="mt-6 rounded-3xl border border-line bg-surface p-4 flex flex-wrap items-center gap-3">
          <div className="flex-1 min-w-0">
            <p className="font-semibold">
              {host.name} {host.verified && <span className="text-accent" title="Verified host">✓ Verified</span>}
            </p>
            <Link href={`/h/${host.slug}`} className="text-sm text-accent hover:underline">
              nesci…/h/{host.slug}
            </Link>
            {!host.verified && (
              <p className="text-xs text-muted mt-1">
                Not verified yet — your events are reviewed before they appear. Once Nesci verifies you, they go live
                straight away.
              </p>
            )}
          </div>
          <Link href="/submit" className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white">
            Post an event
          </Link>
        </div>
      )}

      {host && (
        <section className="mt-8">
          <h2 className="font-semibold">Your events</h2>
          {!events.length && <p className="text-sm text-muted mt-2">No events yet.</p>}
          <ul className="mt-2 rounded-3xl border border-line bg-surface divide-y divide-line">
            {events.map(({ row, event }) => (
              <li key={row.id} className="p-4 flex items-center gap-3">
                <div className="flex-1 min-w-0">
                  <p className="font-medium line-clamp-1">{event.name}</p>
                  <p className="text-xs text-muted">{eventWhen(event)}</p>
                </div>
                {!row.approved && <span className="text-[11px] rounded-full bg-sand px-2 py-0.5 text-muted">In review</span>}
                <span className="text-sm font-semibold text-accent" data-testid="host-going">
                  🙋 {going[event.id] ?? 0} going
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <form onSubmit={save} className="mt-8 space-y-4">
        <h2 className="font-semibold">{host ? "Edit your page" : "Your page"}</h2>
        <input required value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="Name (e.g. Worcester Jazz Collective)" className={inputClass} />
        {!host && (
          <div>
            <input
              required
              value={form.slug}
              onChange={(e) => set("slug", toSlug(e.target.value))}
              placeholder="page-address"
              pattern="[a-z0-9-]{3,40}"
              className={inputClass}
            />
            <p className="text-xs text-muted mt-1">Your page will be at /h/{form.slug || "page-address"}</p>
          </div>
        )}
        <select value={form.kind} onChange={(e) => set("kind", e.target.value as Host["kind"])} className={inputClass}>
          {HOST_KINDS.map((k) => (
            <option key={k.id} value={k.id}>
              {k.label}
            </option>
          ))}
        </select>
        <input value={form.city} onChange={(e) => set("city", e.target.value)} placeholder="City (e.g. Worcester, MA)" className={inputClass} />
        <textarea value={form.bio} onChange={(e) => set("bio", e.target.value)} rows={3} maxLength={500} placeholder="What kind of events do you put on?" className={inputClass} />
        <input value={form.website} onChange={(e) => set("website", e.target.value)} placeholder="Website (optional)" type="url" className={inputClass} />
        <input value={form.instagram} onChange={(e) => set("instagram", e.target.value)} placeholder="Instagram handle (optional)" className={inputClass} />
        {message && <p className={`text-sm ${message.ok ? "text-accent" : "text-alert"}`}>{message.text}</p>}
        <button disabled={busy} className="w-full rounded-lg bg-brand py-3 font-semibold text-white disabled:opacity-50">
          {busy ? "Saving…" : host ? "Save" : "Create my host page"}
        </button>
      </form>
    </div>
  );
}
