"use client";
import { useState } from "react";
import { saveTransaction } from "@/app/(app)/actions";
import type { Category } from "@/lib/data";
import { formatMoney, moneyToInput, parseMoney } from "@/lib/format";
import { TX_KINDS } from "@/lib/labels";
import { ActionForm, ChipGroup, Field } from "./form";

export type Transaction = {
  id: string; kind: keyof typeof TX_KINDS; account_id: string; currency: string; amount: number; category_id: string | null;
  to_account_id: string | null; to_currency: string | null; to_amount: number | null; occurred_on: string; note: string;
};

const shift = (day: string, delta: number) => new Date(Date.parse(`${day}T00:00:00Z`) + delta * 86_400_000).toISOString().slice(0, 10);

/** Jumlah lebih dulu, lalu pilihan cepat. Menerima singkatan seperti 35rb atau 1,5jt. */
export function TransactionForm({ accounts, categories, today, tx }: {
  accounts: { id: string; name: string; currency: string }[]; categories: Category[]; today: string; tx?: Transaction;
}) {
  const [kind, setKind] = useState<Transaction["kind"]>(tx?.kind ?? "expense");
  const [from, setFrom] = useState(tx?.account_id ?? accounts[0]?.id ?? "");
  const [to, setTo] = useState(tx?.to_account_id ?? "");
  const [amount, setAmount] = useState(tx ? moneyToInput(tx.amount) : "");
  const [day, setDay] = useState(tx?.occurred_on ?? today);
  const currency = accounts.find((a) => a.id === from)?.currency ?? "IDR";
  const target = accounts.find((a) => a.id === to)?.currency;
  const parsed = amount.trim() ? parseMoney(amount) : null;
  const shorthand = parsed !== null && /[a-z]/i.test(amount.replace(/^\s*rp/i, ""));
  const reset = () => { setAmount(""); setDay(today); };

  return (
    <ActionForm action={saveTransaction} reset={!tx} onReset={reset} hidden={{ kind, ...(tx && { id: tx.id }) }} submit={tx ? "Simpan perubahan" : "Simpan transaksi"} wideSubmit className="grid gap-5 sm:grid-cols-2">
      <div className="segmented grid grid-cols-3 sm:col-span-full" role="group" aria-label="Jenis transaksi">
        {Object.entries(TX_KINDS).map(([key, label]) => (
          <button key={key} type="button" aria-pressed={kind === key} onClick={() => setKind(key as Transaction["kind"])}>{label}</button>
        ))}
      </div>

      <div className="sm:col-span-full">
        <Field
          name="amount" label={`Jumlah (${currency})`} placeholder="0" money required autoFocus={!tx}
          value={amount} onChange={(e) => setAmount(e.target.value)}
          className="input min-h-16 font-display text-[2.5rem] leading-none tracking-[-0.01em] num"
          hint={shorthand ? `= ${formatMoney(parsed!, currency)}` : "Bisa diketik singkat: 35rb, 250k, atau 1,5jt."}
        />
      </div>

      {kind === "transfer" && <p className="sm:col-span-full text-sm text-muted">Transfer antar rekening sendiri tidak dihitung sebagai pemasukan atau pengeluaran.</p>}
      <ChipGroup name="account_id" label={kind === "transfer" ? "Dari rekening" : "Rekening"} options={accounts} value={from} onChange={setFrom} />
      {kind === "transfer" ? (
        <>
          <ChipGroup name="to_account_id" label="Ke rekening" options={accounts.filter((a) => a.id !== from)} value={to} onChange={setTo} />
          <p className="-mt-3 text-[13px] text-muted sm:col-span-full">Membayar tagihan kartu kredit: pilih kartunya sebagai tujuan.</p>
          {target && target !== currency && (
            <Field name="to_amount" label={`Jumlah diterima (${target})`} money defaultValue={tx?.to_amount ? moneyToInput(tx.to_amount) : undefined} required />
          )}
        </>
      ) : (
        <ChipGroup
          key={kind} name="category_id" label="Kategori" empty="Tanpa kategori"
          options={categories.filter((c) => c.kind === kind)} defaultValue={tx?.kind === kind ? tx.category_id ?? "" : ""}
        />
      )}

      <div className="min-w-0">
        <Field name="occurred_on" label="Tanggal" type="date" max={today} value={day} onChange={(e) => setDay(e.target.value)} required />
        <div className="mt-2 flex gap-2">
          <button type="button" className="chip" aria-pressed={day === today} onClick={() => setDay(today)}>Hari ini</button>
          <button type="button" className="chip" aria-pressed={day === shift(today, -1)} onClick={() => setDay(shift(today, -1))}>Kemarin</button>
        </div>
      </div>
      <Field name="note" label="Catatan (opsional)" placeholder="Makan siang dengan tim" maxLength={200} defaultValue={tx?.note} />
    </ActionForm>
  );
}
