"use client";
import { useState } from "react";
import { saveTransaction } from "@/app/(app)/actions";
import type { Category } from "@/lib/data";
import { moneyToInput } from "@/lib/format";
import { TX_KINDS } from "@/lib/labels";
import { ActionForm, Field, Select } from "./form";

export type Transaction = {
  id: string; kind: keyof typeof TX_KINDS; account_id: string; currency: string; amount: number; category_id: string | null;
  to_account_id: string | null; to_currency: string | null; to_amount: number | null; occurred_on: string; note: string;
};

export function TransactionForm({ accounts, categories, today, tx }: {
  accounts: { id: string; name: string; currency: string }[]; categories: Category[]; today: string; tx?: Transaction;
}) {
  const [kind, setKind] = useState<Transaction["kind"]>(tx?.kind ?? "expense");
  const [from, setFrom] = useState(tx?.account_id ?? accounts[0]?.id ?? "");
  const [to, setTo] = useState(tx?.to_account_id ?? "");
  const currency = accounts.find((a) => a.id === from)?.currency ?? "IDR";
  const target = accounts.find((a) => a.id === to)?.currency;
  return (
    <ActionForm action={saveTransaction} reset={!tx} hidden={{ kind, ...(tx && { id: tx.id }) }}>
      <fieldset className="sm:col-span-full">
        <legend className="label">Jenis</legend>
        <div className="grid grid-cols-3 gap-2">
          {Object.entries(TX_KINDS).map(([key, label]) => (
            <button
              key={key} type="button" aria-pressed={kind === key} onClick={() => setKind(key as Transaction["kind"])}
              className="min-h-11 cursor-pointer rounded-lg border border-control px-1 text-sm transition-colors aria-pressed:border-accent aria-pressed:font-semibold aria-pressed:text-accent"
            >{label}</button>
          ))}
        </div>
      </fieldset>
      <Field name="amount" label={`Jumlah (${currency})`} placeholder="50.000" money defaultValue={tx && moneyToInput(tx.amount)} required />
      <Select name="account_id" label={kind === "transfer" ? "Dari rekening" : "Rekening"} options={accounts} value={from} onChange={(e) => setFrom(e.target.value)} />
      {kind === "transfer" ? (
        <>
          <Select
            name="to_account_id" label="Ke rekening" empty="Pilih rekening" value={to} onChange={(e) => setTo(e.target.value)}
            options={accounts.filter((a) => a.id !== from)} hint="Bayar tagihan kartu: pilih kartu kreditnya."
          />
          {target && target !== currency && (
            <Field name="to_amount" label={`Jumlah diterima (${target})`} money defaultValue={tx?.to_amount ? moneyToInput(tx.to_amount) : undefined} required />
          )}
        </>
      ) : (
        <Select
          key={kind} name="category_id" label="Kategori" empty="Tanpa kategori"
          options={categories.filter((c) => c.kind === kind)} defaultValue={tx?.category_id ?? ""}
        />
      )}
      <Field name="occurred_on" label="Tanggal" type="date" max={today} defaultValue={tx?.occurred_on ?? today} required />
      <Field name="note" label="Catatan (opsional)" maxLength={200} defaultValue={tx?.note} />
    </ActionForm>
  );
}
