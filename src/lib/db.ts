import "server-only";
import { redirect } from "next/navigation";
import type { FormState } from "./form";

type DbError = { code?: string; message: string } | null;
type Page = PromiseLike<{ data: unknown; error: DbError }>;

/** PostgREST membatasi 1000 baris per permintaan. */
export async function fetchAll<T>(page: (from: number, to: number) => Page): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await page(from, from + 999);
    if (error) {
      // Tabel belum dibuat di Supabase.
      if (error.code === "PGRST205" || error.code === "42P01") redirect("/siapkan");
      console.error("fetchAll", error.code);
      throw new Error("Data gagal dimuat");
    }
    rows.push(...(data as T[]));
    if ((data as T[]).length < 1000) return rows;
  }
}

export function dbError(error: NonNullable<DbError>): FormState {
  console.error("db", error.code);
  if (error.message.includes("allocation_over_100")) {
    return { error: "Alokasi sumber dana ini melebihi 100%.", fields: { percent: "Totalnya melebihi 100%." } };
  }
  if (error.code === "PGRST205" || error.code === "PGRST202" || error.code === "42P01") {
    return { error: "Tabel belum ada. Jalankan migrasi MVP di Supabase." };
  }
  if (error.code === "23505") return { error: "Data yang sama sudah ada." };
  if (error.code === "23503") return { error: "Data masih dipakai, atau mata uang rekening tidak cocok." };
  if (error.code === "23514" || error.code === "22003") return { error: "Nilai di luar batas yang diizinkan." };
  return { error: "Gagal disimpan. Coba lagi." };
}
