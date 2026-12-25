// ─── PAGE: Saved (/saved) ───────────────────────────────────────────────────
// Everything the person saved, with whether they're still going.

"use client";

import Link from "next/link";
import { useAuth } from "@/lib/useAuth";
import { setSavedStatus, unsaveEvent, useSaved } from "@/lib/useSaved";
import { eventWhen, type SavedEvent } from "@/lib/types";

const STATUS = {
  saved: { label: "Saved", className: "bg-sand text-muted" },
  going: { label: "Going ✓", className: "bg-accent/15 text-accent" },
  not_going: { label: "Not going", className: "bg-alert/10 text-alert" },
};

function Row({ row }: { row: SavedEvent }) {
  const e = row.event;
  return (
    <li className="p-4 flex gap-3 items-start">
      <div className="flex-1 min-w-0">
        <p className="font-medium text-ink line-clamp-1">{e.name}</p>
        <p className="text-xs text-muted line-clamp-1">{e.venue}</p>
        <p className={`text-xs mt-0.5 ${e.date ? "text-brand" : "text-muted italic"}`}>{eventWhen(e)}</p>
        <div className="mt-2 flex flex-wrap gap-3 text-xs">
          {row.status !== "going" && (
            <button onClick={() => setSavedStatus(e.id, "going")} className="text-accent hover:underline">
              I&apos;m going
            </button>
          )}
          {row.status !== "not_going" && (
            <button onClick={() => setSavedStatus(e.id, "not_going")} className="text-muted hover:underline">
              Not going
            </button>
          )}
          <button onClick={() => unsaveEvent(e.id)} className="text-alert hover:underline">
            Remove
          </button>
          {e.url && (
            <a href={e.url} target="_blank" rel="noreferrer" className="text-ink hover:underline">
              Details
            </a>
          )}
        </div>
      </div>
      <span className={`text-[11px] rounded-full px-2 py-0.5 whitespace-nowrap ${STATUS[row.status].className}`}>
        {STATUS[row.status].label}
      </span>
    </li>
  );
}

export default function SavedPage() {
  const { user, loading } = useAuth();
  const { saved, ready } = useSaved(user?.id, loading);


  const now = Date.now() - 6 * 60 * 60 * 1000; // keep tonight's events in "Upcoming" a while
  const byDate = (a: SavedEvent, b: SavedEvent) =>
    (a.event_date ? Date.parse(a.event_date) : Infinity) - (b.event_date ? Date.parse(b.event_date) : Infinity);
  const upcoming = saved.filter((r) => !r.event_date || Date.parse(r.event_date) >= now).sort(byDate);
  const past = saved.filter((r) => r.event_date && Date.parse(r.event_date) < now).sort(byDate).reverse();

  return (
    <div className="pt-24 px-4 pb-16 max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold text-brand">Saved</h1>
      <p className="text-sm text-muted mt-1">The day before each one, Nesci will ask if you&apos;re still going.</p>
      {!loading && !user && saved.length > 0 && (
        <p className="mt-3 rounded-lg bg-sand p-3 text-sm text-ink">
          These are saved on this device only.{" "}
          <Link href="/login" className="font-semibold text-brand underline">
            Create an account
          </Link>{" "}
          to keep them — they&apos;ll move over automatically.
        </p>
      )}

      {ready && !saved.length && (
        <p className="mt-8 text-sm text-muted">
          Nothing saved yet. Tap 🤍 on anything in{" "}
          <Link href="/feed" className="text-accent underline">
            For You
          </Link>{" "}
          or on the{" "}
          <Link href="/" className="text-accent underline">
            map
          </Link>
          .
        </p>
      )}

      {upcoming.length > 0 && (
        <ul className="mt-6 rounded-xl border border-line bg-surface divide-y divide-line">
          {upcoming.map((r) => (
            <Row key={r.id} row={r} />
          ))}
        </ul>
      )}

      {past.length > 0 && (
        <>
          <h2 className="mt-10 font-semibold text-muted">Past</h2>
          <ul className="mt-2 rounded-xl border border-line bg-surface divide-y divide-line opacity-70">
            {past.map((r) => (
              <Row key={r.id} row={r} />
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
