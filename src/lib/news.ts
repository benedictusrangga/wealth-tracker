import "server-only";
import { cacheLife } from "next/cache";
import { XMLParser } from "fast-xml-parser";
import { z } from "zod";

export type News = { title: string; url: string; source: string; at: string; analysis?: { category: string; summary: string } };

const itemSchema = z.object({
  title: z.coerce.string(),
  link: z.url({ protocol: /^https$/ }),
  pubDate: z.string(),
  source: z.union([z.string(), z.object({ "#text": z.coerce.string() }).transform((s) => s["#text"])]).catch(""),
});

/** Hanya kata kunci publik (nama aset) yang dikirim. null berarti sumber gagal. */
export async function fetchNews(query: string): Promise<News[] | null> {
  try {
    const res = await fetch(
      `https://news.google.com/rss/search?q=${encodeURIComponent(`${query} when:7d`)}&hl=id&gl=ID&ceid=ID:id`,
      { cache: "no-store", headers: { "User-Agent": "Mozilla/5.0" }, signal: AbortSignal.timeout(8000) },
    );
    if (!res.ok) throw new Error(String(res.status));
    const xml = new XMLParser({ ignoreAttributes: true }).parse(await res.text());
    const raw = [xml?.rss?.channel?.item ?? []].flat();
    const items = raw.flatMap((item): News[] => {
      const parsed = itemSchema.safeParse(item);
      if (!parsed.success || isNaN(Date.parse(parsed.data.pubDate))) return [];
      const { title, link, pubDate, source } = parsed.data;
      return [{
        title: source && title.endsWith(` - ${source}`) ? title.slice(0, -source.length - 3) : title,
        url: link, source, at: new Date(pubDate).toISOString(),
      }];
    });
    return items.sort((a, b) => b.at.localeCompare(a.at)).slice(0, 5);
  } catch {
    return null;
  }
}

export async function getNews(query: string) {
  "use cache";
  const items = await fetchNews(query);
  cacheLife(items ? { stale: 300, revalidate: 1800, expire: 7200 } : { stale: 30, revalidate: 120, expire: 600 });
  return items;
}
