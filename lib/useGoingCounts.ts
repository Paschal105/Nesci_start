// ─── HOOK: useGoingCounts ───────────────────────────────────────────────────
//
// How many people are going to each event ("12 going"). Only numbers come
// back from the database (the going_counts function) — never who is going.
// Refreshes when the person changes their own answer.
// ────────────────────────────────────────────────────────────────────────────

"use client";

import { useEffect, useState } from "react";
import { supabase } from "./supabase";
import { useAuth } from "./useAuth";
import { useSaved } from "./useSaved";

export function useGoingCounts(eventIds: string[]) {
  const { user, loading } = useAuth();
  const { saved } = useSaved(user?.id, loading);
  const [counts, setCounts] = useState<Record<string, number>>({});

  // Re-ask when the list of events changes, or when the person's own "going" answers change
  const idsKey = eventIds.join("|");
  const mineKey = saved
    .filter((r) => r.status === "going")
    .map((r) => r.event_id)
    .sort()
    .join("|");

  useEffect(() => {
    const ids = idsKey ? idsKey.split("|") : [];
    if (!ids.length) return;
    let cancelled = false;
    supabase.rpc("going_counts", { ids }).then(({ data, error }) => {
      if (cancelled || error) return;
      setCounts(Object.fromEntries((data as { event_id: string; going: number }[]).map((r) => [r.event_id, Number(r.going)])));
    });
    return () => {
      cancelled = true;
    };
  }, [idsKey, mineKey]);

  return counts;
}
