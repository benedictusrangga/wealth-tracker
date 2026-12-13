import { describe, expect, it } from "vitest";
import { calculateCompound, FREQUENCIES, type Frequency } from "@/lib/compound";

const base = { initial: 10_000_000, monthly: 1_000_000, years: 10, ratePercent: 10 };

describe("bunga majemuk", () => {
  // Simulasi per periode: dihitung dengan cara berbeda dari rumus tertutup.
  it.each(Object.keys(FREQUENCIES) as Frequency[])("cocok dengan simulasi: %s", (frequency) => {
    const n = FREQUENCIES[frequency];
    let balance = base.initial;
    for (let i = 0; i < n * base.years; i++) {
      balance = balance * (1 + 0.1 / n) + (12 * base.monthly) / n;
    }
    expect(calculateCompound({ ...base, frequency }).last.total).toBeCloseTo(balance, 2);
  });

  it("angka tahunan yang diketahui", () => {
    const { last } = calculateCompound({ ...base, frequency: "Tahunan" });
    // 10 jt x 1,1^10 + 12 jt x (1,1^10 - 1) / 0,1
    expect(Math.round(last.total)).toBe(217_186_520);
    expect(last.contributed).toBe(130_000_000);
    expect(last.initialGrowth + last.depositGrowth).toBeCloseTo(last.interest, 2);
  });

  it("bunga nol", () => {
    const { last } = calculateCompound({ ...base, ratePercent: 0, frequency: "Bulanan" });
    expect(last.total).toBe(130_000_000);
    expect(last.interest).toBe(0);
  });
});
