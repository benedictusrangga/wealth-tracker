import "server-only";
import { GoogleGenAI, ThinkingLevel, type Content, type Part } from "@google/genai";
import { z } from "zod";

/** Model dicoba berurutan; yang pertama berhasil dipakai (pola dari Renatheblossom). */
const MODELS = ["gemini-3.8-flash", "gemini-3.5-flash", "gemini-2.5-flash"];
const TIMEOUT_MS = 30_000;

let client: GoogleGenAI | null = null;
function ai() {
  const apiKey = process.env.GOOGLE_GEMINI_API_KEY;
  if (!apiKey) throw new AiError("Fitur AI belum diatur (GOOGLE_GEMINI_API_KEY kosong).");
  return (client ??= new GoogleGenAI({ apiKey }));
}

export class AiError extends Error {}

type Options = { system: string; contents: Content[]; json?: z.ZodType; effort?: "low" | "medium" };

async function generate({ system, contents, json, effort = "low" }: Options): Promise<string> {
  let last: unknown;
  for (const model of MODELS) {
    try {
      const res = await ai().models.generateContent({
        model, contents,
        config: {
          systemInstruction: system,
          abortSignal: AbortSignal.timeout(TIMEOUT_MS),
          // Gemini 2.5 tidak mengenal thinkingLevel.
          thinkingConfig: model.startsWith("gemini-2") ? { thinkingBudget: effort === "low" ? 1024 : 4096 } : { thinkingLevel: effort === "low" ? ThinkingLevel.LOW : ThinkingLevel.MEDIUM },
          maxOutputTokens: 16_384,
          ...(json && { responseMimeType: "application/json", responseJsonSchema: z.toJSONSchema(json) }),
        },
      });
      const text = res.text?.trim();
      if (text) return text;
      last = new Error(`kosong (${res.candidates?.[0]?.finishReason ?? "?"})`);
    } catch (error) {
      if (error instanceof AiError) throw error;
      last = error;
    }
  }
  console.error("Gemini gagal", last);
  throw new AiError("AI sedang tidak tersedia. Coba lagi beberapa saat lagi.");
}

export async function generateText(options: Omit<Options, "json">) {
  return generate(options);
}

export async function generateJson<T extends z.ZodType>(schema: T, options: Omit<Options, "json">): Promise<z.output<T>> {
  const text = await generate({ ...options, json: schema });
  try {
    const parsed = schema.safeParse(JSON.parse(text));
    if (parsed.success) return parsed.data;
  } catch {}
  throw new AiError("Jawaban AI tidak bisa dibaca. Coba lagi.");
}

export const inlineFile = (mimeType: string, base64: string): Part => ({ inlineData: { mimeType, data: base64 } });

/** Batas sederhana per pengguna agar kuota gratis tidak habis (per proses server). */
const used = new Map<string, number[]>();
export function checkQuota(userId: string, limit = 40, windowMs = 3_600_000) {
  const now = Date.now();
  const recent = (used.get(userId) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= limit) throw new AiError("Batas pemakaian AI tercapai. Coba lagi dalam satu jam.");
  used.set(userId, [...recent, now]);
}
