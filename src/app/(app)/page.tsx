import Link from "next/link";
import { after } from "next/server";
import { Suspense } from "react";
import { ArrowDownLeft, ArrowUpRight, ChevronRight, PiggyBank, TrendingDown, TrendingUp, Wallet } from "lucide-react";
import { AllocationChart, TrendChart } from "@/components/charts";
import { Badge, Empty, Loading, Meter, PageHeader, SectionTitle, Stat, StatCards } from "@/components/ui";
import { scoreLevel } from "@/lib/finance";
import { getOverview, getSnapshots } from "@/lib/data";
import { formatDate, formatDateTime, formatMonth, formatPercent, formatRupiah } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

async function Summary() {
  const [o, snapshots] = await Promise.all([getOverview(), getSnapshots()]);
  if (o.empty) {
    return (
      <Empty
        icon={<Wallet size={24} />} title="Mulai dari rekening pertama"
        action={<Link className="btn" href="/aset">Tambah rekening</Link>}
      >Catat saldo rekening, lalu tambahkan investasi dan transaksi.</Empty>
    );
  }
  const supabase = await createClient();
  after(async () => {
    // Nilai yang belum lengkap tidak masuk tren.
    if (o.issues === 0) {
      await supabase.from("net_worth_snapshots").upsert(
        { day: o.today, assets: o.assets.toFixed(2), liabilities: o.liabilities.toFixed(2) }, { onConflict: "user_id,day" },
      );
    }
    // Harga terakhir menjadi cadangan saat sumber mati.
    await Promise.all(o.holdings.filter((h) => h.live && h.priceAt !== h.last_price_at).map((h) =>
      supabase.from("holdings").update({ last_price: h.price, last_price_at: h.priceAt }).eq("id", h.id).eq("price_mode", "auto")));
  });

  const trend = snapshots.filter((s) => s.day < o.today).map((s) => ({ day: s.day, value: s.assets - s.liabilities }));
  if (o.issues === 0) trend.push({ day: o.today, value: o.netWorth });
  const first = trend[0];
  const change = trend.length > 1 ? o.netWorth - first.value : null;
  const allocation = o.allocation.length ? <AllocationChart data={o.allocation} /> : <p className="text-muted">Belum ada aset bernilai positif.</p>;
  return (
    <>
      <section className="rounded-xl bg-hero p-6 text-on-hero md:p-8">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="min-w-0">
            <h2 className="text-hero-muted">Net worth</h2>
            <p className="mt-1 text-4xl font-semibold tracking-tight break-words tabular-nums md:text-5xl">{formatRupiah(o.netWorth)}</p>
            {change !== null && o.issues === 0 && (
              <p className="mt-2 flex items-center gap-2">
                {change < 0 ? <TrendingDown aria-hidden size={18} /> : <TrendingUp aria-hidden size={18} />}
                {change < 0 ? "Turun" : "Naik"} {formatRupiah(Math.abs(change))} sejak {formatDate(first.day)}
              </p>
            )}
            {o.issues > 0 && (
              <p className="mt-2">Belum lengkap: {o.issues} item tanpa harga atau kurs tidak dihitung. <Link className="underline" href="/aset">Periksa</Link></p>
            )}
          </div>
          <dl className="grid grid-cols-2 gap-6 tabular-nums">
            <div><dt className="text-sm text-hero-muted">Total aset</dt><dd className="text-lg font-semibold">{formatRupiah(o.assets)}</dd></div>
            <div><dt className="text-sm text-hero-muted">Total utang</dt><dd className="text-lg font-semibold">{formatRupiah(o.liabilities)}</dd></div>
          </dl>
        </div>
      </section>

      <section className="space-y-3">
        <SectionTitle action={<Link className="link inline-flex min-h-11 items-center" href="/arus-kas">Lihat arus kas</Link>}>{formatMonth(o.month)}</SectionTitle>
        <StatCards>
          <Stat icon={<ArrowDownLeft aria-hidden size={16} />} label="Pemasukan" value={formatRupiah(o.now.income)} />
          <Stat icon={<ArrowUpRight aria-hidden size={16} />} label="Pengeluaran" value={formatRupiah(o.now.expense)} />
          <Stat icon={<PiggyBank aria-hidden size={16} />} label="Savings rate" value={o.now.income > 0 ? formatPercent((o.now.savings / o.now.income) * 100, 1) : "-"} />
          <Stat icon={<Wallet aria-hidden size={16} />} label="Uang bebas" value={formatRupiah(o.free.value)} tone={o.free.value < 0 ? "text-danger" : "text-success"} />
        </StatCards>
      </section>

      {trend.length > 1 ? (
        <div className="grid gap-6 lg:grid-cols-5">
          <section className="card space-y-3 lg:col-span-3"><h2 className="text-lg font-semibold">Tren net worth</h2><TrendChart data={trend} /></section>
          <section className="card space-y-3 lg:col-span-2"><h2 className="text-lg font-semibold">Alokasi aset</h2>{allocation}</section>
        </div>
      ) : (
        <section className="card space-y-3">
          <h2 className="text-lg font-semibold">Alokasi aset</h2>
          {allocation}
          <p className="text-sm text-muted">Tren net worth muncul setelah halaman ini dibuka pada hari yang berbeda.</p>
        </section>
      )}

      <section className="card grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <div className="space-y-3">
          <h2 className="text-lg font-semibold">Skor kesehatan</h2>
          {o.health.score === null ? <p className="text-muted">Data belum cukup.</p> : (
            <>
              <p className="text-4xl font-semibold tabular-nums">{o.health.score}<span className="text-lg text-muted">/100</span></p>
              <Meter value={o.health.score} label="Skor kesehatan" />
              <Badge tone={scoreLevel(o.health.score).tone}>{scoreLevel(o.health.score).label}</Badge>
            </>
          )}
        </div>
        <div>
          <SectionTitle action={<Link className="link inline-flex min-h-11 items-center" href="/saran">Semua saran</Link>}>Aksi bulan ini</SectionTitle>
          <ol className="divide-y divide-line">
            {o.actions.slice(0, 3).map((a) => (
              <li key={a.title}>
                <Link className="flex min-h-14 items-center justify-between gap-3 rounded-lg py-2 hover:text-accent" href={a.href}>
                  <span><span className="font-medium">{a.title}</span><span className="block text-sm text-muted">{a.reason}</span></span>
                  <ChevronRight aria-hidden size={18} className="shrink-0" />
                </Link>
              </li>
            ))}
          </ol>
        </div>
      </section>
      <p className="text-sm text-muted">
        {o.fxAt ? `Kurs per ${formatDateTime(o.fxAt)}. ` : "Kurs sedang tidak tersedia. "}
        <a className="link" href="https://www.exchangerate-api.com" target="_blank" rel="noreferrer">Rates By Exchange Rate API</a>
      </p>
    </>
  );
}

export default function Page() {
  return (
    <>
      <PageHeader title="Ringkasan" />
      <Suspense fallback={<Loading />}><Summary /></Suspense>
    </>
  );
}
