export type Spend = { dining: number; groceries: number; shopping: number; travel: number; other: number };
export const SPEND_LABELS: Record<keyof Spend, string> = {
  dining: "Restoran",
  groceries: "Supermarket",
  shopping: "Fashion & department store",
  travel: "Perjalanan",
  other: "Ritel lain",
};

type Card = {
  name: string;
  type: "Cashback" | "Miles";
  source: string;
  checked: string;
  notes: string[];
  /** Nilai rupiah per bulan. */
  value: (spend: Spend, mileValue: number) => number;
};

const total = (s: Spend) => s.dining + s.groceries + s.shopping + s.travel + s.other;
const HSBC_NOTE = "HSBC Indonesia mengumumkan pengalihan bisnis ini ke OCBC Indonesia; ketentuan dapat berubah.";

/** Hanya angka yang tertulis di halaman resmi bank. Periksa ulang berkala. */
export const CARDS: Card[] = [
  {
    name: "HSBC Live+",
    type: "Cashback",
    checked: "2026-12-03",
    source: "https://www.hsbc.co.id/credit-cards/products/live-plus/",
    notes: [
      "5% (total belanja minimal Rp7 juta) atau 2% (Rp2-7 juta) untuk restoran, supermarket, dan fashion; ritel lain 0,2%.",
      "Estimasi membatasi cashback Rp500.000 per bulan. Halaman bank menulis \"hingga Rp500.000\" tanpa merinci periodenya.",
      HSBC_NOTE,
    ],
    value: (s) => {
      const sum = total(s);
      if (sum < 2_000_000) return 0;
      const rate = sum >= 7_000_000 ? 0.05 : 0.02;
      return Math.min(500_000, (s.dining + s.groceries + s.shopping) * rate + (s.travel + s.other) * 0.002);
    },
  },
  {
    name: "CIMB Niaga Mastercard Platinum",
    type: "Cashback",
    checked: "2026-12-03",
    source: "https://www.cimbniaga.co.id/id/personal/kartu-kredit/mastercard-platinum",
    notes: [
      "0,25%-1% sesuai total belanja ritel non-QRIS, mulai Rp1 juta per periode tagihan.",
      "Maksimum Rp150.000 per periode tagihan. Bebas iuran tahunan sesuai ketentuan.",
    ],
    value: (s) => {
      const sum = total(s);
      const rate = sum >= 15e6 ? 0.01 : sum >= 10e6 ? 0.0075 : sum >= 5e6 ? 0.005 : sum >= 1e6 ? 0.0025 : 0;
      return Math.min(150_000, sum * rate);
    },
  },
  {
    name: "HSBC Visa Signature",
    type: "Miles",
    checked: "2026-12-03",
    source: "https://www.hsbc.co.id/credit-cards/products/visa-signature/",
    notes: [
      "1 mile per Rp9.375 untuk perjalanan dan restoran; Rp37.500 untuk ritel lain di dalam negeri.",
      "Estimasi mengikuti batas 250.000 poin per bulan. Iuran tahunan dalam rupiah tidak tertulis di halaman.",
      HSBC_NOTE,
    ],
    // 1 poin per Rp1.500; 4x untuk perjalanan dan restoran; 25 poin = 1 mile.
    value: (s, mileValue) => {
      const points = ((s.travel + s.dining) * 4 + s.groceries + s.shopping + s.other) / 1500;
      return (Math.min(250_000, points) / 25) * mileValue;
    },
  },
];

export const rankCards = (spend: Spend, mileValue: number) =>
  CARDS.map((card) => ({ card, value: card.value(spend, mileValue) })).sort((a, b) => b.value - a.value);

/** Tebakan awal dari nama kategori; pengguna bisa mengubahnya di halaman. */
export function guessSpend(categories: { name: string; total: number }[]): Spend {
  const spend: Spend = { dining: 0, groceries: 0, shopping: 0, travel: 0, other: 0 };
  for (const { name, total: amount } of categories) {
    if (/makan|restoran|kopi/i.test(name)) spend.dining += amount;
    else if (/belanja harian|grocery|supermarket/i.test(name)) spend.groceries += amount;
    else if (/fashion|pakaian/i.test(name)) spend.shopping += amount;
    else if (/travel|perjalanan|liburan/i.test(name)) spend.travel += amount;
    else if (/hiburan|kesehatan|^lainnya$/i.test(name)) spend.other += amount;
  }
  return spend;
}
