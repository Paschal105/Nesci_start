// ─── Calendar backgrounds ───────────────────────────────────────────────────
//
// Original night scenes drawn in code (no image files), so they're sharp at
// any size and cost almost nothing to load. People pick a favorite on the
// Calendar page; "Match the city" follows the city they're looking at.
// Windows are drawn with repeating patterns, not one shape per window.
// ────────────────────────────────────────────────────────────────────────────

import type { ReactElement } from "react";
import { CITIES } from "@/lib/interests";

export type SceneId = "nyc" | "boston" | "worcester" | "beach" | "mountains" | "aurora";

// "Match the city": the scene for whichever of our cities is closest
export function sceneForPlace(loc: { lat: number; lng: number }): SceneId {
  const near = [...CITIES].sort((a, b) => Math.hypot(a.lat - loc.lat, a.lng - loc.lng) - Math.hypot(b.lat - loc.lat, b.lng - loc.lng))[0];
  return near.label.startsWith("New York") ? "nyc" : near.label.startsWith("Boston") ? "boston" : "worcester";
}

export const SCENES: { id: SceneId; label: string }[] = [
  { id: "nyc", label: "New York" },
  { id: "boston", label: "Boston" },
  { id: "worcester", label: "Worcester" },
  { id: "beach", label: "Beach" },
  { id: "mountains", label: "Mountains" },
  { id: "aurora", label: "Northern lights" },
];

// Small seeded random, so every scene looks the same on every render
function rand(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

// A row of plain towers between x0 and x1, standing on `base`
function towers(seed: number, x0: number, x1: number, base: number, minH: number, maxH: number, fill: string, win: string) {
  const r = rand(seed);
  const out: ReactElement[] = [];
  for (let x = x0, i = 0; x < x1; i++) {
    const w = 34 + r() * 60;
    const h = minH + r() * (maxH - minH);
    out.push(
      <g key={`${seed}-${i}`}>
        <rect x={x} y={base - h} width={w} height={h + 2} fill={fill} />
        <rect x={x + 5} y={base - h + 10} width={w - 10} height={h - 14} fill={`url(#${win})`} />
        {r() > 0.8 && <rect x={x + w / 2 - 1.5} y={base - h - 26} width="3" height="26" fill={fill} />}
      </g>
    );
    x += w + r() * 8;
  }
  return out;
}

function Stars({ seed, n, maxY }: { seed: number; n: number; maxY: number }) {
  const r = rand(seed);
  return (
    <>
      {Array.from({ length: n }, (_, i) => (
        <circle key={i} cx={r() * 1600} cy={r() * maxY} r={r() * 1.6 + 0.4} fill="#FFF6E0" opacity={0.3 + r() * 0.6} />
      ))}
    </>
  );
}

// Shared window patterns: lit (warm) and dim
function WindowDefs({ p }: { p: string }) {
  return (
    <>
      <pattern id={`${p}-win`} width="12" height="16" patternUnits="userSpaceOnUse">
        <rect x="2" y="3" width="5" height="7" fill="#F6C66B" opacity="0.85" />
        <rect x="8" y="3" width="3" height="7" fill="#F6C66B" opacity="0.15" />
      </pattern>
      <pattern id={`${p}-win2`} width="14" height="18" patternUnits="userSpaceOnUse" patternTransform="translate(5 7)">
        <rect x="3" y="4" width="5" height="7" fill="#F1D9A6" opacity="0.35" />
        <rect x="9" y="4" width="3" height="7" fill="#F1D9A6" opacity="0.1" />
      </pattern>
    </>
  );
}

function Sky({ id, stops }: { id: string; stops: [number, string][] }) {
  return (
    <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
      {stops.map(([o, c]) => (
        <stop key={o} offset={o} stopColor={c} />
      ))}
    </linearGradient>
  );
}

// ── New York: One WTC, Empire State, Chrysler, Brooklyn Bridge over the river
function NewYork() {
  const p = "nyc";
  return (
    <>
      <defs>
        <Sky id={`${p}-sky`} stops={[[0, "#070A16"], [0.55, "#1A2140"], [0.82, "#4A3346"], [1, "#7A4A3C"]]} />
        <WindowDefs p={p} />
        <linearGradient id={`${p}-water`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1A1E33" />
          <stop offset="1" stopColor="#06070D" />
        </linearGradient>
      </defs>
      <rect width="1600" height="900" fill={`url(#${p}-sky)`} />
      <Stars seed={3} n={90} maxY={420} />
      <circle cx="1310" cy="150" r="46" fill="#F3EBDD" opacity="0.92" />
      <circle cx="1328" cy="140" r="44" fill="#141A33" opacity="0.35" />
      {/* far skyline */}
      {towers(11, -20, 1620, 740, 90, 260, "#1B2238", `${p}-win2`)}
      {/* One World Trade Center */}
      <polygon points="230,740 350,740 330,300 250,300" fill="#141A2C" />
      <polygon points="250,300 330,300 290,250" fill="#141A2C" />
      <rect x="288" y="150" width="4" height="100" fill="#141A2C" />
      <circle cx="290" cy="150" r="4" fill="#E4573F" />
      <rect x="262" y="320" width="56" height="400" fill={`url(#${p}-win2)`} opacity="0.8" />
      {/* Empire State Building */}
      <g fill="#121728">
        <rect x="640" y="400" width="150" height="342" />
        <rect x="665" y="330" width="100" height="72" />
        <rect x="685" y="280" width="60" height="52" />
        <rect x="700" y="240" width="30" height="42" />
        <polygon points="702,240 728,240 715,150" />
        <rect x="713" y="90" width="4" height="62" />
      </g>
      <circle cx="715" cy="90" r="4.5" fill="#E4573F" />
      <rect x="650" y="410" width="130" height="320" fill={`url(#${p}-win)`} opacity="0.7" />
      <rect x="672" y="338" width="86" height="60" fill={`url(#${p}-win)`} opacity="0.6" />
      {/* Chrysler Building */}
      <g fill="#131A2E">
        <rect x="930" y="360" width="80" height="382" />
        {[0, 1, 2, 3, 4].map((i) => (
          <path key={i} d={`M${936 + i * 7} ${360 - i * 22} A${34 - i * 7} ${34 - i * 7} 0 0 1 ${1004 - i * 7} ${360 - i * 22}Z`} />
        ))}
        <polygon points="963,260 977,260 970,190" />
      </g>
      {[0, 1, 2, 3].map((i) => (
        <path key={i} d={`M${942 + i * 7} ${352 - i * 22} A${28 - i * 7} ${28 - i * 7} 0 0 1 ${998 - i * 7} ${352 - i * 22}`} fill="none" stroke="#F6C66B" strokeWidth="2" opacity="0.7" />
      ))}
      <rect x="938" y="370" width="64" height="360" fill={`url(#${p}-win)`} opacity="0.65" />
      {/* near skyline */}
      {towers(29, -30, 1630, 760, 40, 170, "#0C1020", `${p}-win`)}
      {/* river with reflections */}
      <rect y="760" width="1600" height="140" fill={`url(#${p}-water)`} />
      {Array.from({ length: 40 }, (_, i) => {
        const r = rand(100 + i);
        return <rect key={i} x={r() * 1600} y={772 + r() * 110} width={20 + r() * 70} height="2" fill={r() > 0.3 ? "#F6C66B" : "#E4573F"} opacity={0.15 + r() * 0.35} />;
      })}
      {/* Brooklyn Bridge, foreground right */}
      <g fill="#07090F">
        <rect x="1080" y="780" width="560" height="10" />
        {[1180, 1480].map((x) => (
          <g key={x}>
            <path d={`M${x - 34} 900 V560 H${x + 34} V900 H${x + 12} V640 A12 18 0 0 0 ${x - 12} 640 V900Z`} />
            <rect x={x - 40} y="548" width="80" height="14" />
          </g>
        ))}
      </g>
      <g fill="none" stroke="#07090F" strokeWidth="2.5">
        <path d="M1050 690 Q1115 760 1146 560" />
        <path d="M1214 560 Q1330 740 1446 560" />
        <path d="M1514 560 Q1560 700 1640 720" />
      </g>
      <g stroke="#07090F" strokeWidth="1" opacity="0.8">
        {Array.from({ length: 22 }, (_, i) => {
          const x = 1220 + i * 10.5;
          const t = (x - 1214) / 232;
          const y = 560 + 4 * 180 * t * (1 - t) * 0.92;
          return <line key={i} x1={x} y1={y} x2={x} y2="780" />;
        })}
      </g>
    </>
  );
}

// ── Boston: Zakim Bridge, Prudential, Hancock, brownstones on the harbor
function Boston() {
  const p = "bos";
  return (
    <>
      <defs>
        <Sky id={`${p}-sky`} stops={[[0, "#08101A"], [0.6, "#1C2A3A"], [0.85, "#3F3A40"], [1, "#6B4A3A"]]} />
        <WindowDefs p={p} />
      </defs>
      <rect width="1600" height="900" fill={`url(#${p}-sky)`} />
      <Stars seed={5} n={80} maxY={400} />
      <circle cx="260" cy="170" r="40" fill="#F3EBDD" opacity="0.9" />
      {towers(17, -20, 1620, 720, 70, 210, "#1A2433", `${p}-win2`)}
      {/* Prudential */}
      <rect x="760" y="250" width="90" height="472" fill="#131B27" />
      <rect x="802" y="150" width="6" height="100" fill="#131B27" />
      <circle cx="805" cy="150" r="4" fill="#E4573F" />
      <rect x="768" y="262" width="74" height="450" fill={`url(#${p}-win)`} opacity="0.6" />
      {/* Hancock: slim blue glass */}
      <polygon points="900,722 965,722 965,230 900,250" fill="#1E3550" />
      <polygon points="900,250 965,230 965,722 935,722" fill="#2C4A6B" opacity="0.6" />
      {/* Zakim Bridge */}
      <g stroke="#E9E3D6" opacity="0.85">
        {[1150, 1420].map((x) => (
          <g key={x}>
            <path d={`M${x - 26} 760 L${x} 470 L${x + 26} 760`} fill="none" strokeWidth="5" />
            {Array.from({ length: 10 }, (_, i) => (
              <g key={i} strokeWidth="1">
                <line x1={x} y1={490 + i * 6} x2={x - 40 - i * 22} y2="740" />
                <line x1={x} y1={490 + i * 6} x2={x + 40 + i * 22} y2="740" />
              </g>
            ))}
          </g>
        ))}
        <line x1="980" y1="742" x2="1640" y2="742" strokeWidth="6" />
      </g>
      {/* harbor */}
      <rect y="760" width="1600" height="140" fill="#070B12" />
      {Array.from({ length: 30 }, (_, i) => {
        const r = rand(300 + i);
        return <rect key={i} x={r() * 1600} y={775 + r() * 100} width={20 + r() * 60} height="2" fill="#F6C66B" opacity={0.15 + r() * 0.3} />;
      })}
      {/* brownstones, foreground left */}
      {Array.from({ length: 6 }, (_, i) => {
        const x = -10 + i * 120;
        const h = 280 + (i % 3) * 30;
        return (
          <g key={i}>
            <rect x={x} y={900 - h} width="118" height={h} fill={i % 2 ? "#2A1A14" : "#33201A"} />
            <rect x={x} y={900 - h - 10} width="118" height="10" fill="#1C110D" />
            <path d={`M${x + 14} ${900 - h + 40} h36 v170 h-36z`} fill="#1C110D" />
            {[0, 1, 2].map((row) => (
              <g key={row}>
                <rect x={x + 20} y={900 - h + 50 + row * 55} width="24" height="34" rx="2" fill="#F6C66B" opacity={(i + row) % 3 ? 0.85 : 0.2} />
                <rect x={x + 70} y={900 - h + 50 + row * 55} width="24" height="34" rx="2" fill="#F6C66B" opacity={(i + row) % 2 ? 0.75 : 0.15} />
              </g>
            ))}
          </g>
        );
      })}
    </>
  );
}

// ── Worcester: City Hall clock tower, steeples, triple-deckers on the hills
function Worcester() {
  const p = "wor";
  return (
    <>
      <defs>
        <Sky id={`${p}-sky`} stops={[[0, "#0A0F0B"], [0.55, "#1F2B1E"], [0.82, "#4A4430"], [1, "#7A5A3A"]]} />
        <WindowDefs p={p} />
      </defs>
      <rect width="1600" height="900" fill={`url(#${p}-sky)`} />
      <Stars seed={8} n={110} maxY={450} />
      <circle cx="1250" cy="190" r="42" fill="#F3EBDD" opacity="0.9" />
      <path d="M0 640 Q300 540 620 610 T1200 580 T1600 600 V900 H0Z" fill="#18221A" />
      {towers(23, 300, 1300, 700, 60, 180, "#1A2219", `${p}-win2`)}
      {/* City Hall */}
      <g fill="#141A14">
        <rect x="660" y="560" width="280" height="160" />
        <rect x="770" y="300" width="60" height="270" />
        <polygon points="764,300 836,300 800,230" />
        <rect x="798" y="196" width="4" height="36" />
      </g>
      <circle cx="800" cy="350" r="20" fill="#F3E3C3" opacity="0.9" />
      <path d="M800 350 V336 M800 350 H811" stroke="#141A14" strokeWidth="2.5" />
      <rect x="672" y="580" width="256" height="120" fill={`url(#${p}-win)`} opacity="0.7" />
      {/* steeples */}
      {[420, 1120].map((x) => (
        <g key={x} fill="#121812">
          <rect x={x - 22} y="520" width="44" height="200" />
          <polygon points={`${x - 26},520 ${x + 26},520 ${x},390`} />
          <rect x={x - 1.5} y="360" width="3" height="32" />
        </g>
      ))}
      {/* triple-deckers, foreground */}
      {Array.from({ length: 9 }, (_, i) => {
        const x = -40 + i * 190;
        return (
          <g key={i}>
            <rect x={x} y="660" width="150" height="240" fill={i % 2 ? "#2B2418" : "#24291B"} />
            <polygon points={`${x - 8},660 ${x + 158},660 ${x + 75},610`} fill="#1A1710" />
            {[0, 1, 2].map((row) => (
              <g key={row}>
                <rect x={x + 18} y={690 + row * 70} width="30" height="38" rx="2" fill="#F6C66B" opacity={(i + row) % 3 ? 0.85 : 0.2} />
                <rect x={x + 100} y={690 + row * 70} width="30" height="38" rx="2" fill="#F6C66B" opacity={(i * 2 + row) % 3 ? 0.7 : 0.15} />
                <rect x={x - 4} y={730 + row * 70} width="158" height="4" fill="#1A1710" />
              </g>
            ))}
          </g>
        );
      })}
      {/* string lights */}
      <path d="M0 640 Q400 690 800 650 T1600 660" fill="none" stroke="#0E120C" strokeWidth="1.5" />
      {Array.from({ length: 30 }, (_, i) => (
        <circle key={i} cx={20 + i * 54} cy={652 + Math.sin(i / 3) * 16} r="3.5" fill={i % 4 === 0 ? "#E4573F" : "#FBE3A1"} />
      ))}
    </>
  );
}

// ── Beach at night: moon path on the sea, palms
function Beach() {
  const p = "bch";
  return (
    <>
      <defs>
        <Sky id={`${p}-sky`} stops={[[0, "#06101A"], [0.6, "#14304A"], [1, "#3A5568"]]} />
        <linearGradient id={`${p}-sea`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#123048" />
          <stop offset="1" stopColor="#061520" />
        </linearGradient>
      </defs>
      <rect width="1600" height="900" fill={`url(#${p}-sky)`} />
      <Stars seed={13} n={140} maxY={520} />
      <circle cx="820" cy="250" r="70" fill="#F7EEDC" />
      <circle cx="820" cy="250" r="120" fill="#F7EEDC" opacity="0.08" />
      <rect y="560" width="1600" height="340" fill={`url(#${p}-sea)`} />
      {Array.from({ length: 34 }, (_, i) => {
        const y = 575 + i * 7.5;
        const w = 40 + i * 9;
        return <rect key={i} x={820 - w / 2 + ((i * 37) % 30) - 15} y={y} width={w} height="2.5" fill="#F7EEDC" opacity={0.5 - i * 0.012} />;
      })}
      <path d="M0 790 Q400 760 800 800 T1600 780 V900 H0Z" fill="#1E1A14" />
      {[[180, 800, 1], [300, 810, 0.8], [1420, 795, 1.1]].map(([x, y, s]) => (
        <g key={x} transform={`translate(${x} ${y}) scale(${s})`} fill="#07090C">
          <path d="M0 0 Q14 -150 40 -300 L46 -298 Q22 -150 10 0Z" />
          {[-150, -100, -40, 20, 80, 140].map((a) => (
            <path key={a} d="M43 -300 q70 -10 120 40 q-60 -25 -120 -32z" transform={`rotate(${a} 43 -300)`} />
          ))}
        </g>
      ))}
    </>
  );
}

// ── Mountains: layered ridges, stars, a still lake with pines
function Mountains() {
  const p = "mtn";
  return (
    <>
      <defs>
        <Sky id={`${p}-sky`} stops={[[0, "#05080F"], [0.6, "#1A2336"], [1, "#4C4A55"]]} />
      </defs>
      <rect width="1600" height="900" fill={`url(#${p}-sky)`} />
      <Stars seed={21} n={220} maxY={520} />
      <path d="M0 600 L180 420 L320 520 L520 300 L700 480 L880 350 L1080 520 L1260 380 L1450 500 L1600 420 V900 H0Z" fill="#2A3042" />
      <path d="M520 300 L560 340 L540 345 L500 330Z M880 350 L910 380 L870 380Z M1260 380 L1290 410 L1250 410Z" fill="#E8E4DA" opacity="0.7" />
      <path d="M0 650 L240 520 L430 620 L640 500 L860 630 L1100 520 L1320 640 L1600 540 V900 H0Z" fill="#1A1F2C" />
      <rect y="700" width="1600" height="200" fill="#0D111A" />
      <path d="M0 700 L240 790 L430 730 L640 800 L860 720 L1100 790 L1320 715 L1600 780 V700Z" fill="#1A1F2C" opacity="0.35" />
      {Array.from({ length: 26 }, (_, i) => {
        const x = i * 64 + ((i * 13) % 20);
        const h = 70 + ((i * 29) % 60);
        return <polygon key={i} points={`${x},710 ${x + 16},${710 - h} ${x + 32},710`} fill="#06080C" />;
      })}
    </>
  );
}

// ── Northern lights over a dark horizon
function Aurora() {
  const p = "aur";
  return (
    <>
      <defs>
        <Sky id={`${p}-sky`} stops={[[0, "#03060B"], [0.7, "#0B1A1E"], [1, "#16302C"]]} />
        <linearGradient id={`${p}-band`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7FE0B0" stopOpacity="0" />
          <stop offset="0.6" stopColor="#7FE0B0" stopOpacity="0.55" />
          <stop offset="1" stopColor="#7FE0B0" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${p}-band2`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#C77DD8" stopOpacity="0" />
          <stop offset="0.7" stopColor="#C77DD8" stopOpacity="0.35" />
          <stop offset="1" stopColor="#C77DD8" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect width="1600" height="900" fill={`url(#${p}-sky)`} />
      <Stars seed={34} n={240} maxY={700} />
      <path d="M-50 380 C300 200 600 460 900 280 S1400 300 1650 180 L1650 480 C1400 560 1100 420 850 560 S300 520 -50 620Z" fill={`url(#${p}-band)`} />
      <path d="M-50 300 C350 160 700 360 1000 220 S1450 260 1650 120 L1650 300 C1350 380 1050 300 800 400 S250 380 -50 460Z" fill={`url(#${p}-band2)`} />
      <path d="M0 760 Q400 720 800 750 T1600 730 V900 H0Z" fill="#05080A" />
      {Array.from({ length: 30 }, (_, i) => {
        const x = i * 56;
        const h = 40 + ((i * 17) % 50);
        return <polygon key={i} points={`${x},760 ${x + 14},${760 - h} ${x + 28},760`} fill="#020405" />;
      })}
    </>
  );
}

const DRAW: Record<SceneId, () => ReactElement> = {
  nyc: NewYork,
  boston: Boston,
  worcester: Worcester,
  beach: Beach,
  mountains: Mountains,
  aurora: Aurora,
};

export default function Backdrop({ scene, className = "" }: { scene: SceneId; className?: string }) {
  const Draw = DRAW[scene];
  return (
    <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" className={className} aria-hidden="true">
      <Draw />
    </svg>
  );
}
