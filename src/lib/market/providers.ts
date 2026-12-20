import "server-only";
import { z } from "zod";
import type { Rates } from "../finance";

export type AssetClass = "forex" | "stock_global" | "stock_id" | "crypto" | "gold";
export type Quote = { price: number; currency: string; at: string; stale?: boolean };

const OUNCE_GRAMS = 31.1034768;

/** null pada semua kegagalan; pemanggil memakai harga terakhir yang tersimpan. */
async function getJson<T>(url: string, schema: z.ZodType<T>): Promise<T | null> {
  try {
    const res = await fetch(url, {
      cache: "no-store", headers: { "User-Agent": "Mozilla/5.0" },
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) return null;
    return schema.safeParse(await res.json()).data ?? null;
  } catch {
    return null;
  }
}

const fxSchema = z.object({ time_last_update_unix: z.number(), rates: z.record(z.string(), z.number().positive()) });

export async function fetchRates(): Promise<{ rates: Rates; at: string } | null> {
  const data = await getJson("https://open.er-api.com/v6/latest/USD", fxSchema);
  return data && { rates: data.rates, at: new Date(data.time_last_update_unix * 1000).toISOString() };
}

const yahooSchema = z.object({
  chart: z.object({
    result: z.array(z.object({
      meta: z.object({
        symbol: z.string(), exchangeName: z.string().min(1),
        regularMarketPrice: z.number().positive(),
        currency: z.string(),
        regularMarketTime: z.number(),
      }),
    })).min(1),
  }),
});

async function yahoo(symbol: string): Promise<MarketQuote | null> {
  const data = await getJson(
    `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?range=1d&interval=1d`,
    yahooSchema,
  );
  if (!data) return null;
  const { regularMarketPrice, currency, regularMarketTime, symbol: id, exchangeName } = data.chart.result[0].meta;
  if (id.toUpperCase() !== symbol || regularMarketTime <= 0 || regularMarketTime > Date.now()/1000 + 300) return null;
  const source = { provider: "yahoo", provider_id: symbol, venue: exchangeName };
  const at = new Date(regularMarketTime * 1000).toISOString();
  // Bursa London memakai pence.
  return currency === "GBp"
    ? { ...source, price: regularMarketPrice / 100, currency: "GBP", at }
    : { ...source, price: regularMarketPrice, currency, at };
}

const indodaxSchema = z.object({
  ticker: z.object({ last: z.coerce.number().positive(), server_time: z.number() }),
});

type MarketQuote = Quote & { provider: string; provider_id: string; venue: string };

async function crypto(symbol: string, fallback: boolean): Promise<MarketQuote | null> {
  const data = await getJson(`https://indodax.com/api/ticker/${symbol.toLowerCase()}idr`, indodaxSchema);
  if (data && data.ticker.server_time > 0 && data.ticker.server_time <= Date.now()/1000+300) {
    return { provider: "indodax", provider_id: symbol + "IDR", venue: "INDODAX", price: data.ticker.last, currency: "IDR", at: new Date(data.ticker.server_time * 1000).toISOString() };
  }
  return fallback ? yahoo(`${symbol}-USD`) : null;
}

export async function fetchQuote(assetClass: Exclude<AssetClass, "forex">, symbol: string, fallback = true) {
  if (assetClass === "crypto") return crypto(symbol, fallback);
  if (assetClass === "gold") {
    const quote = await yahoo("GC=F");
    return quote?.currency === "USD" ? { ...quote, price: quote.price / OUNCE_GRAMS } : null;
  }
  if (assetClass === "stock_id") {
    const quote = await yahoo(symbol + ".JK");
    return quote?.currency === "IDR" && quote.venue === "JKT" ? { ...quote, venue: "XIDX" } : null;
  }
  return yahoo(symbol);
}
