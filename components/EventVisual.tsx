// The picture area of an event card: its photo if it has one, otherwise a
// category gradient with a large emoji.

import { INTERESTS } from "@/lib/interests";
import { CATEGORY_GRADIENT } from "@/lib/look";
import type { Event } from "@/lib/types";

export default function EventVisual({ event, className = "", emojiSize = "text-4xl" }: { event: Event; className?: string; emojiSize?: string }) {
  const interest = INTERESTS.find((i) => i.id === event.category);
  if (event.imageUrl) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={event.imageUrl} alt="" loading="lazy" className={`object-cover ${className}`} />;
  }
  return (
    <div className={`relative overflow-hidden bg-gradient-to-br ${CATEGORY_GRADIENT[event.category]} ${className}`}>
      <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-white/10" />
      <div className="absolute -left-8 bottom-0 h-20 w-20 rounded-full bg-black/10" />
      <span className={`absolute inset-0 grid place-items-center ${emojiSize} drop-shadow`}>{interest?.emoji}</span>
    </div>
  );
}
