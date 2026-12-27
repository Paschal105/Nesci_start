"use client";

// "I'm going" — marks the event as going (and saves it), and shows how many
// people are going. Signed-out people are sent to sign in first.

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/useAuth";
import { saveEvent, setSavedStatus, useSaved } from "@/lib/useSaved";
import type { Event } from "@/lib/types";

export default function GoingButton({ event, count = 0, big = false }: { event: Event; count?: number; big?: boolean }) {
  const router = useRouter();
  const { user, loading } = useAuth();
  const { saved } = useSaved(user?.id, loading);
  const [busy, setBusy] = useState(false);
  const mine = saved.find((r) => r.event_id === event.id);
  const going = mine?.status === "going";

  async function toggle(e: React.MouseEvent) {
    e.stopPropagation();
    if (!user) return router.push("/login");
    setBusy(true);
    try {
      if (going) await setSavedStatus(event.id, "saved"); // still saved, just not going
      else if (mine) await setSavedStatus(event.id, "going");
      else await saveEvent(event, "going");
    } catch (err) {
      alert(err instanceof Error ? err.message : "Couldn't update that");
    } finally {
      setBusy(false);
    }
  }

  const label = count > 0 ? `${count} going` : going ? "Going" : "I'm going";

  if (big) {
    return (
      <button onClick={toggle} disabled={busy} aria-pressed={going} aria-label={going ? "Not going" : "I'm going"} className="flex flex-col items-center gap-1 text-white disabled:opacity-60">
        <span className={`text-3xl drop-shadow ${going ? "" : "grayscale opacity-90"}`}>🙋</span>
        <span className="text-xs font-semibold drop-shadow" data-testid="going-label">{label}</span>
      </button>
    );
  }
  return (
    <button
      onClick={toggle}
      disabled={busy}
      aria-pressed={going}
      aria-label={going ? "Not going" : "I'm going"}
      className={`whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold border transition-colors disabled:opacity-60 ${
        going ? "bg-pop text-white border-pop" : "border-line text-muted hover:border-pop hover:text-pop"
      }`}
    >
      🙋 <span data-testid="going-label">{label}</span>
    </button>
  );
}
