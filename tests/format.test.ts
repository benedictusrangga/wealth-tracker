import { expect, it } from "vitest";
import { formatDate, moneyToInput, parseMoney } from "@/lib/format";

it.each([
  ["1.500.000,50", "1500000.50"],
  ["Rp 1.000", "1000"],
  ["2500000", "2500000"],
  ["-500", "-500"],
  ["1.5", null],
  ["0.005", null],
  ["1,500,000", null],
  ["", null],
  ["abc", null],
  ["99999999999999", null],
  ["35rb", "35000"],
  ["8,5jt", "8500000"],
  ["1.2 juta", "1200000"],
  ["Rp 50k", "50000"],
  ["2m", "2000000000"],
  ["-15rb", "-15000"],
  ["rb", null],
])("parseMoney %s", (input, expected) => expect(parseMoney(input)).toBe(expected));

it("bolak-balik form", () => {
  expect(parseMoney(moneyToInput("1500000.50"))).toBe("1500000.50");
  expect(moneyToInput("1000.00")).toBe("1000");
});

it("tanggal tidak bergeser", () => expect(formatDate("2026-12-03")).toMatch(/^3 Des/));
