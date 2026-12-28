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

export default function CityScene({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 400 600" preserveAspectRatio="xMidYMax slice" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2F3A26" />
          <stop offset="0.38" stopColor="#7C6A45" />
          <stop offset="0.62" stopColor="#E7C99A" />
          <stop offset="0.8" stopColor="#F6E7CC" />
        </linearGradient>
        <radialGradient id="glow" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#F3B27A" stopOpacity="0.9" />
          <stop offset="1" stopColor="#F3B27A" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="haze" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#F6E7CC" stopOpacity="0" />
          <stop offset="1" stopColor="#F6E7CC" stopOpacity="0.55" />
        </linearGradient>
      </defs>
      <rect width="400" height="600" fill="url(#sky)" />
      {/* stars */}
      {[[40, 40], [120, 70], [300, 30], [350, 95], [210, 50], [80, 120], [260, 110]].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="1.2" fill="#FAF5EA" opacity="0.7" />
      ))}
      {/* sun */}
      <circle cx="270" cy="345" r="120" fill="url(#glow)" />
      <circle cx="270" cy="345" r="46" fill="#B83A2E" />
      <circle cx="270" cy="345" r="46" fill="#D9653E" opacity="0.55" />
      {/* hills */}
      <path d="M0 430 Q90 380 180 420 T400 400 V600 H0Z" fill="#8E8A5E" opacity="0.55" />
      {/* back buildings */}
      {BACK.map((b, i) => (
        <g key={`b${i}`}>
          <rect x={b.x} y={560 - b.h} width={b.w} height={b.h + 40} fill="#5C5A3E" />
          {b.roof > 0.7 && <rect x={b.x + b.w / 2 - 1} y={560 - b.h - 18} width="2" height="18" fill="#5C5A3E" />}
          {b.windows.map((w, j) => w.on && <rect key={j} x={w.x} y={w.y} width="4" height="5" fill="#F1D9A6" opacity="0.55" />)}
        </g>
      ))}
      <rect y="380" width="400" height="220" fill="url(#haze)" />
      {/* front buildings */}
      {FRONT.map((b, i) => (
        <g key={`f${i}`}>
          <rect x={b.x} y={600 - b.h} width={b.w} height={b.h} fill={i % 3 === 0 ? "#3F2E1F" : i % 3 === 1 ? "#2E3A24" : "#4A3725"} />
          {b.roof > 0.55 && <path d={`M${b.x} ${600 - b.h} L${b.x + b.w / 2} ${600 - b.h - 14} L${b.x + b.w} ${600 - b.h}Z`} fill="#2A2118" />}
          {b.windows.map((w, j) => w.on && <rect key={j} x={w.x} y={w.y} width="4.5" height="5.5" rx="0.8" fill="#F6C66B" />)}
        </g>
      ))}
      {/* a few string lights across the street */}
      <path d="M0 520 Q100 545 200 522 T400 528" fill="none" stroke="#2A2118" strokeWidth="1" />
      {Array.from({ length: 16 }, (_, i) => {
        const x = 12 + i * 25;
        const y = 524 + Math.sin(i / 2.5) * 8 + 6;
        return <circle key={i} cx={x} cy={y} r="2.4" fill={i % 4 === 0 ? "#E4573F" : "#FBE3A1"} />;
      })}
    </svg>
  );
}
