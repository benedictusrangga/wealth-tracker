export const CURRENCIES = ["IDR", "USD", "SGD", "EUR", "JPY", "AUD", "GBP", "MYR"] as const;

export function formatMoney(value: number | string, currency = "IDR") {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(Number(value));
}

/** Pembulatan ke rupiah penuh, untuk nilai konversi dan proyeksi. */
export const formatRupiah = (value: number) => formatMoney(Math.round(value) || 0);

export const formatCompact = (value: number) =>
  new Intl.NumberFormat("id-ID", { notation: "compact", maximumFractionDigits: 1 }).format(value);

export const formatNumber = (value: number, digits = 8) =>
  new Intl.NumberFormat("id-ID", { maximumFractionDigits: digits }).format(value);

export const formatPercent = (value: number, digits = 2) => `${formatNumber(value, digits)}%`;

/** Tanggal murni (YYYY-MM-DD) tidak boleh bergeser karena zona waktu. */
export const formatDate = (isoDate: string) =>
  new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeZone: "UTC" }).format(
    new Date(`${isoDate}T00:00:00Z`),
  );

export const formatMonth = (month: string) =>
  new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(`${month}-01T00:00:00Z`),
  );

export const formatDateTime = (iso: string) =>
  new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  }).format(new Date(iso));

export const todayJakarta = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());

/** "1.500.000,50" -> "1500000.50". Mengembalikan null jika formatnya ambigu atau salah. */
export function parseNumber(input: string, decimals: number): string | null {
  const text = input.replace(/^\s*Rp/i, "").replace(/\s/g, "");
  // Kelompok ribuan tidak boleh diawali 0, supaya "0.005" tidak terbaca 5.
  const match = /^(-?(?:[1-9]\d{0,2}(?:\.\d{3})+|\d+))(?:,(\d+))?$/.exec(text);
  if (!match || (match[2]?.length ?? 0) > decimals) return null;
  const value = match[1].replaceAll(".", "") + (match[2] ? `.${match[2]}` : "");
  return Math.abs(Number(value)) <= 1e13 ? value : null;
}
const SCALE: Record<string, number> = { rb: 1e3, ribu: 1e3, k: 1e3, jt: 1e6, juta: 1e6, m: 1e9, miliar: 1e9 };

/** "35rb", "8,5jt", "1.2 juta" -> angka penuh. null jika bukan singkatan. */
function parseShorthand(input: string): string | null {
  const match = /^(-?)(\d+(?:[.,]\d+)?)(rb|ribu|k|jt|juta|m|miliar)$/.exec(input.replace(/^\s*Rp/i, "").replace(/\s/g, "").toLowerCase());
  if (!match) return null;
  const value = Math.round(Number(match[2].replace(",", ".")) * SCALE[match[3]] * 100) / 100;
  if (!Number.isFinite(value) || value > 1e13) return null;
  const text = Number.isInteger(value) ? String(value) : value.toFixed(2);
  return match[1] + text;
}

/** Uang menerima singkatan sehari-hari seperti 35rb atau 8,5jt. */
export const parseMoney = (input: string) => parseShorthand(input) ?? parseNumber(input, 2);

/** Kebalikan parseMoney, untuk mengisi form ubah. */
export const moneyToInput = (value: string | number) =>
  (typeof value === "number" ? value.toFixed(2) : value).replace(/\.00$/, "").replace(".", ",");
