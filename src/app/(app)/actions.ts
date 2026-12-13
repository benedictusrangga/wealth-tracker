"use server";
import { refresh } from "next/cache";
import { cookies } from "next/headers";
import { z } from "zod";
import { getUser, requireUser } from "@/lib/auth";
import { getOverview } from "@/lib/data";
import { dbError } from "@/lib/db";
import { position, type AssetTrade } from "@/lib/finance";
import { date, type FormState, invalid, money, number, optionalId, requiredId, text } from "@/lib/form";
import { CURRENCIES, todayJakarta } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

const pastDate = date.refine((d) => d <= todayJakarta(), "Tanggal tidak boleh di masa depan.");
const entries = (form: FormData) => Object.fromEntries(form);

/** RLS membatasi setiap tulis ke baris milik pengguna. */
async function save(table: string, values: object, rawId: FormDataEntryValue | null): Promise<FormState> {
  const supabase = await createClient();
  if (rawId && !z.uuid().safeParse(rawId).success) return { error: "Data tidak valid." };
  const { data, error } = rawId
    ? await supabase.from(table).update(values).eq("id", rawId).select("id")
    : await supabase.from(table).insert(values).select("id");
  if (error) return dbError(error);
  if (!data.length) return { error: "Data tidak ditemukan." };
  refresh();
  return { message: "Tersimpan." };
}

async function saveParsed(table: string, schema: z.ZodType<object>, form: FormData) {
  await requireUser();
  const parsed = schema.safeParse(entries(form));
  return parsed.success ? save(table, parsed.data, form.get("id")) : invalid(parsed.error);
}

const DELETABLE = z.enum([
  "accounts", "transactions", "categories", "holdings", "asset_transactions", "liabilities", "liability_payments",
  "goals", "goal_allocations", "import_batches",
]);

async function tradesOf(holding: string) {
  const supabase = await createClient();
  const { data, error } = await supabase.from("asset_transactions")
    .select("id, side, quantity, price, fee, occurred_on, created_at").eq("holding_id", holding).limit(1000);
  // Di atas 1000 transaksi per aset, pemeriksaan jual tidak bisa dijamin lengkap.
  return error || data.length === 1000 ? null : (data as (AssetTrade & { id: string })[]);
}

export async function removeRow(_: FormState, form: FormData): Promise<FormState> {
  await requireUser();
  const table = DELETABLE.safeParse(form.get("table"));
  const id = z.uuid().safeParse(form.get("id"));
  if (!table.success || !id.success) return { error: "Data tidak valid." };
  const supabase = await createClient();
  if (table.data === "asset_transactions") {
    const { data } = await supabase.from("asset_transactions").select("holding_id").eq("id", id.data).maybeSingle();
    const trades = data && (await tradesOf(data.holding_id));
    if (!trades) return { error: "Data gagal dimuat." };
    if (!position(trades.filter((t) => t.id !== id.data))) return { error: "Hapus penjualan setelahnya lebih dulu." };
  }
  const { data, error } = await supabase.from(table.data).delete().eq("id", id.data).select("id");
  if (error) {
    return error.code === "23503" ? { error: "Masih dipakai catatan lain. Hapus atau ubah catatan itu dulu." } : dbError(error);
  }
  if (!data.length) return { error: "Data tidak ditemukan." };
  refresh();
  return { message: "Terhapus." };
}

const accountSchema = z.object({
  name: text(60),
  kind: z.enum(["bank", "cash", "ewallet", "credit_card"], "Jenis tidak valid."),
  currency: z.enum(CURRENCIES, "Mata uang tidak valid."),
  opening_balance: money("any"),
  opening_date: pastDate,
});
export async function saveAccount(_: FormState, form: FormData): Promise<FormState> {
  return saveParsed("accounts", accountSchema, form);
}

const categorySchema = z.object({ name: text(60), kind: z.enum(["income", "expense"]) });
export async function saveCategory(_: FormState, form: FormData): Promise<FormState> {
  return saveParsed("categories", categorySchema, form);
}

const profileSchema = z.object({ display_name: z.string().trim().max(80, "Maksimal 80 karakter.") });
export async function saveProfile(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = profileSchema.safeParse(entries(form));
  if (!parsed.success) return invalid(parsed.error);
  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update(parsed.data).eq("user_id", user.id);
  if (error) return dbError(error);
  refresh();
  return { message: "Tersimpan." };
}

const txSchema = z.object({
  kind: z.enum(["income", "expense", "transfer"]),
  amount: money(),
  account_id: requiredId,
  category_id: optionalId.default(null),
  to_account_id: optionalId.default(null),
  to_amount: z.string().default(""),
  occurred_on: pastDate,
  note: z.string().trim().max(200, "Maksimal 200 karakter.").default(""),
});
export async function saveTransaction(_: FormState, form: FormData): Promise<FormState> {
  await requireUser();
  const parsed = txSchema.safeParse(entries(form));
  if (!parsed.success) return invalid(parsed.error);
  const { to_account_id, to_amount, category_id, ...rest } = parsed.data;
  const supabase = await createClient();
  const { data: accounts, error } = await supabase.from("accounts").select("id, currency")
    .in("id", [rest.account_id, ...(to_account_id ? [to_account_id] : [])]);
  if (error) return dbError(error);
  const from = accounts.find((a) => a.id === rest.account_id);
  if (!from) return { error: "Rekening tidak ditemukan.", fields: { account_id: "Pilih rekening." } };
  if (rest.kind !== "transfer") {
    return save("transactions", {
      ...rest, currency: from.currency, category_id, to_account_id: null, to_currency: null, to_amount: null,
    }, form.get("id"));
  }
  const to = accounts.find((a) => a.id === to_account_id);
  if (!to || to.id === from.id) return { error: "Periksa isian yang ditandai.", fields: { to_account_id: "Pilih rekening tujuan yang berbeda." } };
  let received = rest.amount;
  if (to.currency !== from.currency) {
    const value = money().safeParse(to_amount);
    if (!value.success) return { error: "Periksa isian yang ditandai.", fields: { to_amount: "Isi jumlah yang diterima." } };
    received = value.data;
  }
  return save("transactions", {
    ...rest, currency: from.currency, category_id: null, to_account_id: to.id, to_currency: to.currency, to_amount: received,
  }, form.get("id"));
}

const holdingSchema = z.object({
  asset_class: z.enum(["forex", "stock_global", "stock_id", "crypto", "gold"]),
  symbol: z.string().trim().toUpperCase().regex(/^[A-Z0-9.=^-]{1,15}$/, "Contoh: BBCA, AAPL, BTC, USD."),
  name: text(80),
  currency: z.enum(CURRENCIES),
  price_mode: z.enum(["auto", "manual"]),
}).transform((h) => ({
  ...h,
  // Kelas ini selalu dihargai dalam rupiah.
  currency: h.asset_class === "stock_id" || h.asset_class === "forex" ? "IDR" : h.currency,
  symbol: h.asset_class === "gold" ? "XAU" : h.asset_class === "stock_id" ? h.symbol.replace(/\.JK$/, "") : h.symbol,
})).refine((h) => h.asset_class !== "forex" || (/^[A-Z]{3}$/.test(h.symbol) && h.symbol !== "IDR"), {
  path: ["symbol"], message: "Isi kode mata uang asing, misalnya USD.",
});
const tradeSchema = z.object({
  side: z.enum(["buy", "sell"]),
  quantity: number(10),
  price: number(8, "nonnegative"),
  fee: money("nonnegative"),
  account_id: optionalId.default(null),
  occurred_on: pastDate,
});

export async function addHolding(_: FormState, form: FormData): Promise<FormState> {
  await requireUser();
  const holding = holdingSchema.safeParse(entries(form));
  const trade = tradeSchema.safeParse({ ...entries(form), side: "buy" });
  if (!holding.success || !trade.success) {
    return { error: "Periksa isian yang ditandai.", fields: {
      ...(trade.error && invalid(trade.error).fields), ...(holding.error && invalid(holding.error).fields),
    } };
  }
  const supabase = await createClient();
  const { data, error } = await supabase.from("holdings").insert(holding.data).select("id").single();
  if (error) return error.code === "23505" ? { error: "Aset ini sudah ada. Tambahkan pembelian pada asetnya." } : dbError(error);
  const { error: failed } = await supabase.from("asset_transactions")
    .insert({ ...trade.data, holding_id: data.id, currency: holding.data.currency });
  if (failed) {
    await supabase.from("holdings").delete().eq("id", data.id);
    return failed.code === "23503"
      ? { error: "Periksa isian yang ditandai.", fields: { account_id: "Mata uang rekening harus sama dengan aset." } } : dbError(failed);
  }
  refresh();
  return { message: "Tersimpan." };
}

export async function addTrade(_: FormState, form: FormData): Promise<FormState> {
  await requireUser();
  const id = z.uuid().safeParse(form.get("holding_id"));
  const parsed = tradeSchema.safeParse(entries(form));
  if (!parsed.success) return invalid(parsed.error);
  if (!id.success) return { error: "Aset tidak valid." };
  const supabase = await createClient();
  const [{ data: holding }, trades] = await Promise.all([
    supabase.from("holdings").select("currency").eq("id", id.data).maybeSingle(), tradesOf(id.data),
  ]);
  if (!holding || !trades) return { error: "Aset gagal dimuat." };
  const { quantity, price, fee } = parsed.data;
  const next = { ...parsed.data, quantity: Number(quantity), price: Number(price), fee: Number(fee), created_at: "9999" };
  if (!position([...trades, next])) return { error: "Periksa isian yang ditandai.", fields: { quantity: "Melebihi jumlah yang dimiliki pada tanggal itu." } };
  return save("asset_transactions", { ...parsed.data, holding_id: id.data, currency: holding.currency }, null);
}

const priceSchema = z.object({ price_mode: z.enum(["auto", "manual"]), last_price: z.string() });
export async function setPrice(_: FormState, form: FormData): Promise<FormState> {
  await requireUser();
  const parsed = priceSchema.safeParse(entries(form));
  if (!parsed.success) return invalid(parsed.error);
  const mode = parsed.data.price_mode;
  // Mode otomatis boleh mengosongkan harga; harga lama dipertahankan sebagai cadangan.
  if (mode === "auto") return save("holdings", { price_mode: mode }, form.get("id"));
  const value = number(8, "nonnegative").safeParse(parsed.data.last_price);
  if (!parsed.data.last_price.trim() || !value.success) return { error: "Periksa isian yang ditandai.", fields: { last_price: "Isi harga per unit." } };
  return save("holdings", { price_mode: mode, last_price: value.data, last_price_at: new Date().toISOString() }, form.get("id"));
}

const loanSchema = z.object({
  name: text(80),
  kind: z.enum(["kpr", "vehicle", "paylater", "personal", "other"]),
  opening_principal: money(),
  annual_rate: number(3, "nonnegative").refine((r) => Number(r) <= 200, "Maksimal 200%."),
  monthly_payment: money(),
  due_day: z.coerce.number("Isi 1-31.").int("Isi 1-31.").min(1, "Isi 1-31.").max(31, "Isi 1-31."),
});
export async function saveLoan(_: FormState, form: FormData): Promise<FormState> {
  return saveParsed("liabilities", loanSchema, form);
}

const paymentSchema = z.object({
  liability_id: requiredId, account_id: optionalId.default(null),
  principal: money("nonnegative"), interest: money("nonnegative"), paid_on: pastDate,
}).refine((p) => Number(p.principal) + Number(p.interest) > 0, { path: ["principal"], message: "Isi pokok atau bunga." });
export async function addPayment(_: FormState, form: FormData): Promise<FormState> {
  await requireUser();
  const parsed = paymentSchema.safeParse(entries(form));
  if (!parsed.success) return invalid(parsed.error);
  const supabase = await createClient();
  const [{ data: loan }, { data: paid, error }] = await Promise.all([
    supabase.from("liabilities").select("opening_principal").eq("id", parsed.data.liability_id).maybeSingle(),
    supabase.from("liability_payments").select("principal").eq("liability_id", parsed.data.liability_id).limit(1000),
  ]);
  if (!loan || error) return { error: "Utang gagal dimuat." };
  const remaining = loan.opening_principal - paid.reduce((sum, p) => sum + p.principal, 0);
  if (Number(parsed.data.principal) > remaining + 0.005) return { error: "Periksa isian yang ditandai.", fields: { principal: "Melebihi sisa pokok." } };
  return save("liability_payments", parsed.data, null);
}

const goalSchema = z.object({
  name: text(80),
  kind: z.enum(["house", "car", "wedding", "education", "retirement", "other"]),
  target_amount: money(), target_date: date, monthly_plan: money("nonnegative"),
});
export async function saveGoal(_: FormState, form: FormData): Promise<FormState> {
  return saveParsed("goals", goalSchema, form);
}

const allocationSchema = z.object({
  goal_id: requiredId,
  source: z.string().regex(/^(account|holding):[0-9a-f-]{36}$/, "Pilih sumber dana."),
  percent: number(2).refine((p) => Number(p) <= 100, "Maksimal 100%."),
}).transform(({ goal_id, source, percent }) => {
  const [type, id] = source.split(":");
  return { goal_id, percent, account_id: type === "account" ? id : null, holding_id: type === "holding" ? id : null };
});
export async function addAllocation(_: FormState, form: FormData): Promise<FormState> {
  return saveParsed("goal_allocations", allocationSchema, form);
}

/** null jika belum masuk. */
export async function capitalSources(): Promise<{ name: string; value: number }[] | null> {
  if (!(await getUser())) return null;
  const o = await getOverview();
  const list = [...o.accounts.filter((a) => a.kind !== "credit_card"), ...o.holdings].flatMap((x) =>
    x.idr !== null && x.idr >= 1 ? [{ name: x.name, value: Math.floor(x.idr) }] : []);
  // Total hanya ditawarkan jika semua nilai lengkap.
  return o.issues === 0 && list.length > 1 ? [{ name: "Semua aset", value: Math.floor(o.assets) }, ...list] : list;
}

/** Menyembunyikan daftar langkah awal di Ringkasan. */
export async function hideSetup() {
  await requireUser();
  (await cookies()).set("wt-setup", "tutup", { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  refresh();
}
