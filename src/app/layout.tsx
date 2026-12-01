import type { Metadata, Viewport } from "next";
import { DM_Sans, Fraunces } from "next/font/google";
import "./globals.css";

const sans = DM_Sans({ subsets: ["latin"], variable: "--font-sans", display: "swap" });
const serif = Fraunces({ subsets: ["latin"], style: ["normal", "italic"], variable: "--font-serif", display: "swap" });

export const metadata: Metadata = {
  title: "Dar Al Achab | Restaurant de poisson à Rabat",
  description: "Restaurant Dar Al Achab — cuisine marocaine traditionnelle de la mer à Rabat. Menu complet à 200 DH : soupe de poisson, tajine aux épinards, poisson grillé au feu de bois, dessert et jus maison.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#241a0c" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={`${sans.variable} ${serif.variable}`}>
      <body>{children}</body>
    </html>
  );
}
