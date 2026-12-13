import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AiCapture } from "@/components/ai-capture";
import { DeleteButton } from "@/components/delete-button";
import { ImportForm } from "@/components/import-form";
import { Loading, PageHeader } from "@/components/ui";
import { getAccounts, getCategories } from "@/lib/data";
import { fetchAll } from "@/lib/db";
import { formatDateTime } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Impor Data" };

async function Import() {
  const [accounts, categories] = await Promise.all([getAccounts(), getCategories()]);
  if (!accounts.length) return <p className="card"><Link className="link" href="/aset">Tambah rekening</Link> dulu sebelum mengimpor.</p>;
  const supabase = await createClient();
  const batches = await fetchAll<{ id: string; filename: string; created_at: string }>((from, to) =>
    supabase.from("import_batches").select("id, filename, created_at").order("created_at", { ascending: false }).order("id").range(from, to));
  return (
    <>
      <AiCapture accounts={accounts} categories={categories} sources={["mutasi"]} />
      <ImportForm accounts={accounts} />
      {batches.length > 0 && (
        <section className="card space-y-2">
          <h2 className="text-lg font-semibold">Riwayat impor</h2>
          <ul className="divide-y divide-line">
            {batches.map((b) => (
              <li key={b.id} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <span className="min-w-0 break-words">{b.filename} · {formatDateTime(b.created_at)}</span>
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
      <PageHeader title="Impor Data" description="Baris pertama harus judul kolom, maksimal 1.000 baris per file. File diproses di browser, lalu hanya baris transaksi yang dikirim." />
      <Suspense fallback={<Loading />}><Import /></Suspense>
    </>
  );
}
