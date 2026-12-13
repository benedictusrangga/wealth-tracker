import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { updateEmail } from "@/app/auth/actions";
import { saveCategory, saveProfile } from "../actions";
import { DeleteButton } from "@/components/delete-button";
import { ActionForm, Field, Select } from "@/components/form";
import { Disclosure, Loading, PageHeader } from "@/components/ui";
import { getCategories } from "@/lib/data";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Pengaturan" };

async function Settings() {
  const user = await requireUser();
  const supabase = await createClient();
  const [categories, { data: profile, error }] = await Promise.all([
    getCategories(), supabase.from("profiles").select("display_name").eq("user_id", user.id).maybeSingle(),
  ]);
  if (error) throw new Error("Profil gagal dimuat");
  return (
    <>
      <section className="card space-y-3">
        <h2 className="text-lg font-semibold">Profil</h2>
        <ActionForm action={saveProfile}>
          <Field name="display_name" label="Nama tampilan" defaultValue={profile?.display_name ?? ""} maxLength={80} />
        </ActionForm>
      </section>
      <section className="card space-y-4">
        <h2 className="text-lg font-semibold">Akun</h2>
        <p>Email saat ini: <span className="font-medium break-all">{user.email}</span></p>
        <Disclosure small title="Ganti email">
          <ActionForm action={updateEmail} reset submit="Kirim konfirmasi">
            <Field name="email" label="Email baru" type="email" autoComplete="email" maxLength={254} required />
          </ActionForm>
        </Disclosure>
        <div className="flex flex-wrap items-center gap-3">
          <Link className="btn-line" href="/ubah-sandi">Ubah kata sandi</Link>
          <span className="text-sm text-muted">Lupa sandi? Keluar, lalu pilih &quot;Lupa kata sandi?&quot; di halaman Masuk.</span>
        </div>
      </section>
      <section className="card space-y-4">
        <h2 className="text-lg font-semibold">Kategori</h2>
        <ActionForm action={saveCategory} reset submit="Tambah">
          <Field name="name" label="Nama kategori" maxLength={60} required />
          <Select name="kind" label="Jenis" options={{ expense: "Pengeluaran", income: "Pemasukan" }} />
        </ActionForm>
        <div className="grid gap-4 sm:grid-cols-2">
          {(["expense", "income"] as const).map((kind) => (
            <div key={kind}>
              <h3 className="text-sm text-muted">{kind === "expense" ? "Pengeluaran" : "Pemasukan"}</h3>
              <ul className="divide-y divide-line">
                {categories.filter((c) => c.kind === kind).map((c) => (
                  <li key={c.id}>
                    <Disclosure small title={c.name}>
                      <ActionForm action={saveCategory} hidden={{ id: c.id, kind: c.kind }}>
                        <Field name="name" label="Ganti nama" defaultValue={c.name} maxLength={60} required />
                      </ActionForm>
                      <DeleteButton table="categories" id={c.id} name={c.name} />
                    </Disclosure>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
      <section className="card space-y-3">
        <h2 className="text-lg font-semibold">Ekspor data</h2>
        <p className="text-muted">Unduh semua data Anda sebagai cadangan. Simpan di tempat aman.</p>
        <a className="btn inline-block" href="/pengaturan/ekspor" download>Unduh JSON</a>
      </section>
    </>
  );
}

export default function Page() {
  return (
    <>
      <PageHeader title="Pengaturan" />
      <Suspense fallback={<Loading />}><Settings /></Suspense>
    </>
  );
}
