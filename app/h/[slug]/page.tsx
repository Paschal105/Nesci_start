// ─── PAGE: Public host page (/h/<slug>) ─────────────────────────────────────
// A host's profile and their upcoming events, with "I'm going" on each.

"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useGoingCounts } from "@/lib/useGoingCounts";
import { rowToEvent, type CommunityRow } from "@/lib/community";
import { HOST_KINDS } from "@/lib/hosts";
import { eventWhen, type Host } from "@/lib/types";
import GoingButton from "@/components/GoingButton";
import SaveButton from "@/components/SaveButton";

export default function HostPage() {
  const { slug } = useParams<{ slug: string }>();
  const [host, setHost] = useState<Host | null>(null);
  const [rows, setRows] = useState<CommunityRow[]>([]);
  const [state, setState] = useState<"loading" | "ready" | "missing">("loading");

  useEffect(() => {
    (async () => {
      const { data: h } = await supabase.from("hosts").select("*").eq("slug", slug).maybeSingle();
      if (!h) return setState("missing");
      setHost(h as Host);
      const since = new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString();
      const { data } = await supabase
        .from("community_events")
        .select("*, hosts(name, slug, verified)")
        .eq("host_id", h.id)
        .eq("approved", true)
        .or(`starts_at.is.null,starts_at.gte."${since}"`)
        .order("starts_at", { nullsFirst: false });
      setRows((data as CommunityRow[]) ?? []);
      setState("ready");
    })();
  }, [slug]);

  const events = useMemo(() => rows.map(rowToEvent), [rows]);
  const going = useGoingCounts(useMemo(() => events.map((e) => e.id), [events]));

  if (state === "loading") return <div className="pt-24 px-4 text-sm text-muted max-w-2xl mx-auto">Loading…</div>;
  if (state === "missing" || !host)
    return <div className="pt-24 px-4 text-sm text-muted max-w-2xl mx-auto">There&apos;s no host page at this address.</div>;

  const kind = HOST_KINDS.find((k) => k.id === host.kind)?.label;
  return (
    <div className="pt-24 px-4 pb-16 max-w-2xl mx-auto">
      <div className="rounded-2xl bg-gradient-to-br from-brand to-[#2A3A20] p-6 text-white">
        <p className="text-xs uppercase tracking-wide text-white/70">{[kind, host.city].filter(Boolean).join(" · ")}</p>
        <h1 className="font-display text-4xl font-extrabold uppercase leading-none mt-1">
          {host.name}{" "}
          {host.verified && (
            <span className="align-middle text-sm rounded-full bg-white/20 px-2 py-0.5" title="Verified by Nesci">
              ✓ Verified
            </span>
          )}
        </h1>
        {host.bio && <p className="mt-2 text-white/90">{host.bio}</p>}
        <div className="mt-3 flex gap-4 text-sm">
          {host.website && (
            <a href={host.website} target="_blank" rel="noreferrer" className="underline">
              Website
            </a>
          )}
          {host.instagram && (
            <a href={`https://instagram.com/${host.instagram}`} target="_blank" rel="noreferrer" className="underline">
              @{host.instagram}
            </a>
          )}
        </div>
      </div>

      <h2 className="mt-8 font-semibold">Upcoming</h2>
      {!events.length && <p className="text-sm text-muted mt-2">No upcoming events right now.</p>}
      <ul className="mt-2 rounded-xl border border-line bg-surface divide-y divide-line">
        {events.map((e) => (
          <li key={e.id} className="p-4">
            <div className="flex items-start gap-2">
              <p className="flex-1 font-medium">{e.name}</p>
              <SaveButton event={e} />
            </div>
            <p className={`text-xs mt-0.5 ${e.date ? "text-brand" : "text-muted italic"}`}>{eventWhen(e)}</p>
            <p className="text-xs text-muted">{e.venue}</p>
            {e.description && <p className="text-sm text-ink mt-1">{e.description}</p>}
            <div className="mt-2 flex items-center gap-3">
              <GoingButton event={e} count={going[e.id]} />
              {e.isFree && <span className="text-[10px] rounded bg-accent/15 text-accent px-1.5">FREE</span>}
              {e.url && (
                <a href={e.url} target="_blank" rel="noreferrer" className="text-xs text-brand underline">
                  Details
                </a>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
