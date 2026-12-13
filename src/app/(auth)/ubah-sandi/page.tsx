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
      fields={[{ name: "password", label: "Kata sandi baru", autoComplete: "new-password", hint: "Minimal 8 karakter." }]}
    />
  );
}

export default function Page() {
  return (
    <>
      <div className="space-y-1.5">
        <h1 className="font-display text-[2.375rem] leading-tight">Ubah kata sandi</h1>
        <p className="text-sm text-muted">Gunakan minimal 8 karakter yang tidak dipakai di layanan lain.</p>
      </div>
      <Suspense fallback={<div className="skeleton h-40 rounded-2xl" />}>
        <Form />
      </Suspense>
      <Link className="link text-sm" href="/pengaturan">Kembali ke Pengaturan</Link>
    </>
  );
}
