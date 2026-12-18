"use client";
import { useState, useTransition } from "react";
import { Camera, FileUp, Sparkles, Trash2 } from "lucide-react";
import { extractTransactions, type Draft } from "@/app/(app)/ai/actions";
import { importRows } from "@/app/(app)/impor/actions";
import type { Category } from "@/lib/data";
import type { FormState } from "@/lib/form";
import { formatDate, moneyToInput, parseMoney } from "@/lib/format";

type Source = "struk" | "mutasi" | "teks";
const MODES: Record<Source, string> = { teks: "Ketik bebas", struk: "Foto struk", mutasi: "Mutasi (foto/PDF)" };

/** Foto diperkecil di browser agar cepat dikirim dan muat di batas unggah. */
async function shrink(file: File): Promise<File> {
  if (!file.type.startsWith("image/") || file.size < 900_000) return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 2000 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, "image/jpeg", 0.85));
    return blob ? new File([blob], file.name.replace(/\.\w+$/, ".jpg"), { type: "image/jpeg" }) : file;
  } catch {
    return file;
  }
}

export function AiCapture({ accounts, categories, sources = ["teks", "struk", "mutasi"] }: {
  accounts: { id: string; name: string }[]; categories: Category[]; sources?: Source[];
}) {
  const [source, setSource] = useState<Source>(sources[0]);
  const [text, setText] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [rows, setRows] = useState<Draft[] | null>(null);
  const [account, setAccount] = useState(accounts[0]?.id ?? "");
  const [state, setState] = useState<FormState>({});
  const [pending, start] = useTransition();
  const [fileKey, setFileKey] = useState(0);

  const read = () => start(async () => {
    setState({});
    setRows(null);
    const form = new FormData();
    form.set("source", source);
    form.set("text", text);
    if (source !== "teks" && file) form.set("file", await shrink(file));
    try {
      const res = await extractTransactions(form);
      if (res.error !== undefined) return setState({ error: res.error });
      setRows(res.rows);
      if (res.skipped) setState({ message: `${res.skipped} baris dilewati karena tanggalnya tidak masuk akal.` });
    } catch {
      setState({ error: "Gagal menghubungi server. File mungkin terlalu besar." });
    }
  });

  const save = () => start(async () => {
    if (!rows?.length) return;
    const name = source === "teks" ? `AI: ${text.slice(0, 40)}` : `AI: ${file?.name ?? source}`;
    try {
      const res = await importRows({ account, filename: name.slice(0, 200), rows });
      setState(res);
      if (res.message) { setRows(null); setText(""); setFile(null); setFileKey((k) => k + 1); }
    } catch {
      setState({ error: "Penyimpanan gagal. Coba lagi." });
    }
  });

  const edit = (i: number, patch: Partial<Draft>) => setRows((r) => r && r.map((row, j) => (j === i ? { ...row, ...patch } : row)));
  const ready = source === "teks" ? text.trim().length > 0 : Boolean(file);

  return (
    <section className="card space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-lg font-semibold tracking-[-0.01em]">
          <span aria-hidden className="grid size-7 place-items-center rounded-lg bg-(--info-soft) text-(--info)"><Sparkles size={15} /></span>
          Catat dengan AI
        </h2>
        {sources.length > 1 && (
          <div className="segmented" role="group" aria-label="Sumber">
            {sources.map((s) => (
              <button key={s} type="button" aria-pressed={source === s} onClick={() => { setSource(s); setRows(null); setState({}); }}>{MODES[s]}</button>
            ))}
          </div>
        )}
      </div>
      {source === "teks" ? (
        <label className="block">
          <span className="label">Tulis seperti chat, satu atau beberapa sekaligus</span>
          <textarea
            className="input min-h-24" maxLength={4000} value={text} onChange={(e) => setText(e.target.value)}
            placeholder={"makan siang 35rb\nkemarin gajian 8,5 jt\nbensin 50k"}
          />
        </label>
      ) : (
        <label className="relative flex min-h-24 cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border border-dashed border-control/60 bg-sunk/60 px-4 py-4 text-center transition-colors hover:border-accent has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent">
          {source === "struk" ? <Camera aria-hidden size={20} className="text-accent" /> : <FileUp aria-hidden size={20} className="text-accent" />}
          <span className="text-sm font-medium break-all">{file ? file.name : source === "struk" ? "Foto atau pilih gambar struk" : "Pilih screenshot atau PDF mutasi"}</span>
          <span className="text-[13px] text-muted">{file ? "Pilih lagi untuk mengganti." : "Maksimal 4 MB."}</span>
          <input
            key={fileKey} className="absolute inset-0 size-full cursor-pointer opacity-0" type="file" accept={source === "struk" ? "image/*" : "image/*,application/pdf"}
            aria-label={source === "struk" ? "Foto struk" : "Screenshot atau PDF mutasi"}
            capture={source === "struk" ? "environment" : undefined}
            onChange={(e) => { setFile(e.target.files?.[0] ?? null); setRows(null); setState({}); }}
          />
        </label>
      )}
      <button className="btn w-full sm:w-auto" disabled={pending || !ready} onClick={read}>{pending && !rows ? "Membaca…" : "Baca dengan AI"}</button>

      {rows && (
        <div className="space-y-3">
          <p className="text-sm text-muted">Periksa hasilnya dulu, terutama jumlahnya. AI bisa salah baca.</p>
          <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Hasil bacaan AI">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="text-muted"><tr>{["Tanggal", "Jenis", "Jumlah", "Keterangan", "Kategori", ""].map((h) => <th key={h} scope="col" className="px-2 py-2 font-medium">{h}</th>)}</tr></thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={i} className="border-t border-line">
                    <td className="px-2 py-2">{formatDate(r.occurred_on)}</td>
                    <td className="px-2 py-2">
                      <select className="input" aria-label="Jenis" value={r.kind} onChange={(e) => edit(i, { kind: e.target.value as Draft["kind"], category: "" })}>
                        <option value="expense">Keluar</option><option value="income">Masuk</option>
                      </select>
                    </td>
                    <td className="px-2 py-2">
                      <input
                        className="input w-36 text-right tabular-nums" aria-label="Jumlah" inputMode="decimal" defaultValue={moneyToInput(r.amount)}
                        aria-invalid={parseMoney(r.amount) === null || undefined}
                        onBlur={(e) => { const v = parseMoney(e.target.value); if (v && Number(v) > 0) edit(i, { amount: v }); else e.target.value = moneyToInput(r.amount); }}
                      />
                    </td>
                    <td className="max-w-60 truncate px-2 py-2" title={r.note}>{r.note}</td>
                    <td className="px-2 py-2">
                      <select className="input" aria-label="Kategori" value={r.category} onChange={(e) => edit(i, { category: e.target.value })}>
                        <option value="">Tanpa kategori</option>
                        {categories.filter((c) => c.kind === r.kind).map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
                      </select>
                    </td>
                    <td className="px-2 py-2">
                      <button type="button" className="btn-line" aria-label="Hapus baris" onClick={() => setRows(rows.filter((_, j) => j !== i))}><Trash2 aria-hidden size={16} /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap items-end gap-3">
            <label>
              <span className="label">Rekening</span>
              <select className="input" value={account} onChange={(e) => setAccount(e.target.value)}>
                {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
              </select>
            </label>
            <button className="btn" disabled={pending || !rows.length} onClick={save}>{pending ? "Menyimpan…" : `Simpan ${rows.length} transaksi`}</button>
          </div>
        </div>
      )}
      <p aria-live="polite" className={`text-sm empty:hidden ${state.error ? "text-negative" : "text-positive"}`}>{state.error ?? state.message}</p>
      <p className="text-[13px] text-muted">Dibaca oleh Google Gemini. Hasilnya bisa dibatalkan di Impor Data, bagian Riwayat impor.</p>
    </section>
  );
}
