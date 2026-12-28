// An original illustration: a city skyline at dusk in Nesci's colors — cream
// sky, a low red sun, olive and brown buildings with warm lit windows. Drawn
// in code (no image files), so it's sharp at any size.

// Small seeded random, so the skyline is the same on every render
function rand(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

type Building = { x: number; w: number; h: number; windows: { x: number; y: number; on: boolean }[]; roof: number };

function skyline(seed: number, count: number, minH: number, maxH: number, baseY: number): Building[] {
  const r = rand(seed);
  const out: Building[] = [];
  let x = -10;
  for (let i = 0; i < count && x < 420; i++) {
    const w = 26 + r() * 38;
    const h = minH + r() * (maxH - minH);
    const windows: Building["windows"] = [];
    for (let wy = baseY - h + 12; wy < baseY - 10; wy += 11) {
      for (let wx = x + 5; wx < x + w - 6; wx += 9) windows.push({ x: wx, y: wy, on: r() > 0.62 });
    }
    out.push({ x, w, h, windows, roof: r() });
    x += w + 2 + r() * 6;
  }
  return out;
}

const BACK = skyline(7, 14, 120, 260, 560);
const FRONT = skyline(42, 14, 70, 190, 600);

// Colors for each time of day
const LOOK = {
  morning: {
    sky: ["#9FB7C9", "#D9D2C0", "#F4DDBB", "#FAF0DC"],
    sun: { x: 110, y: 270, r: 40, color: "#F2A65A", glow: "#F8D29A" },
    hills: "#BDB98F",
    back: "#ABA88A",
    front: ["#8A7356", "#6F7D57", "#957A58"],
    roof: "#5E4E3A",
    windows: 0.25,
    haze: 0.6,
    stars: 0,
  },
  afternoon: {
    sky: ["#7FA6C4", "#A9C4D4", "#E3E1CF", "#F5EBD6"],
    sun: { x: 300, y: 200, r: 34, color: "#FFF2CF", glow: "#FFF6DE" },
    hills: "#A9B27E",
    back: "#9AA08A",
    front: ["#7E6548", "#647450", "#8A6E4C"],
    roof: "#54442F",
    windows: 0.12,
    haze: 0.45,
    stars: 0,
  },
  evening: {
    sky: ["#2F3A26", "#7C6A45", "#E7C99A", "#F6E7CC"],
    sun: { x: 270, y: 345, r: 46, color: "#B83A2E", glow: "#F3B27A" },
    hills: "#8E8A5E",
    back: "#5C5A3E",
    front: ["#3F2E1F", "#2E3A24", "#4A3725"],
    roof: "#2A2118",
    windows: 1,
    haze: 0.55,
    stars: 0.7,
  },
  night: {
    sky: ["#070A12", "#141C2A", "#2A2F3A", "#3C3A3A"],
    sun: { x: 300, y: 110, r: 30, color: "#F3EBDD", glow: "#C8D2E6" },
    hills: "#1E2420",
    back: "#1E2229",
    front: ["#15110D", "#121810", "#1A140F"],
    roof: "#0B0907",
    windows: 1.15,
    haze: 0.12,
    stars: 1,
  },
} as const;

export default function CityScene({ className = "", time = "evening" }: { className?: string; time?: keyof typeof LOOK }) {
  const L = LOOK[time];
  const id = (n: string) => `${n}-${time}`;
  return (
    <svg viewBox="0 0 400 600" preserveAspectRatio="xMidYMax slice" className={className} aria-hidden="true" data-time={time}>
      <defs>
        <linearGradient id={id("sky")} x1="0" y1="0" x2="0" y2="1">
          {L.sky.map((c, i) => (
            <stop key={i} offset={[0, 0.38, 0.62, 0.8][i]} stopColor={c} />
          ))}
        </linearGradient>
        <radialGradient id={id("glow")} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor={L.sun.glow} stopOpacity="0.9" />
          <stop offset="1" stopColor={L.sun.glow} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={id("haze")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={L.sky[3]} stopOpacity="0" />
          <stop offset="1" stopColor={L.sky[3]} stopOpacity={L.haze} />
        </linearGradient>
      </defs>
      <rect width="400" height="600" fill={`url(#${id("sky")})`} />
      {/* stars */}
      {L.stars > 0 &&
        [[40, 40], [120, 70], [300, 30], [350, 95], [210, 50], [80, 120], [260, 110], [170, 20], [20, 160], [380, 170], [150, 150]].map(([x, y]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r="1.2" fill="#FAF5EA" opacity={L.stars * 0.75} />
        ))}
      {/* sun, or the moon at night */}
      <circle cx={L.sun.x} cy={L.sun.y} r={L.sun.r * 2.6} fill={`url(#${id("glow")})`} opacity={time === "night" ? 0.35 : 1} />
      <circle cx={L.sun.x} cy={L.sun.y} r={L.sun.r} fill={L.sun.color} />
      {time === "evening" && <circle cx={L.sun.x} cy={L.sun.y} r={L.sun.r} fill="#D9653E" opacity="0.55" />}
      {time === "night" && <circle cx={L.sun.x + 11} cy={L.sun.y - 6} r={L.sun.r * 0.92} fill={L.sky[0]} opacity="0.9" />}
      {/* a few soft clouds in the day */}
      {(time === "morning" || time === "afternoon") &&
        [[60, 90, 1], [250, 180, 0.8], [330, 60, 0.6]].map(([x, y, s]) => (
          <g key={x} transform={`translate(${x} ${y}) scale(${s})`} fill="#FFFFFF" opacity="0.7">
            <ellipse cx="0" cy="0" rx="46" ry="12" />
            <ellipse cx="18" cy="-9" rx="24" ry="13" />
            <ellipse cx="-16" cy="-5" rx="18" ry="10" />
          </g>
        ))}
      {/* hills */}
      <path d="M0 430 Q90 380 180 420 T400 400 V600 H0Z" fill={L.hills} opacity="0.55" />
      {/* back buildings */}
      {BACK.map((b, i) => (
        <g key={`b${i}`}>
          <rect x={b.x} y={560 - b.h} width={b.w} height={b.h + 40} fill={L.back} />
          {b.roof > 0.7 && <rect x={b.x + b.w / 2 - 1} y={560 - b.h - 18} width="2" height="18" fill={L.back} />}
          {b.windows.map((w, j) => w.on && <rect key={j} x={w.x} y={w.y} width="4" height="5" fill="#F1D9A6" opacity={0.55 * L.windows} />)}
        </g>
      ))}
      <rect y="380" width="400" height="220" fill={`url(#${id("haze")})`} />
      {/* front buildings */}
      {FRONT.map((b, i) => (
        <g key={`f${i}`}>
          <rect x={b.x} y={600 - b.h} width={b.w} height={b.h} fill={L.front[i % 3]} />
          {b.roof > 0.55 && <path d={`M${b.x} ${600 - b.h} L${b.x + b.w / 2} ${600 - b.h - 14} L${b.x + b.w} ${600 - b.h}Z`} fill={L.roof} />}
          {b.windows.map(
            (w, j) =>
              w.on && <rect key={j} x={w.x} y={w.y} width="4.5" height="5.5" rx="0.8" fill={L.windows > 0.5 ? "#F6C66B" : "#DCE6EC"} opacity={Math.min(1, L.windows > 0.5 ? L.windows : 0.35)} />
          )}
        </g>
      ))}
      {/* string lights, lit after dark */}
      <path d="M0 520 Q100 545 200 522 T400 528" fill="none" stroke={L.roof} strokeWidth="1" />
      {Array.from({ length: 16 }, (_, i) => {
        const x = 12 + i * 25;
        const y = 524 + Math.sin(i / 2.5) * 8 + 6;
        const lit = time === "evening" || time === "night";
        return <circle key={i} cx={x} cy={y} r="2.4" fill={lit ? (i % 4 === 0 ? "#E4573F" : "#FBE3A1") : "#E9DFC8"} opacity={lit ? 1 : 0.6} />;
      })}
    </svg>
  );
}
