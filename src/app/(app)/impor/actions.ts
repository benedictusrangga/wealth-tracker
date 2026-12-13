"use server";
import { createHash } from "node:crypto";
import { refresh } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { dbError } from "@/lib/db";
import type { FormState } from "@/lib/form";
import { todayJakarta } from "@/lib/format";
import { fingerprintKeys } from "@/lib/import-parse";
import { createClient } from "@/lib/supabase/server";

const schema = z.object({
  account: z.uuid("Pilih rekening."),
  filename: z.string().min(1).max(200),
  rows: z.array(z.object({
    kind: z.enum(["income", "expense"]),
    amount: z.string().regex(/^\d{1,14}\.\d{2}$/),
    occurred_on: z.iso.date(),
    note: z.string().max(200),
    category: z.string().max(60),
  })).min(1, "Tidak ada baris untuk diimpor.").max(1000, "Maksimal 1.000 baris per file."),
});

export async function importRows(input: z.input<typeof schema>): Promise<FormState> {
  await requireUser();
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { account, filename, rows } = parsed.data;
  if (rows.some((r) => r.occurred_on > todayJakarta())) return { error: "Ada tanggal di masa depan. Periksa format tanggal." };
  const supabase = await createClient();
  const { data: categories, error: failed } = await supabase.from("categories").select("id, name, kind");
  if (failed) return dbError(failed);
  const ids = new Map(categories.map((c) => [`${c.kind}|${c.name.toLowerCase()}`, c.id as string]));
  const keys = fingerprintKeys(account, rows);
  const { data, error } = await supabase.rpc("import_transactions", {
    p_account: account, p_filename: filename,
    p_rows: rows.map(({ category, ...row }, i) => ({
      ...row,
      category_id: ids.get(`${row.kind}|${category.toLowerCase()}`) ?? null,
      fingerprint: createHash("sha256").update(keys[i]).digest("hex"),
    })),
  });
  if (error) return dbError(error);
  refresh();
  return { message: `${data} transaksi masuk, ${rows.length - data} duplikat dilewati.` };
}
