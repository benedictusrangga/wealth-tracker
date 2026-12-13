import type { Metadata } from "next";
import Link from "next/link";
import { signUp } from "@/app/auth/actions";
import { AuthForm } from "@/components/auth-form";

export const metadata: Metadata = { title: "Daftar" };

export default function Page() {
  return (
    <>
      <h1 className="text-2xl font-semibold">Buat akun</h1>
      <AuthForm
        action={signUp}
        submit="Daftar"
        fields={[
          { name: "name", label: "Nama", autoComplete: "name" },
          { name: "email", label: "Email", autoComplete: "email" },
          { name: "password", label: "Kata sandi (minimal 8 karakter)", autoComplete: "new-password" },
        ]}
      />
      <Link className="link text-sm" href="/masuk">Sudah punya akun? Masuk</Link>
    </>
  );
}
