import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { NewsSummary } from "@/components/ai-chat";
import { ArrowUpRight, Newspaper } from "lucide-react";
import { Empty, Loading, PageHeader } from "@/components/ui";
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
  if (!topics.size) return <Empty icon={<Newspaper size={22} />} title="Belum ada aset untuk diikuti" action={<Link className="btn" href="/aset">Tambah aset</Link>}>Berita di sini mengikuti saham, crypto, emas, dan valas yang Anda miliki.</Empty>;
  const feeds = await Promise.all([...topics].slice(0, 12).map(async ([query, label]) => ({ label, news: await getNews(query) })));
  const headlines = feeds.filter((f) => f.news?.length).map((f) => ({ topic: f.label.slice(0, 120), titles: f.news!.map((n) => n.title.slice(0, 300)) }));
  return (
    <>
      <NewsSummary feeds={headlines} />
      <div className="grid gap-4 lg:grid-cols-2 [&>section:only-child]:col-span-full">
        {feeds.map(({ label, news }) => (
          <section key={label} className="card space-y-2">
            <h2 className="border-b border-line pb-3 text-lg font-semibold">{label}</h2>
            {news === null && <p className="text-sm text-negative">Berita gagal dimuat. Coba lagi beberapa menit lagi.</p>}
            {news?.length === 0 && <p className="text-sm text-muted">Tidak ada berita dalam 7 hari terakhir.</p>}
            <ul className="rows">
              {news?.map((n) => (
                <li key={n.url}>
                  <a className="group -mx-2 flex items-start gap-3 rounded-lg px-2 py-3 transition-colors hover:bg-sunk" href={n.url} target="_blank" rel="noreferrer">
                    <span className="min-w-0 flex-1">
                      <span className="block text-[15px] font-medium leading-snug break-words">{n.title}</span>
                      <span className="mt-1 block text-[13px] text-muted">{n.source && `${n.source} · `}{formatDateTime(n.at)}</span>
                    </span>
                    <ArrowUpRight aria-hidden size={16} className="mt-0.5 shrink-0 text-control group-hover:text-accent" />
                  </a>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <p className="text-[13px] text-muted">Sumber: Google News. Hasil pencarian otomatis, bisa kurang relevan.</p>
    </>
  );
}

export default function Page() {
  return (
    <>
      <PageHeader title="Berita" description="Berita terbaru untuk aset yang Anda miliki." />
      <Suspense fallback={<Loading variant="list" />}><Feed /></Suspense>
    </>
  );
}
