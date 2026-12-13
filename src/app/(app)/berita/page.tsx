import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { NewsSummary } from "@/components/ai-chat";
import { Loading, PageHeader } from "@/components/ui";
import { getOverview } from "@/lib/data";
import { formatDateTime } from "@/lib/format";
import { getNews } from "@/lib/news";

export const metadata: Metadata = { title: "Berita" };
const QUERY = {
  stock_id: (s: string) => `saham ${s}`,
  stock_global: (s: string) => `${s} stock`,
  crypto: (s: string) => `${s} kripto`,
  gold: () => "harga emas",
  forex: (s: string) => `kurs ${s} rupiah`,
};

async function Feed() {
  const o = await getOverview();
  // Emas fisik dan emas lain berbagi satu pencarian; maksimal 12 pencarian.
  const topics = new Map<string, string>();
  for (const h of [...o.holdings].sort((a, b) => (b.idr ?? 0) - (a.idr ?? 0))) {
    if (h.pos && h.pos.quantity > 0) topics.set(QUERY[h.asset_class](h.symbol), h.asset_class === "gold" ? "Emas" : `${h.name} (${h.symbol})`);
  }
  if (!topics.size) return <p className="card">Berita mengikuti aset Anda. <Link className="link" href="/aset">Tambah aset</Link></p>;
  const feeds = await Promise.all([...topics].slice(0, 12).map(async ([query, label]) => ({ label, news: await getNews(query) })));
  const headlines = feeds.filter((f) => f.news?.length).map((f) => ({ topic: f.label.slice(0, 120), titles: f.news!.map((n) => n.title.slice(0, 300)) }));
  return (
    <>
      <NewsSummary feeds={headlines} />
      {feeds.map(({ label, news }) => (
        <section key={label} className="card space-y-3">
          <h2 className="text-lg font-semibold">{label}</h2>
          {news === null && <p className="text-danger">Berita gagal dimuat. Coba lagi beberapa menit lagi.</p>}
          {news?.length === 0 && <p className="text-muted">Tidak ada berita dalam 7 hari terakhir.</p>}
          <ul className="divide-y divide-line">
            {news?.map((n) => (
              <li key={n.url} className="py-2">
                <a className="link block break-words" href={n.url} target="_blank" rel="noreferrer">{n.title}</a>
                <p className="text-sm text-muted">{n.source && `${n.source} · `}{formatDateTime(n.at)}</p>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <p className="text-sm text-muted">Sumber: Google News. Hasil pencarian otomatis, bisa kurang relevan.</p>
    </>
  );
}

export default function Page() {
  return (
    <>
      <PageHeader title="Berita" description="Berita terbaru untuk aset yang Anda miliki." />
      <Suspense fallback={<Loading />}><Feed /></Suspense>
    </>
  );
}
