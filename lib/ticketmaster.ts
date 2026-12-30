import type { Event } from "./types";
import { TICKETMASTER_SEGMENTS, type InterestId } from "./interests";

const BASE = "https://app.ticketmaster.com/discovery/v2";
const KEY = process.env.TICKETMASTER_API_KEY;

// Ticketmaster wants dates like 2026-10-20T18:00:00Z (no milliseconds)
function tmDate(d: Date) {
  return d.toISOString().split(".")[0] + "Z";
}

// Ticketmaster sends the same picture in several sizes and shapes, and the
// first one is often small. Pick a sharp one (1024px+ across), wide (16:9)
// if possible, skipping their generic "fallback" pictures.
interface TmImage {
  url: string;
  ratio?: string;
  width?: number;
  fallback?: boolean;
}
export function bestImage(images: TmImage[] | undefined): string | undefined {
  if (!images?.length) return undefined;
  const real = images.filter((i) => i.url && !i.fallback);
  const pool = real.length ? real : images;
  // Sharp first (1024px+), then wide, then bigger
  const rank = (i: TmImage) => ((i.width ?? 0) >= 1024 ? 1e6 : 0) + (i.ratio === "16_9" ? 1e5 : 0) + (i.width ?? 0);
  return [...pool].sort((a, b) => rank(b) - rank(a))[0]?.url;
}

export async function fetchNearbyEvents(
  lat: number,
  lng: number,
  days: number,
  radius = 25
): Promise<Event[]> {
  if (!KEY) {
    console.error("TICKETMASTER_API_KEY is not set");
    return [];
  }

  // Only look a few weeks ahead — Nesci is for spontaneous plans
  const now = new Date();
  const end = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);

  const url =
    `${BASE}/events.json?apikey=${KEY}&latlong=${lat},${lng}&radius=${radius}&unit=miles` +
    `&startDateTime=${tmDate(now)}&endDateTime=${tmDate(end)}&size=50&sort=date,asc`;
  const res = await fetch(url, { cache: "no-store" }); // always fetch live

  if (!res.ok) {
    console.error(`Ticketmaster request failed: ${res.status}`);
    return [];
  }

  const data = await res.json();
  const items = data._embedded?.events ?? [];
  const events: Event[] = [];

  for (const item of items) {
    const venue = item._embedded?.venues?.[0];
    const venueLat = parseFloat(venue?.location?.latitude);
    const venueLng = parseFloat(venue?.location?.longitude);
    // Skip events without coordinates instead of dropping a pin at 0,0
    if (isNaN(venueLat) || isNaN(venueLng)) continue;

    const segment = item.classifications?.[0]?.segment?.name;
    const category = (Object.keys(TICKETMASTER_SEGMENTS) as InterestId[]).find(
      (id) => TICKETMASTER_SEGMENTS[id] === segment
    );
    // Segments we don't map (e.g. "Miscellaneous") aren't shown
    if (!category) continue;

    const prices = item.priceRanges?.[0];
    events.push({
      id: `tm-${item.id}`,
      name: item.name,
      venue: venue?.name ?? "Unknown venue",
      date: item.dates?.start?.dateTime ?? item.dates?.start?.localDate ?? null,
      lat: venueLat,
      lng: venueLng,
      url: item.url,
      imageUrl: bestImage(item.images),
      category,
      source: "ticketmaster",
      isFree: prices ? prices.min === 0 && prices.max === 0 : false,
    });
  }

  return events;
}
