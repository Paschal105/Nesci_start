import type { Host } from "./types";

export const HOST_KINDS: { id: Host["kind"]; label: string }[] = [
  { id: "promoter", label: "Promoter / DJ" },
  { id: "campus", label: "Campus group" },
  { id: "church", label: "Church / faith group" },
  { id: "venue", label: "Venue / bar / restaurant" },
  { id: "community", label: "Community group" },
  { id: "business", label: "Business / brand" },
];
