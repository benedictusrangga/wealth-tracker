"use client";

export default function ErrorPage() {
  return (
    <div role="alert" className="card space-y-3">
      <p className="font-medium">Data gagal dimuat</p>
      <p className="text-muted">Periksa koneksi, lalu muat ulang halaman.</p>
      <button className="btn" onClick={() => location.reload()}>Muat ulang</button>
    </div>
  );
}
