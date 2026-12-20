import "server-only";
import { cache } from "react";
import { cacheLife } from "next/cache";
import { convert } from "./finance";
import { fetchRates, fetchQuote, type AssetClass, type Quote } from "./market/providers";
import { marketDb, shared } from "./market/store";
import { lookup } from "./market/policy";

export type { AssetClass, Quote };

const RETRY = { stale: 30, revalidate: 60, expire: 360 };

async function directRates() {
  "use cache";
  const fx = await fetchRates();
  if (fx) cacheLife("hours");
  else cacheLife(RETRY);
  return fx;
}

export const getRates = cache(async (): Promise<(NonNullable<Awaited<ReturnType<typeof fetchRates>>> & { stale?: boolean }) | null> => {
  if (!shared) return directRates();
  const { data } = await marketDb().from("market_prices").select("rates,market_at,fresh_until")
    .eq("lookup", lookup("forex","USD")).maybeSingle();
  return data && { rates: data.rates, at: data.market_at, stale: Date.parse(data.fresh_until) <= Date.now() };
});

async function directQuote(kind: Exclude<AssetClass, "forex">, symbol: string) {
  "use cache";
  const quote = await fetchQuote(kind, symbol);
  cacheLife(quote ? { stale: 60, revalidate: 300, expire: 3600 } : RETRY);
  return quote;
}

export async function getQuote(
  kind: AssetClass, symbol: string, currency: string, fx: Awaited<ReturnType<typeof getRates>>,
  prices: Map<string, Quote>,
): Promise<Quote | null> {
  if (kind === "forex") {
    const price = convert(1, symbol, currency, fx?.rates ?? null);
    return price === null || !fx ? null : { price, currency, at: fx.at, stale: fx.stale };
  }
  const quote: Quote | null | undefined = shared ? prices.get(lookup(kind, symbol)) : await directQuote(kind, symbol);
  if (!quote) return null;
  const price = convert(quote.price, quote.currency, currency, fx?.rates ?? null);
  return price === null ? null : { price, currency, at: quote.at, stale: quote.stale || (currency !== quote.currency && fx?.stale) };
}
