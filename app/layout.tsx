import type { Metadata } from "next";
import localFont from "next/font/local";
import { Fraunces, Outfit } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";
import StillGoingPrompt from "@/components/StillGoingPrompt";

const geistSans = localFont({
  src: "./fonts/GeistVF.woff",
  variable: "--font-geist-sans",
  weight: "100 900",
});
const geistMono = localFont({
  src: "./fonts/GeistMonoVF.woff",
  variable: "--font-geist-mono",
  weight: "100 900",
});

// Display fonts: Outfit for bold headlines, Fraunces (serif) for the calendar
const outfit = Outfit({ subsets: ["latin"], variable: "--font-display", weight: ["500", "600", "700", "800"] });
// Variable, with the optical-size axis so big text gets the fat, high-contrast "poster" cut (logo)
const fraunces = Fraunces({ subsets: ["latin", "latin-ext"], variable: "--font-serif", axes: ["opsz", "SOFT", "WONK"] });

export const metadata: Metadata = {
  title: "Nesci — Find Your Next Event",
  description: "Discover live events near you with Nesci.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${geistSans.variable} ${geistMono.variable} ${outfit.variable} ${fraunces.variable} antialiased`}>
        <Navbar />
        {/* pb-20 leaves room for the bottom tab bar on phones */}
        <main className="min-h-screen pb-20 md:pb-0">{children}</main>
        <StillGoingPrompt />
      </body>
    </html>
  );
}
