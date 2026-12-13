import Link from "next/link";
import { after } from "next/server";
import { Suspense } from "react";
import { ArrowRight, CalendarClock, ChevronRight, CircleAlert, Clock, Lightbulb, Wallet } from "lucide-react";
import { AllocationBar } from "@/components/charts";
import { NetWorthHero } from "@/components/net-worth";
import { Badge, Empty, Loading, Meter, Money, Stat, StatCards } from "@/components/ui";
import { scoreLevel } from "@/lib/finance";
import { getOverview, getSnapshots } from "@/lib/data";
import { formatDate, formatDateTime, formatMonth, formatPercent } from "@/lib/format";
import { getUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

const greeting = (hour: number) => (hour < 11 ? "Selamat pagi" : hour < 15 ? "Selamat siang" : hour < 19 ? "Selamat sore" : "Selamat malam");
const firstName = (name: string, email: string) => {
  const raw = (name.trim() || email.split("@")[0]).split(/[\s._-]+/)[0] ?? "";
  return raw ? raw[0].toUpperCase() + raw.slice(1) : "";
};

function Greeting({ name }: { name: string }) {
  const now = new Date();
  const hour = Number(new Intl.DateTimeFormat("en-US", { hour: "numeric", hourCycle: "h23", timeZone: "Asia/Jakarta" }).format(now));
  const today = new Intl.DateTimeFormat("id-ID", { weekday: "long", day: "numeric", month: "long", timeZone: "Asia/Jakarta" }).format(now);
  return (
    <header className="rise">
      <p className="eyebrow">{today}</p>
      <h1 className="mt-1 font-display text-[2rem] leading-[1.1] md:text-[2.375rem]">{greeting(hour)}{name && `, ${name}`}</h1>
    </header>
  );
}

const ACTION_ICON = { bad: CircleAlert, warn: Clock, neutral: Lightbulb };
const ACTION_TONE = { bad: "bg-negative-soft text-negative", warn: "bg-warning-soft text-warning", neutral: "bg-sunk text-muted" };

async function Summary() {
  const [o, snapshots, user] = await Promise.all([getOverview(), getSnapshots(), getUser()]);
  const name = firstName(user?.name ?? "", user?.email ?? "");
  if (o.empty) {
    return (
      <>
        <Greeting name={name} />
        <Empty
          icon={<Wallet size={22} />} title="Mulai dari rekening pertama"
          action={<><Link className="btn" href="/aset">Tambah rekening</Link><Link className="btn-line" href="/impor">Impor mutasi bank</Link></>}
        >Masukkan saldo rekening Anda. Setelah itu investasi, cicilan, dan transaksi bisa menyusul kapan saja.</Empty>
      </>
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
  const rate = o.now.income > 0 ? (o.now.savings / o.now.income) * 100 : null;
  const before = o.before;
  const bills = o.loans
    .filter((l) => l.due && l.days !== null && l.days <= 30)
    .sort((a, b) => a.days! - b.days!);
  const level = o.health.score === null ? null : scoreLevel(o.health.score);

  return (
    <>
      <Greeting name={name} />
      <div className="rise-2">
        <NetWorthHero series={trend} netWorth={o.netWorth} assets={o.assets} liabilities={o.liabilities} issues={o.issues} />
      </div>

      <section aria-labelledby="bulan" className="rise-3 space-y-3">
        <div className="flex items-end justify-between gap-3">
          <h2 id="bulan" className="text-lg font-semibold tracking-[-0.01em]">{formatMonth(o.month)}</h2>
          <Link className="link inline-flex min-h-11 items-center gap-1 text-sm" href="/arus-kas">Arus kas <ArrowRight aria-hidden size={15} /></Link>
        </div>
        <StatCards>
          <Stat label="Pemasukan" value={<Money value={o.now.income} />} sub={before.hasData && <span className="text-muted">Bulan lalu <Money value={before.income} /></span>} />
          <Stat label="Pengeluaran" value={<Money value={o.now.expense} />} sub={before.hasData && <span className="text-muted">Bulan lalu <Money value={before.expense} /></span>} />
          <Stat
            label="Rasio tabungan" value={rate === null ? "–" : formatPercent(rate, 1)}
            sub={<span className="text-muted">Target 20%</span>}
          />
          <Stat
            label="Uang bebas" value={<Money value={o.free.value} />} tone={o.free.value < 0 ? "text-negative" : ""}
            sub={<span className="text-muted">Setelah cicilan dan tujuan</span>}
          />
        </StatCards>
      </section>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <section aria-labelledby="perhatian" className="card space-y-2">
          <div className="flex items-end justify-between gap-3">
            <h2 id="perhatian" className="text-lg font-semibold tracking-[-0.01em]">Perlu perhatian</h2>
            <Link className="link inline-flex min-h-11 items-center text-sm" href="/saran">Semua saran</Link>
          </div>
          <ol className="rows -mx-2">
            {o.actions.slice(0, 4).map((a) => {
              const Icon = ACTION_ICON[a.tone];
              return (
                <li key={a.title}>
                  <Link className="group flex min-h-16 items-center gap-3.5 rounded-xl px-2 py-3 transition-colors hover:bg-sunk" href={a.href}>
                    <span aria-hidden className={`grid size-9 shrink-0 place-items-center rounded-full ${ACTION_TONE[a.tone]}`}><Icon size={17} strokeWidth={1.9} /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium">{a.title}</span>
                      <span className="block text-sm text-muted">{a.reason}</span>
                    </span>
                    <ChevronRight aria-hidden size={18} className="shrink-0 text-muted transition-transform group-hover:translate-x-0.5" />
                  </Link>
                </li>
              );
            })}
          </ol>
        </section>

        <section aria-labelledby="skor" className="card flex flex-col gap-4">
          <div className="flex items-start justify-between gap-3">
            <h2 id="skor" className="text-lg font-semibold tracking-[-0.01em]">Kesehatan keuangan</h2>
            {level && <Badge tone={level.tone}>{level.label}</Badge>}
          </div>
          {o.health.score === null ? <p className="text-muted">Catat pemasukan dan pengeluaran satu bulan agar skor bisa dihitung.</p> : (
            <>
              <p className="font-display text-6xl leading-none num">{o.health.score}<span className="ml-1 font-sans text-base text-muted">/100</span></p>
              <ul className="space-y-3">
                {[...o.health.parts].sort((a, b) => a.score - b.score).slice(0, 3).map((p) => (
                  <li key={p.label} className="space-y-1.5">
                    <p className="flex justify-between gap-3 text-sm"><span>{p.label}</span><span className="text-muted num">{Math.round(p.score)}</span></p>
                    <Meter value={p.score} label={p.label} tone={scoreLevel(p.score).tone} />
                  </li>
                ))}
              </ul>
              <Link className="link mt-auto inline-flex min-h-11 items-center gap-1 text-sm" href="/saran">Lihat rinciannya <ArrowRight aria-hidden size={15} /></Link>
            </>
          )}
        </section>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section aria-labelledby="alokasi" className="card space-y-4">
          <div className="flex items-end justify-between gap-3">
            <h2 id="alokasi" className="text-lg font-semibold tracking-[-0.01em]">Alokasi aset</h2>
            <Link className="link inline-flex min-h-11 items-center text-sm" href="/aset">Aset</Link>
          </div>
          {o.allocation.length ? <AllocationBar data={o.allocation} /> : <p className="text-muted">Belum ada aset bernilai positif.</p>}
        </section>
        <section aria-labelledby="tagihan" className="card space-y-2">
          <div className="flex items-end justify-between gap-3">
            <h2 id="tagihan" className="text-lg font-semibold tracking-[-0.01em]">Tagihan 30 hari</h2>
            <Link className="link inline-flex min-h-11 items-center text-sm" href="/utang">Utang & cicilan</Link>
          </div>
          {!bills.length ? (
            <p className="flex items-center gap-2 py-6 text-muted"><CalendarClock aria-hidden size={18} />Tidak ada cicilan jatuh tempo dalam 30 hari.</p>
          ) : (
            <ul className="rows">
              {bills.map((l) => {
                const late = l.days! < 0 && l.unpaid > 0.5;
                const paid = l.unpaid <= 0.5;
                return (
                  <li key={l.id} className="flex items-center gap-3 py-3">
                    <div className="w-12 shrink-0 text-center">
                      <p className="font-display text-2xl leading-none num">{Number(l.due!.slice(8))}</p>
                      <p className="text-[11px] text-muted uppercase">{new Intl.DateTimeFormat("id-ID", { month: "short", timeZone: "UTC" }).format(new Date(`${l.due}T00:00:00Z`))}</p>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{l.name}</p>
                      <p className="text-sm text-muted">{paid ? "Bulan ini sudah dibayar" : formatDate(l.due!)}</p>
                    </div>
                    <div className="space-y-1 text-right">
                      <p className="font-medium"><Money value={paid ? l.payment : l.unpaid} /></p>
                      <Badge tone={late ? "bad" : paid ? "good" : l.days! <= 7 ? "warn" : "neutral"}>
                        {late ? `Terlambat ${-l.days!} hari` : paid ? "Berikutnya" : l.days === 0 ? "Hari ini" : `${l.days} hari lagi`}
                      </Badge>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      <p className="text-[13px] text-muted">
        {o.fxAt ? `Kurs diperbarui ${formatDateTime(o.fxAt)}. ` : "Kurs sedang tidak tersedia, aset mata uang asing belum dihitung. "}
        <a className="underline decoration-line underline-offset-4 hover:text-ink" href="https://www.exchangerate-api.com" target="_blank" rel="noreferrer">Rates By Exchange Rate API</a>
      </p>
    </>
  );
}

export default function Page() {
  return <Suspense fallback={<Loading variant="overview" />}><Summary /></Suspense>;
}
