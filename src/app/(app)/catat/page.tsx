import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AiCapture } from "@/components/ai-capture";
import { TransactionForm } from "@/components/transaction-form";
import { Loading, PageHeader } from "@/components/ui";
import { getAccounts, getCategories } from "@/lib/data";
import { todayJakarta } from "@/lib/format";

export const metadata: Metadata = { title: "Catat" };

async function Entry() {
  const [accounts, categories] = await Promise.all([getAccounts(), getCategories()]);
  if (!accounts.length) {
    return (
      <div className="card space-y-3">
        <p>Tambahkan rekening dulu sebelum mencatat transaksi.</p>
        <Link className="btn inline-block" href="/aset">Tambah rekening</Link>
      </div>
    );
  }
  return (
    <>
      <div className="max-w-3xl"><AiCapture accounts={accounts} categories={categories} sources={["teks", "struk"]} /></div>
      <div className="card max-w-3xl"><TransactionForm accounts={accounts} categories={categories} today={todayJakarta()} /></div>
    </>
  );
}

export default function Page() {
  return (
    <>
      <PageHeader title="Catat transaksi" />
      <Suspense fallback={<Loading />}><Entry /></Suspense>
      <p className="text-sm text-muted">
        Beli atau jual investasi dicatat di <Link className="link" href="/aset">Aset</Link>, cicilan di <Link className="link" href="/utang">Utang & Cicilan</Link>.
        Punya mutasi bank? <Link className="link" href="/impor">Impor CSV atau Excel</Link>.
      </p>
    </>
  );
}
