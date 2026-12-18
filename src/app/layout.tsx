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
    { media: "(prefers-color-scheme: light)", color: "#f6f6ef" },
    { media: "(prefers-color-scheme: dark)", color: "#0d1917" },
  ],
};

// Dipasang sebelum halaman tergambar, agar saldo tidak sempat terlihat saat mode privat aktif.
const PRIVACY = `try{const t=localStorage.getItem("wt-theme");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t;if(localStorage.getItem("wt-privat")==="1")document.documentElement.setAttribute("data-privat","")}catch(e){}`;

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
