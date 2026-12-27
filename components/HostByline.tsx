import Link from "next/link";
import type { Event } from "@/lib/types";

// "by Worcester Jazz Collective ✓" — links to the host's page
export default function HostByline({ event, light = false }: { event: Event; light?: boolean }) {
  if (!event.host) return null;
  return (
    <Link
      href={`/h/${event.host.slug}`}
      onClick={(e) => e.stopPropagation()}
      className={`text-xs hover:underline ${light ? "text-white/85" : "text-accent"}`}
    >
      by <span className="font-semibold">{event.host.name}</span>
      {event.host.verified && <span title="Verified host"> ✓</span>}
    </Link>
  );
}
