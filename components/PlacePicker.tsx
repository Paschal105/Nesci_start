// ─── COMPONENT: PlacePicker ─────────────────────────────────────────────────
// "📍 Worcester, MA ▾" — tap to switch: current location, or one of our
// cities. The choice carries over to Map, For You and Calendar.

"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CITIES } from "@/lib/interests";
import { NEAR_YOU, chooseMyLocation, choosePlace, usePlace, type Place } from "@/lib/usePlace";
import { ChevronIcon, LocateIcon } from "./Icons";

export default function PlacePicker({ place }: { place: Place }) {
  const { home } = usePlace();
  const [open, setOpen] = useState(false);
  const [asking, setAsking] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  async function useMine() {
    setAsking(true);
    setNote(null);
    const ok = await chooseMyLocation();
    setAsking(false);
    if (ok) setOpen(false);
    else setNote("Location is off for this site — turn it on in your browser settings, or pick a city.");
  }

  const option = (on: boolean) =>
    `flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left text-sm transition-colors ${on ? "bg-sand font-semibold" : "hover:bg-cream"}`;

  return (
    <div ref={box} className="relative flex items-center gap-2">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Location: ${place.label}. Change`}
        className="flex items-center gap-2 rounded-full border border-line bg-surface py-2 pl-3 pr-3.5 text-sm font-semibold text-ink shadow-sm hover:bg-sand"
      >
        <span className="text-pop">📍</span>
        {place.label}
        <ChevronIcon className={`h-4 w-4 text-muted transition-transform ${open ? "-rotate-90" : "rotate-90"}`} />
      </button>
      <Link href="/map" className="rounded-full px-3 py-2 text-sm font-semibold text-brand hover:bg-sand">
        🗺️ Map
      </Link>

      {open && (
        <div role="listbox" aria-label="Choose a place" className="absolute left-0 top-12 z-50 w-72 rounded-3xl border border-line bg-surface p-2 shadow-xl">
          <button role="option" aria-selected={place.label === NEAR_YOU} onClick={useMine} className={option(place.label === NEAR_YOU)}>
            <LocateIcon className="h-5 w-5 text-brand" />
            <span className="flex-1">{asking ? "Finding you…" : "Use my current location"}</span>
          </button>
          {note && <p className="px-3 pb-2 text-xs text-pop">{note}</p>}
          <div className="my-1 h-px bg-line" />
          {CITIES.map((c) => (
            <button
              key={c.label}
              role="option"
              aria-selected={place.label === c.label}
              onClick={() => {
                choosePlace(c);
                setOpen(false);
              }}
              className={option(place.label === c.label)}
            >
              <span className="w-5 text-center">🏙️</span>
              <span className="flex-1">{c.label}</span>
              {home?.label === c.label && <span className="rounded-full bg-brand/10 px-2 py-0.5 text-[10px] font-bold uppercase text-brand">Home</span>}
            </button>
          ))}
          {!home && (
            <p className="px-3 pt-1 pb-1 text-xs text-muted">
              Signed in? Set your home city on your <Link href="/profile" className="font-semibold text-brand">profile</Link>.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
