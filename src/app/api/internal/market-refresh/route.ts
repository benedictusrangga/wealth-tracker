import { timingSafeEqual } from "node:crypto";
import { refreshMarket } from "@/lib/market/refresh";
import { shared } from "@/lib/market/store";

export async function POST(request: Request) {
  const secret = process.env.MARKET_CRON_SECRET;
  const actual = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from("Bearer " + secret);
  if (!shared || !secret || secret.length < 32 || actual.length !== expected.length || !timingSafeEqual(actual, expected)) {
    return new Response(null, { status: 401 });
  }
  try {
    return Response.json(await refreshMarket(), { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "Market refresh failed" }, { status: 503 });
  }
}
