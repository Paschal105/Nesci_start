// ─── CALENDAR FEEDS ─────────────────────────────────────────────────────────
//
// The list of public calendars Nesci reads: colleges, libraries, museums,
// venues, community groups. This is how free and networking events get in
// without a paid API.
//
// To add a calendar, add one entry below — no other code changes needed.
// Test a link first on your computer with:   npm run check-feed <url>
//
// Two kinds of calendar are supported:
//   "ics"      — any standard calendar link (usually ends in .ics, or is
//                labelled "iCal", "Subscribe" or "Add to calendar")
//   "localist" — calendars run on Localist, used by many colleges. Use the
//                calendar's main address, e.g. "https://calendar.example.edu".
//                These include each event's exact location and a free flag.
//   "wordpress" — sites using the WordPress plugin "The Events Calendar" (very
//                common for venues, galleries, bars, business districts and
//                community groups — their calendar links end in "?ical=1").
//                Use the site's main address, e.g. "https://www.example.org".
//                These include the venue's map location and the price.
//
// Fields:
//   name      — shown on event cards (e.g. "WPI")
//   kind      — "ics" or "localist"
//   url       — the calendar link
//   location  — where to pin events that don't have their own coordinates
//               (usually the campus / building). Also used to only show the
//               feed's events to people browsing nearby.
//   category  — which interest its events count as, unless an event's title
//               clearly says otherwise (e.g. "Career fair" → networking)
//   alwaysFree — true if everything on this calendar is free (e.g. a library)
//   icsFallback — (wordpress only) the site's "?ical=1" link, used if its API
//               is switched off
// ────────────────────────────────────────────────────────────────────────────

import type { InterestId } from "./interests";

export interface FeedConfig {
  name: string;
  kind: "ics" | "localist" | "wordpress";
  url: string;
  location: { lat: number; lng: number };
  category: InterestId;
  alwaysFree?: boolean;
  icsFallback?: string;
}

// Found by searching the web for public calendars in Nesci's cities. They
// couldn't be opened from the build machine, so run `npm run check-feed <url>`
// on each when you can — a calendar that doesn't work is simply skipped.
export const FEEDS: FeedConfig[] = [
  // ── Worcester ──
  {
    name: "Clark University",
    kind: "wordpress",
    url: "https://www.clarku.edu",
    icsFallback: "https://www.clarku.edu/events/list/?ical=1",
    location: { lat: 42.251, lng: -71.8236 },
    category: "networking",
  },
  {
    name: "Holy Cross Prior Center",
    kind: "wordpress",
    url: "https://priorperformingartscenter.holycross.edu",
    icsFallback: "https://priorperformingartscenter.holycross.edu/events/list/?ical=1",
    location: { lat: 42.2378, lng: -71.8085 },
    category: "arts",
  },
  {
    name: "Mechanics Hall",
    kind: "wordpress",
    url: "https://mechanicshall.org",
    icsFallback: "https://mechanicshall.org/tickets/list/?ical=1",
    location: { lat: 42.265, lng: -71.8005 },
    category: "music",
  },
  {
    name: "EcoTarium",
    kind: "wordpress",
    url: "https://ecotarium.org",
    icsFallback: "https://ecotarium.org/events/list/?ical=1",
    location: { lat: 42.2768, lng: -71.7633 },
    category: "arts",
  },

  // ── Boston & Cambridge ──
  {
    name: "BU Today",
    kind: "localist",
    url: "https://butodayevents.bu.edu",
    location: { lat: 42.3505, lng: -71.1054 },
    category: "networking",
  },
  {
    name: "Harvard Square",
    kind: "wordpress",
    url: "https://harvardsquare.com",
    icsFallback: "https://harvardsquare.com/events/list/?ical=1",
    location: { lat: 42.3732, lng: -71.1189 },
    category: "arts",
  },
  {
    name: "MIT",
    kind: "localist",
    url: "https://calendar.mit.edu",
    location: { lat: 42.3601, lng: -71.0942 },
    category: "networking",
  },
  {
    name: "Northeastern",
    kind: "localist",
    url: "https://calendar.northeastern.edu",
    location: { lat: 42.3398, lng: -71.0892 },
    category: "networking",
  },
  {
    name: "Boston College",
    kind: "localist",
    url: "https://events.bc.edu",
    location: { lat: 42.3355, lng: -71.1685 },
    category: "networking",
  },
  {
    name: "Tufts",
    kind: "localist",
    url: "https://events.tufts.edu",
    location: { lat: 42.4075, lng: -71.119 },
    category: "networking",
  },
  {
    name: "ABCD Boston",
    kind: "wordpress",
    url: "https://bostonabcd.org",
    icsFallback: "https://bostonabcd.org/events/list/?ical=1",
    location: { lat: 42.3514, lng: -71.0617 },
    category: "free",
  },
  {
    name: "Bikes Not Bombs",
    kind: "wordpress",
    url: "https://bikesnotbombs.org",
    icsFallback: "https://bikesnotbombs.org/calendar/list/?ical=1",
    location: { lat: 42.311, lng: -71.1105 },
    category: "sports",
  },

  // ── New York ──
  {
    name: "Downtown Brooklyn",
    kind: "wordpress",
    url: "https://www.downtownbrooklyn.com",
    icsFallback: "https://www.downtownbrooklyn.com/calendar/list/?ical=1",
    location: { lat: 40.6928, lng: -73.9903 },
    category: "arts",
  },
  {
    name: "Brooklyn Borough Hall",
    kind: "wordpress",
    url: "https://www.brooklynbp.nyc.gov",
    icsFallback: "https://www.brooklynbp.nyc.gov/events/list/?ical=1",
    location: { lat: 40.6926, lng: -73.9904 },
    category: "free",
    alwaysFree: true,
  },
  {
    name: "EpiCenter NYC",
    kind: "wordpress",
    url: "https://epicenter-nyc.com",
    icsFallback: "https://epicenter-nyc.com/events/list/?ical=1",
    location: { lat: 40.747, lng: -73.886 },
    category: "arts",
  },
  {
    name: "LMCC",
    kind: "wordpress",
    url: "https://lmcc.net",
    icsFallback: "https://lmcc.net/events/list/?ical=1",
    location: { lat: 40.7075, lng: -74.0113 },
    category: "arts",
  },
  {
    name: "NYU",
    kind: "ics",
    url: "https://events.nyu.edu/live/ical/events",
    location: { lat: 40.7295, lng: -73.9965 },
    category: "networking",
  },
  {
    name: "Fordham",
    kind: "wordpress",
    url: "https://now.fordham.edu",
    icsFallback: "https://now.fordham.edu/events/list/?ical=1",
    location: { lat: 40.8615, lng: -73.8855 },
    category: "networking",
  },
];
