// ─── COMPONENT: Discover ────────────────────────────────────────────────────
//
// The whole home screen: a full-screen 3D map with frosted controls floating
// on top. It owns all the state, then hands events down to EventMap,
// EventList and EventSheet as props — so the API is called once, and tapping
// a card highlights the same pin on the map.
//
// What the user controls:
//   - interest chips  (starts from their saved quiz answers)
//   - time window     (today / this week / next 3 weeks)
//   - location        (their GPS, or any city they search for)
// ────────────────────────────────────────────────────────────────────────────

"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import EventList from "./EventList";
import EventSheet from "./EventSheet";
import { SearchIcon } from "./Icons";
import { PILL_LABEL } from "@/lib/look";
import { useIsPhone } from "@/lib/useIsPhone";
import { choosePlace, chooseMyLocation, usePlace } from "@/lib/usePlace";

import { HEADLINE, useTimeOfDay } from "@/lib/timeOfDay";
import { useAuth } from "@/lib/useAuth";
import {
  ALL_INTEREST_IDS,
  CITIES,
  INTERESTS,
  type InterestId,
} from "@/lib/interests";
import type { Event } from "@/lib/types";

// How often the event list refreshes itself while the page is open
const REFRESH_MS = 5 * 60 * 1000;

// The map library needs the browser, so skip it during server rendering
const EventMap = dynamic(() => import("./EventMap"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex items-center justify-center bg-sand">
      <span className="text-brand text-sm animate-pulse">Loading map…</span>
    </div>
  ),
});

const WINDOWS = [
  { days: 1, label: "Today" },
  { days: 7, label: "This week" },
  { days: 21, label: "3 weeks" },
];

export default function Discover() {
  const router = useRouter();
  const { user, profile, loading: authLoading } = useAuth();

  const { place, placeOrDefault: location } = usePlace();
  const setLocation = choosePlace;
  const [interests, setInterests] = useState<InterestId[]>(ALL_INTEREST_IDS);
  const [days, setDays] = useState(7);
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Event | null>(null);
  const [cityQuery, setCityQuery] = useState("");
  const [cityError, setCityError] = useState<string | null>(null);

  // Signed-in users who skipped the quiz go back to it. /map?c=music opens on
  // one category (from the Home tiles); otherwise start from their interests.
  useEffect(() => {
    if (authLoading) return;
    const wanted = new URLSearchParams(window.location.search).get("c");
    if (user && !profile?.interests?.length) router.replace("/onboarding");
    else if (wanted && (ALL_INTEREST_IDS as string[]).includes(wanted)) setInterests([wanted as InterestId]);
    else if (profile?.interests?.length) setInterests(profile.interests);
  }, [authLoading, user, profile, router]);

  // The locate button: jump to where they are now
  async function locate() {
    setSelected(null);
    if (!(await chooseMyLocation())) alert("Location is off for this site. Turn it on in your browser settings, or pick a city.");
  }

  useEffect(() => {
    // Wait until we know their interests and where they are, to avoid fetching twice
    if (authLoading || !place) return;
    if (!interests.length) {
      setEvents([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    const params = new URLSearchParams({
      lat: String(location.lat),
      lng: String(location.lng),
      days: String(days),
      interests: interests.join(","),
    });
    let cancelled = false;
    // quiet = a background refresh: keep showing the current list while it loads
    const load = (quiet: boolean) =>
      fetch(`/api/events?${params}`, { cache: "no-store" })
        .then((r) => r.json())
        .then((data) => !cancelled && setEvents(data.events ?? []))
        .catch(() => !cancelled && !quiet && setEvents([]))
        .finally(() => !cancelled && setLoading(false));
    load(false);

    // Keep collecting while the page is open: every 5 minutes, and whenever
    // the person comes back to the tab. Paused while the tab is hidden.
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") load(true);
    }, REFRESH_MS);
    const onVisible = () =>
      document.visibilityState === "visible" && load(true);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelled = true;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [authLoading, place, location, interests, days]);

  const allOn = interests.length === ALL_INTEREST_IDS.length;
  const isPhone = useIsPhone();
  const greeting = HEADLINE[useTimeOfDay()].greeting;

  // "All" shows everything; tapping a category picks just that one, and
  // tapping more adds them. Turning the last one off goes back to All.
  function toggleInterest(id: InterestId) {
    setInterests((prev) => {
      if (prev.length === ALL_INTEREST_IDS.length) return [id];
      const next = prev.includes(id)
        ? prev.filter((i) => i !== id)
        : [...prev, id];
      return next.length ? next : ALL_INTEREST_IDS;
    });
  }

  async function searchCity(e: React.FormEvent) {
    e.preventDefault();
    if (!cityQuery.trim()) return;
    setCityError(null);
    const res = await fetch(`/api/geocode?q=${encodeURIComponent(cityQuery)}`);
    if (!res.ok) {
      setCityError("Couldn't find that place");
      return;
    }
    setLocation(await res.json());
    setSelected(null);
  }

  const pill = (on: boolean) =>
    `shrink-0 rounded-full px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
      on ? "bg-ink text-white shadow-lg" : "glass text-ink hover:bg-white"
    }`;
  const liveCount = events.filter((e) => e.source !== "osm").length;

  return (
    <div className="fixed inset-x-0 top-16 bottom-0 overflow-hidden">
      {/* ── The map, full screen ── */}
      <div className="absolute inset-0 isolate z-0">
        <EventMap
          center={location}
          events={events}
          selected={selected}
          onSelect={setSelected}
          onLocate={locate}
          padding={isPhone ? { top: 120, bottom: 170, left: 0, right: 0 } : { top: 110, bottom: 40, left: 420, right: 0 }}
        />
      </div>

      {/* ── Floating search and filters ── */}
      <div className="absolute inset-x-0 top-0 z-20 space-y-2 pt-3 pointer-events-none md:left-[26rem]">
        <div className="flex gap-2 overflow-x-auto px-3 no-scrollbar pointer-events-auto">
          <form
            onSubmit={searchCity}
            className="glass flex shrink-0 items-center gap-2 rounded-full pl-3.5 pr-2 py-1.5"
          >
            <SearchIcon className="h-4 w-4 text-muted" />
            <input
              value={cityQuery}
              onChange={(e) => setCityQuery(e.target.value)}
              placeholder="Search a city…"
              aria-label="Search a city"
              className="w-32 bg-transparent text-sm outline-none placeholder:text-muted"
            />
          </form>
          {CITIES.map((city) => (
            <button
              key={city.label}
              onClick={() => {
                setLocation(city);
                setSelected(null);
              }}
              className={pill(location.label === city.label)}
            >
              {city.label.split(",")[0]}
            </button>
          ))}
          {!CITIES.some((c) => c.label === location.label) && (
            <span className={pill(true)}>📍 {location.label}</span>
          )}
          {cityError && (
            <span className="glass shrink-0 rounded-full px-3 py-2 text-xs text-alert">
              {cityError}
            </span>
          )}
        </div>

        <div
          className="flex gap-2 overflow-x-auto px-3 no-scrollbar pointer-events-auto"
          data-testid="map-filters"
        >
          <div className="glass flex shrink-0 rounded-full p-1">
            {WINDOWS.map((w) => (
              <button
                key={w.days}
                onClick={() => setDays(w.days)}
                aria-pressed={days === w.days}
                className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                  days === w.days
                    ? "bg-brand text-white"
                    : "text-muted hover:text-ink"
                }`}
              >
                {w.days === 1 && (
                  <span className="h-1.5 w-1.5 rounded-full bg-pop" />
                )}
                {w.label}
              </button>
            ))}
          </div>
          <button
            onClick={() => setInterests(ALL_INTEREST_IDS)}
            aria-pressed={allOn}
            className={pill(allOn)}
          >
            All
            {!loading && (
              <span
                className={`ml-1.5 rounded-full px-1.5 ${allOn ? "bg-white/20" : "bg-sand"}`}
              >
                {liveCount}
              </span>
            )}
          </button>
          {INTERESTS.map((i) => {
            const on = !allOn && interests.includes(i.id);
            return (
              <button
                key={i.id}
                onClick={() => toggleInterest(i.id)}
                aria-pressed={on}
                title={i.label}
                className={pill(on)}
              >
                {i.emoji} {PILL_LABEL[i.id]}
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Computers: frosted list panel on the left ── */}
      {!isPhone && (
        <aside className="flex absolute left-3 top-3 bottom-3 z-20 w-[25rem] flex-col glass rounded-[28px] overflow-hidden">
          <div className="px-5 pt-5 pb-3">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">
              {greeting} · {location.label}
            </p>
            <h2 className="font-display text-3xl font-extrabold uppercase leading-none text-ink mt-1">
              {loading ? "Looking…" : `${liveCount} things to do`}
            </h2>
            {!authLoading && !user && (
              <p className="text-xs text-muted mt-2">
                <Link
                  href="/login"
                  className="font-semibold text-brand hover:underline"
                >
                  Create an account
                </Link>{" "}
                to save what you&apos;re into.
              </p>
            )}
          </div>
          <div className="flex-1 overflow-y-auto">
            <EventList
              events={events}
              loading={loading}
              selected={selected}
              onSelect={setSelected}
            />
          </div>
        </aside>
      )}

      {/* ── The picked event ── */}
      {selected && (
        <div className="absolute z-30 inset-x-3 bottom-24 md:inset-x-auto md:right-20 md:bottom-6 md:w-96">
          <EventSheet event={selected} onClose={() => setSelected(null)} />
        </div>
      )}

      {/* ── Phones: swipeable cards along the bottom ── */}
      {isPhone && !selected && (
        <div className="absolute inset-x-0 bottom-24 z-20">
          <EventList
            events={events}
            loading={loading}
            selected={selected}
            onSelect={setSelected}
            layout="tiles"
          />
        </div>
      )}
    </div>
  );
}
