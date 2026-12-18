import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AiCapture } from "@/components/ai-capture";
import { DeleteButton } from "@/components/delete-button";
import { ImportForm } from "@/components/import-form";
import { FileSpreadsheet, Wallet } from "lucide-react";
import { Empty, Loading, PageHeader, SectionTitle } from "@/components/ui";
import { getAccounts, getCategories } from "@/lib/data";
import { fetchAll } from "@/lib/db";
import { formatDateTime } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Impor Data" };

async function Import() {
  const [accounts, categories] = await Promise.all([getAccounts(), getCategories()]);
  if (!accounts.length) return <Empty icon={<Wallet size={22} />} title="Tambahkan rekening dulu" action={<Link className="btn" href="/aset">Tambah rekening</Link>}>Transaksi hasil impor perlu tahu masuk ke rekening mana.</Empty>;
  const supabase = await createClient();
  const batches = await fetchAll<{ id: string; filename: string; created_at: string }>((from, to) =>
    supabase.from("import_batches").select("id, filename, created_at").order("created_at", { ascending: false }).order("id").range(from, to));
  return (
    <>

      <ImportForm accounts={accounts} />
      <AiCapture accounts={accounts} categories={categories} sources={["mutasi"]} />
      {batches.length > 0 && (
        <section className="space-y-3">
          <SectionTitle description="Membatalkan impor menghapus semua transaksi dari file itu.">Riwayat impor</SectionTitle>
          <ul className="card rows p-0 md:p-0">
            {batches.map((b) => (
              <li key={b.id} className="flex items-center gap-3 px-5 py-3 md:px-6">
                <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-xl bg-sunk text-muted"><FileSpreadsheet size={16} /></span>
                <span className="min-w-0 flex-1"><span className="block truncate text-sm">{b.filename}</span><span className="block text-[13px] text-muted">{formatDateTime(b.created_at)}</span></span>
                <DeleteButton table="import_batches" id={b.id} name={`impor ${b.filename} dan semua transaksinya`} label="Batalkan impor" />
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

export default function Page() {
  return (
    <>
      <PageHeader title="Impor Data" description="Pilih rekening, lalu periksa transaksi dan kemungkinan duplikat sebelum menyimpan. Berkas yang dibaca dengan AI dikirim ke Google Gemini." />
      <Suspense fallback={<Loading variant="form" />}><Import /></Suspense>
    </>
  );
}
