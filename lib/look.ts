// Shared look for events: a gradient per category (used when an event has no
// picture) and a color for its map pin. Earthy tones; red is kept for touches.

import type { InterestId } from "./interests";

export const CATEGORY_GRADIENT: Record<InterestId, string> = {
  dining: "from-[#A0522D] to-[#3E2215]",
  networking: "from-[#4F6B3E] to-[#1F2B18]",
  underground: "from-[#3A3328] to-[#141110]",
  free: "from-[#6B8F4E] to-[#24331A]",
  music: "from-[#7A5232] to-[#2A1C12]",
  sports: "from-[#5C6B4A] to-[#1E2418]",
  arts: "from-[#B08A52] to-[#3D2E17]",
};

export const CATEGORY_COLOR: Record<InterestId, string> = {
  dining: "#A0522D",
  networking: "#4F6B3E",
  underground: "#3A3328",
  free: "#6B8F4E",
  music: "#7A5232",
  sports: "#5C6B4A",
  arts: "#B08A52",
};

// Short labels for the floating map pills
export const PILL_LABEL: Record<InterestId, string> = {
  dining: "Dining",
  networking: "Networking",
  underground: "Nightlife",
  free: "Free",
  music: "Music",
  sports: "Sports",
  arts: "Arts",
};

// Starts within the next few hours (or started under an hour ago)
export function isLive(date: string | null) {
  if (!date || !date.includes("T")) return false;
  const t = Date.parse(date) - Date.now();
  return t < 3 * 3600e3 && t > -3600e3;
}
