// ─── The Nesci logo ─────────────────────────────────────────────────────────
//
// A fat, high-contrast serif "nesci" (Fraunces at its poster size). The dot
// on the i is a red map pin whose head is a tiny round map: streets, a park,
// and a spot that says "you are here". The big version (on the welcome
// screen) adds a dotted route curling under the word to the pin, and two
// small captions, like an old poster.
// tone: "light" for light screens, "dark"/"white" for dark ones.
// ────────────────────────────────────────────────────────────────────────────

let n = 0;

/** The pin: red teardrop with a little round map in its head */
export function MapPin({ className = "h-6 w-6", detail = true }: { className?: string; detail?: boolean }) {
  const id = `pinmap-${n++}`;
  return (
    <svg viewBox="0 0 40 52" className={className} aria-hidden="true">
      <defs>
        <clipPath id={id}>
          <circle cx="20" cy="19" r="12.5" />
        </clipPath>
      </defs>
      <path d="M20 1C10 1 2 8.8 2 18.6 2 32 20 51 20 51s18-19 18-32.4C38 8.8 30 1 20 1z" fill="#B83A2E" />
      <circle cx="20" cy="19" r="12.5" fill="#FAF5EA" />
      {detail && (
        <g clipPath={`url(#${id})`}>
          {/* park */}
          <path d="M6 24 Q12 18 18 26 T34 25 V34 H6Z" fill="#A9B27E" />
          {/* streets */}
          <path d="M4 14 L36 22 M12 4 L16 36 M26 4 L23 36 M4 28 L36 9" stroke="#C9B48E" strokeWidth="2" fill="none" />
          {/* river */}
          <path d="M4 32 Q14 27 22 31 T36 28" stroke="#8FB2CC" strokeWidth="2.6" fill="none" />
          {/* you are here */}
          <circle cx="20" cy="19" r="3.4" fill="#4F6B3E" stroke="#FAF5EA" strokeWidth="1.4" />
        </g>
      )}
    </svg>
  );
}

/** The square app icon (browser tab, home-screen icon) */
export function LogoMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <span className={`relative inline-grid place-items-center rounded-[28%] bg-gradient-to-br from-[#5E7D4A] to-[#2F4426] ${className}`} aria-hidden="true">
      <MapPin className="h-[66%] w-[66%]" />
    </span>
  );
}

const WORD = { fontVariationSettings: '"opsz" 144, "SOFT" 0, "WONK" 1' } as const;

export default function Logo({
  tone = "light",
  size = "sm",
  className = "",
}: {
  tone?: "light" | "dark" | "white";
  size?: "sm" | "lg";
  mark?: boolean;
  className?: string;
}) {
  const color = tone === "light" ? "text-ink" : tone === "white" ? "text-white" : "text-[#F3EBDD]";
  const big = size === "lg";
  return (
    <span className={`relative inline-flex flex-col ${color} ${className}`} aria-label="Nesci" role="img">
      <span
        className={`relative font-serif font-black leading-none tracking-[-0.035em] ${big ? "text-[88px] md:text-[120px]" : "text-[32px]"}`}
        style={WORD}
        aria-hidden="true"
      >
        nesc
        {/* dotless i, with the map pin standing where the dot goes */}
        <span className="relative">
          ı
          <MapPin className="absolute left-1/2 -translate-x-1/2 top-[0.07em] h-[0.42em] w-[0.33em] drop-shadow-[0_2px_2px_rgba(0,0,0,0.25)]" detail />
        </span>
        {big && (
          // a dotted route curling under the word, ending at the pin
          <svg viewBox="0 0 300 60" className="pointer-events-none absolute -bottom-[0.32em] left-[-0.1em] h-[0.5em] w-[2.6em]" aria-hidden="true">
            <path d="M4 18 C40 58 140 58 200 40 S276 10 262 -4" fill="none" stroke="currentColor" strokeWidth="3" strokeDasharray="2 9" strokeLinecap="round" opacity="0.8" />
            <circle cx="4" cy="18" r="6" fill="currentColor" />
          </svg>
        )}
      </span>
      {big && (
        <span className="mt-4 flex justify-between text-[10px] font-semibold uppercase tracking-[0.25em] opacity-90">
          <span>
            Things to do
            <br />
            near you
          </span>
          <span className="text-right">
            Worcester · Boston
            <br />
            New York
          </span>
        </span>
      )}
    </span>
  );
}
