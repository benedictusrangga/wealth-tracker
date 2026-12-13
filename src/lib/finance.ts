export type Rates = Record<string, number>; // satuan mata uang per 1 USD

/** null jika kurs tidak tersedia; tidak pernah dianggap nol. */
export function convert(amount: number, from: string, to: string, rates: Rates | null): number | null {
  if (from === to) return amount;
  if (!rates?.[from] || !rates?.[to]) return null;
  return (amount / rates[from]) * rates[to];
}

export type AssetTrade = {
  side: "buy" | "sell";
  quantity: number;
  price: number;
  fee: number;
  occurred_on: string;
  created_at: string;
};

/** Biaya rata-rata, termasuk fee. null jika penjualan melebihi kepemilikan. */
export function position(trades: AssetTrade[]) {
  let quantity = 0;
  let cost = 0;
  let realized = 0;
  const sorted = [...trades].sort(
    (a, b) => a.occurred_on.localeCompare(b.occurred_on) || a.created_at.localeCompare(b.created_at),
  );
  for (const t of sorted) {
    if (t.side === "buy") {
      quantity += t.quantity;
      cost += t.quantity * t.price + t.fee;
      continue;
    }
    if (t.quantity > quantity + 1e-9) return null;
    const sold = quantity > 0 ? (cost * t.quantity) / quantity : 0;
    realized += t.quantity * t.price - t.fee - sold;
    cost -= sold;
    quantity -= t.quantity;
    if (quantity < 1e-9) quantity = cost = 0;
  }
  return { quantity, cost, realized, average: quantity > 0 ? cost / quantity : 0 };
}

export function shiftMonth(month: string, delta: number) {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1 + delta, 1)).toISOString().slice(0, 7);
}

/** Tanggal 31 mengikuti hari terakhir pada bulan yang lebih pendek. */
export function dueDate(month: string, day: number) {
  const [y, m] = month.split("-").map(Number);
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return `${month}-${String(Math.min(day, last)).padStart(2, "0")}`;
}

export const daysBetween = (from: string, to: string) =>
  Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);

/** Setoran per bulan agar target tercapai, tanpa asumsi pertumbuhan. */
export function requiredMonthly(target: number, current: number, today: string, targetDate: string) {
  const gap = Math.max(0, target - current);
  const months = Math.max(1, Math.round(daysBetween(today, targetDate) / 30.4375));
  return gap / months;
}

export function freeMoney(x: {
  income: number;
  expense: number;
  principalPaid: number;
  unpaidDues: number;
  goalPlans: number;
}) {
  return x.income - x.expense - x.principalPaid - x.unpaidDues - x.goalPlans;
}

const clamp = (n: number) => Math.max(0, Math.min(100, n));

export type HealthInput = {
  income: number;
  expense: number;
  liquid: number;
  monthlyDebt: number;
  assets: number;
  liabilities: number;
  topClassShare: number | null;
  /** Jumlah cicilan yang lewat jatuh tempo; undefined jika tidak punya cicilan. */
  overdue?: number;
};

/** Komponen tanpa data dikeluarkan, lalu bobot sisanya diskalakan. */
export function healthScore(x: HealthInput) {
  const parts: { label: string; weight: number; score: number; detail: string }[] = [];
  const pct = (n: number) => `${Math.round(n * 100)}%`;
  if (x.income > 0) {
    const rate = (x.income - x.expense) / x.income;
    parts.push({ label: "Rasio tabungan", weight: 30, score: clamp((rate / 0.2) * 100), detail: `${pct(rate)} (target 20%)` });
    const dsr = x.monthlyDebt / x.income;
    parts.push({ label: "Beban cicilan", weight: 20, score: clamp(((0.5 - dsr) / 0.2) * 100), detail: `${pct(dsr)} dari pemasukan (batas sehat 30%)` });
  }
  if (x.expense > 0) {
    const months = x.liquid / x.expense;
    parts.push({ label: "Dana darurat", weight: 25, score: clamp((months / 6) * 100), detail: `${months.toFixed(1).replace(".", ",")} bulan pengeluaran (target 6)` });
  }
  if (x.topClassShare !== null) {
    parts.push({ label: "Diversifikasi", weight: 15, score: clamp(((1 - x.topClassShare) / 0.6) * 100), detail: `Kelas terbesar ${pct(x.topClassShare)} dari investasi (batas 40%)` });
  }
  if (x.assets > 0) {
    const ratio = x.liabilities / x.assets;
    parts.push({ label: "Utang terhadap aset", weight: 10, score: clamp((1 - ratio) * 100), detail: pct(ratio) });
  }
  if (x.overdue !== undefined) {
    parts.push({
      label: "Ketepatan bayar", weight: 15, score: x.overdue > 0 ? 0 : 100,
      detail: x.overdue > 0 ? `${x.overdue} cicilan lewat jatuh tempo` : "Semua cicilan tepat waktu",
    });
  }
  if (parts.length < 2) return { score: null, parts };
  // Skor tidak boleh terlihat "Baik" selama ada cicilan terlambat.
  if (x.overdue) {
    const weight = parts.reduce((s, p) => s + p.weight, 0);
    const raw = Math.round(parts.reduce((s, p) => s + p.score * p.weight, 0) / weight);
    return { score: Math.min(raw, 74), parts };
  }
  const weight = parts.reduce((s, p) => s + p.weight, 0);
  return { score: Math.round(parts.reduce((s, p) => s + p.score * p.weight, 0) / weight), parts };
}

export type Action = { title: string; reason: string; href: string; tone: "bad" | "warn" | "neutral" };

export type ActionInput = HealthInput & {
  topClassLabel: string | null;
  dueSoon: { name: string; days: number; amount: number }[];
  overspend: { name: string; now: number; before: number }[];
  goalsBehind: { name: string; plan: number; required: number }[];
  priceIssues: number;
  hasGoals: boolean;
  hasHoldings: boolean;
  free: number;
  rupiah: (n: number) => string;
};

/** Aturan diurutkan menurut urgensi; hasilnya 3 sampai 5 aksi. */
export function monthlyActions(x: ActionInput): Action[] {
  const r = x.rupiah;
  const out: Action[] = [];
  const add = (title: string, reason: string, href: string, tone: Action["tone"] = "neutral") => out.push({ title, reason, href, tone });

  for (const d of x.dueSoon) {
    if (d.days < 0) add(`Bayar ${d.name}, sudah lewat jatuh tempo`, `Terlambat ${-d.days} hari, sebesar ${r(d.amount)}.`, "/utang", "bad");
    else add(`Siapkan pembayaran ${d.name}`, `Jatuh tempo ${d.days === 0 ? "hari ini" : `${d.days} hari lagi`}, sebesar ${r(d.amount)}.`, "/utang", "warn");
  }
  if (x.income > 0 && x.expense > x.income) {
    add("Tutup selisih pengeluaran", `Rata-rata pengeluaran ${r(x.expense)}, di atas pemasukan ${r(x.income)} per bulan.`, "/arus-kas", "bad");
  } else if (x.income > 0 && (x.income - x.expense) / x.income < 0.2) {
    add("Pertimbangkan menaikkan tabungan ke 20%", `Perlu tambahan sekitar ${r(0.2 * x.income - (x.income - x.expense))} per bulan.`, "/arus-kas");
  }
  if (x.expense > 0 && x.liquid < 3 * x.expense) {
    add("Perkuat dana darurat", `Kas ${r(x.liquid)} belum mencapai 3 bulan pengeluaran (${r(3 * x.expense)}).`, "/tujuan", "warn");
  }
  if (x.income > 0 && x.monthlyDebt / x.income > 0.3) {
    add("Tahan dulu utang baru", `Cicilan ${r(x.monthlyDebt)} melebihi 30% pemasukan bulanan.`, "/utang", "warn");
  }
  for (const o of x.overspend.slice(0, 1)) {
    add(`Periksa pengeluaran ${o.name}`, `${r(o.now)} bulan ini, dibanding ${r(o.before)} sepanjang bulan lalu.`, "/arus-kas");
  }
  for (const g of x.goalsBehind.slice(0, 1)) {
    add(`Sesuaikan rencana ${g.name}`, `Rencana ${r(g.plan)} per bulan, kebutuhan ${r(g.required)}.`, "/tujuan");
  }
  if (x.topClassShare !== null && x.topClassShare > 0.4) {
    add("Pertimbangkan diversifikasi", `${x.topClassLabel} mencapai ${Math.round(x.topClassShare * 100)}% dari investasi Anda.`, "/aset");
  }
  if (x.priceIssues > 0) {
    add("Lengkapi harga aset", `${x.priceIssues} item belum punya harga atau kurs.`, "/aset");
  }
  // Pengisi jika aturan di atas menghasilkan kurang dari tiga.
  const fill = (when: boolean, title: string, reason: string, href: string) => {
    if (when && out.length < 3) add(title, reason, href);
  };
  fill(x.income === 0, "Catat pemasukan", "Skor dan rasio tabungan memerlukan data pemasukan.", "/catat");
  fill(x.expense === 0, "Catat pengeluaran", "Dana darurat dihitung dari rata-rata pengeluaran.", "/catat");
  fill(!x.hasGoals, "Buat satu tujuan", "Target dan tanggal membantu menentukan setoran bulanan.", "/tujuan");
  fill(!x.hasHoldings, "Catat investasi Anda", "Belum ada investasi, jadi diversifikasi belum dinilai.", "/aset");
  fill(x.free > 0, "Tentukan tujuan uang bebas", `Masih ada ${r(x.free)} bulan ini.`, "/tujuan");
  fill(true, "Tinjau kategori terbesar", "Pastikan pengeluaran terbesar masih sesuai prioritas.", "/arus-kas");
  fill(true, "Cocokkan saldo rekening", "Bandingkan saldo di aplikasi dengan saldo bank.", "/aset");
  fill(true, "Tinjau alokasi tujuan", "Pastikan sumber dana tiap tujuan masih sesuai.", "/tujuan");
  return out.slice(0, 5);
}

export const scoreLevel = (score: number): { tone: "good" | "warn" | "bad"; label: string } =>
  score >= 75 ? { tone: "good", label: "Baik" } : score >= 50 ? { tone: "warn", label: "Perlu perhatian" } : { tone: "bad", label: "Perlu diperbaiki" };
