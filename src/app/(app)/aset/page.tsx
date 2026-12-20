import type { Metadata } from "next";
import { Suspense } from "react";
import { saveAccount, setPrice } from "../actions";
import { Banknote, ChevronDown, CreditCard, History, Landmark, Pencil, Plus, Smartphone, TrendingUp, Wallet } from "lucide-react";
import { DeleteButton } from "@/components/delete-button";
import { ActionForm, Field, Select } from "@/components/form";
import { Modal } from "@/components/modal";
import { HoldingForm, TradeForm } from "@/components/holding-form";
import { Delta, Disclosure, Empty, Loading, Money, PageHeader, SectionTitle, Stat, StatCards } from "@/components/ui";
import { getOverview, type Account, type Overview } from "@/lib/data";
import { CURRENCIES, formatDate, formatDateTime, formatMoney, formatNumber, moneyToInput } from "@/lib/format";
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

type H = Overview["holdings"][number];
const ROW = "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 md:grid-cols-[minmax(0,2.2fr)_minmax(0,1fr)_minmax(0,1.1fr)_minmax(0,1.2fr)_minmax(0,1.1fr)_20px]";

function priceStatus(h: H): { tone: "good" | "warn" | "bad" | "neutral"; label: string } {
  if (h.pos?.quantity === 0) return { tone: "neutral", label: "Sudah dijual" };
  if (h.price === null) return { tone: "bad", label: "Belum ada harga" };
  if (h.idr === null) return { tone: "warn", label: "Kurs belum ada" };
  if (h.price_mode === "manual") return { tone: "neutral", label: "Harga manual" };
  return h.live ? { tone: "good", label: h.daily ? "Harga harian" : "Harga terkini" } : { tone: "warn", label: h.stale ? "Harga lama" : "Harga cadangan" };
}
const DOT = { good: "bg-positive", warn: "bg-warning", bad: "bg-negative", neutral: "bg-control" };

function Holding({ h, o }: { h: H; o: Overview }) {
  const percent = h.profit !== null && h.pos && h.pos.cost > 0 ? (h.profit / h.pos.cost) * 100 : null;
  const status = priceStatus(h);
  const owned = h.pos && h.pos.quantity > 0;
  return (
    <li>
      <details className="group">
        <summary className={`${ROW} min-h-16 cursor-pointer list-none px-4 py-3 hover:bg-sunk transition-colors hover:bg-sunk md:px-6`}>
          <div className="min-w-0">
            <h4 className="font-semibold">{h.name}</h4>
            <p className="flex flex-wrap items-center gap-1.5 text-[13px] text-muted">
              <span className="font-medium tracking-wide">{h.symbol}</span>
              <span aria-hidden>·</span>
              <span aria-hidden className={`size-1.5 rounded-full ${DOT[status.tone]}`} />{status.label}{(!h.live || h.daily) && h.priceAt && h.price !== null && <span>· {formatDate(h.priceAt.slice(0, 10))}</span>}
            </p>
          </div>
          <p className="hidden text-right text-sm num md:block">{h.pos ? formatNumber(h.pos.quantity) : "–"}</p>
          <p className="hidden text-right text-sm md:block">{h.price === null ? "–" : <Money value={h.price} currency={h.currency} precise={h.currency !== "IDR"} />}</p>
          <div className="text-right">
            <p className="font-semibold">
              {h.idr !== null ? <Money value={h.idr} /> : h.value !== null ? <Money value={h.value} currency={h.currency} /> : <span className="text-muted">–</span>}
            </p>
            {owned && h.profit !== null && (
              <p className="text-[13px] md:hidden"><Delta value={h.profit} percent={percent} money={false} /></p>
            )}
          </div>
          <p className="hidden text-right text-sm md:block">
            {owned && h.profit !== null ? <Delta value={h.profit} percent={percent} money={false} /> : <span className="text-muted">–</span>}
          </p>
          <ChevronDown aria-hidden size={18} className="hidden shrink-0 text-muted transition-transform duration-200 group-open:rotate-180 md:block" />
        </summary>
        <div className="space-y-5 border-t border-line bg-sunk/60 px-5 pt-4 pb-5 md:px-6">
          <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <Stat label="Untung/rugi" value={h.profit === null ? "–" : <Money value={h.profit} currency={h.currency} signed />} tone={h.profit !== null && h.profit < 0 ? "text-negative" : ""} />
            <Stat label="Modal tersisa" value={h.pos ? <Money value={h.pos.cost} currency={h.currency} precise /> : "–"} />
            <Stat label="Harga rata-rata" value={h.pos ? <Money value={h.pos.average} currency={h.currency} precise /> : "–"} />
            <Stat label="Harga terakhir" value={h.price === null ? "–" : <Money value={h.price} currency={h.currency} precise />} />
            <Stat label="Untung terealisasi" value={h.pos ? <Money value={h.pos.realized} currency={h.currency} signed /> : "–"} />
          </dl>
          <p className="text-[13px] text-muted">
            {h.price_mode === "manual" ? "Harga diisi manual" : h.stale ? "Pembaruan tertunda, memakai harga terakhir" : h.live ? (h.daily ? "Harga harian" : "Harga otomatis") : h.pos?.quantity === 0 ? "Tidak dimiliki lagi" : "Harga otomatis gagal dimuat, memakai harga tersimpan"}
            {h.priceAt && `, per ${formatDateTime(h.priceAt)}`}{h.idr === null && h.value !== null && ". Nilai rupiah muncul setelah kurs tersedia"}.
          </p>
          <div className="flex flex-wrap gap-2">
            <Modal title={`Beli atau jual ${h.name}`} className="btn" trigger={<><Plus aria-hidden size={16} />Beli atau jual</>}>
              <TradeForm holding={h} accounts={o.accounts} today={o.today} />
            </Modal>
            <Modal title={`Harga ${h.name}`} trigger={<><Pencil aria-hidden size={16} />Ubah harga</>}>
              <ActionForm action={setPrice} hidden={{ id: h.id }}>
                <Select name="price_mode" label="Sumber harga" options={{ auto: "Otomatis", manual: "Manual" }} defaultValue={h.price_mode} />
                <Field name="last_price" label={`Harga manual per unit (${h.currency})`} money defaultValue={h.last_price === null ? "" : String(h.last_price).replace(".", ",")} />
              </ActionForm>
            </Modal>
            <Modal title={`Riwayat ${h.name}`} trigger={<><History aria-hidden size={16} />Riwayat ({h.trades.length})</>}>
              <ul className="rows">
                {h.trades.map((t) => {
                  const text = `${t.side === "buy" ? "Beli" : "Jual"} ${formatNumber(t.quantity)} @ ${formatMoney(t.price, t.currency)}`;
                  return (
                    <li key={t.id} className="flex items-center justify-between gap-2 py-2">
                      <span>{text}<span className="block text-[13px] text-muted">{formatDate(t.occurred_on)}</span></span>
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

const KIND_ICON = { bank: Landmark, cash: Banknote, ewallet: Smartphone, credit_card: CreditCard };

async function Assets() {
  const o = await getOverview();
  const cost = o.holdings.filter((h) => h.profit !== null && h.currency === "IDR" && h.pos && h.pos.quantity > 0);
  const profit = cost.reduce((sum, h) => sum + h.profit!, 0);
  const invested = o.holdings.reduce((sum, h) => sum + (h.idr ?? 0), 0);
  const cash = o.accounts.reduce((sum, a) => sum + Math.max(0, a.idr ?? 0), 0);
  const addAsset = (
    <Modal title="Tambah aset" className="btn" trigger={<><Plus aria-hidden size={17} />Tambah aset</>}>
      <HoldingForm accounts={o.accounts} today={o.today} />
    </Modal>
  );
  const addAccount = (
    <Modal title="Tambah rekening" className={o.accounts.length ? "btn-line" : "btn"} trigger={<><Plus aria-hidden size={17} />Tambah rekening</>}>
      <AccountForm today={o.today} />
    </Modal>
  );
  const classes = (Object.keys(ASSET_CLASSES) as (keyof typeof ASSET_CLASSES)[]).filter((key) => o.holdings.some((h) => h.asset_class === key));
  return (
    <>
      <StatCards className="rise">
        <Stat label="Total aset" value={<Money value={o.assets} />} sub={o.issues > 0 && <span className="text-warning">{o.issues} item belum dihitung</span>} />
        <Stat label="Investasi" value={<Money value={invested} />} sub={<span className="text-muted">{o.holdings.filter((h) => h.pos && h.pos.quantity > 0).length} aset</span>} />
        <Stat label="Kas & bank" value={<Money value={cash} />} sub={<span className="text-muted">{o.accounts.length} rekening</span>} />
        <Stat label="Untung/rugi" value={cost.length ? <Money value={profit} signed /> : "–"} tone={profit < 0 ? "text-negative" : profit > 0 ? "text-positive" : ""} sub={<span className="text-muted">Investasi dalam rupiah</span>} />
      </StatCards>

      <section className="rise-2 space-y-3">
        <SectionTitle action={<div className="flex gap-2">{addAsset}</div>}>Investasi</SectionTitle>
        {!o.holdings.length ? (
          <Empty icon={<TrendingUp size={22} />} title="Belum ada investasi">Catat saham Indonesia, saham global, crypto, emas, atau valas. Periksa sumber dan waktu harga di rincian investasi.</Empty>
        ) : (
          <div className="card overflow-hidden p-0 md:p-0">
            <div aria-hidden className={`${ROW} hidden border-b border-line px-6 py-3 text-xs font-medium tracking-[0.06em] text-muted uppercase md:grid`}>
              <span>Aset</span><span className="text-right">Jumlah</span><span className="text-right">Harga</span><span className="text-right">Nilai</span><span className="text-right">Untung/rugi</span><span />
            </div>
            {classes.map((key) => {
              const list = o.holdings.filter((h) => h.asset_class === key);
              const incomplete = list.some((h) => h.idr === null && h.pos?.quantity !== 0);
              return (
                <section key={key} className="border-b border-line last:border-0">
                  <div className="flex items-center justify-between gap-2 bg-sunk/70 px-5 py-2.5 md:px-6">
                    <h3 className="flex items-center gap-2.5 text-sm font-medium">
                      <span aria-hidden className="size-2.5 rounded-full" style={{ background: CLASS_COLORS[key] }} />{ASSET_CLASSES[key]}
                    </h3>
                    <p className="text-sm font-medium">
                      {(() => {
                        const sum = list.reduce((s, h) => s + (h.idr ?? 0), 0);
                        if (incomplete && sum === 0) return <span className="font-normal text-muted">Belum dihitung</span>;
                        return <><Money value={sum} />{incomplete && <span className="font-normal text-muted"> + belum dihitung</span>}</>;
                      })()}
                    </p>
                  </div>
                  <ul className="rows">{list.map((h) => <Holding key={h.id} h={h} o={o} />)}</ul>
                </section>
              );
            })}
          </div>
        )}
        {o.holdings.length === 0 && <div className="flex justify-center">{addAsset}</div>}
      </section>

      <section className="rise-3 space-y-3">
        <SectionTitle action={addAccount}>Kas, bank & kartu</SectionTitle>
        {!o.accounts.length ? <Empty icon={<Wallet size={22} />} title="Belum ada rekening">Tambahkan rekening bank, dompet tunai, e-wallet, atau kartu kredit.</Empty> : (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {o.accounts.map((a) => {
              const Icon = KIND_ICON[a.kind];
              return (
                <li key={a.id} className="card flex flex-col gap-3 p-4 md:p-5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-3">
                      <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-xl bg-sunk text-accent"><Icon size={17} strokeWidth={1.8} /></span>
                      <div className="min-w-0"><h3 className="truncate font-medium">{a.name}</h3><p className="text-[13px] text-muted">{ACCOUNT_KINDS[a.kind]}{a.currency !== "IDR" && ` · ${a.currency}`}</p></div>
                    </div>
                    <Modal title={`Ubah ${a.name}`} className="btn-quiet -mt-2 -mr-2 size-10 justify-center p-0" label={`Ubah ${a.name}`} trigger={<Pencil aria-hidden size={16} />}>
                      <AccountForm account={a} today={o.today} />
                      <DeleteButton table="accounts" id={a.id} name={a.name} label="Hapus rekening" />
                    </Modal>
                  </div>
                  <div>
                    <p className={`text-xl font-semibold tracking-[-0.01em] ${a.balance < 0 ? "text-negative" : ""}`}><Money value={a.balance} currency={a.currency} /></p>
                    <p className="text-[13px] text-muted">
                      {a.balance < 0 ? "Dihitung sebagai utang" : a.currency !== "IDR" ? (a.idr === null ? "Kurs belum ada" : <>≈ <Money value={a.idr} /></>) : "Saldo saat ini"}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
      <Disclosure small title="Tentang sumber harga">
        <p className="text-[13px] text-muted">
          Harga saham dari Yahoo Finance (tidak resmi) dan crypto dari Indodax, bisa tertunda beberapa menit. Emas memakai harga dunia per gram, bukan harga jual Antam.
          {o.fxAt && ` Kurs per ${formatDateTime(o.fxAt)}.`}
        </p>
      </Disclosure>
    </>
  );
}

export default function Page() {
  return (
    <>
      <PageHeader title="Aset" description="Semua yang Anda miliki, dari rekening sampai investasi. Pilih satu aset untuk melihat rincian dan riwayatnya." />
      <Suspense fallback={<Loading />}><Assets /></Suspense>
    </>
  );
}
