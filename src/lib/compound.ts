export const FREQUENCIES = {
  Tahunan: 1,
  Kuartalan: 4,
  Bulanan: 12,
  Harian: 365,
} as const;
export type Frequency = keyof typeof FREQUENCIES;

export type CompoundInput = {
  initial: number;
  monthly: number;
  years: number;
  ratePercent: number;
  frequency: Frequency;
};

/** Setoran digabung per periode compounding dan masuk di akhir periode. */
export function calculateCompound(input: CompoundInput) {
  const n = FREQUENCIES[input.frequency];
  const r = input.ratePercent / 100 / n;
  const deposit = (12 * input.monthly) / n;

  const rows = Array.from({ length: input.years + 1 }, (_, year) => {
    const growth = (1 + r) ** (n * year);
    const principal = input.initial * growth;
    const deposits = r > 0 ? (deposit * (growth - 1)) / r : deposit * n * year;
    const contributed = input.initial + 12 * input.monthly * year;
    const total = principal + deposits;
    return {
      year,
      total,
      contributed,
      interest: total - contributed,
      initialGrowth: principal - input.initial,
      depositGrowth: deposits - 12 * input.monthly * year,
      growthPercent: contributed > 0 ? (total / contributed - 1) * 100 : 0,
    };
  });
  const last = rows[rows.length - 1];
  return {
    rows,
    last,
    averageMonthlyGrowth: input.years > 0 ? last.interest / (12 * input.years) : 0,
  };
}
