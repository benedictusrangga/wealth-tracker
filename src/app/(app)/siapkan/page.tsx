import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Siapkan database" };
export default function Page() {
  return (
    <>
      <h1 className="text-2xl font-semibold">Database belum lengkap</h1>
      <div className="card space-y-3">
        <p>Jalankan isi file <code className="break-all">supabase/migrations/20261203000002_mvp.sql</code> sekali di SQL Editor Supabase.</p>
        <Link className="btn inline-block" href="/">Coba lagi</Link>
      </div>
    </>
  );
}
