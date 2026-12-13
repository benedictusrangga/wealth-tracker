import type { Metadata } from "next";
import Link from "next/link";
import { requestReset } from "@/app/auth/actions";
import { AuthForm } from "@/components/auth-form";

export const metadata: Metadata = { title: "Lupa kata sandi" };

export default function Page() {
  return (
    <>
      <h1 className="text-2xl font-semibold">Lupa kata sandi</h1>
      <AuthForm
        action={requestReset}
        submit="Kirim tautan reset"
        fields={[{ name: "email", label: "Email", autoComplete: "email" }]}
      />
      <Link className="link text-sm" href="/masuk">Kembali ke halaman masuk</Link>
    </>
  );
}
