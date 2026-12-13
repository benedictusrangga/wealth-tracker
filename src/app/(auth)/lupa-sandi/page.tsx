import type { Metadata } from "next";
import Link from "next/link";
import { requestReset } from "@/app/auth/actions";
import { AuthForm } from "@/components/auth-form";

export const metadata: Metadata = { title: "Lupa kata sandi" };

export default function Page() {
  return (
    <>
      <div className="space-y-1.5">
        <h1 className="font-display text-[2.375rem] leading-tight">Lupa kata sandi</h1>
        <p className="text-sm text-muted">Masukkan email akun Anda. Kami kirim tautan untuk membuat kata sandi baru.</p>
      </div>
      <AuthForm
        action={requestReset}
        submit="Kirim tautan reset"
        fields={[{ name: "email", label: "Email", autoComplete: "email" }]}
      />
      <Link className="link text-sm" href="/masuk">Kembali ke halaman masuk</Link>
    </>
  );
}
