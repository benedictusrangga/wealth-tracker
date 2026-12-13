import { z } from "zod";
import { parseNumber } from "./format";

export type FormState = { error?: string; message?: string; fields?: Record<string, string> };

export const number = (decimals: number, rule: "positive" | "nonnegative" | "any" = "positive") =>
  z.string().transform((text, ctx) => {
    const value = text.trim() === "" && rule !== "positive" ? "0" : parseNumber(text, decimals);
    const bad = value === null || (rule === "positive" && Number(value) <= 0) || (rule === "nonnegative" && Number(value) < 0);
    if (bad) {
      ctx.addIssue({
        code: "custom",
        message: value === null ? "Angka tidak valid. Pakai titik untuk ribuan dan koma untuk desimal." : "Angka harus lebih dari 0.",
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
