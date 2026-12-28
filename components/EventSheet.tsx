"use client";

// The details card for the picked event: picture, name, time, host, and the
// main actions. A bottom sheet on phones; a floating card on computers.

import { useMemo } from "react";
import { eventWhen, type Event } from "@/lib/types";
import { INTERESTS } from "@/lib/interests";
import { isLive } from "@/lib/look";
import { useGoingCounts } from "@/lib/useGoingCounts";
import EventVisual from "./EventVisual";
import GoingButton from "./GoingButton";
import SaveButton from "./SaveButton";
import HostByline from "./HostByline";
import { ArrowIcon, CloseIcon } from "./Icons";

export function directionsUrl(e: Event) {
  return `https://www.openstreetmap.org/directions?to=${e.lat}%2C${e.lng}#map=16/${e.lat}/${e.lng}`;
}

export default function EventSheet({ event, onClose }: { event: Event; onClose: () => void }) {
  const interest = INTERESTS.find((i) => i.id === event.category);
  const isOsm = event.source === "osm";
  const going = useGoingCounts(useMemo(() => (isOsm ? [] : [event.id]), [event.id, isOsm]));

  return (
    <div className="glass rounded-[28px] overflow-hidden shadow-2xl" data-testid="event-sheet">
      <div className="relative">
        <EventVisual event={event} className="h-36 w-full" emojiSize="text-6xl" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
        <div className="absolute left-3 top-3 flex gap-1.5">
          <span className="rounded-full glass-dark px-2.5 py-1 text-[11px] font-semibold">
            {interest?.emoji} {interest?.label}
          </span>
          {isLive(event.date) && <span className="rounded-full bg-pop px-2.5 py-1 text-[11px] font-bold text-white">LIVE SOON</span>}
          {event.isFree && <span className="rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-bold text-accent">FREE</span>}
        </div>
        <button onClick={onClose} aria-label="Close" className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-full glass-dark">
          <CloseIcon className="h-4 w-4" />
        </button>
        <h3 className="absolute bottom-3 left-4 right-4 font-display text-xl font-bold leading-tight text-white drop-shadow line-clamp-2">
          {event.name}
        </h3>
      </div>
      <div className="p-4 space-y-2">
        <div className="flex items-start gap-3">
          <div className="flex-1 min-w-0">
            <p className={`text-sm font-semibold ${event.date ? "text-brand" : "text-muted italic"}`}>{eventWhen(event)}</p>
            <p className="text-sm text-muted">{event.venue}</p>
            <HostByline event={event} />
          </div>
          {!isOsm && <SaveButton event={event} />}
        </div>
        {event.description && <p className="text-sm text-ink/80 line-clamp-3">{event.description}</p>}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          {!isOsm && <GoingButton event={event} count={going[event.id]} />}
          <a href={directionsUrl(event)} target="_blank" rel="noreferrer" className="rounded-full border border-line px-3 py-1 text-xs font-semibold text-ink hover:bg-sand">
            Directions
          </a>
          {event.url && (
            <a
              href={event.url}
              target="_blank"
              rel="noreferrer"
              className="ml-auto flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-xs font-semibold text-white"
            >
              {isOsm ? "More info" : "Get tickets"} <ArrowIcon className="h-3.5 w-3.5" />
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
