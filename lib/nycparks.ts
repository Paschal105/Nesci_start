// ─── NYC PARKS EVENTS ───────────────────────────────────────────────────────
//
// NYC Parks publishes every public event in its parks for the next 14 days:
// concerts, outdoor movies, fitness classes, tours, festivals. Nearly all are
// free and most aren't on any ticketing site. No key needed.
// Only used when someone is browsing near New York City.
// ────────────────────────────────────────────────────────────────────────────

import type { Event } from "./types";
import { guessCategory, zonedTimeToDate } from "./calendar";

const FEED_URL = "https://www.nycgovparks.org/xml/events_300_rss.json";
const NYC = { lat: 40.7128, lng: -74.006 };
const USER_AGENT = "Nesci event discovery app (https://github.com/Paschal105/Nesci_start)";

// Field names as published; everything is optional because the feed isn't documented
export interface ParksItem {
  title?: string;
  description?: string;
  link?: string;
  guid?: string;
  eventid?: string | number;
  parknames?: string;
  location?: string;
  startdate?: string; // "2026-10-24"
  starttime?: string; // "7:00 pm"
  coordinates?: string; // "40.7712, -73.9742" — several separated by ";" for multi-site events
  categories?: string; // "Free! | Concerts | Best for Kids"
  image?: string;
}

function stripHtml(text = "") {
  return text
    .replace(/<[^>]*>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#0?39;|&rsquo;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&[a-z]+;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function parseStart(date?: string, time?: string): { iso: string } | null {
  const d = date?.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!d) return null;
  const t = time?.trim().match(/^(\d{1,2})(?::(\d{2}))?\s*([ap])\.?m\.?$/i);
  if (!t) return { iso: `${d[1]}-${d[2]}-${d[3]}` }; // day only
  let hour = Number(t[1]) % 12;
  if (t[3].toLowerCase() === "p") hour += 12;
  return { iso: zonedTimeToDate(+d[1], +d[2], +d[3], hour, Number(t[2] ?? 0), 0).toISOString() };
}

export function parseParks(items: ParksItem[], now = Date.now(), days = 14): Event[] {
  const end = now + days * 86400000;
  return items.flatMap((item): Event[] => {
    const title = stripHtml(item.title);
    const [lat, lng] = (item.coordinates ?? "").split(";")[0].split(",").map((n) => Number(n.trim()));
    if (!title || !lat || !lng) return [];

    const start = parseStart(item.startdate, item.starttime);
    if (start) {
      const t = new Date(start.iso.includes("T") ? start.iso : `${start.iso}T23:59:59-05:00`).getTime();
      if (t < now || t > end) return [];
    }
    const tags = (item.categories ?? "").split("|").map((c) => c.trim());
    return [
      {
        id: `nycparks-${item.eventid ?? item.guid ?? `${title}-${item.startdate}`}`,
        name: title,
        venue: stripHtml([item.location, item.parknames].filter(Boolean).join(", ")) || "NYC park",
        date: start?.iso ?? null,
        lat,
        lng,
        url: item.link,
        imageUrl: item.image || undefined,
        description: stripHtml(item.description).slice(0, 300) || undefined,
        category: guessCategory([title, ...tags].join(" "), "free"),
        source: "calendar",
        sourceName: "NYC Parks",
        // The feed tags free events "Free!"; nearly everything in it is free
        isFree: tags.some((c) => /free/i.test(c)) || /\bfree\b/i.test(title),
      },
    ];
  });
}

function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const rad = Math.PI / 180;
  const h =
    Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lng - a.lng) * rad) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

export async function fetchNycParksEvents(lat: number, lng: number, days: number): Promise<Event[]> {
  if (distanceKm({ lat, lng }, NYC) > 40) return [];
  const res = await fetch(FEED_URL, {
    headers: { "User-Agent": USER_AGENT },
    cache: "no-store", // always fetch live
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  const items: ParksItem[] = Array.isArray(data) ? data : data.items ?? data.events ?? [];
  // The feed covers all five boroughs; only keep events within ~25 miles of the viewer
  return parseParks(items, Date.now(), days).filter((e) => distanceKm({ lat, lng }, e) <= 40);
}
