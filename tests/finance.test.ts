import { describe, expect, it } from "vitest";
import { rankCards } from "@/lib/cards";
import { convert, dueDate, freeMoney, healthScore, monthlyActions, position, requiredMonthly, shiftMonth } from "@/lib/finance";
import { fingerprintKeys, parseAmount, parseDate, parseRows, type Mapping } from "@/lib/import-parse";

const trade = (side: "buy" | "sell", quantity: number, price: number, fee = 0, d = "01") =>
  ({ side, quantity, price, fee, occurred_on: `2026-01-${d}`, created_at: d });

describe("posisi", () => {
  it("biaya rata-rata termasuk fee dan P/L terealisasi", () => {
    const p = position([trade("buy", 10, 100, 10), trade("buy", 10, 200, 0, "02"), trade("sell", 5, 300, 5, "03")])!;
    expect(p.quantity).toBe(15);
    expect(p.cost).toBeCloseTo(2257.5);
    expect(p.realized).toBeCloseTo(742.5);
  });
  it("menolak jual berlebih, juga bila urutan tanggalnya mundur", () => {
    expect(position([trade("buy", 1, 1), trade("sell", 2, 1, 0, "02")])).toBeNull();
    expect(position([trade("buy", 1, 1, 0, "05"), trade("sell", 1, 1, 0, "02")])).toBeNull();
  });
  it("habis terjual menjadi nol", () => {
    expect(position([trade("buy", 0.3, 1), trade("sell", 0.1, 1, 0, "02"), trade("sell", 0.2, 1, 0, "03")])!.quantity).toBe(0);
  });
});

it("konversi: kurs hilang bukan nol", () => {
  expect(convert(2, "USD", "IDR", { USD: 1, IDR: 16000 })).toBe(32000);
  expect(convert(2, "EUR", "IDR", { USD: 1, IDR: 16000 })).toBeNull();
  expect(convert(5, "IDR", "IDR", null)).toBe(5);
});

it("tanggal", () => {
  expect(dueDate("2026-02", 31)).toBe("2026-02-28");
  expect(shiftMonth("2026-01", -1)).toBe("2025-12");
  expect(requiredMonthly(1200, 0, "2026-01-01", "2027-01-01")).toBe(100);
  expect(requiredMonthly(100, 200, "2026-01-01", "2027-01-01")).toBe(0);
});

it("uang bebas tidak menghitung ganda cicilan yang sudah dibayar", () => {
  const base = { income: 10, expense: 4, goalPlans: 1 };
  const before = freeMoney({ ...base, principalPaid: 0, unpaidDues: 2 });
  const after = freeMoney({ ...base, expense: 4.5, principalPaid: 1.5, unpaidDues: 0 });
  expect(before).toBe(3);
  expect(after).toBe(3);
});

describe("skor dan aksi", () => {
  const healthy = { income: 10, expense: 5, liquid: 30, monthlyDebt: 0, assets: 100, liabilities: 0, topClassShare: 0.4 };
  it("rentang skor", () => {
    expect(healthScore(healthy).score).toBe(100);
    expect(healthScore({ ...healthy, expense: 20, liquid: 0, monthlyDebt: 9, liabilities: 500, topClassShare: 1 }).score).toBe(0);
    expect(healthScore({ income: 0, expense: 0, liquid: 0, monthlyDebt: 0, assets: 0, liabilities: 0, topClassShare: null }).score).toBeNull();
  });
  it("cicilan terlambat tidak pernah Baik", () => {
    expect(healthScore({ ...healthy, overdue: 0 }).score).toBe(100);
    expect(healthScore({ ...healthy, overdue: 1 }).score).toBeLessThan(75);
  });
  const extra = { month: "2026-01", topClassLabel: "Crypto", dueSoon: [], overspend: [], goalsBehind: [], priceIssues: 0, hasGoals: true, hasHoldings: true, free: 0, rupiah: String };
  it("selalu 3 sampai 5 aksi", () => {
    expect(monthlyActions({ ...healthy, ...extra })).toHaveLength(3);
    const many = monthlyActions({ ...healthy, ...extra, expense: 20, liquid: 0, monthlyDebt: 9, topClassShare: 0.9, priceIssues: 2, goalsBehind: [{ name: "a", plan: 1, required: 2 }] });
    expect(many).toHaveLength(5);
  });
});

it("kartu: batas dan minimum belanja", () => {
  const s = (dining: number, other = 0) => ({ dining, groceries: 0, shopping: 0, travel: 0, other });
  const value = (name: string, spend: ReturnType<typeof s>) => rankCards(spend, 100).find((c) => c.card.name.startsWith(name))!.value;
  expect(value("HSBC Live+", s(1_000_000))).toBe(0);
  expect(value("HSBC Live+", s(2_000_000))).toBe(40_000);
  expect(value("HSBC Live+", s(20_000_000))).toBe(500_000);
  expect(value("CIMB", s(0, 10_000_000))).toBe(75_000); // contoh di halaman bank
  expect(value("CIMB", s(0, 20_000_000))).toBe(150_000);
  expect(value("HSBC Visa", s(9_375))).toBeCloseTo(100); // 1 mile
});

describe("impor", () => {
  it("angka", () => {
    expect(parseAmount("1.500.000,50", "id")).toBe("1500000.50");
    expect(parseAmount("1,500,000.50", "en")).toBe("1500000.50");
    expect(parseAmount("1,500,000.50", "id")).toBeNull();
    expect(parseAmount("50.000,00 DB", "id")).toBe("-50000.00");
    expect(parseAmount("(20)", "en")).toBe("-20");
  });
  it("tanggal", () => {
    expect(parseDate("03/12/2026", "dmy")).toBe("2026-12-03");
    expect(parseDate("03/12/2026", "mdy")).toBe("2026-03-12");
    expect(parseDate("31/02/2026", "dmy")).toBeNull();
    expect(parseDate(new Date("2026-12-03T00:00:00Z"), "dmy")).toBe("2026-12-03");
  });
  const map: Mapping = { date: 0, note: 1, category: -1, mode: "signed", amount: 2, income: -1, expense: -1, dateFormat: "dmy", numberFormat: "id" };
  it("baris", () => {
    const { ok, errors } = parseRows([["01/12/2026", "Kopi", "-25.000"], ["x", "", "1"], ["", "", ""], ["02/12/2026", "Gaji", "0"]], map);
    expect(ok).toMatchObject([{ kind: "expense", amount: "25000.00", note: "Kopi" }]);
    expect(errors.map((e) => e.line)).toEqual([3, 5]);
  });
  it("dua kolom", () => {
    const split = { ...map, mode: "split" as const, income: 2, expense: 3 };
    const { ok } = parseRows([["01/12/2026", "a", "10", ""], ["01/12/2026", "b", "0", "5"]], split);
    expect(ok.map((r) => r.kind)).toEqual(["income", "expense"]);
  });
  it("sidik jari stabil dan membedakan baris kembar", () => {
    const row = { kind: "expense" as const, amount: "1.00", occurred_on: "2026-01-01", note: "Kopi" };
    const keys = fingerprintKeys("a", [row, row]);
    expect(new Set(keys).size).toBe(2);
    expect(fingerprintKeys("a", [row, row])).toEqual(keys);
  });
});
