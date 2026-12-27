// ─── COMPONENT: Feed (For You) ──────────────────────────────────────────────
//
// Full-screen event cards you swipe through one at a time, ranked for the
// person by lib/recommend.ts. Each card says why it was picked.
// ────────────────────────────────────────────────────────────────────────────

"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import SaveButton from "./SaveButton";
import GoingButton from "./GoingButton";
import HostByline from "./HostByline";
import { useGoingCounts } from "@/lib/useGoingCounts";
import { useAuth } from "@/lib/useAuth";
import { recommend } from "@/lib/recommend";
import { ALL_INTEREST_IDS, CITIES, DEFAULT_LOCATION, INTERESTS } from "@/lib/interests";
import { eventTime, eventWhen, type Event } from "@/lib/types";

const REFRESH_MS = 5 * 60 * 1000;

// Each tab is its own swipe feed. Events are fetched once (3 weeks) and split here,
// so switching tabs is instant.
const TABS = [
  { id: "today", label: "Today" },
  { id: "week", label: "This week" },
  { id: "3weeks", label: "Next 3 weeks" },
] as const;
type TabId = (typeof TABS)[number]["id"];

function inTab(e: Event, tab: TabId, now: number) {
  if (e.source === "osm") return true; // restaurants are open any day
  if (tab === "3weeks") return true; // includes events whose date isn't announced yet
  const t = eventTime(e);
  if (t === Infinity) return false;
  if (tab === "week") return t <= now + 7 * 24 * 60 * 60 * 1000;
  const endOfToday = new Date(now);
  endOfToday.setHours(23, 59, 59, 999);
  return t <= endOfToday.getTime();
}

// Cards without a photo get a warm gradient by category
const GRADIENT: Record<string, string> = {
  // Earthy tones to match the app; red is kept for small touches only
  dining: "from-[#A0522D] to-[#3E2215]",
  networking: "from-[#4F6B3E] to-[#1F2B18]",
  underground: "from-[#3A3328] to-[#141110]",
  free: "from-[#6B8F4E] to-[#24331A]",
  music: "from-[#7A5232] to-[#2A1C12]",
  sports: "from-[#5C6B4A] to-[#1E2418]",
  arts: "from-[#B08A52] to-[#3D2E17]",
};

function directionsUrl(e: Event) {
  return `https://www.openstreetmap.org/?mlat=${e.lat}&mlon=${e.lng}#map=17/${e.lat}/${e.lng}`;
}

async function share(e: Event) {
  const text = `${e.name} — ${eventWhen(e)} at ${e.venue}`;
  try {
    if (navigator.share) await navigator.share({ title: e.name, text, url: e.url });
    else await navigator.clipboard.writeText(e.url ? `${text}\n${e.url}` : text);
  } catch {
    // person closed the share sheet
  }
}

export default function Feed() {
  const { user, profile, loading: authLoading } = useAuth();
  const [location, setLocation] = useState(DEFAULT_LOCATION);
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<TabId>("today");
  const [nudge, setNudge] = useState(false);

  useEffect(() => {
    navigator.geolocation?.getCurrentPosition((pos) =>
      setLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude, label: "Near you" })
    );
  }, []);

  // Ask for every kind of event; the ranking decides what comes first
  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams({
      lat: String(location.lat),
      lng: String(location.lng),
      days: "21",
      interests: ALL_INTEREST_IDS.join(","),
    });
    const load = (quiet: boolean) => {
      if (!quiet) setLoading(true);
      fetch(`/api/events?${params}`, { cache: "no-store" })
        .then((r) => r.json())
        .then((data) => !cancelled && setEvents(data.events ?? []))
        .catch(() => !cancelled && !quiet && setEvents([]))
        .finally(() => !cancelled && setLoading(false));
    };
    load(false);
    const timer = setInterval(() => document.visibilityState === "visible" && load(true), REFRESH_MS);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [location]);

  const ranked = useMemo(
    // Restaurants only show up for people who picked dining
    () =>
      recommend(
        events.filter(
          (e) => (e.source !== "osm" || profile?.interests?.includes("dining")) && inTab(e, tab, Date.now())
        ),
        profile
      ),
    [events, profile, tab]
  );

  // Guests get Today only; the longer views are for members
  const locked = !authLoading && !user;

  // "12 going" for the events in this tab (not restaurants)
  const going = useGoingCounts(useMemo(() => ranked.filter((r) => r.event.source !== "osm").map((r) => r.event.id), [ranked]));

  const noProfile = !authLoading && (!user || !profile?.goals?.length);

  return (
    <div className="fixed inset-x-0 top-16 bottom-0 bg-black">
      {/* Time tabs, floating over the cards */}
      <div className="absolute top-2 inset-x-0 z-20 flex justify-center gap-5 px-3 pointer-events-none" role="tablist">
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => (locked && t.id !== "today" ? setNudge(true) : setTab(t.id))}
            className={`pointer-events-auto pb-1 text-sm font-semibold drop-shadow transition-colors border-b-2 ${
              tab === t.id ? "text-white border-pop" : "text-white/60 border-transparent hover:text-white/90"
            }`}
          >
            {locked && t.id !== "today" ? "🔒 " : ""}
            {t.label}
          </button>
        ))}
      </div>

      {nudge && (
        <div
          data-testid="signup-nudge"
          className="absolute top-20 inset-x-4 z-30 rounded-xl bg-white p-4 text-sm text-ink shadow-2xl"
          role="status"
        >
          <p className="font-semibold">See more of what&apos;s out there</p>
          <p className="mt-1 text-muted">Sign up free to unlock This week, Next 3 weeks, other cities and picks made for you.</p>
          <div className="mt-3 flex gap-2">
            <Link href="/login" className="flex-1 rounded-lg bg-brand py-2 text-center font-semibold text-white">
              Sign up free
            </Link>
            <button onClick={() => setNudge(false)} className="flex-1 rounded-lg border border-line py-2 font-semibold">
              Not now
            </button>
          </div>
        </div>
      )}

      {/* City switcher */}
      <div className="absolute top-11 inset-x-0 z-20 flex justify-center gap-2 px-3 pointer-events-none">
        {CITIES.map((c) => (
          <button
            key={c.label}
            // Guests stay in one place: where they are (or Worcester)
            onClick={() => (locked && location.label !== c.label ? setNudge(true) : setLocation(c))}
            className={`pointer-events-auto rounded-full px-3 py-1 text-xs font-semibold backdrop-blur transition-colors ${
              location.label === c.label ? "bg-white text-ink" : "bg-black/40 text-white hover:bg-black/60"
            }`}
          >
            {locked && location.label !== c.label ? "🔒 " : ""}
            {c.label.split(",")[0]}
          </button>
        ))}
      </div>

      {/* key: start each tab / city back at the first card */}
      <div
        key={`${tab}-${location.label}`}
        className="h-full overflow-y-scroll snap-y snap-mandatory overscroll-contain [scrollbar-width:none]"
        data-testid="feed"
      >
        {loading && (
          <div className="h-full flex items-center justify-center text-white/70 text-sm animate-pulse">
            Finding things to do…
          </div>
        )}

        {!loading && !ranked.length && (
          <div className="h-full flex flex-col items-center justify-center text-white/80 text-sm px-8 text-center gap-3">
            <p>{tab === "today" ? "Nothing else on today here." : "Nothing coming up here right now."}</p>
            <p>{tab === "3weeks" ? "Try another city above." : "Try a longer time above, or another city."}</p>
          </div>
        )}

        {!loading &&
          ranked.map(({ event, reasons }, i) => {
            const interest = INTERESTS.find((x) => x.id === event.category);
            return (
              <article
                key={event.id}
                className="relative h-full w-full snap-start snap-always overflow-hidden"
                data-testid="feed-card"
              >
                {event.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={event.imageUrl} alt="" className="absolute inset-0 h-full w-full object-cover" loading={i < 2 ? "eager" : "lazy"} />
                ) : (
                  <div className={`absolute inset-0 bg-gradient-to-b ${GRADIENT[event.category] ?? GRADIENT.arts}`}>
                    <span className="absolute top-1/4 left-1/2 -translate-x-1/2 text-[120px] opacity-30 select-none">
                      {interest?.emoji}
                    </span>
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-black/10" />

                {/* Actions, right side */}
                <div className="absolute right-3 bottom-28 z-20 flex flex-col items-center gap-6 text-white">
                  <GoingButton event={event} count={going[event.id]} big />
                  <SaveButton event={event} big />
                  <a href={directionsUrl(event)} target="_blank" rel="noreferrer" className="flex flex-col items-center gap-1">
                    <span className="text-3xl drop-shadow">📍</span>
                    <span className="text-xs font-semibold drop-shadow">Map</span>
                  </a>
                  <button onClick={() => share(event)} className="flex flex-col items-center gap-1">
                    <span className="text-3xl drop-shadow">↗️</span>
                    <span className="text-xs font-semibold drop-shadow">Share</span>
                  </button>
                </div>

                {/* Details, bottom */}
                <div className="absolute inset-x-0 bottom-0 z-10 p-5 pr-20 text-white">
                  <div className="flex flex-wrap gap-2 mb-2">
                    <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-xs backdrop-blur">
                      {interest?.emoji} {interest?.label}
                    </span>
                    {event.isFree && <span className="rounded-full bg-accent px-2.5 py-0.5 text-xs font-semibold">FREE</span>}
                  </div>
                  <h2 className="text-2xl font-bold leading-tight drop-shadow">{event.name}</h2>
                  <p className={`mt-1 text-sm ${event.date ? "text-[#F3E3C3] font-semibold" : "text-white/70 italic"}`}>
                    {eventWhen(event)}
                  </p>
                  <p className="text-sm text-white/85">{event.venue}</p>
                  <HostByline event={event} light />
                  {event.description && event.source !== "osm" && (
                    <p className="mt-2 text-sm text-white/75 line-clamp-2">{event.description}</p>
                  )}
                  {reasons.length > 0 && (
                    <ul className="mt-3 flex flex-wrap gap-2">
                      {reasons.map((r) => (
                        <li key={r} className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${r.startsWith("Happening") ? "bg-pop/90" : "bg-brand/90"}`}>
                          ✨ {r}
                        </li>
                      ))}
                    </ul>
                  )}
                  <div className="mt-3 flex items-center gap-4 text-sm">
                    {event.url && (
                      <a href={event.url} target="_blank" rel="noreferrer" className="font-semibold underline underline-offset-2">
                        Details & tickets
                      </a>
                    )}
                    <span className="text-white/50 text-xs">{event.sourceName ?? ""}</span>
                  </div>
                  {i === 0 && <p className="mt-4 text-center text-xs text-white/60 animate-bounce">Swipe up for more ↑</p>}
                  {i === 0 && noProfile && (
                    <Link
                      href={user ? "/profile" : "/login"}
                      className="mt-2 block text-center text-xs text-white/80 underline underline-offset-2"
                    >
                      {user ? "Add your goals to get better picks" : "Sign in to get picks made for you"}
                    </Link>
                  )}
                </div>
              </article>
            );
          })}
      </div>
    </div>
  );
}
