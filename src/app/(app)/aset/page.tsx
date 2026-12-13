import type { Metadata } from "next";
import { Suspense } from "react";
import { saveAccount, setPrice } from "../actions";
import { ChevronDown, Pencil, Plus, TrendingDown, TrendingUp, Wallet } from "lucide-react";
import { DeleteButton } from "@/components/delete-button";
import { ActionForm, Field, Select } from "@/components/form";
import { Modal } from "@/components/modal";
import { HoldingForm, TradeForm } from "@/components/holding-form";
import { Empty, Loading, PageHeader, SectionTitle, Stat, StatCards } from "@/components/ui";
import { getOverview, type Account, type Overview } from "@/lib/data";
import { CURRENCIES, formatDate, formatDateTime, formatMoney, formatNumber, formatPercent, formatRupiah, moneyToInput } from "@/lib/format";
import { ACCOUNT_KINDS, ASSET_CLASSES, CLASS_COLORS } from "@/lib/labels";

export const metadata: Metadata = { title: "Aset" };

function AccountForm({ account, today }: { account?: Account; today: string }) {
  return (
    <ActionForm action={saveAccount} reset={!account} hidden={account && { id: account.id }}>
      <Field name="name" label="Nama rekening" defaultValue={account?.name} maxLength={60} required />
      <Select name="kind" label="Jenis" options={ACCOUNT_KINDS} defaultValue={account?.kind} />
      <Select name="currency" label="Mata uang" options={Object.fromEntries(CURRENCIES.map((c) => [c, c]))} defaultValue={account?.currency} />
      <Field
        name="opening_balance" label="Saldo awal" hint="Tagihan kartu kredit ditulis negatif, misalnya -500.000."
        inputMode="text" defaultValue={account ? moneyToInput(account.opening_balance) : undefined} required
      />
      <Field
        name="opening_date" label="Per tanggal" type="date" max={today} defaultValue={account?.opening_date ?? today}
        hint="Transaksi sebelum tanggal ini tidak mengubah saldo." required
      />
    </ActionForm>
  );
}

function Holding({ h, o }: { h: Overview["holdings"][number]; o: Overview }) {
  const percent = h.profit !== null && h.pos && h.pos.cost > 0 ? (h.profit / h.pos.cost) * 100 : null;
  return (
    <li>
      <details className="group">
        <summary className="flex min-h-16 cursor-pointer list-none items-center gap-3 px-5 py-3 transition-colors hover:bg-soft">
          <div className="min-w-0 flex-1">
            <h4 className="font-medium break-words">{h.name}</h4>
            <p className="text-sm text-muted">{h.symbol} · {h.pos ? formatNumber(h.pos.quantity) : "data tidak konsisten"}</p>
          </div>
          <div className="text-right tabular-nums">
            <p className="font-semibold">{h.idr === null ? "Belum ada harga" : formatRupiah(h.idr)}</p>
            {h.profit !== null && h.pos!.quantity > 0 && (
              <p className={`flex items-center justify-end gap-1 text-sm ${h.profit < 0 ? "text-danger" : "text-success"}`}>
                {h.profit < 0 ? <TrendingDown aria-hidden size={14} /> : <TrendingUp aria-hidden size={14} />}
                <span className="sr-only">{h.profit < 0 ? "Rugi" : "Untung"}</span>
                {h.profit < 0 ? "−" : "+"}{percent === null ? formatMoney(Math.abs(h.profit), h.currency) : formatPercent(Math.abs(percent))}
              </p>
            )}
          </div>
          <ChevronDown aria-hidden size={18} className="shrink-0 text-muted transition-transform group-open:rotate-180" />
        </summary>
        <div className="space-y-4 px-5 pt-2 pb-5">
          <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Stat label="Untung/rugi" value={h.profit === null ? "-" : h.currency === "IDR" ? formatRupiah(h.profit) : formatMoney(h.profit, h.currency)} />
            <Stat label="Harga rata-rata" value={h.pos ? formatMoney(h.pos.average, h.currency) : "-"} />
            <Stat label="Harga terakhir" value={h.price === null ? "-" : formatMoney(h.price, h.currency)} />
            <Stat label="P/L terealisasi" value={h.pos ? formatMoney(h.pos.realized, h.currency) : "-"} />
          </dl>
          <p className="text-sm text-muted">
            {h.price_mode === "manual" ? "Harga manual" : h.live ? "Harga otomatis" : h.pos?.quantity === 0 ? "Tidak dimiliki lagi" : "Harga otomatis gagal, memakai harga tersimpan"}
            {h.priceAt && `, per ${formatDateTime(h.priceAt)}`}
          </p>
          <div className="flex flex-wrap gap-2">
            <Modal title={`Beli atau jual ${h.name}`} trigger={<><Plus aria-hidden size={16} />Beli atau jual</>}>
              <TradeForm holding={h} accounts={o.accounts} today={o.today} />
            </Modal>
            <Modal title={`Harga ${h.name}`} trigger={<><Pencil aria-hidden size={16} />Ubah harga</>}>
              <ActionForm action={setPrice} hidden={{ id: h.id }}>
                <Select name="price_mode" label="Sumber harga" options={{ auto: "Otomatis", manual: "Manual" }} defaultValue={h.price_mode} />
                <Field name="last_price" label={`Harga manual per unit (${h.currency})`} money defaultValue={h.last_price === null ? "" : String(h.last_price).replace(".", ",")} />
              </ActionForm>
            </Modal>
            <Modal title={`Riwayat ${h.name}`} trigger={`Riwayat (${h.trades.length})`}>
              <ul className="divide-y divide-line">
                {h.trades.map((t) => {
                  const text = `${t.side === "buy" ? "Beli" : "Jual"} ${formatNumber(t.quantity)} @ ${formatMoney(t.price, t.currency)}`;
                  return (
                    <li key={t.id} className="flex items-center justify-between gap-2">
                      <span>{text}<span className="block text-sm text-muted">{formatDate(t.occurred_on)}</span></span>
                      <DeleteButton compact table="asset_transactions" id={t.id} name={`${text}, ${formatDate(t.occurred_on)}`} />
                    </li>
                  );
                })}
              </ul>
            </Modal>
            <DeleteButton table="holdings" id={h.id} name={`${h.name} beserta riwayatnya`} label="Hapus aset" />
          </div>
        </div>
      </details>
    </li>
  );
}

async function Assets() {
  const o = await getOverview();
  const cost = o.holdings.filter((h) => h.profit !== null && h.currency === "IDR");
  const profit = cost.reduce((sum, h) => sum + h.profit!, 0);
  const invested = o.holdings.reduce((sum, h) => sum + (h.idr ?? 0), 0);
  const cash = o.accounts.reduce((sum, a) => sum + Math.max(0, a.idr ?? 0), 0);
  const addAsset = (
    <Modal title="Tambah aset" className="btn" trigger={<><Plus aria-hidden size={18} />Tambah aset</>}>
      <HoldingForm accounts={o.accounts} today={o.today} />
    </Modal>
  );
  return (
    <>
      <StatCards>
        <Stat label="Total aset" value={formatRupiah(o.assets)} />
        <Stat label="Investasi" value={formatRupiah(invested)} />
        <Stat label="Kas & bank" value={formatRupiah(cash)} />
        <Stat label="P/L aset rupiah" value={cost.length ? formatRupiah(profit) : "-"} tone={profit < 0 ? "text-danger" : "text-success"} />
      </StatCards>
      <section className="space-y-3">
        <SectionTitle action={o.holdings.length ? addAsset : undefined}>Investasi</SectionTitle>
        {!o.holdings.length && <Empty icon={<TrendingUp size={24} />} title="Belum ada investasi" action={addAsset}>Saham, crypto, emas, dan forex bisa dicatat di sini.</Empty>}
        {(Object.keys(ASSET_CLASSES) as (keyof typeof ASSET_CLASSES)[]).map((key) => {
          const list = o.holdings.filter((h) => h.asset_class === key);
          if (!list.length) return null;
          const incomplete = list.some((h) => h.idr === null);
          return (
            <section key={key} className="card overflow-hidden p-0">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-soft px-5 py-3">
                <h3 className="flex items-center gap-2 font-semibold">
                  <span aria-hidden className="size-3 rounded-sm" style={{ background: CLASS_COLORS[key] }} />{ASSET_CLASSES[key]}
                </h3>
                <p className="font-semibold tabular-nums">{formatRupiah(list.reduce((s, h) => s + (h.idr ?? 0), 0))}{incomplete && " (belum lengkap)"}</p>
              </div>
              <ul className="divide-y divide-line">{list.map((h) => <Holding key={h.id} h={h} o={o} />)}</ul>
            </section>
          );
        })}
      </section>
      <section className="space-y-3">
        <SectionTitle action={
          <Modal title="Tambah rekening" className={o.accounts.length ? "btn-line" : "btn"} trigger={<><Plus aria-hidden size={18} />Tambah rekening</>}>
            <AccountForm today={o.today} />
          </Modal>
        }>Kas, bank & kartu</SectionTitle>
        {!o.accounts.length ? <Empty icon={<Wallet size={24} />} title="Belum ada rekening">Tambahkan bank, tunai, e-wallet, atau kartu kredit.</Empty> : (
          <ul className="card divide-y divide-line py-0">
            {o.accounts.map((a) => (
              <li key={a.id} className="flex flex-wrap items-center gap-x-3 py-3">
                <div className="min-w-0 flex-1">
                  <h3 className="font-medium break-words">{a.name}</h3>
                  <p className="text-sm text-muted">{ACCOUNT_KINDS[a.kind]}{a.balance < 0 && " · dihitung sebagai utang"}</p>
                </div>
                <div className="text-right tabular-nums">
                  <p className="font-semibold">{formatMoney(a.balance, a.currency)}</p>
                  {a.currency !== "IDR" && <p className="text-sm text-muted">{a.idr === null ? "Kurs belum ada" : formatRupiah(a.idr)}</p>}
                </div>
                <Modal title={`Ubah ${a.name}`} className="btn-quiet" label={`Ubah ${a.name}`} trigger={<Pencil aria-hidden size={16} />}>
                  <AccountForm account={a} today={o.today} />
                  <DeleteButton table="accounts" id={a.id} name={a.name} label="Hapus rekening" />
                </Modal>
              </li>
            ))}
          </ul>
        )}
      </section>
      <p className="text-sm text-muted">
        Harga dari Yahoo Finance (tidak resmi) dan Indodax, bisa tertunda. Emas memakai harga dunia per gram, bukan harga jual Antam.
        {o.fxAt && ` Kurs per ${formatDateTime(o.fxAt)}.`}
      </p>
    </>
  );
}

export default function Page() {
  return (
    <>
      <PageHeader title="Aset" description="Nilai terkini dan untung/rugi per aset. Ketuk satu aset untuk rinciannya." />
      <Suspense fallback={<Loading />}><Assets /></Suspense>
    </>
  );
}
