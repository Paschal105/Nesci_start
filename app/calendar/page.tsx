// ─── PAGE: Calendar (/calendar) ─────────────────────────────────────────────
//
// A month view of what's on nearby — dark, with gold accents, like a venue's
// "Live Shows" page. Each day lists its events; tap a day to see them all.
// Rolling view: this week and the next four (as far ahead as the sources go),
// so it's never mostly empty past days at the end of a month. Events with
// no date yet are listed under "Date to be announced".
// ────────────────────────────────────────────────────────────────────────────

"use client";

import { useEffect, useMemo, useState } from "react";
import { ALL_INTEREST_IDS, CITIES, DEFAULT_LOCATION } from "@/lib/interests";
import { CATEGORY_COLOR } from "@/lib/look";
import type { Event } from "@/lib/types";
import { useGoingCounts } from "@/lib/useGoingCounts";
import EventVisual from "@/components/EventVisual";
import Backdrop, { type SceneId } from "@/components/Backdrops";
import BackdropPicker from "@/components/BackdropPicker";
import { useBackdrop } from "@/lib/useBackdrop";
import GoingButton from "@/components/GoingButton";
import SaveButton from "@/components/SaveButton";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const AHEAD_DAYS = 31;

// "2026-12-27" for a Date, in the viewer's own time zone
function dayKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function eventDay(e: Event) {
  if (!e.date) return null;
  return e.date.includes("T") ? dayKey(new Date(e.date)) : e.date.slice(0, 10);
}
function timeLabel(e: Event) {
  if (!e.date?.includes("T")) return "All day";
  return new Date(e.date).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
}

// "Match the city": the scene for whichever of our cities is closest
function cityScene(loc: { lat: number; lng: number }): SceneId {
  const near = [...CITIES].sort((a, b) => Math.hypot(a.lat - loc.lat, a.lng - loc.lng) - Math.hypot(b.lat - loc.lat, b.lng - loc.lng))[0];
  return near.label.startsWith("New York") ? "nyc" : near.label.startsWith("Boston") ? "boston" : "worcester";
}

// Five full weeks, starting on the Monday of this week
function rollingGrid(today: Date) {
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate() - ((today.getDay() + 6) % 7));
  return Array.from({ length: 35 }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i));
}

export default function CalendarPage() {
  const today = useMemo(() => new Date(), []);
  const todayKey = dayKey(today);
  const [location, setLocation] = useState(DEFAULT_LOCATION);
  const [picked, setPicked] = useState(todayKey);
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const backdrop = useBackdrop();
  const [picking, setPicking] = useState(false);

  useEffect(() => {
    navigator.geolocation?.getCurrentPosition((pos) =>
      setLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude, label: "Near you" })
    );
  }, []);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams({
      lat: String(location.lat),
      lng: String(location.lng),
      days: String(AHEAD_DAYS),
      interests: ALL_INTEREST_IDS.join(","),
    });
    let cancelled = false;
    fetch(`/api/events?${params}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => !cancelled && setEvents((d.events ?? []).filter((e: Event) => e.source !== "osm")))
      .catch(() => !cancelled && setEvents([]))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [location]);

  // Events grouped by day, earliest first
  const byDay = useMemo(() => {
    const map: Record<string, Event[]> = {};
    for (const e of events) {
      const k = eventDay(e);
      if (k) (map[k] ??= []).push(e);
    }
    for (const list of Object.values(map)) list.sort((a, b) => (a.date ?? "").localeCompare(b.date ?? ""));
    return map;
  }, [events]);
  const undated = events.filter((e) => !e.date);

  const days = useMemo(() => rollingGrid(today), [today]);
  const short = (d: Date) => d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  const rangeLabel = `${short(days[0])} – ${short(days[days.length - 1])}`;

  const pickedEvents = byDay[picked] ?? [];
  const going = useGoingCounts(useMemo(() => events.map((e) => e.id), [events]));
  const pickedLabel = new Date(`${picked}T12:00:00`).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });

  return (
    <div className="relative min-h-screen bg-night text-[#F3EBDD] pt-16">
      {/* Their background, fixed behind everything, dimmed so dates stay readable */}
      {backdrop.kind !== "none" && (
        <div className="fixed inset-0 z-0" data-testid="calendar-backdrop">
          {backdrop.kind === "photo" ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={backdrop.dataUrl} alt="" className="h-full w-full object-cover" />
          ) : (
            <Backdrop scene={backdrop.kind === "scene" ? backdrop.scene : cityScene(location)} className="h-full w-full" />
          )}
          <div className="absolute inset-0 bg-gradient-to-b from-night/25 via-night/40 to-night/75" />
        </div>
      )}
      {picking && <BackdropPicker choice={backdrop} onClose={() => setPicking(false)} />}

      <div className="relative z-10">
      {/* Header */}
      <div className="border-b border-gold/20">
        <div className="max-w-6xl mx-auto px-4 pt-8 pb-6">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-gold">{location.label}</p>
          <div className="flex items-end justify-between gap-3">
            <h1 className="font-serif text-5xl md:text-6xl font-bold mt-2 drop-shadow-lg">What&apos;s On</h1>
            <button
              onClick={() => setPicking(true)}
              className="shrink-0 rounded-full border border-gold/40 bg-night/50 px-3.5 py-2 text-xs font-semibold backdrop-blur hover:border-gold"
            >
              🎨 Background
            </button>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {CITIES.map((c) => (
              <button
                key={c.label}
                onClick={() => setLocation(c)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold border transition-colors ${
                  location.label === c.label ? "bg-gold text-night border-gold" : "border-gold/30 text-[#F3EBDD]/80 hover:border-gold"
                }`}
              >
                {c.label.split(",")[0]}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-3 md:px-4 py-6 lg:grid lg:grid-cols-[1fr_22rem] lg:gap-6">
        {/* Month */}
        <section className="rounded-3xl border border-gold/20 bg-night/55 backdrop-blur-[3px] overflow-hidden shadow-2xl">
          <div className="flex items-baseline justify-between px-4 py-3 border-b border-gold/20">
            <h2 className="font-serif text-xl font-semibold" data-testid="range-name">
              Next five weeks
            </h2>
            <span className="text-xs font-semibold uppercase tracking-wider text-gold">{rangeLabel}</span>
          </div>
          <div className="grid grid-cols-7 border-b border-gold/20 bg-gold/90 text-night">
            {WEEKDAYS.map((d) => (
              <div key={d} className="py-1.5 text-center text-[11px] font-bold uppercase tracking-wider">
                {d}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7" data-testid="calendar-grid">
            {days.map((d) => {
              const k = dayKey(d);
              const list = byDay[k] ?? [];
              const ahead = k > dayKey(new Date(today.getTime() + AHEAD_DAYS * 864e5));
              const firstOfMonth = d.getDate() === 1;
              const past = k < todayKey;
              const isToday = k === todayKey;
              const isPicked = k === picked;
              return (
                <button
                  key={k}
                  onClick={() => setPicked(k)}
                  data-day={k}
                  aria-label={`${d.toDateString()}, ${list.length} events`}
                  className={`relative flex flex-col items-start justify-start min-h-[64px] md:min-h-[112px] border-b border-r border-white/5 p-1.5 text-left transition-colors ${
                    isPicked ? "bg-gold/15" : "hover:bg-white/[0.04]"
                  } ${past || ahead ? "opacity-30" : ""}`}
                >
                  <span
                    className={`inline-grid h-6 w-6 place-items-center rounded-full text-xs font-semibold ${
                      isToday ? "bg-pop text-white" : isPicked ? "text-gold" : ""
                    }`}
                  >
                    {d.getDate()}
                  </span>
                  {firstOfMonth && (
                    <span className="absolute right-1.5 top-2 text-[10px] font-bold uppercase tracking-wider text-gold">
                      {d.toLocaleDateString("en-US", { month: "short" })}
                    </span>
                  )}
                  {/* Computers: event names */}
                  <ul className="hidden md:block mt-1 w-full space-y-0.5">
                    {list.slice(0, 3).map((e) => (
                      <li key={e.id} className="truncate text-[11px] leading-tight text-[#F3EBDD]/85">
                        <span className="mr-1 inline-block h-1.5 w-1.5 rounded-full align-middle" style={{ background: CATEGORY_COLOR[e.category] === "#3A3328" ? "#C9A45C" : CATEGORY_COLOR[e.category] }} />
                        {e.name}
                      </li>
                    ))}
                    {list.length > 3 && <li className="text-[10px] font-semibold text-gold">+{list.length - 3} more</li>}
                  </ul>
                  {/* Phones: dots */}
                  {list.length > 0 && (
                    <span className="md:hidden absolute bottom-1.5 left-1.5 flex items-center gap-0.5">
                      {list.slice(0, 3).map((e) => (
                        <span key={e.id} className="h-1.5 w-1.5 rounded-full bg-gold" />
                      ))}
                      {list.length > 3 && <span className="text-[9px] font-bold text-gold">+</span>}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          {loading && <p className="px-4 py-2 text-xs text-gold animate-pulse">Finding what&apos;s on…</p>}
        </section>

        {/* The picked day */}
        <section className="mt-6 lg:mt-0" data-testid="day-list">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-gold">{picked === todayKey ? "Today" : "On the day"}</p>
          <h2 className="font-serif text-2xl font-bold mt-1">{pickedLabel}</h2>
          {!loading && !pickedEvents.length && <p className="mt-3 text-sm text-[#F3EBDD]/60">Nothing listed for this day yet.</p>}
          <ul className="mt-3 space-y-2">
            {pickedEvents.map((e) => (
              <DayItem key={e.id} event={e} label={timeLabel(e)} going={going[e.id]} />
            ))}
          </ul>

          {undated.length > 0 && (
            <>
              <h3 className="mt-8 text-xs font-semibold uppercase tracking-[0.25em] text-gold">Date to be announced</h3>
              <ul className="mt-2 space-y-2">
                {undated.slice(0, 8).map((e) => (
                  <DayItem key={e.id} event={e} label="TBA" going={going[e.id]} />
                ))}
              </ul>
            </>
          )}
        </section>
      </div>
      </div>
    </div>
  );
}

function DayItem({ event, label, going }: { event: Event; label: string; going?: number }) {
  return (
    <li className="flex gap-3 rounded-2xl border border-white/10 bg-night-2/80 backdrop-blur-md p-2.5">
      <EventVisual event={event} className="h-16 w-16 shrink-0 rounded-xl" emojiSize="text-2xl" />
      <div className="min-w-0 flex-1">
        <div className="flex items-start gap-2">
          <p className="flex-1 font-display font-semibold leading-tight line-clamp-2">{event.name}</p>
          <SaveButton event={event} />
        </div>
        <p className="text-xs font-semibold text-gold mt-0.5">{label}</p>
        <p className="text-xs text-[#F3EBDD]/60 line-clamp-1">{event.venue}</p>
        <div className="mt-1.5 flex items-center gap-2">
          <GoingButton event={event} count={going} />
          {event.url && (
            <a href={event.url} target="_blank" rel="noreferrer" className="text-[11px] font-semibold text-gold underline-offset-2 hover:underline">
              Tickets / info
            </a>
          )}
        </div>
      </div>
    </li>
  );
}
