"use client";

// Top bar (logo + links on computers) and, on phones, a frosted tab bar along
// the bottom with line icons — the main way to move around on mobile.

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/useAuth";
import { CalendarIcon, ExploreIcon, HeartIcon, MicIcon, PlusIcon, SparkIcon, UserIcon } from "./Icons";

const LINKS = [
  { href: "/", Icon: ExploreIcon, label: "Explore", tab: true },
  { href: "/feed", Icon: SparkIcon, label: "For You", tab: true },
  { href: "/calendar", Icon: CalendarIcon, label: "Calendar", tab: true },
  { href: "/saved", Icon: HeartIcon, label: "Saved", signedIn: true, tab: true },
  { href: "/submit", Icon: PlusIcon, label: "Share", signedIn: true },
  { href: "/host", Icon: MicIcon, label: "Host", signedIn: true },
  { href: "/profile", Icon: UserIcon, label: "Profile", signedIn: true, tab: true },
];

// Screens that are full-bleed and draw their own top area
const FULL_BLEED = ["/login"];

export default function Navbar() {
  const router = useRouter();
  const pathname = usePathname();
  const { user } = useAuth();
  const links = LINKS.filter((l) => !l.signedIn || user);
  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));
  if (FULL_BLEED.includes(pathname)) return null;
  // Dark screens get a dark top bar
  const dark = pathname.startsWith("/calendar") || pathname.startsWith("/feed");

  async function signOut() {
    await supabase.auth.signOut();
    router.push("/");
  }

  return (
    <>
      {/* ── Top bar ── */}
      <nav
        className={`fixed top-0 inset-x-0 z-50 backdrop-blur-xl border-b ${
          dark ? "bg-night/85 border-gold/20" : "bg-white/80 border-line/70"
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
          <Link href="/" className={`font-display text-2xl font-extrabold tracking-tight ${dark ? "text-[#F3EBDD]" : "text-brand"}`}>
            NESCI<span className="text-pop">.</span>
          </Link>
          <div className={`hidden md:flex items-center gap-1 text-sm ${dark ? "text-[#F3EBDD]/70" : "text-muted"}`}>
            {links.map(({ href, label, Icon }) => (
              <Link
                key={href}
                href={href}
                className={`flex items-center gap-1.5 rounded-full px-3 py-2 transition-colors ${
                  isActive(href) ? (dark ? "bg-gold text-night font-semibold" : "bg-brand text-white font-semibold") : dark ? "hover:bg-white/5 hover:text-white" : "hover:bg-sand hover:text-ink"
                }`}
              >
                <Icon className="h-4 w-4" />
                {label}
              </Link>
            ))}
            {user && (
              <button onClick={signOut} className="px-3 py-2 hover:text-alert transition-colors">
                Sign out
              </button>
            )}
          </div>
          {!user && (
            <Link href="/login" className={`rounded-full px-4 py-2 text-sm font-semibold whitespace-nowrap md:ml-2 ${dark ? "bg-[#F3EBDD] text-night" : "bg-ink text-white"}`}>
              Sign in
            </Link>
          )}
          {user && (
            <Link href="/submit" aria-label="Share an event" className={`md:hidden grid h-9 w-9 place-items-center rounded-full ${dark ? "bg-white/10 text-white" : "bg-sand text-brand"}`}>
              <PlusIcon className="h-5 w-5" />
            </Link>
          )}
        </div>
      </nav>

      {/* ── Bottom tab bar (phones) ── */}
      <nav className={`md:hidden fixed bottom-3 inset-x-3 z-50 rounded-[28px] ${dark ? "glass-dark" : "glass"}`} aria-label="Tabs">
        <ul className="flex justify-around px-2 py-1.5">
          {links
            .filter((l) => l.tab)
            .map(({ href, label, Icon }) => {
              const active = isActive(href);
              return (
                <li key={href}>
                  <Link
                    href={href}
                    aria-label={label}
                    className={`flex flex-col items-center gap-0.5 rounded-2xl px-3 py-1.5 text-[10px] font-medium transition-colors ${
                      active ? (dark ? "text-gold" : "text-brand") : dark ? "text-white/70" : "text-muted"
                    }`}
                  >
                    <span className={`grid place-items-center rounded-full px-3 py-0.5 ${active ? (dark ? "bg-white/10" : "bg-brand/10") : ""}`}>
                      <Icon className="h-[22px] w-[22px]" />
                    </span>
                    {label}
                  </Link>
                </li>
              );
            })}
        </ul>
      </nav>
    </>
  );
}
