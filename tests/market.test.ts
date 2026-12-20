import { afterEach, expect, it, vi } from "vitest";
import { canonical, lookup, schedule } from "@/lib/market/policy";
import { fetchQuote } from "@/lib/market/providers";

vi.mock("server-only", () => ({}));
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.resetModules();
});

it("rolls IDX over at 17:30 Jakarta, skipping weekends and configured holidays", () => {
  const at = (iso: string) => schedule("stock_id",Date.parse(iso),"2026-12-21");
  expect(at("2026-12-18T10:29Z").slot).toBe("2026-12-17T10:30:00.000Z");
  expect(at("2026-12-18T10:30Z")).toEqual({
    slot: "2026-12-18T10:30:00.000Z", until:"2026-12-22T10:30:00.000Z",
  });
  expect(at("2026-12-21T12:00Z")).toEqual(at("2026-12-19T12:00Z"));
  expect(schedule("news",Date.parse("2026-12-19T09:00Z")).until).toBe("2026-12-19T12:00:00.000Z");
});

it("preserves meaningful article parameters and separates instruments", () => {
  expect(canonical("https://example.org/a?id=1&utm_source=x#logo")).toBe("https://example.org/a?id=1");
  expect(() => canonical("javascript:alert(1)")).toThrow();
  expect(lookup("stock_id","ABC")).not.toEqual(lookup("stock_global","ABC"));
});

it("validates Yahoo's provider symbol, currency, venue, and positive price", async () => {
  const meta = { symbol:"BBCA.JK", currency:"IDR", exchangeName:"JKT", regularMarketPrice:9000, regularMarketTime:1700000000 };
  const mock = vi.fn(async () => Response.json({chart:{result:[{meta}]}}));
  vi.stubGlobal("fetch", mock);
  expect(await fetchQuote("stock_id","BBCA")).toMatchObject({provider:"yahoo", venue:"XIDX",price:9000});
  expect(await fetchQuote("stock_id","BBRI")).toBeNull();
  meta.currency = "USD";
  expect(await fetchQuote("stock_id","BBCA")).toBeNull();
  meta.currency = "IDR";
  meta.exchangeName = "NYQ";
  expect(await fetchQuote("stock_id","BBCA")).toBeNull();
  meta.exchangeName = "JKT";
  meta.regularMarketPrice = 0;
  expect(await fetchQuote("stock_id","BBCA")).toBeNull();
});

function setup() {
  vi.stubEnv("MARKET_MODE","shared");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL","https://db.example.org");
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY","test");
  vi.stubEnv("MARKET_CRON_SECRET","a".repeat(32));
  vi.stubEnv("MARKET_FREE_GEMINI_KEY","test");
  vi.stubEnv("MARKET_SOURCES","yahoo,rss,ai");
}

it("rejects untrusted refreshes and never sends a user request to providers on cache miss", async () => {
  setup();
  const mock = vi.fn(async () => Response.json([]));
  vi.stubGlobal("fetch",mock);
  const { POST } = await import("@/app/api/internal/market-refresh/route");
  expect((await POST(new Request("https://example.org"))).status).toBe(401);
  expect(mock).not.toHaveBeenCalled();
  const { readPrices,readNews } = await import("@/lib/market/store");
  const { getQuote } = await import("@/lib/prices");
  const rows = await readPrices([{asset_class:"stock_id",symbol:"BBCA",price_mode:"auto"}]);
  expect(await getQuote("stock_id","BBCA","IDR",null,rows)).toBeNull();
  expect((await readNews(["saham BBCA"]))?.get("saham BBCA")).toEqual([]);
  expect(mock).toHaveBeenCalledTimes(2);
  expect(mock).toHaveBeenCalledWith(expect.stringContaining("https://db.example.org/"),expect.anything());
});

it("stores a daily price, an RSS link and one analysis without private data", async () => {
  setup();
  const writes = new Map<string,string>();
  const date = new Date();
  const slot = schedule("stock_id",date.getTime()).slot;
  const marketTime = Date.parse(slot)/1000-3600;
  vi.stubGlobal("fetch",async (input: string, init: RequestInit) => {
    const url = new URL(input);
    const body = String(init.body);
    const name = url.pathname.split("/").at(-1)!;
    if (url.hostname === "db.example.org") {
      if (name === "market_targets") return Response.json([{asset_class:"stock_id",symbol:"BBCA",automatic:true}]);
      if (name === "market_claim") return Response.json([JSON.parse(body).candidates[0].key]);
      if (name === "market_pending") return Response.json(JSON.parse(writes.get("market_articles")!));
      writes.set(name,body);
      return new Response(null,{status:204});
    }
    if (url.hostname === "query1.finance.yahoo.com" && name === "BBCA.JK") {
      return Response.json({chart:{result:[{meta:{symbol:name,exchangeName:"JKT",currency:"IDR",
        regularMarketPrice:9000,regularMarketTime:marketTime}}]}});
    }
    if (url.hostname === "news.google.com") return new Response(`<rss><channel><item>
      <title>Bank bagikan dividen</title><link>https://example.org/article?utm_source=feed</link>
      <source>Media</source><pubDate>${date.toUTCString()}</pubDate></item></channel></rss>`);
    if (url.hostname === "generativelanguage.googleapis.com") {
      writes.set("prompt",JSON.parse(body).contents[0].parts[0].text);
      const text = JSON.stringify({category:"Dividen",summary:"Bank membagikan dividen."});
      return Response.json({candidates:[{finishReason:"STOP",content:{parts:[{text}]}}]});
    }
    throw Error("unexpected provider");
  });
  const { refreshMarket } = await import("@/lib/market/refresh");
  const report = await refreshMarket();
  expect(report.price).toEqual({claimed:1,failed:0});
  expect(report.feeds).toEqual({claimed:1,failed:0});
  expect(report.ai).toEqual({claimed:1,failed:0});
  expect(JSON.parse(writes.get("market_prices")!)).toMatchObject({price:9000,currency:"IDR"});
  expect(JSON.parse(writes.get("market_articles")!)[0].url).toBe("https://example.org/article");
  expect(JSON.parse(writes.get("prompt")!)).toEqual({title:"Bank bagikan dividen"});
  expect(JSON.parse(writes.get("market_analysis")!).category).toBe("Dividen");
});
