// ─── What people can filter by ──────────────────────────────────────────────
//
// Two kinds:
//   CATEGORIES: the shops on the Home "street" (pick any number)
//   AUDIENCES:  who it's for — young adults, adults, older adults, families
// Most sources don't tag these, so beyond the basic categories we match on the
// words in the listing (name, description, venue).
// ────────────────────────────────────────────────────────────────────────────

import type { Event } from "./types";
import { FAITH_EVENT } from "./profileOptions";

const text = (e: Event) => `${e.name} ${e.description ?? ""} ${e.venue}`;

export interface Shop {
  id: string;
  label: string;
  emoji: string;
  match: (e: Event) => boolean;
  // How its storefront looks on the street
  look: {
    body: string; // wall color
    trim: string; // sign / roof color
    roof: "flat" | "gable" | "steeple" | "dome" | "tent" | "trees" | "arch" | "tower";
    awning?: [string, string];
    sign: "plain" | "neon" | "marquee";
    height: number; // px
  };
}

const words = (re: RegExp) => (e: Event) => re.test(text(e));
const cat = (c: string, re?: RegExp) => (e: Event) => e.category === c || (!!re && re.test(text(e)));

export const SHOPS: Shop[] = [
  { id: "dining", label: "Dining", emoji: "🍷", match: cat("dining", /dinner|brunch|supper|tasting menu|chef/i), look: { body: "#9A4B2E", trim: "#FAF5EA", roof: "flat", awning: ["#B83A2E", "#FAF5EA"], sign: "plain", height: 150 } },
  { id: "underground", label: "Nightlife", emoji: "🕶️", match: cat("underground", /\bdj\b|club night|after ?party|rave|late night|nightclub/i), look: { body: "#2A2520", trim: "#E4573F", roof: "flat", sign: "neon", height: 165 } },
  { id: "networking", label: "Networking", emoji: "💼", match: cat("networking"), look: { body: "#4F6B3E", trim: "#C9A45C", roof: "tower", sign: "plain", height: 205 } },
  { id: "faith", label: "Church & faith", emoji: "⛪", match: words(FAITH_EVENT), look: { body: "#E9DFC8", trim: "#85603A", roof: "steeple", sign: "plain", height: 150 } },
  { id: "music", label: "Live music", emoji: "🎶", match: cat("music"), look: { body: "#6E4A2E", trim: "#F6C66B", roof: "flat", sign: "marquee", height: 170 } },
  { id: "comedy", label: "Comedy", emoji: "🎤", match: words(/comedy|comedian|stand-?up|improv|open mic/i), look: { body: "#3E3328", trim: "#F6C66B", roof: "flat", sign: "marquee", height: 145 } },
  { id: "arts", label: "Arts & theatre", emoji: "🎭", match: cat("arts"), look: { body: "#D9CBAE", trim: "#6F6553", roof: "gable", sign: "plain", height: 165 } },
  { id: "sports", label: "Sports", emoji: "🏟️", match: cat("sports"), look: { body: "#5C6B4A", trim: "#FAF5EA", roof: "arch", sign: "plain", height: 160 } },
  { id: "outdoors", label: "Outdoors", emoji: "🌳", match: words(/hike|trail|park\b|garden|nature|outdoor|kayak|beach|orchard|farm\b|picnic|bird/i), look: { body: "#6B8F4E", trim: "#3E3326", roof: "trees", sign: "plain", height: 120 } },
  { id: "fitness", label: "Fitness & wellness", emoji: "🧘", match: words(/yoga|run club|\b5k\b|fitness|wellness|meditation|pilates|cycling|bike ride|workout|dance class|zumba/i), look: { body: "#C7D2C0", trim: "#4F6B3E", roof: "flat", awning: ["#4F6B3E", "#E9EFE4"], sign: "plain", height: 135 } },
  { id: "markets", label: "Markets & food", emoji: "🧺", match: words(/market|food truck|bazaar|flea|craft fair|makers|vendors|food fest|tasting/i), look: { body: "#B08A52", trim: "#FAF5EA", roof: "tent", awning: ["#B83A2E", "#FAF5EA"], sign: "plain", height: 115 } },
  { id: "learn", label: "Learn something", emoji: "📚", match: words(/workshop|class\b|lecture|talk\b|seminar|course|lesson|panel|book club|author/i), look: { body: "#8A6E4C", trim: "#FAF5EA", roof: "dome", sign: "plain", height: 160 } },
  { id: "giveback", label: "Give back", emoji: "🤝", match: words(/volunteer|charity|fundrais|donat|clean-?up|benefit|food drive|blood drive|nonprofit/i), look: { body: "#A3A27A", trim: "#2E2A22", roof: "gable", awning: ["#4F6B3E", "#FAF5EA"], sign: "plain", height: 140 } },
  { id: "date", label: "Date night", emoji: "🕯️", match: words(/date night|couples|romantic|candlelight|wine|cocktail|jazz|valentine|speakeasy/i), look: { body: "#5A2E26", trim: "#F3B27A", roof: "flat", awning: ["#2E2A22", "#B83A2E"], sign: "neon", height: 140 } },
  { id: "pets", label: "Pets", emoji: "🐶", match: words(/\bdogs?\b|\bpets?\b|\bcats?\b|puppy|puppies|adoption event|animal shelter|yappy/i), look: { body: "#E3C79A", trim: "#85603A", roof: "gable", awning: ["#85603A", "#FAF5EA"], sign: "plain", height: 125 } },
  { id: "free", label: "Free", emoji: "🎟️", match: (e) => e.category === "free" || !!e.isFree, look: { body: "#FAF5EA", trim: "#B83A2E", roof: "flat", awning: ["#B83A2E", "#FAF5EA"], sign: "plain", height: 110 } },
];

// ── Who it's for ──
const ADULT_ONLY = /21\+|18\+|adults? only|bar crawl|brewery|nightclub|burlesque|cocktail|wine tasting|beer/i;
const FAMILY = /family|families|kids?\b|children|child|all ages|toddler|story ?time|puppet|zoo|aquarium|petting|pumpkin|carnival|parade|youth|teens?\b|playground|science center|magic show|santa|easter egg|lego|cartoon|disney|circus/i;
const TRIP = /day trip|festival|zoo|aquarium|farm\b|beach|orchard|apple picking|lighthouse|whale watch|boat|cruise|train ride|ski|sled|hike|trail|fair\b|nature center|botanical|state park|museum/i;

export interface Audience {
  id: string;
  label: string;
  emoji: string;
  hint: string;
  match: (e: Event) => boolean;
}

export const AUDIENCES: Audience[] = [
  { id: "all", label: "Everyone", emoji: "✨", hint: "", match: () => true },
  {
    id: "young",
    label: "Young adults",
    emoji: "🎧",
    hint: "18–29",
    match: (e) => /college|student|campus|young professional|singles|trivia|\bdj\b|club night|rave|after ?party|open mic|speed dating|run club|21\+|18\+|game night|karaoke|silent disco|rooftop/i.test(text(e)) || e.category === "underground",
  },
  {
    id: "adults",
    label: "Adults",
    emoji: "🥂",
    hint: "30–49",
    match: (e) => /wine|tasting|networking|professional|workshop|book club|date night|brunch|jazz|comedy|cooking class|career|founders|business|happy hour|supper/i.test(text(e)) || e.category === "networking" || e.category === "dining",
  },
  {
    id: "older",
    label: "Older adults",
    emoji: "🎻",
    hint: "50+",
    match: (e) => /senior|50\+|55\+|60\+|retire|garden|lecture|symphony|orchestra|ballet|opera|history|historical|book club|ballroom|bingo|choir|antique|classical|chamber|quilting|walking tour|art museum/i.test(text(e)),
  },
  { id: "family", label: "Families & kids", emoji: "👨‍👩‍👧", hint: "", match: (e) => FAMILY.test(text(e)) && !ADULT_ONLY.test(text(e)) },
  { id: "trips", label: "Family trips", emoji: "🚗", hint: "day out", match: (e) => TRIP.test(text(e)) && !ADULT_ONLY.test(text(e)) },
];
