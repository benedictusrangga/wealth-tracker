import { z } from "zod";
import { parseMoney, parseNumber } from "./format";

export type FormState = { error?: string; message?: string; fields?: Record<string, string> };

export const number = (decimals: number, rule: "positive" | "nonnegative" | "any" = "positive") =>
  z.string().transform((text, ctx) => {
    const value = text.trim() === "" && rule !== "positive" ? "0" : decimals === 2 ? parseMoney(text) : parseNumber(text, decimals);
    const bad = value === null || (rule === "positive" && Number(value) <= 0) || (rule === "nonnegative" && Number(value) < 0);
    if (bad) {
      ctx.addIssue({
        code: "custom",
        message: value === null ? "Angka tidak valid. Contoh: 50.000, 1.250.000,50, atau 35rb." : "Angka harus lebih dari 0.",
      });
      return z.NEVER;
    }
    return value as string;
  });
export const money = (rule?: "positive" | "nonnegative" | "any") => number(2, rule);
export const text = (max: number) => z.string().trim().min(1, "Wajib diisi.").max(max, `Maksimal ${max} karakter.`);
export const optionalId = z.union([z.literal("").transform(() => null), z.uuid("Pilihan tidak valid.")]);
export const requiredId = z.uuid("Wajib dipilih.");
export const date = z.iso.date("Tanggal tidak valid.");

export function invalid(error: z.ZodError): FormState {
  const fields: Record<string, string> = {};
  for (const issue of error.issues) fields[String(issue.path[0] ?? "")] ??= issue.message;
  return { error: "Periksa isian yang ditandai.", fields };
}
