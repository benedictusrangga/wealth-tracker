import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Download, KeyRound } from "lucide-react";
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
    <div className="rise space-y-4">
      <Group title="Profil" description="Nama ini dipakai untuk sapaan di Ringkasan.">
        <ActionForm action={saveProfile}>
          <Field name="display_name" label="Nama tampilan" defaultValue={profile?.display_name ?? ""} maxLength={80} placeholder="Nama panggilan Anda" />
        </ActionForm>
      </Group>
      <Group title="Akun" description="Email untuk masuk dan kata sandi.">
        <dl className="rows text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3"><dt className="text-muted">Email</dt><dd className="font-medium break-all">{user.email}</dd></div>
          <div className="pt-1">
            <Disclosure small title="Ganti email">
              <ActionForm action={updateEmail} reset submit="Kirim konfirmasi">
                <Field name="email" label="Email baru" type="email" autoComplete="email" maxLength={254} required hint="Kami mengirim tautan konfirmasi ke email baru." />
              </ActionForm>
            </Disclosure>
          </div>
        </dl>
        <div className="flex flex-wrap items-center gap-3">
          <Link className="btn-line" href="/ubah-sandi"><KeyRound aria-hidden size={16} />Ubah kata sandi</Link>
          <span className="text-[13px] text-muted">Lupa sandi? Keluar, lalu pilih “Lupa kata sandi?” di halaman Masuk.</span>
        </div>
      </Group>
      <Group title="Kategori" description="Kategori dipakai saat mencatat dan di laporan Arus Kas.">
        <ActionForm action={saveCategory} reset submit="Tambah kategori">
          <Field name="name" label="Nama kategori baru" maxLength={60} required placeholder="Contoh: Hewan peliharaan" />
          <Select name="kind" label="Jenis" options={{ expense: "Pengeluaran", income: "Pemasukan" }} />
        </ActionForm>
        <div className="grid gap-6 sm:grid-cols-2">
          {(["expense", "income"] as const).map((kind) => (
            <div key={kind} className="space-y-1">
              <h3 className="eyebrow">{kind === "expense" ? "Pengeluaran" : "Pemasukan"}</h3>
              <ul className="rows">
                {categories.filter((c) => c.kind === kind).map((c) => (
                  <li key={c.id} className="py-0.5">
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
      </Group>
      <Group title="Privasi dan pintasan" description="Pilih ikon matahari atau bulan di bagian atas untuk mengatur tema di perangkat ini.">
        <ul className="rows text-sm">
          {([["Sembunyikan semua saldo", "H", "atau ikon mata di kanan atas"], ["Catat transaksi", "N", "dari halaman mana saja"], ["Cari menu atau aksi", "Ctrl K", "⌘ K di Mac"]] as const).map(([label, key, note]) => (
            <li key={label} className="flex items-center justify-between gap-3 py-2.5">
              <span>{label}<span className="block text-[13px] text-muted">{note}</span></span>
              <kbd className="rounded-md border border-line bg-sunk px-2 py-0.5 font-sans text-[12px] text-muted">{key}</kbd>
            </li>
          ))}
        </ul>
      </Group>
      <Group title="Ekspor data" description="Unduh semua data Anda sebagai cadangan. Simpan di tempat yang aman.">
        <a className="btn-line w-fit" href="/pengaturan/ekspor" download><Download aria-hidden size={16} />Unduh JSON</a>
      </Group>
    </div>
  );
}

function Group({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
  return (
    <section id={title.split(" ")[0]} className="card grid gap-5 lg:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] lg:gap-10 lg:p-8">
      <div className="space-y-1">
        <h2 className="text-lg font-semibold">{title}</h2>
        <p className="text-[13px] text-muted">{description}</p>
      </div>
      <div className="min-w-0 space-y-5">{children}</div>
    </section>
  );
}

export default function Page() {
  return (
    <>
      <PageHeader title="Pengaturan" description="Profil, akun, kategori, dan cadangan data." />
      <nav aria-label="Bagian pengaturan" className="flex flex-wrap gap-2">
        {["Profil", "Akun", "Kategori", "Privasi", "Ekspor"].map(section => <a key={section} className="chip" href={`#${section}`}>{section}</a>)}
      </nav>
      <Suspense fallback={<Loading variant="form" />}><Settings /></Suspense>
    </>
  );
}
