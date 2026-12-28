// ─── COMPONENT: CategoryStreet ──────────────────────────────────────────────
//
// The categories as a street you walk down. Each category is a storefront;
// swiping sideways walks past them (the skyline behind drifts slower, and a
// little walker strolls along). The shop in the middle is the one you're
// "walking past": its best event shows underneath. Tap a shop to filter by it;
// its sign lights up "OPEN ✓".
//
// It all follows the clock: sun low in the morning, high in the afternoon,
// a red sunset in the evening, the moon at night. A shop's window is lit when
// something is on there today; after dark, shops with nothing on are closed.
// "Walking past" shows the next thing there from right now ("Tonight · 8 PM").
// ────────────────────────────────────────────────────────────────────────────

"use client";

import { useEffect, useRef, useState } from "react";
import { SHOPS, type Shop } from "@/lib/filters";
import { useTimeOfDay } from "@/lib/timeOfDay";
import { eventWhen, type Event } from "@/lib/types";

const SHOP_W = 168;
const GAP = 26; // lamp posts sit in the gaps
const STREET_H = 250;
const GROUND = 52; // sidewalk + road height

const SKY = {
  morning: ["#B9CAD6", "#F4DDBB"],
  afternoon: ["#8FB2CC", "#E8E3CF"],
  evening: ["#3A3F2E", "#E7C99A"],
  night: ["#0B0F18", "#2A2F3A"],
} as const;

function Roof({ look, w }: { look: Shop["look"]; w: number }) {
  const c = look.trim;
  switch (look.roof) {
    case "gable":
      return (
        <svg width={w} height="34" className="block" aria-hidden="true">
          <path d={`M0 34 L${w / 2} 2 L${w} 34Z`} fill={look.body} stroke={c} strokeWidth="3" />
          <circle cx={w / 2} cy="22" r="6" fill={c} opacity="0.7" />
        </svg>
      );
    case "steeple":
      return (
        <svg width={w} height="78" className="block" aria-hidden="true">
          <rect x={w / 2 - 3} y="0" width="6" height="22" fill={c} />
          <rect x={w / 2 - 10} y="7" width="20" height="5" fill={c} />
          <path d={`M${w / 2 - 22} 60 L${w / 2} 20 L${w / 2 + 22} 60Z`} fill={c} />
          <rect x={w / 2 - 22} y="58" width="44" height="20" fill={look.body} />
          <path d={`M0 78 L${w / 2 - 22} 60 H${w / 2 + 22} L${w} 78Z`} fill={c} opacity="0.85" />
        </svg>
      );
    case "dome":
      return (
        <svg width={w} height="40" className="block" aria-hidden="true">
          <path d={`M${w * 0.2} 40 A${w * 0.3} 36 0 0 1 ${w * 0.8} 40Z`} fill={c} opacity="0.85" />
          <rect x={w / 2 - 2} y="0" width="4" height="8" fill={c} />
        </svg>
      );
    case "tent":
      return (
        <svg width={w} height="30" className="block" aria-hidden="true">
          {Array.from({ length: 6 }, (_, i) => (
            <path key={i} d={`M${(i * w) / 6} 30 L${(i * w) / 6 + w / 12} 4 L${((i + 1) * w) / 6} 30Z`} fill={i % 2 ? look.awning![1] : look.awning![0]} />
          ))}
        </svg>
      );
    case "arch":
      return (
        <svg width={w} height="30" className="block" aria-hidden="true">
          <path d={`M0 30 Q${w / 2} -10 ${w} 30Z`} fill={look.body} />
          {[0.2, 0.4, 0.6, 0.8].map((x) => (
            <rect key={x} x={w * x - 1} y="0" width="2" height="14" fill={c} transform={`translate(0 ${Math.abs(x - 0.5) * 22})`} />
          ))}
        </svg>
      );
    case "tower":
      return (
        <svg width={w} height="18" className="block" aria-hidden="true">
          <rect x={w * 0.62} y="0" width="3" height="18" fill={c} />
          <circle cx={w * 0.62 + 1.5} cy="1" r="2.5" fill="#E4573F" />
        </svg>
      );
    case "trees":
      return (
        <svg width={w} height="70" className="block" aria-hidden="true">
          {[0.18, 0.5, 0.82].map((x, i) => (
            <g key={x}>
              <rect x={w * x - 3} y="40" width="6" height="30" fill={c} />
              <circle cx={w * x} cy={i === 1 ? 26 : 34} r={i === 1 ? 26 : 22} fill={i === 1 ? "#4F6B3E" : "#5E7D4A"} />
            </g>
          ))}
        </svg>
      );
    default:
      return <div className="h-2" style={{ background: look.trim, opacity: 0.6 }} />;
  }
}

function Storefront({ shop, on, count, today, lit, onClick }: { shop: Shop; on: boolean; count: number; today: number; lit: boolean; onClick: () => void }) {
  const { look } = shop;
  const w = SHOP_W;
  const park = look.roof === "trees";
  const glow = on || today > 0; // window lit = something on here today
  const closed = lit && !glow; // after dark with nothing on
  return (
    <button
      onClick={onClick}
      aria-pressed={on}
      aria-label={`${shop.label}${count ? `, ${count} things` : ""}`}
      className="group relative shrink-0 flex flex-col justify-end transition-transform duration-200 hover:-translate-y-1 focus:outline-none"
      style={{ width: w, height: STREET_H - GROUND + 4 }}
    >
      <Roof look={look} w={w} />
      <div
        className={`relative w-full overflow-hidden ${on ? "ring-4 ring-gold" : ""}`}
        style={{ height: look.height, background: park ? "transparent" : look.body, boxShadow: park ? undefined : "inset -10px 0 0 rgba(0,0,0,0.12)" }}
      >
        {/* sign */}
        {!park && (
          <div className="absolute inset-x-3 top-3 flex justify-center">
            {look.sign === "marquee" ? (
              <span className="relative rounded-md px-3 py-1 text-[11px] font-extrabold uppercase tracking-wide" style={{ background: look.trim, color: look.body }}>
                {shop.label}
                <span className="absolute -inset-1 rounded-lg border-2 border-dotted" style={{ borderColor: glow ? "#FFF2CF" : look.trim, opacity: glow ? 1 : 0.6 }} />
              </span>
            ) : look.sign === "neon" ? (
              <span
                className="font-serif text-lg font-bold italic leading-none"
                style={{ color: look.trim, opacity: closed ? 0.45 : 1, textShadow: lit && glow ? `0 0 6px ${look.trim}, 0 0 14px ${look.trim}` : "none" }}
              >
                {shop.label}
              </span>
            ) : (
              <span className="rounded-sm px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider" style={{ background: look.trim, color: look.body }}>
                {shop.label}
              </span>
            )}
          </div>
        )}
        {/* upper windows on tall buildings */}
        {!park && look.height > 150 && (
          <div className="absolute inset-x-4 top-11 grid grid-cols-4 gap-2">
            {Array.from({ length: look.height > 190 ? 12 : 4 }, (_, i) => (
              <span key={i} className="h-3 rounded-[2px]" style={{ background: lit && (i * 7) % 3 ? "#F6C66B" : lit ? "rgba(0,0,0,0.35)" : "rgba(255,255,255,0.28)" }} />
            ))}
          </div>
        )}
        {/* awning */}
        {look.awning && !park && look.roof !== "tent" && (
          <div className="absolute inset-x-0 flex" style={{ bottom: 66 }}>
            {Array.from({ length: 8 }, (_, i) => (
              <span key={i} className="h-4 flex-1 rounded-b-full" style={{ background: i % 2 ? look.awning![1] : look.awning![0] }} />
            ))}
          </div>
        )}
        {/* shop window + door */}
        {park ? (
          <div className="absolute inset-x-6 bottom-0 flex h-16 items-end justify-center">
            <span className="rounded-t-full border-4 border-b-0 px-6 pt-3 pb-1 text-2xl" style={{ borderColor: look.trim }}>
              {shop.emoji}
            </span>
          </div>
        ) : (
          <div className="absolute inset-x-3 bottom-0 flex h-[62px] items-end gap-2">
            <span
              className="grid h-[46px] flex-1 place-items-center rounded-t-md text-2xl transition-colors"
              style={{
                background: glow ? "#F8DDA0" : closed ? "rgba(0,0,0,0.45)" : "rgba(255,255,255,0.3)",
                boxShadow: glow ? `0 0 ${lit ? 22 : 10}px rgba(246,198,107,${lit ? 0.7 : 0.4})` : "none",
              }}
            >
              <span className={`transition-transform group-hover:scale-125 ${closed ? "opacity-40 grayscale" : ""}`}>{shop.emoji}</span>
            </span>
            <span className="h-[56px] w-9 rounded-t-md" style={{ background: "rgba(0,0,0,0.35)" }} />
          </div>
        )}
        {/* OPEN sign when picked, count otherwise */}
        <span
          className={`absolute right-2 bottom-[70px] rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
            on ? "bg-pop text-white shadow-[0_0_10px_#E4573F]" : today ? "bg-gold text-night" : closed ? "bg-black/50 text-white/70" : "bg-white/90 text-ink"
          }`}
          style={park ? { bottom: 74 } : undefined}
        >
          {on ? "OPEN ✓" : today ? `${today} today` : closed ? "Closed" : count || "—"}
        </span>
      </div>
    </button>
  );
}

const WALK_LABEL = {
  morning: "☀️ Morning stroll — swipe →",
  afternoon: "🌤️ Afternoon walk — swipe →",
  evening: "🌇 Evening walk — swipe →",
  night: "🌙 Late-night walk — swipe →",
} as const;

// Sun or moon, placed for the time of day (and a couple of clouds by day)
function Sky({ time }: { time: keyof typeof SKY }) {
  const body = {
    morning: { left: "14%", top: 96, size: 46, color: "#F2A65A", glow: "rgba(248,210,154,0.8)" },
    afternoon: { left: "70%", top: 22, size: 40, color: "#FFF2CF", glow: "rgba(255,246,222,0.9)" },
    evening: { left: "3%", top: 100, size: 64, color: "#C8492F", glow: "rgba(243,178,122,0.75)" },
    night: { left: "9%", top: 46, size: 30, color: "#F3EBDD", glow: "rgba(200,210,230,0.45)" },
  }[time];
  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden="true">
      <span
        className="absolute rounded-full"
        data-testid={`sky-${time}`}
        style={
          time === "night"
            ? // a crescent: an empty circle with only its edge lit
              { left: body.left, top: body.top, width: body.size, height: body.size, boxShadow: `inset -9px 4px 0 0 ${body.color}`, filter: `drop-shadow(0 0 10px ${body.glow})` }
            : { left: body.left, top: body.top, width: body.size, height: body.size, background: body.color, boxShadow: `0 0 ${body.size}px ${body.size / 2}px ${body.glow}` }
        }
      />
      {(time === "morning" || time === "afternoon") &&
        [
          ["30%", 62, 1],
          ["58%", 64, 0.75],
          ["88%", 44, 0.6],
        ].map(([left, top, s]) => (
          <span key={left as string} className="absolute" style={{ left: left as string, top: top as number, transform: `scale(${s})` }}>
            <span className="absolute h-4 w-16 rounded-full bg-white/80" />
            <span className="absolute -top-2.5 left-4 h-6 w-8 rounded-full bg-white/80" />
          </span>
        ))}
    </div>
  );
}

function Walker({ walking, left }: { walking: boolean; left: boolean }) {
  return (
    <svg viewBox="0 0 24 44" className={`h-11 w-6 ${left ? "-scale-x-100" : ""}`} aria-hidden="true">
      <circle cx="12" cy="5" r="4" fill="#2E2A22" />
      <path d="M12 9 L12 25" stroke="#B83A2E" strokeWidth="6" strokeLinecap="round" />
      <g className={walking ? "origin-[12px_12px] animate-[swing_0.5s_ease-in-out_infinite_alternate]" : ""}>
        <path d="M12 12 L7 21" stroke="#2E2A22" strokeWidth="2.5" strokeLinecap="round" />
      </g>
      <g className={walking ? "origin-[12px_12px] animate-[swing_0.5s_ease-in-out_infinite_alternate-reverse]" : ""}>
        <path d="M12 12 L17 21" stroke="#2E2A22" strokeWidth="2.5" strokeLinecap="round" />
      </g>
      <g className={walking ? "origin-[12px_25px] animate-[swing_0.5s_ease-in-out_infinite_alternate]" : ""}>
        <path d="M12 25 L8 42" stroke="#2E2A22" strokeWidth="3" strokeLinecap="round" />
      </g>
      <g className={walking ? "origin-[12px_25px] animate-[swing_0.5s_ease-in-out_infinite_alternate-reverse]" : ""}>
        <path d="M12 25 L16 42" stroke="#2E2A22" strokeWidth="3" strokeLinecap="round" />
      </g>
    </svg>
  );
}

// "Tonight · 8 PM", "This afternoon · 2 PM", "Tomorrow · 6 PM", "Sat · 7 PM"
function whenFromNow(e: Event) {
  if (!e.date) return "Date to be announced";
  if (!e.date.includes("T")) return eventWhen(e);
  const d = new Date(e.date);
  const now = new Date();
  const time = d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }).replace(":00", "");
  const days = Math.round((new Date(d.toDateString()).getTime() - new Date(now.toDateString()).getTime()) / 864e5);
  if (d.getTime() <= now.getTime()) return "Happening now";
  if (days === 0) {
    const h = d.getHours();
    return `${h >= 17 ? "Tonight" : h >= 12 ? "This afternoon" : "This morning"} · ${time}`;
  }
  if (days === 1) return `Tomorrow · ${time}`;
  if (days < 7) return `${d.toLocaleDateString("en-US", { weekday: "short" })} · ${time}`;
  return eventWhen(e);
}

export default function CategoryStreet({
  events,
  selected,
  onToggle,
  onOpen,
}: {
  events: Event[];
  selected: string[];
  onToggle: (id: string) => void;
  onOpen: (e: Event) => void;
}) {
  const time = useTimeOfDay();
  const lit = time === "evening" || time === "night";
  const scroller = useRef<HTMLDivElement>(null);
  const skyline = useRef<HTMLDivElement>(null);
  const [passing, setPassing] = useState(0);
  const [walking, setWalking] = useState(false);
  const [left, setLeft] = useState(false);
  const last = useRef(0);
  const stop = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const onScroll = () => {
      const x = el.scrollLeft;
      // the far skyline drifts at 40% speed, so it feels far away
      if (skyline.current) skyline.current.style.transform = `translateX(${-x * 0.4}px)`;
      setLeft(x < last.current);
      last.current = x;
      setWalking(true);
      clearTimeout(stop.current);
      stop.current = setTimeout(() => setWalking(false), 160);
      // the street starts half a screen in, so the shop in the middle is x / step
      setPassing(Math.max(0, Math.min(SHOPS.length - 1, Math.round(x / (SHOP_W + GAP)))));
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, []);

  const counts = SHOPS.map((s) => events.filter(s.match).length);
  // from right now: what's still to come, and what's on today
  const now = Date.now();
  const upcoming = events.filter((e) => !e.date || !e.date.includes("T") || Date.parse(e.date) > now - 60 * 60 * 1000);
  const todayKey = new Date().toDateString();
  const onToday = (e: Event) => !!e.date && new Date(e.date.includes("T") ? e.date : `${e.date}T12:00`).toDateString() === todayKey && upcoming.includes(e);
  const todays = SHOPS.map((s) => events.filter((e) => s.match(e) && onToday(e)).length);
  const shop = SHOPS[passing];
  const best = upcoming.filter((e) => shop.match(e) && e.date).sort((a, b) => Date.parse(a.date!) - Date.parse(b.date!))[0];
  const totalW = SHOPS.length * (SHOP_W + GAP);

  return (
    <div>
      <div className="relative -mx-4 overflow-hidden md:mx-0 md:rounded-[32px]" style={{ height: STREET_H }} data-testid="street">
        {/* sky */}
        <div className="absolute inset-0" style={{ background: `linear-gradient(${SKY[time][0]}, ${SKY[time][1]})` }} />
        {lit && [12, 30, 48, 66, 84, 22, 58, 92].map((x, i) => <span key={i} className="absolute h-0.5 w-0.5 rounded-full bg-white/80" style={{ left: `${x}%`, top: 10 + (i % 3) * 14 }} />)}
        <Sky time={time} />

        {/* far skyline (parallax) */}
        <div ref={skyline} className="pointer-events-none absolute left-0 will-change-transform" style={{ bottom: GROUND + 6, width: totalW }}>
          <svg width={totalW} height="120" aria-hidden="true">
            {Array.from({ length: Math.ceil(totalW / 46) }, (_, i) => {
              const h = 40 + ((i * 37) % 70);
              return <rect key={i} x={i * 46} y={120 - h} width="40" height={h} fill={lit ? "#1E2229" : "#9AA08A"} opacity={lit ? 0.9 : 0.45} />;
            })}
          </svg>
        </div>
        <div ref={scroller} className="no-scrollbar absolute inset-0 overflow-x-auto overflow-y-hidden snap-x snap-mandatory" aria-label="Walk down the street of categories">
          <div className="relative flex h-full w-max items-end" style={{ paddingLeft: `calc(50% - ${SHOP_W / 2}px)`, paddingRight: `calc(50% - ${SHOP_W / 2}px)` }}>
            {/* sidewalk + road */}
            <div className="absolute inset-x-0 bottom-0" style={{ height: GROUND }}>
              <div className="h-4 bg-[#CFC3AA]" />
              <div className="h-full bg-[#3E3A33]">
                <div className="relative top-4 h-1 w-full" style={{ backgroundImage: "repeating-linear-gradient(90deg,#E9DFC8 0 26px,transparent 26px 52px)" }} />
              </div>
            </div>
            {/* the shops */}
            <div className="relative flex items-end" style={{ marginBottom: GROUND - 4, gap: GAP }}>
              {SHOPS.map((s, i) => (
                <div key={s.id} className="relative snap-center flex items-end">
                  <Storefront shop={s} on={selected.includes(s.id)} count={counts[i]} today={todays[i]} lit={lit} onClick={() => onToggle(s.id)} />
                  {/* lamp post in the gap */}
                  <span className="pointer-events-none absolute bottom-0 h-24 w-1 bg-[#2E2A22]" style={{ right: -GAP / 2 - 2 }}>
                    <span className={`absolute -left-1.5 -top-2 h-3 w-4 rounded-full ${lit ? "bg-[#FBE3A1] shadow-[0_0_14px_6px_rgba(251,227,161,0.55)]" : "bg-[#2E2A22]"}`} />
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* the walker, always in the middle of the sidewalk */}
        <div className="pointer-events-none absolute left-1/2 -translate-x-1/2" style={{ bottom: GROUND - 10 }}>
          <Walker walking={walking} left={left} />
        </div>
        <span className="pointer-events-none absolute left-3 top-3 rounded-full bg-black/35 px-3 py-1 text-[11px] font-semibold text-white backdrop-blur">
          {WALK_LABEL[time]}
        </span>
      </div>

      {/* what's at the shop you're walking past */}
      <div className="mt-3 flex items-center gap-3 rounded-3xl border border-line bg-surface p-3" data-testid="passing">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl text-2xl" style={{ background: shop.look.body }}>
          {shop.emoji}
        </span>
        <button className="min-w-0 flex-1 text-left" onClick={() => best && onOpen(best)} disabled={!best}>
          <span className="block text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">Walking past · {shop.label}</span>
          <span className="block truncate font-display font-semibold text-ink">{best ? best.name : time === "night" || time === "evening" ? "Nothing more here tonight" : "Nothing on here right now"}</span>
          {best && (
            <span className="block truncate text-xs text-muted">
              <span className="font-semibold text-pop">{whenFromNow(best)}</span> · {best.venue}
            </span>
          )}
        </button>
        <button
          onClick={() => onToggle(shop.id)}
          className={`shrink-0 rounded-full px-4 py-2 text-xs font-bold ${selected.includes(shop.id) ? "bg-pop text-white" : "bg-brand text-white"}`}
        >
          {selected.includes(shop.id) ? "Going in ✓" : `Go in · ${counts[passing]}`}
        </button>
      </div>
    </div>
  );
}
