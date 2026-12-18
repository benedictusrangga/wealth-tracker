import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Wealth Tracker",
    short_name: "Wealth",
    description: "Kekayaan bersih, arus kas, utang, dan tujuan keuangan Anda di satu tempat yang tenang.",
    lang: "id",
    start_url: "/",
    display: "standalone",
    background_color: "#f6f6ef",
    theme_color: "#f6f6ef",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
      { src: "/apple-icon.png", sizes: "180x180", type: "image/png" },
    ],
  };
}
