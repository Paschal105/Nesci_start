// ─── RECOMMENDATIONS ────────────────────────────────────────────────────────
//
// Scores each event against the person's profile — interests, goals,
// relationship, faith and 5-year vision — and says why it was picked.
// Simple rules, no AI service: fast, free and easy to adjust.
//
// Nesci is for spontaneous people, so events happening soon get a boost.
// ────────────────────────────────────────────────────────────────────────────

import { eventTime, type Event, type Profile } from "./types";
import { INTERESTS } from "./interests";
import { FAITH_EVENT, GOALS, VISION_THEMES } from "./profileOptions";

export interface Recommendation {
  event: Event;
  score: number;
  reasons: string[]; // shown on the card, best first
}

const HOUR = 60 * 60 * 1000;

export function scoreEvent(event: Event, profile: Partial<Profile> | null, now = Date.now()): Recommendation {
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

// Best matches first; ties go to whichever happens sooner
export function recommend(events: Event[], profile: Partial<Profile> | null, now = Date.now()) {
  return events
    .map((e) => scoreEvent(e, profile, now))
    .sort((a, b) => b.score - a.score || eventTime(a.event) - eventTime(b.event));
}
