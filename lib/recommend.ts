// ─── RECOMMENDATIONS ────────────────────────────────────────────────────────
//
// Scores each event against the person's profile — interests, goals,
// relationship, faith and 5-year vision — and says why it was picked.
// Simple rules, no AI service: fast, free and easy to adjust.
//
// Nesci is for spontaneous people, so events happening soon get a boost.
//
// It also learns from what they've saved: events similar to ones they're
// going to rank higher, similar to ones they saved a bit higher, and similar
// to ones they said they're not going to, lower. ("Because you saved …")
// Finally the list is mixed so one type of event can't take over the feed.
// ────────────────────────────────────────────────────────────────────────────

import { eventTime, type Event, type Profile, type SavedEvent } from "./types";
import { INTERESTS } from "./interests";
import { FAITH_EVENT, GOALS, VISION_THEMES } from "./profileOptions";

export interface Recommendation {
  event: Event;
  score: number;
  reasons: string[]; // shown on the card, best first
}

const HOUR = 60 * 60 * 1000;

// ── Learning from saved events ──────────────────────────────────────────────

// How much each kind of save counts
const WEIGHT: Record<SavedEvent["status"], number> = { going: 2, saved: 1, not_going: -1.5 };
const MAX_BOOST = 6; // so saves add to the profile, not drown it out
const MAX_PENALTY = -4;

// Small words that say nothing about what an event is
const STOP = new Set(
  "the and for with from your our this that into at in on of to a an by is are be live night day free event events show tickets presents featuring feat special annual edition worcester boston york new city center hall park street"
    .split(" ")
);

function keywords(e: Event) {
  return new Set(
    e.name
      .toLowerCase()
      .replace(/[^a-z0-9 ]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length >= 4 && !STOP.has(w))
  );
}

/** How alike two events are: 0 (nothing in common) to about 5 */
export function similarity(a: Event, b: Event) {
  let sim = 0;
  if (a.category === b.category) sim += 1;
  if (a.host && b.host && a.host.slug === b.host.slug) sim += 1.5;
  else if (a.venue && a.venue === b.venue) sim += 1.5;
  const ka = keywords(a);
  let shared = 0;
  for (const w of Array.from(keywords(b))) if (ka.has(w)) shared++;
  sim += Math.min(2, shared * 0.75);
  const textA = `${a.name} ${a.description ?? ""}`;
  const textB = `${b.name} ${b.description ?? ""}`;
  if (FAITH_EVENT.test(textA) && FAITH_EVENT.test(textB)) sim += 1;
  return sim;
}

// Only count real likeness: same type alone isn't enough
const ALIKE = 1.5;

function shortTitle(name: string) {
  const clean = name.replace(/\s*[|(–—-].*$/, "").trim() || name;
  return clean.length > 28 ? `${clean.slice(0, 26).trimEnd()}…` : clean;
}

/** True for the "Because you saved …" / "Like …, which you're going to" reasons */
export const isFromSaves = (reason: string) => reason.startsWith("Because you saved") || reason.endsWith("which you're going to");

/** Points (and the best reason) from how alike this event is to their saves */
function fromHistory(event: Event, history: SavedEvent[]) {
  let up = 0;
  let down = 0;
  let best: { points: number; reason: string } | null = null;
  for (const s of history) {
    if (s.event_id === event.id || !s.event) continue;
    const sim = similarity(event, s.event);
    if (sim < ALIKE) continue;
    const points = WEIGHT[s.status] * (sim / 2);
    if (points > 0) {
      up += points;
      if (!best || points > best.points) {
        const title = shortTitle(s.event.name);
        best = { points, reason: s.status === "going" ? `Like ${title}, which you're going to` : `Because you saved ${title}` };
      }
    } else down += points;
  }
  return { points: Math.min(MAX_BOOST, up) + Math.max(MAX_PENALTY, down), best };
}

export function scoreEvent(event: Event, profile: Partial<Profile> | null, now = Date.now(), history: SavedEvent[] = []): Recommendation {
  const text = [event.name, event.description, event.venue].filter(Boolean).join(" ");
  const reasons: [number, string][] = [];
  let score = 0;
  const bump = (points: number, reason?: string) => {
    score += points;
    if (reason) reasons.push([points, reason]);
  };

  if (profile?.interests?.includes(event.category)) {
    const interest = INTERESTS.find((i) => i.id === event.category);
    bump(3, interest && `You're into ${interest.label.toLowerCase()}`);
  }

  for (const goal of GOALS.filter((g) => profile?.goals?.includes(g.id))) {
    if (goal.match.test(text)) bump(3, `Fits your goal: ${goal.label.toLowerCase()}`);
    else if (goal.categories?.includes(event.category)) bump(1.5, `Fits your goal: ${goal.label.toLowerCase()}`);
  }

  if (FAITH_EVENT.test(text)) {
    const points = { central: 4, growing: 3, exploring: 1.5 }[profile?.faith as string] ?? 0;
    // Don't say it twice if "Grow in my faith" already matched
    if (points) bump(points, profile?.goals?.includes("faith") ? undefined : "Faith-centered");
  }

  if (profile?.relationship === "single" && /singles|speed dating|mixer|social/i.test(text)) {
    bump(2, "Good for meeting someone");
  }
  if (
    (profile?.relationship === "dating" || profile?.relationship === "married") &&
    (/date night|couples|wine|jazz|comedy|dinner|tasting/i.test(text) || event.category === "dining")
  ) {
    bump(1.5, "Great for a date");
  }
  if (profile?.relationship === "married" && /family|kids/i.test(text)) bump(1, "Family-friendly");

  const vision = profile?.five_year_vision ?? "";
  for (const theme of VISION_THEMES) {
    if (theme.said.test(vision) && theme.match.test(text)) {
      bump(3, `Toward your 5-year vision (${theme.label})`);
      break; // one vision match is enough; don't let one theme dominate
    }
  }

  if (history.length) {
    const h = fromHistory(event, history);
    score += h.points;
    // Always shown first when there is one: it's the most personal reason
    if (h.best) reasons.push([100 + h.best.points, h.best.reason]);
  }

  if (event.isFree) bump(0.5, "Free");

  // Spontaneous: sooner is better
  const t = eventTime(event);
  if (t === Infinity) score -= 0.5;
  else if (t - now < 48 * HOUR) bump(1.5, t - now < 24 * HOUR ? "Happening today" : "Happening soon");
  else if (t - now < 7 * 24 * HOUR) score += 0.75;

  return {
    event,
    score,
    reasons: reasons
      .sort((a, b) => b[0] - a[0])
      .map(([, r]) => r)
      .filter((r, i, all) => all.indexOf(r) === i)
      .slice(0, 3),
  };
}

// ── Variety ────────────────────────────────────────────────────────────────
// Pick the best event each time, but each earlier pick of the same type costs
// it a little, and the same type never shows up 3 times in a row if there's
// anything else left. The single best match still comes first.
const REPEAT_COST = 0.6;

export function mixUp(ranked: Recommendation[]) {
  const left = [...ranked];
  const out: Recommendation[] = [];
  const seen: Record<string, number> = {};
  while (left.length) {
    const [a, b] = [out[out.length - 1], out[out.length - 2]];
    const streak = a && b && a.event.category === b.event.category ? a.event.category : null;
    let pick = -1;
    let bestScore = -Infinity;
    for (let i = 0; i < left.length; i++) {
      const c = left[i].event.category;
      if (c === streak) continue;
      const s = left[i].score - REPEAT_COST * (seen[c] ?? 0);
      if (s > bestScore) [pick, bestScore] = [i, s];
    }
    if (pick < 0) pick = 0; // only that type is left
    const [next] = left.splice(pick, 1);
    seen[next.event.category] = (seen[next.event.category] ?? 0) + 1;
    out.push(next);
  }
  return out;
}

// Best matches first (mixed for variety); ties go to whichever happens sooner.
// history = their saved events; ones they said they're not going to are left out.
export function recommend(events: Event[], profile: Partial<Profile> | null, now = Date.now(), history: SavedEvent[] = []) {
  const notGoing = new Set(history.filter((s) => s.status === "not_going").map((s) => s.event_id));
  return mixUp(
    events
      .filter((e) => !notGoing.has(e.id))
      .map((e) => scoreEvent(e, profile, now, history))
      .sort((a, b) => b.score - a.score || eventTime(a.event) - eventTime(b.event))
  );
}
