import Link from "next/link";
import { cookies } from "next/headers";
import { after } from "next/server";
import { Suspense } from "react";
import {
  ArrowRight, CalendarClock, Check, ChevronRight, CircleAlert, Clock, FileUp, Gauge, Goal, Lightbulb, LineChart, ShieldCheck, X,
} from "lucide-react";
import { hideSetup } from "./actions";
import { AllocationBar } from "@/components/charts";
import { NetWorthHero } from "@/components/net-worth";
import { FirstAccount } from "@/components/onboarding";
import { Badge, Loading, Meter, Money, Stat, StatCards } from "@/components/ui";
import { scoreLevel } from "@/lib/finance";
import { getOverview, getSnapshots, type Overview } from "@/lib/data";
import { formatDate, formatDateTime, formatMonth, formatPercent } from "@/lib/format";
import { getUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

const greeting = (hour: number) => (hour < 11 ? "Selamat pagi" : hour < 15 ? "Selamat siang" : hour < 19 ? "Selamat sore" : "Selamat malam");
const firstName = (name: string, email: string) => {
  const raw = (name.trim() || email.split("@")[0]).split(/[\s._-]+/)[0] ?? "";
  return raw ? raw[0].toUpperCase() + raw.slice(1) : "";
};

function Greeting({ name, welcome }: { name: string; welcome?: boolean }) {
  const now = new Date();
  const hour = Number(new Intl.DateTimeFormat("en-US", { hour: "numeric", hourCycle: "h23", timeZone: "Asia/Jakarta" }).format(now));
  const today = new Intl.DateTimeFormat("id-ID", { weekday: "long", day: "numeric", month: "long", timeZone: "Asia/Jakarta" }).format(now);
  return (
    <header className="rise welcome-line">
      <p className="eyebrow">{today}</p>
      <h1 className="font-display text-[2.35rem] leading-tight tracking-tight">{welcome ? "Selamat datang" : greeting(hour)}{name && `, ${name}`}</h1>
    </header>
  );
}

const PREVIEW = [
  { icon: LineChart, title: "Kekayaan bersih tiap hari", text: "Rekening, investasi, dan utang dihitung jadi satu angka." },
  { icon: Gauge, title: "Uang bebas bulan ini", text: "Sisa setelah pengeluaran, cicilan, dan setoran tujuan." },
  { icon: Goal, title: "Skor dan saran yang jujur", text: "Dihitung dari angka Anda sendiri, bukan tebakan." },
];

/** Pengguna baru: satu rekening dulu, lalu Ringkasan langsung terisi. */
function Welcome({ name, today }: { name: string; today: string }) {
  return (
    <>
      <Greeting name={name} welcome />
      <section aria-labelledby="mulai" className="rise-2 grid overflow-hidden rounded-2xl border border-line bg-surface lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <div className="space-y-5 p-5 sm:p-8">
          <div className="space-y-2">
            <p className="eyebrow">Langkah pertama · sekitar 1 menit</p>
            <h2 id="mulai" className="font-display text-[1.875rem] leading-tight">Mulai dari saldo satu rekening</h2>
            <p className="max-w-md text-muted">Cukup saldo hari ini. Riwayat transaksi, investasi, dan cicilan bisa menyusul kapan saja.</p>
          </div>
          <FirstAccount today={today} />
          <p className="flex flex-wrap items-center gap-x-1.5 border-t border-line pt-4 text-sm text-muted">
            <FileUp aria-hidden size={16} />Punya file mutasi bank?
            <Link className="link" href="/impor">Impor dari CSV</Link>
          </p>
        </div>
        <aside className="space-y-6 border-t border-line bg-sunk p-5 sm:p-8 lg:border-t-0 lg:border-l">
          <p className="eyebrow">Setelah itu Anda bisa melihat</p>
          <ul className="space-y-5">
            {PREVIEW.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex gap-3.5">
                <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full bg-surface text-accent shadow-[0_0_0_1px_var(--line)]"><Icon size={17} /></span>
                <span><span className="block font-medium">{title}</span><span className="block text-sm text-muted">{text}</span></span>
              </li>
            ))}
          </ul>
          <p className="flex items-start gap-2 text-[13px] text-muted"><ShieldCheck aria-hidden size={16} className="mt-0.5 shrink-0 text-accent" />Gunakan ikon mata atau tekan H untuk menyamarkan saldo.</p>
        </aside>
      </section>
    </>
  );
}

/** Daftar langkah awal sampai gambaran keuangan lengkap. Bisa ditutup. */
function Setup({ o }: { o: Overview }) {
  const steps = [
    { done: o.accounts.length > 0, title: "Tambah rekening", href: "/aset" },
    { done: o.now.hasData || o.base > 0, title: "Catat transaksi", href: "/catat" },
    { done: o.holdings.length > 0, title: "Masukkan investasi", href: "/aset" },
    { done: o.loans.length > 0, title: "Catat utang, jika ada", href: "/utang" },
    { done: o.goals.length > 0, title: "Buat satu tujuan", href: "/tujuan" },
  ];
  const done = steps.filter((s) => s.done).length;
  if (done === steps.length) return null;
  return (
    <section aria-labelledby="langkah" className="card rise space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <h2 id="langkah" className="text-lg font-semibold tracking-[-0.01em]">Lengkapi gambaran keuangan Anda</h2>
          <p className="text-sm text-muted">{done} dari {steps.length} langkah selesai. Makin lengkap, makin tepat angka dan sarannya.</p>
        </div>
        <form action={hideSetup}>
          <button className="btn-quiet -mt-1 -mr-2 size-10 justify-center p-0" aria-label="Sembunyikan langkah awal"><X aria-hidden size={18} /></button>
        </form>
      </div>
      <Meter value={(done / steps.length) * 100} label="Langkah awal selesai" />
      <ol className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
        {steps.map((s, i) => (
          <li key={s.title}>
            {s.done ? (
              <p className="flex h-full items-center gap-2.5 rounded-xl px-3 py-3 text-sm text-muted">
                <span aria-hidden className="grid size-6 shrink-0 place-items-center rounded-full bg-accent text-on-accent"><Check size={14} strokeWidth={2.6} /></span>
                <span>{s.title}</span><span className="sr-only">, selesai</span>
              </p>
            ) : (
              <Link href={s.href} className="group flex h-full items-center gap-2.5 rounded-xl border border-line px-3 py-3 text-sm transition-colors hover:border-control hover:bg-sunk">
                <span aria-hidden className="grid size-6 shrink-0 place-items-center rounded-full border border-control text-[12px] text-muted num">{i + 1}</span>
                <span className="min-w-0 flex-1 font-medium">{s.title}</span>
                <ChevronRight aria-hidden size={16} className="shrink-0 text-muted transition-transform group-hover:translate-x-0.5" />
              </Link>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}

const ACTION_ICON = { bad: CircleAlert, warn: Clock, neutral: Lightbulb };
const ACTION_TONE = { bad: "bg-negative-soft text-negative", warn: "bg-warning-soft text-warning", neutral: "bg-sunk text-muted" };

async function Summary() {
  const [o, snapshots, user, jar] = await Promise.all([getOverview(), getSnapshots(), getUser(), cookies()]);
  const name = firstName(user?.name ?? "", user?.email ?? "");
  if (o.empty) return <Welcome name={name} today={o.today} />;
  const supabase = await createClient();
  after(async () => {
    // Nilai yang belum lengkap tidak masuk tren.
    if (o.issues === 0 && !o.staleMarket) {
      await supabase.from("net_worth_snapshots").upsert(
        { day: o.today, assets: o.assets.toFixed(2), liabilities: o.liabilities.toFixed(2) }, { onConflict: "user_id,day" },
      );
    }
    // Harga terakhir menjadi cadangan saat sumber mati.
    await Promise.all(o.holdings.filter((h) => h.live && h.priceAt !== h.last_price_at).map((h) =>
      supabase.from("holdings").update({ last_price: h.price, last_price_at: h.priceAt }).eq("id", h.id).eq("price_mode", "auto")));
  });

  const trend = snapshots.filter((s) => s.day < o.today).map((s) => ({ day: s.day, value: s.assets - s.liabilities }));
  if (o.issues === 0 && !o.staleMarket) trend.push({ day: o.today, value: o.netWorth });
  const rate = o.now.income > 0 ? (o.now.savings / o.now.income) * 100 : null;
  const before = o.before;
  const bills = o.loans
    .filter((l) => l.due && l.days !== null && l.days <= 30)
    .sort((a, b) => a.days! - b.days!);
  const level = o.health.score === null ? null : scoreLevel(o.health.score);

  return (
    <>
      <Greeting name={name} />
      {o.daily && <p className="text-sm text-muted">{o.staleMarket
        ? "Sebagian harga atau kurs belum diperbarui. Nilai memakai data terakhir dan belum masuk tren hari ini."
        : "Nilai aset otomatis memakai data harian. Waktu harga tersedia di halaman Aset."}</p>}

      <div className="rise-2">
        <NetWorthHero compact series={trend} netWorth={o.netWorth} assets={o.assets} liabilities={o.liabilities} issues={o.issues} />
      </div>

      <section aria-labelledby="bulan" className="rise-3 space-y-1">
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

      {jar.get("wt-setup")?.value !== "tutup" && <Setup o={o} />}

      <div className="grid gap-5 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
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
              <p className="font-semibold tracking-tight text-4xl leading-none num">{o.health.score}<span className="ml-1 font-sans text-base text-muted">/100</span></p>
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
                      <p className="font-semibold text-xl leading-none num">{Number(l.due!.slice(8))}</p>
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
