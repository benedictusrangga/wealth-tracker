import "server-only";
import { createClient } from "@supabase/supabase-js";
import { supabaseUrl } from "../supabase/env";
import type { News } from "../news";
import type { AssetClass, Quote } from "./providers";
import { lookup, config } from "./policy";

export const shared = process.env.MARKET_MODE === "shared";

// Client terpisah tanpa cookie atau sesi pengguna. Jangan ekspor lewat Server Action.
export function marketDb() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw Error("Market storage not configured");
  return createClient(supabaseUrl, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

export async function readPrices(rows: { asset_class: AssetClass; symbol: string; price_mode: string }[]) {
  const result = new Map<string, Quote>();
  if (!shared) return result;
  const keys = [...new Set(rows.filter(h => h.price_mode === "auto" && h.asset_class !== "forex")
    .map(h => lookup(h.asset_class, h.symbol)))];
  for (let i = 0; i < keys.length; i += 60) {
    const { data } = await marketDb().from("market_prices")
      .select("lookup,price,currency,market_at,fetched_at,fresh_until")
      .in("lookup", keys.slice(i, i+60)).order("fetched_at", { ascending: false });
    for (const row of data ?? []) {
      if (!result.has(row.lookup)) result.set(row.lookup, {
        price: row.price, currency: row.currency, at: row.market_at ?? row.fetched_at,
        stale: Date.parse(row.fresh_until) <= Date.now(),
      });
    }
  }
  return result;
}

export async function readNews(topics: string[]) {
  const { data, error } = await marketDb().rpc("market_feed", { topics, model_config: config });
  if (error) return null;
  const feed = new Map<string, News[]>(topics.map(k => [k, []]));
  for (const n of data) feed.get(n.topic)?.push({
    title: n.title, source: n.publisher, at: n.published_at, url: n.url,
    analysis: n.summary ? { category: n.category, summary: n.summary } : undefined,
  });
  return feed;
}
