import "server-only";
import { cacheLife } from "next/cache";
import { z } from "zod";
import { convert, type Rates } from "./finance";

export type AssetClass = "forex" | "stock_global" | "stock_id" | "crypto" | "gold";
export type Quote = { price: number; currency: string; at: string };

const OUNCE_GRAMS = 31.1034768;

/** null pada semua kegagalan; pemanggil memakai harga terakhir yang tersimpan. */
async function getJson<T>(url: string, schema: z.ZodType<T>): Promise<T | null> {
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": "Mozilla/5.0" },
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) return null;
    return schema.safeParse(await res.json()).data ?? null;
  } catch {
    return null;
  }
}

// Kegagalan hanya disimpan sebentar supaya cepat dicoba lagi.
const RETRY = { stale: 30, revalidate: 60, expire: 360 };

const fxSchema = z.object({ time_last_update_unix: z.number(), rates: z.record(z.string(), z.number().positive()) });

export async function getRates(): Promise<{ rates: Rates; at: string } | null> {
  "use cache";
  const data = await getJson("https://open.er-api.com/v6/latest/USD", fxSchema);
  if (data) cacheLife("hours");
  else cacheLife(RETRY);
  return data && { rates: data.rates, at: new Date(data.time_last_update_unix * 1000).toISOString() };
}

const yahooSchema = z.object({
  chart: z.object({
    result: z.array(z.object({
      meta: z.object({
        regularMarketPrice: z.number().positive(),
        currency: z.string(),
        regularMarketTime: z.number(),
      }),
    })).min(1),
  }),
});

async function yahoo(symbol: string): Promise<Quote | null> {
  const data = await getJson(
    `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?range=1d&interval=1d`,
    yahooSchema,
  );
  if (!data) return null;
  const { regularMarketPrice, currency, regularMarketTime } = data.chart.result[0].meta;
  const at = new Date(regularMarketTime * 1000).toISOString();
  // Bursa London memakai pence.
  return currency === "GBp"
    ? { price: regularMarketPrice / 100, currency: "GBP", at }
    : { price: regularMarketPrice, currency, at };
}

const indodaxSchema = z.object({
  ticker: z.object({ last: z.coerce.number().positive(), server_time: z.number() }),
});

async function crypto(symbol: string): Promise<Quote | null> {
  const data = await getJson(`https://indodax.com/api/ticker/${symbol.toLowerCase()}idr`, indodaxSchema);
  if (data) {
    return { price: data.ticker.last, currency: "IDR", at: new Date(data.ticker.server_time * 1000).toISOString() };
  }
  return yahoo(`${symbol}-USD`);
}

async function getMarketQuote(assetClass: Exclude<AssetClass, "forex">, symbol: string): Promise<Quote | null> {
  "use cache";
  let quote: Quote | null;
  if (assetClass === "crypto") quote = await crypto(symbol);
  else if (assetClass === "gold") {
    quote = await yahoo("GC=F");
    if (quote) quote = { ...quote, price: quote.price / OUNCE_GRAMS };
  } else quote = await yahoo(assetClass === "stock_id" ? `${symbol}.JK` : symbol);
  cacheLife(quote ? { stale: 60, revalidate: 300, expire: 3600 } : RETRY);
  return quote;
}

/** Harga dalam mata uang aset. Emas per gram. */
export async function getQuote(
  assetClass: AssetClass, symbol: string, currency: string, fx: Awaited<ReturnType<typeof getRates>>,
): Promise<Quote | null> {
  if (assetClass === "forex") {
    const price = convert(1, symbol, currency, fx?.rates ?? null);
    return price === null || !fx ? null : { price, currency, at: fx.at };
  }
  const quote = await getMarketQuote(assetClass, symbol);
  if (!quote) return null;
  const price = convert(quote.price, quote.currency, currency, fx?.rates ?? null);
  return price === null ? null : { price, currency, at: quote.at };
}
