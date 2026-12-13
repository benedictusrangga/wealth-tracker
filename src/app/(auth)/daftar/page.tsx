import type { Metadata } from "next";
import Link from "next/link";
import { signUp } from "@/app/auth/actions";
import { AuthForm } from "@/components/auth-form";

export const metadata: Metadata = { title: "Daftar" };

export default function Page() {
  return (
    <>
      <div className="space-y-1.5">
        <h1 className="font-display text-[2.375rem] leading-tight">Buat akun</h1>
        <p className="text-sm text-muted">Mulai dari rekening yang Anda punya. Butuh waktu sekitar dua menit.</p>
      </div>
      <AuthForm
        action={signUp}
        submit="Buat akun"
        fields={[
          { name: "name", label: "Nama panggilan", autoComplete: "name" },
          { name: "email", label: "Email", autoComplete: "email" },
          { name: "password", label: "Kata sandi", autoComplete: "new-password", hint: "Minimal 8 karakter." },
        ]}
      />
      <p className="text-sm text-muted">Sudah punya akun? <Link className="link" href="/masuk">Masuk</Link></p>
    </>
  );
}
