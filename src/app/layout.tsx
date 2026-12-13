import type { Metadata } from "next";
import { IBM_Plex_Sans } from "next/font/google";
import "./globals.css";

const plex = IBM_Plex_Sans({ variable: "--font-plex", subsets: ["latin"], weight: ["400", "500", "600"] });

export const metadata: Metadata = {
  title: { default: "Wealth Tracker", template: "%s | Wealth Tracker" },
  description: "Pantau kekayaan, arus kas, dan tujuan keuangan.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={`${plex.variable} antialiased`}>
      <body>{children}</body>
    </html>
  );
}
