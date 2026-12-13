import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, FileSpreadsheet, TrendingUp, Wallet } from "lucide-react";
import { AiCapture } from "@/components/ai-capture";
import { TransactionForm } from "@/components/transaction-form";
import { Empty, Loading, PageHeader } from "@/components/ui";
import { getAccounts, getCategories } from "@/lib/data";
import { todayJakarta } from "@/lib/format";

export const metadata: Metadata = { title: "Catat" };

const MORE = [
  { href: "/aset", icon: TrendingUp, title: "Beli atau jual investasi", text: "Dicatat di halaman Aset" },
  { href: "/utang", icon: Wallet, title: "Bayar cicilan", text: "Dicatat di Utang & Cicilan" },
  { href: "/impor", icon: FileSpreadsheet, title: "Impor mutasi bank", text: "CSV, Excel, foto, atau PDF" },
];

async function Entry() {
  const [accounts, categories] = await Promise.all([getAccounts(), getCategories()]);
  if (!accounts.length) {
    return (
      <Empty icon={<Wallet size={22} />} title="Tambahkan rekening dulu" action={<Link className="btn" href="/aset">Tambah rekening</Link>}>
        Setiap transaksi masuk ke satu rekening, misalnya rekening bank, dompet tunai, atau e-wallet.
      </Empty>
    );
  }
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
      <section aria-label="Catat manual" className="card rise">
        <TransactionForm accounts={accounts} categories={categories} today={todayJakarta()} />
      </section>
      <div className="rise-2 space-y-6">
        <AiCapture accounts={accounts} categories={categories} sources={["teks", "struk"]} />
        <nav aria-label="Pencatatan lain" className="card rows p-0 md:p-0">
          {MORE.map(({ href, icon: Icon, title, text }) => (
            <Link key={href} href={href} className="group flex min-h-16 items-center gap-3.5 px-5 transition-colors hover:bg-sunk">
              <span aria-hidden className="grid size-9 place-items-center rounded-xl bg-sunk text-accent"><Icon size={17} strokeWidth={1.9} /></span>
              <span className="min-w-0 flex-1"><span className="block text-sm font-medium">{title}</span><span className="block text-[13px] text-muted">{text}</span></span>
              <ArrowRight aria-hidden size={16} className="text-muted transition-transform group-hover:translate-x-0.5" />
            </Link>
          ))}
        </nav>
      </div>
    </div>
  );
}

export default function Page() {
  return (
    <>
      <PageHeader title="Catat transaksi" description="Ketik jumlahnya dulu, sisanya cukup dipilih. Tekan N di mana saja untuk kembali ke sini." />
      <Suspense fallback={<Loading variant="form" />}><Entry /></Suspense>
    </>
  );
}
