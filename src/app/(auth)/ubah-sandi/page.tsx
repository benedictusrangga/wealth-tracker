import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { updatePassword } from "@/app/auth/actions";
import { AuthForm } from "@/components/auth-form";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Ubah kata sandi" };

async function Form() {
  await requireUser();
  return (
    <AuthForm
      action={updatePassword}
      submit="Simpan kata sandi"
      fields={[{ name: "password", label: "Kata sandi baru", autoComplete: "new-password" }]}
    />
  );
}

export default function Page() {
  return (
    <>
      <h1 className="text-2xl font-semibold">Ubah kata sandi</h1>
      <Suspense fallback={<p>Memuat…</p>}>
        <Form />
      </Suspense>
      <Link className="link text-sm" href="/pengaturan">Kembali ke Pengaturan</Link>
    </>
  );
}
