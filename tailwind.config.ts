import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Change the app's look here — every component uses these names
        // Earthy and welcoming: olive green, light brown, cream, white, a touch of red.
        // All text colors pass WCAG AA contrast (4.5:1) on cream, white and sand.
        brand: "#4F6B3E", // olive green — buttons, headings, dates
        accent: "#85603A", // light brown / caramel — links, hovers, "free" tags
        pop: "#B83A2E", // the touch of red — Going, Today, live/soon badges
        alert: "#B83A2E", // error messages
        cream: "#FAF5EA", // page background
        surface: "#FFFFFF", // cards and panels
        sand: "#F1E8D6", // inputs, selected and hovered items
        line: "#E2D6BF", // borders and dividers
        ink: "#2E2A22", // main text
        muted: "#6F6553", // secondary text
      },
      fontFamily: {
        sans: ["var(--font-geist-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-geist-mono)", "monospace"],
      },
    },
  },
  plugins: [],
};
export default config;
