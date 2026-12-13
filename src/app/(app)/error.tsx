"use client";
import Link from "next/link";
import { RotateCw, TriangleAlert } from "lucide-react";

export default function ErrorPage({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return (
    <div role="alert" className="card mx-auto flex max-w-lg flex-col items-center gap-4 py-12 text-center">
      <span aria-hidden className="grid size-12 place-items-center rounded-2xl bg-warning-soft text-warning"><TriangleAlert size={22} /></span>
      <div className="space-y-1.5">
        <h2 className="font-display text-[1.75rem] leading-tight">Data belum bisa dimuat</h2>
        <p className="text-sm text-muted">Biasanya karena koneksi terputus sebentar. Data Anda aman dan tidak ada yang berubah.</p>
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        <button type="button" className="btn" onClick={() => retry()}><RotateCw aria-hidden size={16} />Coba lagi</button>
        <Link className="btn-line" href="/">Ke Ringkasan</Link>
      </div>
      {error.digest && <p className="text-[12px] text-control">Kode kesalahan {error.digest}</p>}
    </div>
  );
}
