// ─── COMPONENT: Home ────────────────────────────────────────────────────────
//
// The first screen. In one glance:
//   - "Perfect for you": a swipeable row of top picks (from their profile)
//   - This week: a mini calendar on their chosen calendar background
//   - Categories: picture tiles that open the map on that category
//   - Happening today: a short list
//   - Your level: how many events they've gone to (signed in)
// Tapping any event opens its details card.
// ────────────────────────────────────────────────────────────────────────────

"use client";

import { useEffect, useMemo, useState } from "react";
import { usePlace } from "@/lib/usePlace";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/useAuth";
import { useSaved } from "@/lib/useSaved";
import { useBackdrop } from "@/lib/useBackdrop";
import { HEADLINE, useTimeOfDay } from "@/lib/timeOfDay";
import { recommend } from "@/lib/recommend";
import { useToday } from "@/lib/useToday";
import { ALL_INTEREST_IDS } from "@/lib/interests";
import { FAITH_EVENT } from "@/lib/profileOptions";
import { CATEGORY_GRADIENT } from "@/lib/look";
import { eventTime, eventWhen, type Event } from "@/lib/types";
import Backdrop, { sceneForPlace } from "./Backdrops";
import EventVisual from "./EventVisual";
import EventList from "./EventList";
import EventSheet from "./EventSheet";
import SaveButton from "./SaveButton";
import { ArrowIcon, SearchIcon, UserIcon } from "./Icons";
import PlacePicker from "./PlacePicker";

const REFRESH_MS = 5 * 60 * 1000;

// What people can filter Home by. Church & faith matches on the words in the
// listing (worship, gospel, church…), since sources don't tag it.
const FILTERS = [
  { id: "dining", label: "Dining", emoji: "🍷", gradient: CATEGORY_GRADIENT.dining },
  { id: "underground", label: "Nightlife", emoji: "🕶️", gradient: CATEGORY_GRADIENT.underground },
  { id: "networking", label: "Networking", emoji: "💼", gradient: CATEGORY_GRADIENT.networking },
  { id: "faith", label: "Church & faith", emoji: "⛪", gradient: "from-[#8A6A3B] to-[#3A2A14]" },
  { id: "music", label: "Music", emoji: "🎶", gradient: CATEGORY_GRADIENT.music },
  { id: "free", label: "Free", emoji: "🎟️", gradient: CATEGORY_GRADIENT.free },
  { id: "sports", label: "Sports", emoji: "🏟️", gradient: CATEGORY_GRADIENT.sports },
  { id: "arts", label: "Arts", emoji: "🎭", gradient: CATEGORY_GRADIENT.arts },
] as const;
type FilterId = (typeof FILTERS)[number]["id"];

function matches(e: Event, f: FilterId) {
  if (f === "faith") return FAITH_EVENT.test(`${e.name} ${e.description ?? ""} ${e.venue}`);
  if (f === "free") return e.category === "free" || !!e.isFree;
  return e.category === f;
}
const LEVELS = ["Newcomer", "Explorer", "Regular", "Local", "Scene maker", "Legend"];
const PER_LEVEL = 3;

function dayKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function eventDay(e: Event) {
  if (!e.date) return null;
  return e.date.includes("T") ? dayKey(new Date(e.date)) : e.date.slice(0, 10);
}

export default function Home() {
  const router = useRouter();
  const { user, profile, loading: authLoading } = useAuth();
  const { saved } = useSaved(user?.id, authLoading);
  const backdrop = useBackdrop();
  const greeting = HEADLINE[useTimeOfDay()].greeting;

  const { place, placeOrDefault: location } = usePlace();
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Event | null>(null);
  const [filters, setFilters] = useState<FilterId[]>([]); // none = everything
  const today = useToday();
  const [picked, setPicked] = useState<string | null>(null);
  const pickedDay = picked ?? (today ? dayKey(today) : "");
  const setPickedDay = setPicked;

  // Signed-in users who skipped the quiz go back to it
  useEffect(() => {
    if (!authLoading && user && !profile?.interests?.length) router.replace("/onboarding");
  }, [authLoading, user, profile, router]);

  useEffect(() => {
    if (!place) return;
    setLoading(true);
    const params = new URLSearchParams({
      lat: String(location.lat),
      lng: String(location.lng),
      days: "21",
      interests: ALL_INTEREST_IDS.join(","),
    });
    let cancelled = false;
    const load = (quiet: boolean) =>
      fetch(`/api/events?${params}`, { cache: "no-store" })
        .then((r) => r.json())
        .then((d) => !cancelled && setEvents((d.events ?? []).filter((e: Event) => e.source !== "osm")))
        .catch(() => !cancelled && !quiet && setEvents([]))
        .finally(() => !cancelled && setLoading(false));
    load(false);
    const timer = setInterval(() => document.visibilityState === "visible" && load(true), REFRESH_MS);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [location, place]);

  const shown = useMemo(() => (filters.length ? events.filter((e) => filters.some((f) => matches(e, f))) : events), [events, filters]);
  const picks = useMemo(() => recommend(shown.filter((e) => e.date), profile).slice(0, 6), [shown, profile]);
  const toggleFilter = (f: FilterId) => setFilters((prev) => (prev.includes(f) ? prev.filter((x) => x !== f) : [...prev, f]));

  const byDay = useMemo(() => {
    const map: Record<string, Event[]> = {};
    for (const e of shown) {
      const k = eventDay(e);
      if (k) (map[k] ??= []).push(e);
    }
    for (const list of Object.values(map)) list.sort((a, b) => eventTime(a) - eventTime(b));
    return map;
  }, [shown]);

  const week = useMemo(
    () => (today ? Array.from({ length: 7 }, (_, i) => new Date(today.getFullYear(), today.getMonth(), today.getDate() + i)) : []),
    [today]
  );
  const todayEvents = (today ? byDay[dayKey(today)] ?? [] : []).filter((e) => !e.date?.includes("T") || Date.parse(e.date) > Date.now() - 3600e3);
  const counts = useMemo(() => Object.fromEntries(FILTERS.map((f) => [f.id, events.filter((e) => matches(e, f.id)).length])), [events]);

  // Level: every 3 events they said they're going to
  const wentTo = saved.filter((s) => s.status === "going").length;
  const level = Math.min(LEVELS.length, Math.floor(wentTo / PER_LEVEL) + 1);
  const intoLevel = wentTo % PER_LEVEL;

  const scene = backdrop.kind === "scene" ? backdrop.scene : sceneForPlace(location);

  return (
    <div className="pt-20 pb-28 md:pb-12 px-4 max-w-6xl mx-auto">
      {/* ── Greeting ── */}
      <header className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">{greeting}</p>
          <h1 className="font-display text-4xl md:text-5xl font-extrabold uppercase leading-[0.95] tracking-tight text-ink mt-1">
            Find your
            <br className="md:hidden" /> next moment
          </h1>
        </div>
        <div className="flex shrink-0 gap-2 pt-1">
          <Link href="/map" aria-label="Search the map" className="grid h-11 w-11 place-items-center rounded-full border border-line bg-surface text-ink hover:bg-sand">
            <SearchIcon />
          </Link>
          <Link
            href={user ? "/profile" : "/login"}
            aria-label={user ? "Your profile" : "Sign in"}
            className="grid h-11 w-11 place-items-center rounded-full bg-brand text-white font-display font-bold"
          >
            {user?.email ? user.email[0].toUpperCase() : <UserIcon className="h-5 w-5" />}
          </Link>
        </div>
      </header>

      <div className="mt-4">
        <PlacePicker place={location} />
      </div>

      {/* ── Filters: tap one or more; none means everything ── */}
      <section aria-label="Filter by category" className="mt-5">
        <ul className="flex gap-3 overflow-x-auto no-scrollbar -mx-4 px-4 pb-1">
          <li className="shrink-0">
            <button onClick={() => setFilters([])} aria-pressed={!filters.length} className="group flex w-[72px] flex-col items-center gap-1.5">
              <span
                className={`grid h-16 w-16 place-items-center rounded-[22px] font-display text-sm font-bold transition ${
                  !filters.length ? "bg-ink text-white ring-2 ring-ink ring-offset-2 ring-offset-cream" : "bg-surface border border-line text-ink"
                }`}
              >
                All
              </span>
              <span className="text-xs font-semibold text-ink">{events.length || ""} things</span>
            </button>
          </li>
          {FILTERS.map((f) => {
            const on = filters.includes(f.id);
            const photo = events.find((e) => matches(e, f.id) && e.imageUrl)?.imageUrl;
            return (
              <li key={f.id} className="shrink-0">
                <button onClick={() => toggleFilter(f.id)} aria-pressed={on} className="group flex w-[72px] flex-col items-center gap-1.5">
                  <span
                    className={`relative grid h-16 w-16 place-items-center overflow-hidden rounded-[22px] bg-gradient-to-br ${f.gradient} transition ${
                      on ? "ring-2 ring-brand ring-offset-2 ring-offset-cream" : "opacity-95 group-hover:opacity-100"
                    }`}
                  >
                    {photo ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={photo} alt="" className="absolute inset-0 h-full w-full object-cover" />
                    ) : (
                      <span className="text-3xl transition-transform group-hover:scale-110">{f.emoji}</span>
                    )}
                    {on && <span className="absolute inset-0 grid place-items-center bg-brand/55 text-xl font-bold text-white">✓</span>}
                  </span>
                  <span className={`text-center text-xs leading-tight ${on ? "font-bold text-brand" : "font-semibold text-ink"}`}>
                    {f.label}
                    {!!counts[f.id] && <span className="ml-1 font-normal text-muted">{counts[f.id]}</span>}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      <div className="mt-5 grid gap-6 lg:grid-cols-[1.35fr_1fr]">
        {/* ── Perfect for you ── */}
        <section aria-label="Perfect for you">
          {loading ? (
            <div className="h-[420px] rounded-[32px] bg-sand animate-pulse" />
          ) : !picks.length ? (
            <div className="h-[260px] rounded-[32px] border border-line bg-surface grid place-items-center text-sm text-muted p-6 text-center">
              {filters.length ? "Nothing matches those filters here yet — try another one." : "Nothing coming up here yet — try another place."}
            </div>
          ) : (
            <ul className="flex gap-3 overflow-x-auto snap-x snap-mandatory no-scrollbar -mx-4 px-4 lg:mx-0 lg:px-0" data-testid="picks">
              {picks.map(({ event, reasons }, i) => (
                <li key={event.id} className="snap-center shrink-0 w-[86%] sm:w-[70%] lg:w-full">
                  <article
                    onClick={() => setSelected(event)}
                    className="relative h-[420px] cursor-pointer overflow-hidden rounded-[32px] shadow-xl shadow-ink/10"
                  >
                    <EventVisual event={event} className="absolute inset-0 h-full w-full" emojiSize="text-8xl" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-black/10" />
                    <div className="absolute left-4 right-4 top-4 flex items-center justify-between">
                      <span className="rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-brand">
                        {i === 0 && user ? "✦ Perfect for you" : reasons[0] ?? "✦ Worth a look"}
                      </span>
                      <span className="flex items-center gap-1 rounded-full glass-dark px-3 py-1 text-xs font-semibold">
                        What to do <ArrowIcon className="h-3 w-3" />
                      </span>
                    </div>
                    <div className="absolute inset-x-0 bottom-0 p-5 text-white">
                      <h2 className="font-display text-3xl font-extrabold uppercase leading-[0.95] tracking-tight line-clamp-3">{event.name}</h2>
                      <p className="mt-2 text-sm font-semibold text-[#F3E3C3]">{eventWhen(event)}</p>
                      <p className="text-sm text-white/85 line-clamp-1">{event.venue}</p>
                      {event.description && <p className="mt-1 text-sm text-white/70 line-clamp-2">{event.description}</p>}
                    </div>
                    <div className="absolute right-4 bottom-5" onClick={(e) => e.stopPropagation()}>
                      <span className="grid h-10 w-10 place-items-center rounded-full bg-white/90">
                        <SaveButton event={event} />
                      </span>
                    </div>
                  </article>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* ── This week: mini calendar on their background ── */}
        <section className="relative overflow-hidden rounded-[32px] bg-night text-[#F3EBDD] min-h-[420px]" data-testid="home-week">
          {backdrop.kind === "photo" ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={backdrop.dataUrl} alt="" className="absolute inset-0 h-full w-full object-cover" />
          ) : backdrop.kind !== "none" ? (
            <Backdrop scene={scene} className="absolute inset-0 h-full w-full" />
          ) : null}
          <div className="absolute inset-0 bg-gradient-to-b from-night/50 via-night/60 to-night/90" />
          <div className="relative p-5">
            <div className="flex items-baseline justify-between">
              <h2 className="font-serif text-2xl font-bold">This week</h2>
              <Link href="/calendar" className="flex items-center gap-1 text-xs font-semibold text-gold hover:underline">
                Open calendar <ArrowIcon className="h-3 w-3" />
              </Link>
            </div>
            <div className="mt-4 grid grid-cols-7 gap-1.5">
              {week.map((d) => {
                const k = dayKey(d);
                const n = byDay[k]?.length ?? 0;
                const on = k === pickedDay;
                return (
                  <button
                    key={k}
                    onClick={() => setPickedDay(k)}
                    aria-label={`${d.toDateString()}, ${n} events`}
                    aria-pressed={on}
                    className={`flex flex-col items-center rounded-2xl py-2 transition-colors ${
                      on ? "bg-gold text-night" : "bg-white/5 hover:bg-white/10 backdrop-blur-sm"
                    }`}
                  >
                    <span className="text-[10px] font-semibold uppercase">{d.toLocaleDateString("en-US", { weekday: "short" }).slice(0, 2)}</span>
                    <span className="font-display text-lg font-bold leading-tight">{d.getDate()}</span>
                    <span className={`mt-0.5 h-1.5 w-1.5 rounded-full ${n ? (on ? "bg-night" : "bg-gold") : "bg-transparent"}`} />
                  </button>
                );
              })}
            </div>
            <ul className="mt-4 space-y-2">
              {(byDay[pickedDay] ?? []).slice(0, 4).map((e) => (
                <li key={e.id}>
                  <button onClick={() => setSelected(e)} className="flex w-full items-center gap-3 rounded-2xl bg-night/60 p-2 text-left backdrop-blur-md hover:bg-night/80">
                    <EventVisual event={e} className="h-12 w-12 shrink-0 rounded-xl" emojiSize="text-xl" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-display font-semibold">{e.name}</span>
                      <span className="block text-xs text-gold">
                        {e.date?.includes("T") ? new Date(e.date).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }) : "All day"} ·{" "}
                        <span className="text-[#F3EBDD]/70">{e.venue}</span>
                      </span>
                    </span>
                  </button>
                </li>
              ))}
              {!loading && !(byDay[pickedDay] ?? []).length && <li className="text-sm text-[#F3EBDD]/60">Nothing listed yet — try another day.</li>}
              {(byDay[pickedDay]?.length ?? 0) > 4 && (
                <li>
                  <Link href="/calendar" className="text-xs font-semibold text-gold">
                    +{(byDay[pickedDay]?.length ?? 0) - 4} more on the calendar
                  </Link>
                </li>
              )}
            </ul>
          </div>
        </section>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1.35fr_1fr]">
        {/* ── Happening today ── */}
        <section>
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-pop animate-pulse" />
            <h2 className="font-display text-2xl font-bold text-ink">Happening today</h2>
          </div>
          <div className="mt-3 rounded-[28px] border border-line bg-surface">
            {!loading && !todayEvents.length ? (
              <p className="p-6 text-sm text-muted">
                Nothing else today here.{" "}
                <Link href="/calendar" className="font-semibold text-brand">
                  See this week →
                </Link>
              </p>
            ) : (
              <EventList events={todayEvents.slice(0, 5)} loading={loading} selected={selected} onSelect={setSelected} />
            )}
          </div>
        </section>

        {/* ── Your level ── */}
        <section className="rounded-[28px] border border-line bg-surface p-6 text-center" data-testid="level-card">
          <div className="mx-auto grid h-28 w-28 place-items-center rounded-full bg-gradient-to-br from-[#5E7D4A] to-[#2F4426] shadow-lg">
            <span className="text-5xl">{["🌱", "🧭", "⭐", "🏙️", "🔥", "👑"][level - 1]}</span>
          </div>
          {user ? (
            <>
              <p className="mt-4 text-sm font-semibold text-muted">Level {level}</p>
              <p className="font-display text-3xl font-bold text-ink">{LEVELS[level - 1]}</p>
              <div className="mt-4 flex items-center justify-center gap-2">
                {Array.from({ length: PER_LEVEL }, (_, i) => (
                  <span key={i} className={`h-2.5 w-10 rounded-full ${i < intoLevel ? "bg-brand" : "bg-sand"}`} />
                ))}
              </div>
              <div className="mt-5 grid grid-cols-2 divide-x divide-line text-sm">
                <p className="text-muted">
                  Events you&apos;re going to
                  <br />
                  <span className="font-display text-2xl font-bold text-ink">{wentTo}</span>
                </p>
                <p className="text-muted">
                  To the next level
                  <br />
                  <span className="font-display text-2xl font-bold text-ink">{level >= LEVELS.length ? "—" : PER_LEVEL - intoLevel}</span>
                </p>
              </div>
            </>
          ) : (
            <>
              <p className="mt-4 font-display text-2xl font-bold text-ink">Level up as you go out</p>
              <p className="mt-1 text-sm text-muted">Tap &ldquo;I&apos;m going&rdquo; on events and climb from Newcomer to Legend.</p>
              <Link href="/login" className="mt-4 inline-flex items-center gap-2 rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-white">
                Create account <ArrowIcon className="h-4 w-4" />
              </Link>
            </>
          )}
        </section>
      </div>

      {/* ── Details for a tapped event ── */}
      {selected && (
        <div className="fixed inset-0 z-[60] flex items-end md:items-center justify-center bg-black/50 p-3 backdrop-blur-sm" onClick={() => setSelected(null)}>
          <div className="w-full max-w-md" onClick={(e) => e.stopPropagation()}>
            <EventSheet event={selected} onClose={() => setSelected(null)} />
          </div>
        </div>
      )}
    </div>
  );
}
