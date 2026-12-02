import type { Metadata, Viewport } from "next";
import { Amiri, DM_Sans, Fraunces, Noto_Kufi_Arabic, Noto_Sans_Arabic } from "next/font/google";
import "./globals.css";

const sans = DM_Sans({ subsets: ["latin"], variable: "--font-sans", display: "swap" });
const serif = Fraunces({ subsets: ["latin"], style: ["normal", "italic"], variable: "--font-serif", display: "swap" });
/** the restaurant's name in Arabic, at the foot of the page */
const arabic = Noto_Kufi_Arabic({ subsets: ["arabic"], weight: ["800"], variable: "--font-arabic", display: "swap", preload: false });
/** the whole page when it is read in Arabic: a sans for the text, a naskh for the titles */
const arSans = Noto_Sans_Arabic({ subsets: ["arabic"], weight: ["400", "500", "700"], variable: "--font-ar-sans", display: "swap", preload: false });
const arSerif = Amiri({ subsets: ["arabic"], weight: ["400", "700"], variable: "--font-ar-serif", display: "swap", preload: false });

export const metadata: Metadata = {
  title: "Dar Al Achab | Restaurant de poisson à Rabat",
  description: "Restaurant Dar Al Achab — cuisine marocaine traditionnelle de la mer à Rabat. Menu complet à 220 DH : soupe de poisson, tajine aux épinards, poisson grillé au feu de bois, dessert et jus maison.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#241a0c" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={`${sans.variable} ${serif.variable} ${arabic.variable} ${arSans.variable} ${arSerif.variable}`} suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
