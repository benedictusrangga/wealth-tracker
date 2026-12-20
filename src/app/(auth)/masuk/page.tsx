import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { signIn } from "@/app/auth/actions";
import { AuthForm } from "@/components/auth-form";

export const metadata: Metadata = { title: "Masuk" };
type Props = { searchParams: Promise<{ info?: string | string[] }> };

async function Notice({ searchParams }: Props) {
  if ((await searchParams).info !== "tautan") return null;
  return (
    <p role="alert" className="rounded-xl bg-negative-soft px-3.5 py-2.5 text-sm text-negative">
      Tautan tidak bisa dipakai. Jika baru mendaftar, email Anda mungkin sudah terkonfirmasi, jadi coba masuk. Jika mereset kata sandi, minta tautan baru.
    </p>
  );
}

export default function Page({ searchParams }: Props) {
  return (
    <>
      <div className="space-y-1.5">
        <h1 className="font-display text-[2.375rem] leading-tight">Selamat datang kembali</h1>
        <p className="text-sm text-muted">Masuk untuk melihat kekayaan bersih Anda hari ini.</p>
      </div>
      <Suspense>
        <Notice searchParams={searchParams} />
      </Suspense>
      <AuthForm
        action={signIn}
        submit="Masuk"
        fields={[
          { name: "email", label: "Email", autoComplete: "email" },
          { name: "password", label: "Kata sandi", autoComplete: "current-password" },
        ]}
      />
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <span className="text-muted">Belum punya akun? <Link className="link" href="/daftar">Daftar gratis</Link></span>
        <Link className="link" href="/lupa-sandi">Lupa kata sandi?</Link>
      </div>
    </>
  );
}
