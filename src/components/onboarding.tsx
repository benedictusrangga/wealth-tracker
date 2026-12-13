"use client";
import { useState } from "react";
import { saveAccount } from "@/app/(app)/actions";
import { ACCOUNT_KINDS } from "@/lib/labels";
import { ActionForm, ChipGroup, Field } from "./form";

const KIND_OPTIONS = Object.entries(ACCOUNT_KINDS).map(([id, name]) => ({ id, name }));
const EXAMPLE: Record<string, { name: string; balance: string; hint: string }> = {
  bank: { name: "BCA", balance: "12.500.000", hint: "Lihat saldo di aplikasi bank Anda hari ini." },
  cash: { name: "Dompet", balance: "350rb", hint: "Kira-kira juga tidak apa-apa." },
  ewallet: { name: "GoPay", balance: "200rb", hint: "Lihat saldo di aplikasinya." },
  credit_card: { name: "Kartu kredit BNI", balance: "-1,2jt", hint: "Tagihan berjalan ditulis negatif, misalnya -1,2jt." },
};

/** Rekening pertama: cukup jenis, nama, dan saldo hari ini. Mata uang dan tanggal memakai bawaan. */
export function FirstAccount({ today }: { today: string }) {
  const [kind, setKind] = useState("bank");
  const example = EXAMPLE[kind];
  return (
    <ActionForm action={saveAccount} hidden={{ kind, currency: "IDR", opening_date: today }} submit="Simpan dan lihat ringkasan" wideSubmit>
      <ChipGroup name="kind_choice" label="Jenis" options={KIND_OPTIONS} value={kind} onChange={setKind} />
      <Field name="name" label="Nama" placeholder={`Misalnya ${example.name}`} maxLength={60} required />
      <Field name="opening_balance" label="Saldo hari ini" placeholder={example.balance} hint={example.hint} inputMode="text" required />
    </ActionForm>
  );
}
