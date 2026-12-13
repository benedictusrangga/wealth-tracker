import type { Metadata } from "next";
import Link from "next/link";
import { Database } from "lucide-react";
import { PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Siapkan database" };
export default function Page() {
  return (
    <>
      <PageHeader title="Database belum lengkap" description="Satu langkah lagi sebelum aplikasi bisa dipakai." />
      <div className="card max-w-2xl space-y-4">
        <span aria-hidden className="grid size-10 place-items-center rounded-xl bg-warning-soft text-warning"><Database size={18} /></span>
        <p className="text-sm">Jalankan isi file berikut satu kali di SQL Editor Supabase, lalu muat ulang halaman ini.</p>
        <code className="block rounded-xl bg-sunk px-4 py-3 text-[13px] break-all">supabase/migrations/20261203000002_mvp.sql</code>
        <Link className="btn w-fit" href="/">Coba lagi</Link>
      </div>
    </>
  );
}
