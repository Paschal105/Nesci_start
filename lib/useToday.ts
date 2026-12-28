"use client";

// Today's date from the person's own clock and time zone. null while the page
// is first built on the server, so the server never prints a different date
// than the browser (which would make React redraw the page).

import { useEffect, useState } from "react";

export function useToday(): Date | null {
  const [today, setToday] = useState<Date | null>(null);
  useEffect(() => {
    const now = new Date();
    setToday(now);
    // Roll over at midnight if the page is left open
    const msToMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime() - now.getTime();
    const t = setTimeout(() => setToday(new Date()), msToMidnight + 1000);
    return () => clearTimeout(t);
  }, []);
  return today;
}
