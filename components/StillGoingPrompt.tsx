// ─── COMPONENT: StillGoingPrompt ────────────────────────────────────────────
//
// From the day before a saved event, asks "Still going?" — on any page, the
// next time the person opens Nesci. "Yes" marks it going; "Not anymore"
// marks it not going (it stays in Saved, under "Not going").
// ────────────────────────────────────────────────────────────────────────────

"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useAuth } from "@/lib/useAuth";
import { setSavedStatus, useSaved } from "@/lib/useSaved";
import { eventWhen, type SavedEvent } from "@/lib/types";

const ASK_FROM_MS = 36 * 60 * 60 * 1000; // start asking ~a day and a half ahead

export function needsAnswer(rows: SavedEvent[], now: number) {
  return rows
    .filter((r) => r.status === "saved" && r.event_date)
    .filter((r) => {
      const t = Date.parse(r.event_date!);
      return t > now - 60 * 60 * 1000 && t - now <= ASK_FROM_MS;
    })
    .sort((a, b) => Date.parse(a.event_date!) - Date.parse(b.event_date!));
}

export default function StillGoingPrompt() {
  const { user, loading } = useAuth();
  const { saved } = useSaved(user?.id, loading);
  const pathname = usePathname();
  const [now, setNow] = useState(() => Date.now());
  const [later, setLater] = useState<string[]>([]); // "Ask me later" for this visit
  const [busy, setBusy] = useState(false);

  // Re-check every few minutes so it appears even if the page stays open
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 5 * 60 * 1000);
    return () => clearInterval(timer);
  }, []);

  const next = needsAnswer(saved, now).find((r) => !later.includes(r.event_id));
  // Not while someone is signing up or filling in the quiz / profile
  const settingUp = ["/login", "/onboarding", "/profile"].includes(pathname);
  if (!user || !next || settingUp) return null;

  const t = Date.parse(next.event_date!);
  const today = new Date(t).toDateString() === new Date(now).toDateString();
  const when = t < now ? "has started" : today ? "is today" : "is tomorrow";

  async function answer(status: "going" | "not_going") {
    setBusy(true);
    try {
      await setSavedStatus(next!.event_id, status);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-label="Still going?"
      className="fixed z-[60] bottom-4 left-4 right-4 sm:left-auto sm:w-96 rounded-2xl bg-surface border border-line shadow-2xl p-5"
    >
      <p className="text-xs font-semibold uppercase tracking-wide text-brand">Coming up</p>
      <p className="mt-1 text-ink">
        <span className="font-semibold">{next.event.name}</span> {when}.
      </p>
      <p className="text-sm text-muted">
        {eventWhen(next.event)} · {next.event.venue}
      </p>
      <p className="mt-3 font-semibold">Are you still going?</p>
      <div className="mt-3 flex gap-2">
        <button
          onClick={() => answer("going")}
          disabled={busy}
          className="flex-1 rounded-lg bg-brand py-2 text-sm font-semibold text-white disabled:opacity-50"
        >
          Yes, I&apos;m going
        </button>
        <button
          onClick={() => answer("not_going")}
          disabled={busy}
          className="flex-1 rounded-lg border border-line py-2 text-sm font-semibold text-ink hover:border-alert disabled:opacity-50"
        >
          Not anymore
        </button>
      </div>
      <button onClick={() => setLater((l) => [...l, next.event_id])} className="mt-2 w-full text-xs text-muted hover:text-ink">
        Ask me later
      </button>
    </div>
  );
}
