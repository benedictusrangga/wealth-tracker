export const ACCOUNT_KINDS = { bank: "Bank", cash: "Tunai", ewallet: "E-wallet", credit_card: "Kartu kredit" };
export const ASSET_CLASSES = {
  stock_id: "Saham Indonesia", stock_global: "Saham global", crypto: "Crypto", gold: "Emas", forex: "Forex",
};
export const LOAN_KINDS = { kpr: "KPR", vehicle: "Kendaraan", paylater: "Paylater", personal: "Pinjaman pribadi", other: "Lainnya" };
export const GOAL_KINDS = {
  house: "Rumah", car: "Mobil", wedding: "Nikah", education: "Pendidikan", retirement: "Pensiun", other: "Lainnya",
};
export const TX_KINDS = { expense: "Pengeluaran", income: "Pemasukan", transfer: "Transfer" };

/** Warna mengikuti kelas aset, bukan urutan nilainya. */
export const CLASS_COLORS: Record<string, string> = {
  cash: "var(--series-1)", stock_id: "var(--series-2)", stock_global: "var(--series-3)",
  gold: "var(--series-4)", crypto: "var(--series-5)", forex: "var(--series-6)",
};
