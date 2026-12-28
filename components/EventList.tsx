// ─── COMPONENT: EventList ───────────────────────────────────────────────────
//
// Event cards, in two layouts:
//   - "rows":  the list in the floating panel on computers
//   - "tiles": the swipeable row along the bottom of the map on phones
// The parent (Discover) passes the events in, so the list and the map always
// show the same data. Tapping a card selects that event on the map.
// ────────────────────────────────────────────────────────────────────────────

"use client";

import { useEffect, useMemo, useRef } from "react";
import { eventWhen, type Event } from "@/lib/types";
import { isLive } from "@/lib/look";
import SaveButton from "./SaveButton";
import GoingButton from "./GoingButton";
import HostByline from "./HostByline";
import EventVisual from "./EventVisual";
import { useGoingCounts } from "@/lib/useGoingCounts";

interface Props {
  events: Event[];
  loading: boolean;
  selected: Event | null;
  onSelect: (event: Event) => void;
  layout?: "rows" | "tiles";
}

export default function EventList({ events, loading, selected, onSelect, layout = "rows" }: Props) {
  const going = useGoingCounts(useMemo(() => events.filter((e) => e.source !== "osm").map((e) => e.id), [events]));
  const rowRef = useRef<HTMLUListElement>(null);

  // Keep the selected tile in view when a pin is tapped
  useEffect(() => {
    if (layout !== "tiles" || !selected) return;
    rowRef.current?.querySelector(`[data-id="${CSS.escape(selected.id)}"]`)?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
  }, [selected, layout]);

  if (loading) {
    return layout === "tiles" ? (
      <div className="flex gap-3 px-4">
        {[0, 1].map((i) => (
          <div key={i} className="h-28 w-72 shrink-0 rounded-3xl glass animate-pulse" />
        ))}
      </div>
    ) : (
      <div className="p-3 space-y-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="h-24 rounded-2xl bg-sand animate-pulse" />
        ))}
      </div>
    );
  }

  if (!events.length) {
    return (
      <p className={`text-sm text-muted text-center ${layout === "tiles" ? "glass mx-4 rounded-3xl p-4" : "p-6"}`}>
        Nothing here right now — try another filter or a longer time.
      </p>
    );
  }

  if (layout === "tiles") {
    return (
      <ul ref={rowRef} className="flex gap-3 overflow-x-auto snap-x snap-mandatory px-4 pb-1 no-scrollbar">
        {events.map((event) => (
          <li
            key={event.id}
            data-id={event.id}
            onClick={() => onSelect(event)}
            className={`snap-center shrink-0 w-[78vw] max-w-xs glass rounded-3xl p-2.5 flex gap-3 cursor-pointer transition-transform ${
              selected?.id === event.id ? "ring-2 ring-brand" : ""
            }`}
          >
            <EventVisual event={event} className="h-24 w-24 shrink-0 rounded-2xl" emojiSize="text-3xl" />
            <div className="min-w-0 flex-1 py-0.5">
              <p className="font-display font-semibold text-ink leading-tight line-clamp-2">{event.name}</p>
              <p className={`text-xs mt-1 ${event.date ? "text-brand font-medium" : "text-muted italic"}`}>{eventWhen(event)}</p>
              <p className="text-xs text-muted line-clamp-1">{event.venue}</p>
              {event.source !== "osm" && (
                <div className="mt-1.5 flex items-center gap-2">
                  <GoingButton event={event} count={going[event.id]} />
                </div>
              )}
            </div>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <ul className="p-2 space-y-1">
      {events.map((event) => {
        const isSelected = selected?.id === event.id;
        return (
          <li
            key={event.id}
            onClick={() => onSelect(event)}
            className={`group flex gap-3 rounded-2xl p-2 cursor-pointer transition-colors ${isSelected ? "bg-sand" : "hover:bg-sand/70"}`}
          >
            <div className="relative shrink-0">
              <EventVisual event={event} className="h-20 w-20 rounded-xl" emojiSize="text-2xl" />
              {isLive(event.date) && (
                <span className="absolute left-1 top-1 rounded-full bg-pop px-1.5 py-0.5 text-[9px] font-bold text-white">LIVE</span>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-start gap-2">
                <p className="flex-1 font-display font-semibold text-ink leading-tight line-clamp-2 group-hover:text-brand">{event.name}</p>
                {event.source !== "osm" && <SaveButton event={event} />}
              </div>
              <p className={`text-xs mt-0.5 ${event.date ? "text-brand font-medium" : "text-muted italic"}`}>{eventWhen(event)}</p>
              <p className="text-xs text-muted line-clamp-1">{event.venue}</p>
              <HostByline event={event} />
              <div className="flex items-center gap-2 mt-1">
                {event.isFree && <span className="text-[10px] rounded-full bg-accent/15 text-accent px-2 py-0.5 font-semibold">FREE</span>}
                {event.source !== "osm" && <GoingButton event={event} count={going[event.id]} />}
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
