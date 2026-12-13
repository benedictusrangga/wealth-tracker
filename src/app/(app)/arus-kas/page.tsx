import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight, ChevronLeft, ChevronRight, Pencil, Receipt } from "lucide-react";
import { DeleteButton } from "@/components/delete-button";
import { Modal } from "@/components/modal";
import { TransactionForm, type Transaction } from "@/components/transaction-form";
import { Empty, Loading, Meter, PageHeader, SectionTitle, Stat, StatCards } from "@/components/ui";
import { getAccounts, getCashflow, getCategories, getOverview } from "@/lib/data";
import { fetchAll } from "@/lib/db";
import { shiftMonth } from "@/lib/finance";
import { formatDate, formatMoney, formatMonth, formatPercent, formatRupiah } from "@/lib/format";
import { TX_KINDS } from "@/lib/labels";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Arus Kas" };
type Props = { searchParams: Promise<{ bulan?: string | string[] }> };

async function Cashflow({ searchParams }: Props) {
  const { bulan } = await searchParams;
  const [o, accounts, categories, cashflow] = await Promise.all([getOverview(), getAccounts(), getCategories(), getCashflow()]);
  const month = typeof bulan === "string" && /^20\d\d-(0[1-9]|1[0-2])$/.test(bulan) && bulan <= o.month ? bulan : o.month;
  const supabase = await createClient();
  const rows = await fetchAll<Transaction>((from, to) => supabase.from("transactions").select("*")
    .gte("occurred_on", `${month}-01`).lt("occurred_on", `${shiftMonth(month, 1)}-01`)
    .order("occurred_on", { ascending: false }).order("id").range(from, to));
  const m = cashflow(month);
  const names = new Map([...accounts, ...categories].map((x) => [x.id, x.name]));
  const f = o.free;
  return (
    <>
      <nav aria-label="Pilih bulan" className="flex items-center justify-between gap-2">
        <Link className="btn-quiet flex items-center" href={`/arus-kas?bulan=${shiftMonth(month, -1)}`}><ChevronLeft aria-hidden size={18} />Sebelumnya</Link>
        <h2 className="text-center text-lg font-semibold">{formatMonth(month)}</h2>
        {month < o.month
          ? <Link className="btn-quiet flex items-center" href={`/arus-kas?bulan=${shiftMonth(month, 1)}`}>Berikutnya<ChevronRight aria-hidden size={18} /></Link>
          : <span className="px-3 text-sm text-muted">Bulan ini</span>}
      </nav>
      <section>
        <StatCards>
          <Stat label="Pemasukan" value={formatRupiah(m.income)} />
          <Stat label="Pengeluaran" value={formatRupiah(m.expense)} />
          <Stat label="Tabungan" value={formatRupiah(m.savings)} tone={m.savings < 0 ? "text-danger" : "text-success"} />
          <Stat label="Savings rate" value={m.income > 0 ? formatPercent((m.savings / m.income) * 100, 1) : "-"} />
        </StatCards>
        {m.missing > 0 && <p className="mt-3 text-danger">Sebagian transaksi mata uang asing belum dihitung karena kurs tidak tersedia.</p>}
      </section>

      {month === o.month && (
        <section className="card space-y-3">
          <h2 className="text-lg font-semibold">Uang bebas bulan ini: <span className={f.value < 0 ? "text-danger" : "text-success"}>{formatRupiah(f.value)}</span></h2>
          <dl className="text-sm">
            {([["Pemasukan", f.income], ["Pengeluaran", -f.expense], ["Pokok cicilan dibayar", -f.principalPaid], ["Cicilan belum dibayar", -f.unpaidDues], ["Rencana setoran tujuan", -f.goalPlans]] as const).map(([label, value]) => (
              <div key={label} className="flex justify-between border-t border-line py-2">
                <dt>{label}</dt><dd className="tabular-nums">{formatRupiah(value)}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {(["expense", "income"] as const).map((kind) => {
          const total = kind === "income" ? m.income : m.expense;
          const list = m.categories.filter((c) => c.kind === kind);
          return (
            <section key={kind} className="card space-y-3">
              <h2 className="text-lg font-semibold">{TX_KINDS[kind]} per kategori</h2>
              {!list.length && <p className="text-muted">Belum ada data.</p>}
              {list.map((c) => (
                <div key={c.name} className="space-y-1">
                  <p className="flex justify-between gap-3 text-sm">
                    <span className="min-w-0 break-words">{c.name}</span>
                    <span className="tabular-nums">{formatRupiah(c.total)} <span className="text-muted">({formatPercent((c.total / total) * 100, 0)})</span></span>
                  </p>
                  <Meter value={(c.total / total) * 100} label={c.name} />
                </div>
              ))}
            </section>
          );
        })}
      </div>

      <section className="space-y-3">
        <SectionTitle action={rows.length ? <Link className="btn" href="/catat">Catat</Link> : undefined}>Transaksi ({rows.length})</SectionTitle>
        {!rows.length && (
          <Empty icon={<Receipt size={24} />} title="Belum ada transaksi" action={<Link className="btn" href="/catat">Catat transaksi</Link>}>
            Catat manual atau impor mutasi bank.
          </Empty>
        )}
        {[...new Set(rows.map((t) => t.occurred_on))].map((day) => (
          <div key={day}>
            <h3 className="mb-2 text-sm text-muted">{formatDate(day)}</h3>
            <ul className="card divide-y divide-line py-0">
              {rows.filter((t) => t.occurred_on === day).map((t) => {
                const title = t.note || names.get(t.category_id ?? "") || TX_KINDS[t.kind];
                const Icon = t.kind === "income" ? ArrowDownLeft : t.kind === "expense" ? ArrowUpRight : ArrowLeftRight;
                return (
                  <li key={t.id} className="flex flex-wrap items-center gap-x-3 py-3">
                    <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full bg-soft text-accent"><Icon size={16} /></span>
                    <div className="min-w-0 flex-1">
                      <p className="break-words">{title}</p>
                      <p className="text-sm text-muted">
                        {names.get(t.account_id)}
                        {t.kind === "transfer" ? ` ke ${names.get(t.to_account_id ?? "")}` : ` · ${names.get(t.category_id ?? "") ?? "Tanpa kategori"}`}
                      </p>
                    </div>
                    <p className={`tabular-nums ${t.kind === "income" ? "text-success" : ""}`}>
                      {t.kind === "income" ? "+" : t.kind === "expense" ? "−" : ""}{formatMoney(t.amount, t.currency)}
                    </p>
                    <Modal title="Ubah transaksi" className="btn-quiet -mr-2" label={`Ubah ${title}`} trigger={<Pencil aria-hidden size={16} />}>
                      <TransactionForm accounts={accounts} categories={categories} today={o.today} tx={t} />
                      <DeleteButton table="transactions" id={t.id} name={`${title}, ${formatMoney(t.amount, t.currency)}`} label="Hapus transaksi" />
                    </Modal>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </section>
      <p className="text-sm text-muted">Transaksi mata uang asing dikonversi dengan kurs saat ini. Bunga cicilan masuk pengeluaran, pokok tidak.</p>
    </>
  );
}

export default function Page({ searchParams }: Props) {
  return (
    <>
      <PageHeader title="Arus Kas" />
      <Suspense fallback={<Loading />}><Cashflow searchParams={searchParams} /></Suspense>
    </>
  );
}
