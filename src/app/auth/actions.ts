"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { siteUrl } from "@/lib/supabase/env";

export type FormState = { error?: string; message?: string };

const email = z.email("Email tidak valid.").max(254);
const password = z.string().min(8, "Kata sandi minimal 8 karakter.").max(72, "Kata sandi terlalu panjang.");

function translate(code?: string) {
  switch (code) {
    case "invalid_credentials":
      return "Email atau kata sandi salah.";
    case "email_not_confirmed":
      return "Email belum dikonfirmasi. Cek kotak masuk Anda.";
    case "over_email_send_rate_limit":
    case "over_request_rate_limit":
      return "Terlalu banyak percobaan. Coba lagi nanti.";
    case "weak_password":
      return "Kata sandi terlalu lemah.";
    case "same_password":
      return "Kata sandi baru harus berbeda.";
    case "email_address_invalid":
      return "Alamat email ini tidak bisa dipakai. Coba email lain.";
    case "email_address_not_authorized":
      return "Email konfirmasi belum bisa dikirim ke alamat ini. Hubungi pengelola aplikasi.";
    case "user_already_exists":
      return "Email ini sudah terdaftar. Silakan masuk.";
    case "email_exists":
      return "Email ini sudah dipakai akun lain.";
    case "signup_disabled":
      return "Pendaftaran sedang ditutup.";
    default:
      return "Terjadi kesalahan. Coba lagi.";
  }
}

export async function signIn(_: FormState, form: FormData): Promise<FormState> {
  const parsed = z
    .object({ email, password: z.string().min(1, "Kata sandi wajib diisi.") })
    .safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) return { error: translate(error.code) };
  redirect("/");
}

export async function signUp(_: FormState, form: FormData): Promise<FormState> {
  const parsed = z
    .object({ name: z.string().trim().min(1, "Nama wajib diisi.").max(80), email, password })
    .safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: { display_name: parsed.data.name },
      emailRedirectTo: `${siteUrl}/auth/callback`,
    },
  });
  if (error) return { error: translate(error.code) };
  if (data.session) redirect("/");
  return { message: "Cek email Anda dan folder spam, lalu buka tautan konfirmasi. Jika email tidak datang, mungkin alamat ini sudah terdaftar. Coba masuk." };
}

export async function requestReset(_: FormState, form: FormData): Promise<FormState> {
  const parsed = z.object({ email }).safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${siteUrl}/auth/callback?next=/ubah-sandi`,
  });
  if (error) return { error: translate(error.code) };
  return { message: "Jika email terdaftar, tautan reset sudah dikirim. Buka di browser ini." };
}

export async function updatePassword(_: FormState, form: FormData): Promise<FormState> {
  await requireUser();
  const parsed = z.object({ password }).safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser(parsed.data);
  if (error) return { error: translate(error.code) };
  redirect("/");
}

export async function updateEmail(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = z.object({ email }).safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  if (parsed.data.email.toLowerCase() === user.email.toLowerCase()) return { error: "Email baru sama dengan email sekarang." };
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser(
    { email: parsed.data.email },
    { emailRedirectTo: `${siteUrl}/auth/callback?next=/pengaturan` },
  );
  if (error) return { error: translate(error.code) };
  return { message: "Cek email lama dan email baru, lalu buka tautan konfirmasi di keduanya. Email berganti setelah dikonfirmasi." };
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" });
  redirect("/masuk");
}
