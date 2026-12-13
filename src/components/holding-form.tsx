"use client";
import { useState } from "react";
import { addHolding, addTrade } from "@/app/(app)/actions";
import { CURRENCIES } from "@/lib/format";
import { ASSET_CLASSES } from "@/lib/labels";
import { ActionForm, ChipGroup, Field, Select } from "./form";

type Option = { id: string; name: string; currency: string };
const HELP: Record<string, { name: string; symbol: string; unit: string }> = {
  stock_id: { name: "Bank Central Asia", symbol: "Kode saham, misalnya BBCA.", unit: "Dalam lembar, 1 lot = 100 lembar." },
  stock_global: { name: "Apple", symbol: "Kode bursa, misalnya AAPL.", unit: "Jumlah saham." },
  crypto: { name: "Bitcoin", symbol: "Misalnya BTC.", unit: "Contoh: 0,05" },
  gold: { name: "Emas batangan", symbol: "", unit: "Dalam gram." },
  forex: { name: "Tabungan dolar", symbol: "Mata uang asing, misalnya USD.", unit: "Jumlah mata uang asing." },
};
const CURRENCY_OPTIONS = Object.fromEntries(CURRENCIES.map((c) => [c, c]));
const CLASS_OPTIONS = Object.entries(ASSET_CLASSES).map(([id, name]) => ({ id, name }));
const PRICE_OPTIONS = [{ id: "auto", name: "Otomatis" }, { id: "manual", name: "Saya isi sendiri" }];

function TradeFields({ accounts, currency, unit, today }: { accounts: Option[]; currency: string; unit: string; today: string }) {
  return (
    <>
      <Field name="quantity" label="Jumlah" hint={unit} money required />
      <Field name="price" label={`Harga per unit (${currency})`} hint="Harga saat transaksi." money required />
      <Field name="fee" label={`Biaya (${currency})`} defaultValue="0" money />
      <Select
        name="account_id" label="Rekening dana" empty="Tidak mengubah saldo rekening"
        options={accounts.filter((a) => a.currency === currency)} hint="Kosongkan untuk aset yang sudah dimiliki sebelumnya."
      />
      <Field name="occurred_on" label="Tanggal" type="date" defaultValue={today} max={today} required />
    </>
  );
}

export function HoldingForm({ accounts, today }: { accounts: Option[]; today: string }) {
  const [kind, setKind] = useState("stock_id");
  const [chosen, setChosen] = useState("IDR");
  const fixed = kind === "stock_id" || kind === "forex";
  const currency = fixed ? "IDR" : chosen;
  return (
    <ActionForm action={addHolding} reset hidden={{ currency, ...(kind === "gold" && { symbol: "XAU" }) }} submit="Tambah aset">
      <ChipGroup name="asset_class" label="Kelas aset" options={CLASS_OPTIONS} value={kind} onChange={setKind} />
      <Field name="name" label="Nama" placeholder={HELP[kind].name} maxLength={80} required />
      {kind !== "gold" && <Field name="symbol" label="Simbol" hint={HELP[kind].symbol} maxLength={15} autoCapitalize="characters" required />}
      {!fixed && <Select name="currency_choice" label="Mata uang harga" options={CURRENCY_OPTIONS} value={chosen} onChange={(e) => setChosen(e.target.value)} />}
      <div className="sm:col-span-full">
        <ChipGroup name="price_mode" label="Harga terkini" options={PRICE_OPTIONS} defaultValue="auto" />
        <p className="mt-1.5 text-[13px] text-muted">
          {kind === "gold" ? "Otomatis memakai harga emas dunia, bukan harga Antam." : "Otomatis diambil dari sumber harga publik. Pilih isi sendiri bila harganya tidak muncul."}
        </p>
      </div>
      <TradeFields accounts={accounts} currency={currency} unit={HELP[kind].unit} today={today} />
    </ActionForm>
  );
}

export function TradeForm({ holding, accounts, today }: {
  holding: { id: string; currency: string; asset_class: string }; accounts: Option[]; today: string;
}) {
  return (
    <ActionForm action={addTrade} reset hidden={{ holding_id: holding.id }}>
      <Select name="side" label="Jenis" options={{ buy: "Beli", sell: "Jual" }} />
      <TradeFields accounts={accounts} currency={holding.currency} unit={HELP[holding.asset_class].unit} today={today} />
    </ActionForm>
  );
}
