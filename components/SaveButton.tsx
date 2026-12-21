"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/useAuth";
import { saveEvent, unsaveEvent, useSaved } from "@/lib/useSaved";
import type { Event } from "@/lib/types";

// Heart button. Signed-out people are sent to sign in first.
export default function SaveButton({ event, big = false }: { event: Event; big?: boolean }) {
  const router = useRouter();
  const { user, loading } = useAuth();
  const { isSaved } = useSaved(user?.id, loading);
  const [busy, setBusy] = useState(false);
  const saved = isSaved(event.id);

  async function toggle(e: React.MouseEvent) {
    e.stopPropagation(); // don't also select the card underneath
    if (!user) return router.push("/login");
    setBusy(true);
    try {
      await (saved ? unsaveEvent(event.id) : saveEvent(event));
    } catch (err) {
      alert(err instanceof Error ? err.message : "Couldn't save that event");
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      onClick={toggle}
      disabled={busy}
      aria-pressed={saved}
      aria-label={saved ? "Unsave event" : "Save event"}
      title={saved ? "Saved — tap to remove" : "Save"}
      className={
        big
          ? `flex flex-col items-center gap-1 text-white disabled:opacity-60`
          : `text-lg leading-none disabled:opacity-60 ${saved ? "text-brand" : "text-muted hover:text-brand"}`
      }
    >
      <span className={big ? `text-4xl drop-shadow ${saved ? "" : "opacity-90"}` : ""}>{saved ? "❤️" : "🤍"}</span>
      {big && <span className="text-xs font-semibold drop-shadow">{saved ? "Saved" : "Save"}</span>}
    </button>
  );
}
