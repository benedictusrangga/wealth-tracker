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
    <p role="alert" className="text-sm text-danger">
      Tautan tidak valid atau kedaluwarsa. Buka di browser yang sama dengan saat meminta, atau minta ulang.
    </p>
  );
}

export default function Page({ searchParams }: Props) {
  return (
    <>
      <h1 className="text-2xl font-semibold">Masuk</h1>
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
      <p className="flex justify-between text-sm">
        <Link className="link" href="/daftar">Buat akun</Link>
        <Link className="link" href="/lupa-sandi">Lupa kata sandi?</Link>
      </p>
    </>
  );
}
