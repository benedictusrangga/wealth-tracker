import type { Metadata, Viewport } from "next";
import { Geist, Instrument_Serif } from "next/font/google";
import "./globals.css";

const geist = Geist({ variable: "--font-geist", subsets: ["latin"] });
const serif = Instrument_Serif({ variable: "--font-serif", subsets: ["latin"], weight: "400" });

export const metadata: Metadata = {
  title: { default: "Wealth Tracker", template: "%s · Wealth Tracker" },
  description: "Kekayaan bersih, arus kas, utang, dan tujuan keuangan Anda di satu tempat yang tenang.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0e0f0d" },
  ],
};

// Dipasang sebelum halaman tergambar, agar saldo tidak sempat terlihat saat mode privat aktif.
const PRIVACY = `try{if(localStorage.getItem("wt-privat")==="1")document.documentElement.setAttribute("data-privat","")}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={`${geist.variable} ${serif.variable} antialiased`} suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: PRIVACY }} />
        {children}
      </body>
    </html>
  );
}
