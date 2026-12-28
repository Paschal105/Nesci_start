// The Nesci logo: a green app icon (a cream map pin holding a red spark — "something's
// happening near you") next to the lowercase wordmark, whose i is dotted with
// the same red spark. tone: "light" for light screens, "dark"/"white" for dark ones.

const SPARK = "M12 0 C12.9 7 17 11.1 24 12 C17 12.9 12.9 17 12 24 C11.1 17 7 12.9 0 12 C7 11.1 11.1 7 12 0Z";

export function LogoMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="nesci-mark" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#5E7D4A" />
          <stop offset="1" stopColor="#2F4426" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="18" fill="url(#nesci-mark)" />
      <path d="M32 12c-9.4 0-17 7.3-17 16.5C15 40.5 32 53 32 53s17-12.5 17-24.5C49 19.3 41.4 12 32 12z" fill="#FAF5EA" />
      <path d={SPARK} fill="#B83A2E" transform="translate(23.5 20) scale(0.71)" />
    </svg>
  );
}

export default function Logo({ tone = "light", mark = true, className = "" }: { tone?: "light" | "dark" | "white"; mark?: boolean; className?: string }) {
  const text = tone === "light" ? "text-brand" : tone === "white" ? "text-white" : "text-[#F3EBDD]";
  return (
    <span className={`inline-flex items-center gap-2 ${className}`} aria-label="Nesci">
      {mark && <LogoMark className="h-8 w-8 shrink-0 drop-shadow-sm" />}
      <span className={`font-display text-[27px] font-extrabold leading-none tracking-[-0.04em] ${text}`} aria-hidden="true">
        nesc
        {/* The i is drawn by hand: a stem, with the red spark as its dot */}
        <span className="relative ml-[0.05em] inline-block h-[0.52em] w-[0.16em] rounded-[0.03em] bg-current align-baseline">
          <svg viewBox="0 0 24 24" className="absolute left-1/2 top-[-0.47em] h-[0.42em] w-[0.42em] -translate-x-1/2">
            <path d={SPARK} fill="#B83A2E" />
          </svg>
        </span>
      </span>
    </span>
  );
}
