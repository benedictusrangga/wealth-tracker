import { createHash } from "node:crypto";
import type { AssetClass } from "./providers";

export const QUERY = {
  stock_id: (s: string) => `saham ${s}`,
  stock_global: (s: string) => `${s} stock`,
  crypto: (s: string) => `${s} kripto`,
  gold: () => "harga emas",
  forex: (s: string) => `kurs ${s} rupiah`,
};

export function lookup(kind: AssetClass, symbol: string) {
  switch (kind) {
    case "stock_id": return "stock_id:XIDX:yahoo:" + symbol + ".JK:IDR";
    case "stock_global": return "stock_global:yahoo:" + symbol;
    case "gold": return "gold:yahoo:GC=F:USD:g";
    case "crypto": return "crypto:INDODAX:" + symbol + ":IDR";
    case "forex": return "forex:open-er-api:USD";
  }
}

const day = 86400000;
export function schedule(kind: AssetClass | "news", now: number, holidays = "") {
  if (kind !== "stock_id") {
    const interval = kind === "news" ? day / 4 : day;
    const start = Math.floor(now / interval) * interval;
    return { slot: new Date(start).toISOString(), until: new Date(start + interval).toISOString() };
  }
  // 17.30 WIB. Cari sesi terakhir dan sesi berikutnya setelah libur.
  const closed = new Set(holidays.split(",").map(s => s.trim()));
  const trading = (date: Date) => ![0,6].includes(date.getUTCDay()) && !closed.has(date.toISOString().slice(0,10));
  const cutoff = 10.5 * 3600000;
  const start = new Date(Math.floor((now - cutoff) / day) * day + cutoff);
  while (!trading(start)) start.setUTCDate(start.getUTCDate()-1);
  const next = new Date(start);
  do next.setUTCDate(next.getUTCDate()+1); while (!trading(next));
  return { slot: start.toISOString(), until: next.toISOString() };
}

export const hash = (s: string) => createHash("sha256").update(s).digest("hex");
export function canonical(link: string) {
  const url = new URL(link);
  if (url.protocol !== "https:" || url.username || url.password) throw Error("Invalid news URL");
  url.hash = "";
  for (const key of [...url.searchParams.keys()]) {
    if (/^(utm_|fbclid$|gclid$)/i.test(key)) url.searchParams.delete(key);
  }
  return url.href;
}

export const model = "gemini-3.5-flash-lite";
export const config = model + ":id-headline-v1";

