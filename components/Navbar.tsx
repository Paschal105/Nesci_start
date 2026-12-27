"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/useAuth";

// On phones only the icons show, so everything fits in one row
const LINKS = [
  { href: "/", icon: "🗺️", label: "Map" },
  { href: "/feed", icon: "✨", label: "For You" },
  { href: "/saved", icon: "❤️", label: "Saved", signedIn: true },
  { href: "/submit", icon: "➕", label: "Share an event", signedIn: true },
  { href: "/host", icon: "🎤", label: "Host", signedIn: true },
  { href: "/profile", icon: "👤", label: "Profile", signedIn: true },
];

export default function Navbar() {
  const router = useRouter();
  const pathname = usePathname();
  const { user } = useAuth();

  async function signOut() {
    await supabase.auth.signOut();
    router.push("/");
  }

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-white/90 backdrop-blur border-b border-line">
      <div className="max-w-7xl mx-auto px-3 sm:px-4 h-16 flex items-center justify-between gap-3">
        <Link href="/" className="text-2xl font-bold text-brand tracking-tight">
          NESCI<span className="text-pop">.</span>
        </Link>
        <div className="flex items-center gap-0.5 sm:gap-2 text-sm text-muted">
          {LINKS.filter((l) => !l.signedIn || user).map((l) => {
            const active = pathname === l.href;
            return (
              <Link
                key={l.href}
                href={l.href}
                title={l.label}
                aria-label={l.label}
                className={`rounded-full px-2.5 py-1.5 transition-colors ${
                  active ? "bg-sand text-brand font-semibold" : "hover:text-accent"
                }`}
              >
                <span className="md:hidden text-lg">{l.icon}</span>
                <span className="hidden md:inline">{l.label}</span>
              </Link>
            );
          })}
          {user ? (
            // On phones, Sign out lives on the Profile page to keep the bar to one row
            <button onClick={signOut} className="hidden md:inline px-2.5 py-1.5 hover:text-alert transition-colors whitespace-nowrap">
              Sign out
            </button>
          ) : (
            <Link href="/login" className="ml-1 rounded-full bg-brand px-3 py-1.5 font-semibold text-white whitespace-nowrap">
              Sign in
            </Link>
          )}
        </div>
      </div>
    </nav>
  );
}
