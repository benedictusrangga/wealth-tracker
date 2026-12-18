import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight, ChevronLeft, ChevronRight, Pencil, Plus, Receipt, Search, X } from "lucide-react";
import { CashflowBars } from "@/components/charts";
import { DeleteButton } from "@/components/delete-button";
import { Modal } from "@/components/modal";
import { TransactionForm, type Transaction } from "@/components/transaction-form";
import { Delta, Disclosure, Empty, Loading, Meter, Money, PageHeader, SectionTitle, Stat, StatCards } from "@/components/ui";
import { getAccounts, getCashflow, getCategories, getOverview } from "@/lib/data";
import { fetchAll } from "@/lib/db";
import { shiftMonth } from "@/lib/finance";
import { formatDate, formatMoney, formatMonth, formatPercent } from "@/lib/format";
import { TX_KINDS } from "@/lib/labels";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Arus Kas" };
type Params = { bulan?: string | string[]; jenis?: string | string[]; q?: string | string[] };
type Props = { searchParams: Promise<Params> };
const KINDS = ["income", "expense", "transfer"] as const;
type Kind = (typeof KINDS)[number];

function one(v: string | string[] | undefined) {
  return typeof v === "string" ? v : undefined;
}

function href(p: { bulan: string; jenis?: string; q?: string }) {
  const sp = new URLSearchParams();
  sp.set("bulan", p.bulan);
  if (p.jenis) sp.set("jenis", p.jenis);
  if (p.q) sp.set("q", p.q);
  return `/arus-kas?${sp}`;
}

function pct(now: number, before: number) {
  return before > 0 ? ((now - before) / before) * 100 : null;
}

async function Cashflow({ searchParams }: Props) {
  const params = await searchParams;
  const [o, accounts, categories, cashflow] = await Promise.all([getOverview(), getAccounts(), getCategories(), getCashflow()]);
  const bulan = one(params.bulan);
  const month = bulan && /^20\d\d-(0[1-9]|1[0-2])$/.test(bulan) && bulan <= o.month ? bulan : o.month;
  const jenis = KINDS.find((k) => k === one(params.jenis)) as Kind | undefined;
  const q = (one(params.q) ?? "").trim().slice(0, 80);
  const supabase = await createClient();
  const all = await fetchAll<Transaction>((from, to) => supabase.from("transactions").select("*")
    .gte("occurred_on", `${month}-01`).lt("occurred_on", `${shiftMonth(month, 1)}-01`)
    .order("occurred_on", { ascending: false }).order("id").range(from, to));
  const names = new Map([...accounts, ...categories].map((x) => [x.id, x.name]));
  const needle = q.toLocaleLowerCase("id-ID");
  const rows = all.filter((t) => (!jenis || t.kind === jenis) && (!needle || [t.note, names.get(t.category_id ?? ""), names.get(t.account_id), names.get(t.to_account_id ?? "")]
    .some((x) => x?.toLocaleLowerCase("id-ID").includes(needle))));

  const m = cashflow(month);
  const prev = cashflow(shiftMonth(month, -1));
  const series = [-5, -4, -3, -2, -1, 0].map((d) => cashflow(shiftMonth(month, d)));
  const firstData = series.findIndex((x) => x.hasData);
  const bars = (firstData === -1 ? [] : series.slice(firstData)).map((x) => ({ month: x.month, income: x.income, expense: x.expense }));
  const rate = m.income > 0 ? (m.savings / m.income) * 100 : null;
  const prevRate = prev.income > 0 ? (prev.savings / prev.income) * 100 : null;
  const f = o.free;
  const filtered = Boolean(jenis || q);
  // Bulan berjalan belum lengkap, jadi dibandingkan dengan total bulan lalu, bukan dengan persen naik/turun.
  const partial = month === o.month;

  const signedTotal = (list: Transaction[]) => list.reduce((s, t) => s + (t.currency === "IDR" ? (t.kind === "income" ? t.amount : t.kind === "expense" ? -t.amount : 0) : 0), 0);
  const days = [...new Set(rows.map((t) => t.occurred_on))];

  return (
    <>
      <div className="rise flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="Pilih bulan" className="segmented">
          <Link aria-label="Bulan sebelumnya" href={href({ bulan: shiftMonth(month, -1), jenis, q })}><ChevronLeft aria-hidden size={17} /></Link>
          <span className="min-w-36 bg-surface text-center font-medium text-ink shadow-[0_1px_2px_rgb(20_20_19/0.08)]">{formatMonth(month)}</span>
          {month < o.month
            ? <Link aria-label="Bulan berikutnya" href={href({ bulan: shiftMonth(month, 1), jenis, q })}><ChevronRight aria-hidden size={17} /></Link>
            : <span aria-hidden className="text-control"><ChevronRight size={17} /></span>}
        </nav>
        <div className="flex items-center gap-2">
          {month !== o.month && <Link className="btn-quiet" href="/arus-kas">Bulan ini</Link>}
          <Link className="btn lg:hidden" href="/catat"><Plus aria-hidden size={17} />Catat</Link>
        </div>
      </div>

      <section className="rise space-y-3">
        <StatCards>
          <Stat label="Pemasukan" value={<Money value={m.income} />}
            sub={prev.hasData && (partial
              ? <span className="text-muted">Bulan lalu <Money value={prev.income} /></span>
              : <span className="flex flex-wrap items-center gap-1 text-muted"><Delta value={m.income - prev.income} percent={pct(m.income, prev.income)} money={false} />dari bulan sebelumnya</span>)} />
          <Stat label="Pengeluaran" value={<Money value={m.expense} />}
            sub={prev.hasData && (partial
              ? <span className="text-muted">Bulan lalu <Money value={prev.expense} /></span>
              : <span className="flex flex-wrap items-center gap-1 text-muted"><Delta inverse value={m.expense - prev.expense} percent={pct(m.expense, prev.expense)} money={false} />dari bulan sebelumnya</span>)} />
          <Stat label="Sisa" value={<Money value={m.savings} signed />} tone={m.savings < 0 ? "text-negative" : ""}
            sub={<span className="text-muted">Pemasukan dikurangi pengeluaran</span>} />
          <Stat label="Rasio tabungan" value={rate === null ? "–" : formatPercent(rate, 1)} tone={rate !== null && rate < 0 ? "text-negative" : ""}
            sub={<span className="text-muted">{prevRate === null ? "Target 20%" : `Bulan lalu ${formatPercent(prevRate, 1)}`}</span>} />
        </StatCards>
        {m.missing > 0 && <p className="text-[13px] text-warning">Sebagian transaksi mata uang asing belum dihitung karena kurs belum tersedia.</p>}
      </section>

      <div className="rise-2 grid gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <section className="card space-y-4">
          <div>
            <h2 className="font-medium">Enam bulan terakhir</h2>
            <p className="text-[13px] text-muted">Pemasukan dan pengeluaran per bulan, dalam rupiah.</p>
          </div>
          {bars.length < 2 ? <p className="py-10 text-center text-sm text-muted">Grafik muncul setelah ada data dua bulan.</p> : <CashflowBars data={bars} current={month} />}
        </section>
        {month === o.month ? (
          <section className="card space-y-3">
            <div>
              <p className="label">Uang bebas bulan ini</p>
              <p className={`font-display text-[2.25rem] leading-tight ${f.value < 0 ? "text-negative" : ""}`}><Money value={f.value} display /></p>
              <p className="text-[13px] text-muted">Yang masih aman dipakai setelah cicilan dan rencana tujuan.</p>
            </div>
            <dl className="rows text-sm">
              {([["Pemasukan", f.income], ["Pengeluaran", -f.expense], ["Pokok cicilan dibayar", -f.principalPaid], ["Cicilan belum dibayar", -f.unpaidDues], ["Rencana setoran tujuan", -f.goalPlans]] as const).map(([label, value]) => (
                <div key={label} className="flex justify-between gap-3 py-2">
                  <dt className="text-muted">{label}</dt><dd><Money value={value} signed /></dd>
                </div>
              ))}
            </dl>
          </section>
        ) : (
          <section className="card flex flex-col justify-center gap-2">
            <p className="label">Ringkasan {formatMonth(month)}</p>
            <p className="text-sm">{m.hasData
              ? m.savings >= 0 ? <>Anda menyisihkan <Money value={m.savings} /> bulan itu.</> : <>Pengeluaran melebihi pemasukan sebesar <Money value={-m.savings} />.</>
              : "Belum ada transaksi di bulan ini."}</p>
          </section>
        )}
      </div>

      <div className="rise-3 grid gap-4 lg:grid-cols-2">
        {(["expense", "income"] as const).map((kind) => {
          const total = kind === "income" ? m.income : m.expense;
          const list = m.categories.filter((c) => c.kind === kind);
          const before = new Map(prev.categories.filter((c) => c.kind === kind).map((c) => [c.name, c.total]));
          return (
            <section key={kind} className="card space-y-4">
              <h2 className="font-medium">{TX_KINDS[kind]} per kategori</h2>
              {!list.length && <p className="text-sm text-muted">Belum ada {TX_KINDS[kind].toLowerCase()} bulan ini.</p>}
              <ul className="space-y-3.5">
                {list.map((c) => {
                  const last = before.get(c.name);
                  return (
                    <li key={c.name} className="space-y-1.5">
                      <div className="flex items-baseline justify-between gap-3 text-sm">
                        <span className="min-w-0 break-words">{c.name}</span>
                        <span className="shrink-0 font-medium"><Money value={c.total} /> <span className="font-normal text-muted">{formatPercent((c.total / total) * 100, 0)}</span></span>
                      </div>
                      <Meter value={(c.total / total) * 100} label={c.name} tone={kind === "income" ? "accent" : "neutral"} />
                      {last !== undefined && (partial ? (
                        <p className="text-[12px] text-muted">Bulan lalu <Money value={last} /></p>
                      ) : Math.abs(c.total - last) >= 1 && (
                        <p className="text-[12px] text-muted">
                          {c.total > last ? "Naik" : "Turun"} <Money value={Math.abs(c.total - last)} /> dari bulan sebelumnya
                        </p>
                      ))}
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>

      <section className="space-y-3">
        <SectionTitle description={filtered ? `${rows.length} dari ${all.length} transaksi cocok dengan filter` : `${all.length} transaksi bulan ini`}>Transaksi</SectionTitle>
        {all.length > 0 && (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div role="group" aria-label="Saring jenis" className="flex flex-wrap gap-2">
              <Link className="chip" aria-current={!jenis ? "page" : undefined} href={href({ bulan: month, q })}>Semua <span className="text-muted">{all.length}</span></Link>
              {KINDS.map((k) => {
                const n = all.filter((t) => t.kind === k).length;
                return n ? <Link key={k} className="chip" aria-current={jenis === k ? "page" : undefined} href={href({ bulan: month, jenis: jenis === k ? undefined : k, q })}>{TX_KINDS[k]} <span className="text-muted">{n}</span></Link> : null;
              })}
            </div>
            <form action="/arus-kas" role="search" className="relative sm:w-64">
              <input type="hidden" name="bulan" value={month} />
              {jenis && <input type="hidden" name="jenis" value={jenis} />}
              <Search aria-hidden size={16} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted" />
              <input className="input pl-9" type="search" name="q" defaultValue={q} placeholder="Cari catatan atau kategori" aria-label="Cari transaksi" />
            </form>
          </div>
        )}
        {!all.length && (
          <Empty icon={<Receipt size={22} />} title="Belum ada transaksi" action={<Link className="btn" href="/catat">Catat transaksi</Link>}>
            Catat manual, ketik bebas dengan AI, atau impor mutasi bank.
          </Empty>
        )}
        {all.length > 0 && !rows.length && (
          <div className="card flex flex-col items-center gap-3 py-10 text-center">
            <p className="text-sm text-muted">Tidak ada transaksi yang cocok{q && <> dengan “{q}”</>}.</p>
            <Link className="btn-line" href={href({ bulan: month })}><X aria-hidden size={16} />Hapus saringan</Link>
          </div>
        )}
        {days.length > 0 && (
          <div className="card overflow-hidden p-0 md:p-0">
            {days.map((day) => {
              const list = rows.filter((t) => t.occurred_on === day);
              const net = signedTotal(list);
              return (
                <section key={day} className="border-b border-line last:border-0">
                  <div className="flex items-center justify-between gap-2 bg-sunk/70 px-5 py-2 text-[13px] md:px-6">
                    <h3 className="font-medium">{formatDate(day)}</h3>
                    {Math.abs(net) >= 1 && <span className={net < 0 ? "text-muted" : "text-positive"}><Money value={net} signed /></span>}
                  </div>
                  <ul className="rows">
                    {list.map((t) => {
                      const title = t.note || names.get(t.category_id ?? "") || TX_KINDS[t.kind];
                      const Icon = t.kind === "income" ? ArrowDownLeft : t.kind === "expense" ? ArrowUpRight : ArrowLeftRight;
                      return (
                        <li key={t.id} className="flex items-center gap-3 px-5 py-3 md:px-6">
                          <span aria-hidden className={`grid size-9 shrink-0 place-items-center rounded-xl ${t.kind === "income" ? "bg-positive-soft text-positive" : "bg-sunk text-muted"}`}><Icon size={16} /></span>
                          <div className="min-w-0 flex-1">
                            <p className="truncate">{title}</p>
                            <p className="truncate text-[13px] text-muted">
                              {names.get(t.account_id)}
                              {t.kind === "transfer" ? ` ke ${names.get(t.to_account_id ?? "")}` : ` · ${names.get(t.category_id ?? "") ?? "Tanpa kategori"}`}
                            </p>
                          </div>
                          <p className={`shrink-0 text-right font-medium ${t.kind === "income" ? "text-positive" : ""}`}>
                            {t.kind === "transfer" ? <Money value={t.amount} currency={t.currency} /> : <Money value={t.kind === "income" ? t.amount : -t.amount} currency={t.currency} signed />}
                          </p>
                          <Modal title="Ubah transaksi" className="btn-quiet -mr-2 size-10 shrink-0 justify-center p-0" label={`Ubah ${title}`} trigger={<Pencil aria-hidden size={16} />}>
                            <TransactionForm accounts={accounts} categories={categories} today={o.today} tx={t} />
                            <DeleteButton table="transactions" id={t.id} name={`${title}, ${formatMoney(t.amount, t.currency)}`} label="Hapus transaksi" />
                          </Modal>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              );
            })}
          </div>
        )}
        {filtered && rows.length > 0 && <p className="text-[13px] text-muted">Menampilkan {rows.length} dari {all.length} transaksi. <Link className="link" href={href({ bulan: month })}>Tampilkan semua</Link></p>}
      </section>
      <Disclosure small title="Cara angka dihitung">
        <p className="text-[13px] text-muted">Transaksi mata uang asing dikonversi dengan kurs saat ini. Bunga cicilan masuk pengeluaran, pokok cicilan tidak. Transfer antar rekening tidak dihitung sebagai pemasukan atau pengeluaran. Total harian hanya menjumlahkan transaksi rupiah.</p>
      </Disclosure>
    </>
  );
}

export default function Page({ searchParams }: Props) {
  return (
    <>
      <PageHeader title="Arus Kas" description="Uang masuk dan keluar per bulan, dibandingkan dengan bulan sebelumnya." />
      <Suspense fallback={<Loading variant="list" />}><Cashflow searchParams={searchParams} /></Suspense>
    </>
  );
}
