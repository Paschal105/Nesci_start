// ─── COMPONENT: EventMap ────────────────────────────────────────────────────
//
// The map, drawn with MapLibre (free, open-source) using OpenFreeMap's
// "liberty" style — free OpenStreetMap tiles with 3D buildings, no API key.
// It starts tilted, so buildings stand up; the cube button flattens it.
// Pins are round badges with the event's emoji; close up (or when picked)
// they show the event's name in a frosted label.
// MapLibre only works in the browser, so Discover loads this component with
// next/dynamic and ssr: false.
// ────────────────────────────────────────────────────────────────────────────

"use client";

import { useEffect, useRef, useState } from "react";
import Map, { Marker, type MapRef } from "react-map-gl/maplibre";
import "maplibre-gl/dist/maplibre-gl.css";
import type { Event } from "@/lib/types";
import { INTERESTS } from "@/lib/interests";
import { CATEGORY_COLOR, isLive } from "@/lib/look";
import { CompassIcon, CubeIcon, LocateIcon } from "./Icons";

const MAP_STYLE = "https://tiles.openfreemap.org/styles/liberty";
const TILT = 55;

interface Props {
  center: { lat: number; lng: number };
  events: Event[];
  selected: Event | null;
  onSelect: (event: Event | null) => void;
  onLocate?: () => void;
  // Space taken by floating panels, so flyTo centers in the visible part
  padding?: { top: number; bottom: number; left: number; right: number };
}

export default function EventMap({ center, events, selected, onSelect, onLocate, padding }: Props) {
  const mapRef = useRef<MapRef>(null);
  const [zoom, setZoom] = useState(13);
  const [bearing, setBearing] = useState(-17);
  const [tilted, setTilted] = useState(true);

  // Glide to a new city when the user searches, or to an event when picked
  useEffect(() => {
    const target = selected ?? center;
    mapRef.current?.flyTo({ center: [target.lng, target.lat], zoom: selected ? 15.5 : 13, padding, duration: 1200 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [center, selected]);

  function toggleTilt() {
    const next = !tilted;
    setTilted(next);
    mapRef.current?.easeTo({ pitch: next ? TILT : 0, duration: 600 });
  }

  return (
    <div className="relative h-full w-full">
      <Map
        ref={mapRef}
        initialViewState={{ longitude: center.lng, latitude: center.lat, zoom: 13, pitch: TILT, bearing: -17 }}
        style={{ width: "100%", height: "100%" }}
        mapStyle={MAP_STYLE}
        maxPitch={70}
        onZoom={(e) => setZoom(e.viewState.zoom)}
        onRotate={(e) => setBearing(e.viewState.bearing)}
        onPitch={(e) => setTilted(e.viewState.pitch > 20)}
        onClick={() => onSelect(null)}
        attributionControl={{ compact: true }}
      >
        {events.map((event) => {
          const isSelected = selected?.id === event.id;
          const isOsm = event.source === "osm";
          const emoji = INTERESTS.find((i) => i.id === event.category)?.emoji;
          const showLabel = isSelected || (!isOsm && zoom >= 16);
          return (
            <Marker
              key={event.id}
              longitude={event.lng}
              latitude={event.lat}
              anchor="bottom"
              style={{ zIndex: isSelected ? 10 : isOsm ? 0 : 1 }}
              onClick={(e) => {
                // Stop the click reaching the map, which would clear the selection
                e.originalEvent.stopPropagation();
                onSelect(event);
              }}
            >
              <div className="flex flex-col items-center cursor-pointer" data-testid="map-pin">
                {showLabel && (
                  <span className="mb-1 max-w-[150px] truncate rounded-full glass px-2.5 py-1 text-[11px] font-semibold text-ink">
                    {event.name}
                  </span>
                )}
                {isOsm ? (
                  <span className="block h-3.5 w-3.5 rounded-full border-2 border-white bg-accent shadow" />
                ) : (
                  <span className="relative">
                    <span
                      className={`grid place-items-center rounded-full border-[3px] border-white shadow-lg transition-transform ${
                        isSelected ? "h-12 w-12 text-2xl scale-110" : "h-9 w-9 text-lg"
                      }`}
                      style={{ background: CATEGORY_COLOR[event.category] }}
                    >
                      {emoji}
                    </span>
                    {isLive(event.date) && (
                      <span className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full bg-pop ring-2 ring-white animate-pulse" />
                    )}
                  </span>
                )}
                {!isOsm && <span className="-mt-0.5 h-2 w-2 rotate-45 bg-white shadow" />}
              </div>
            </Marker>
          );
        })}
      </Map>

      {/* Map controls, right side */}
      <div className="absolute right-3 top-1/2 -translate-y-1/2 z-10 flex flex-col gap-2">
        <button
          onClick={() => mapRef.current?.easeTo({ bearing: 0, duration: 500 })}
          aria-label="Point north"
          className="glass grid h-11 w-11 place-items-center rounded-full text-ink"
        >
          <span style={{ transform: `rotate(${-bearing}deg)` }} className="transition-transform">
            <CompassIcon />
          </span>
        </button>
        <button onClick={toggleTilt} aria-label={tilted ? "Flat map" : "3D map"} aria-pressed={tilted} className={`glass grid h-11 w-11 place-items-center rounded-full ${tilted ? "text-brand" : "text-muted"}`}>
          <CubeIcon />
        </button>
        {onLocate && (
          <button onClick={onLocate} aria-label="Near me" className="glass grid h-11 w-11 place-items-center rounded-full text-ink">
            <LocateIcon />
          </button>
        )}
      </div>
    </div>
  );
}
