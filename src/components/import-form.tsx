"use client";
import Papa from "papaparse";
import { useState, useTransition } from "react";
import { CircleCheck, FileUp } from "lucide-react";
import { Money } from "@/components/ui";
import { importRows } from "@/app/(app)/impor/actions";
import type { FormState } from "@/lib/form";
import { formatDate } from "@/lib/format";
import { parseRows, type Cell, type Mapping } from "@/lib/import-parse";

const find = (head: string[], pattern: RegExp, fallback = -1) => {
  const index = head.findIndex((h) => pattern.test(h));
  return index < 0 ? fallback : index;
};

function guess(head: string[], rows: Cell[][]): Mapping {
  const date = find(head, /tanggal|date|tgl/i, 0);
  const income = find(head, /kredit|credit|masuk|income/i);
  const expense = find(head, /debit|debet|keluar|expense/i);
  const amount = find(head, /jumlah|amount|nominal|mutasi/i);
  const samples = rows.flat().map((c) => String(c ?? "").trim());
  return {
    date, income, expense,
    amount: amount < 0 ? Math.max(0, head.length - 1) : amount,
    note: find(head, /keterangan|deskripsi|description|note|catatan|uraian/i),
    category: find(head, /kategori|category/i),
    mode: amount < 0 && income >= 0 && expense >= 0 ? "split" : "signed",
    dateFormat: rows.some((r) => /^\d{4}[-/.]/.test(String(r[date] ?? ""))) ? "ymd" : "dmy",
    numberFormat: samples.some((s) => /^[-+]?\d{1,3}(,\d{3})*\.\d{2}$/.test(s)) ? "en" : "id",
  };
}

async function readFile(file: File): Promise<Cell[][]> {
  if (/\.xlsx$/i.test(file.name)) {
    const { readSheet } = await import("read-excel-file/browser");
    return (await readSheet(file)) as Cell[][];
  }
  const { data } = Papa.parse<string[]>(await file.text(), { skipEmptyLines: "greedy" });
  return data;
}

export function ImportForm({ accounts }: { accounts: { id: string; name: string }[] }) {
  const [file, setFile] = useState<{ name: string; head: string[]; rows: Cell[][] } | null>(null);
  const [map, setMap] = useState<Mapping | null>(null);
  const [account, setAccount] = useState(accounts[0].id);
  const [state, setState] = useState<FormState>({});
  const [pending, start] = useTransition();

  async function load(input: File | undefined) {
    setFile(null);
    setState({});
    if (!input) return;
    if (input.size > 5_000_000) return setState({ error: "Ukuran file maksimal 5 MB." });
    if (!/\.(csv|xlsx)$/i.test(input.name)) return setState({ error: "Pilih file .csv atau .xlsx." });
    try {
      const [first, ...rows] = await readFile(input);
      if (!first || !rows.length) return setState({ error: "File kosong atau hanya berisi judul kolom." });
      const head = first.map((c, i) => String(c ?? "").trim() || `Kolom ${i + 1}`);
      setMap(guess(head, rows.slice(0, 20)));
      setFile({ name: input.name.slice(0, 200), head, rows });
    } catch {
      setState({ error: "File tidak bisa dibaca." });
    }
  }

  const result = file && map ? parseRows(file.rows, map) : null;
  const columns = file ? file.head.map((name, i) => [i, name] as const) : [];
  const set = (patch: Partial<Mapping>) => { if (map) setMap({ ...map, ...patch }); setState({}); };
  const column = (key: "date" | "note" | "category" | "amount" | "income" | "expense", label: string, optional = false) => (
    <label>
      <span className="label">{label}</span>
      <select className="input" value={map![key]} onChange={(e) => set({ [key]: Number(e.target.value) })}>
        {(optional || map![key] < 0) && <option value={-1}>Tidak ada</option>}
        {columns.map(([i, name]) => <option key={i} value={i}>{name}</option>)}
      </select>
    </label>
  );
  const choice = <K extends "mode" | "dateFormat" | "numberFormat">(key: K, label: string, options: Record<Mapping[K], string>) => (
    <label>
      <span className="label">{label}</span>
      <select className="input" value={map![key]} onChange={(e) => set({ [key]: e.target.value })}>
        {Object.entries<string>(options).map(([value, name]) => <option key={value} value={value}>{name}</option>)}
      </select>
    </label>
  );

  return (
    <div className="space-y-6">
      <section className="card space-y-5">
        <Step n={1} title="Pilih rekening dan file" />
        <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <label>
          <span className="label">Masuk ke rekening</span>
          <select className="input" value={account} onChange={(e) => { setAccount(e.target.value); setState({}); }}>
            {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
        </label>
        <label className="group relative flex min-h-24 cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border border-dashed border-control/60 bg-sunk/60 px-4 py-4 text-center transition-colors hover:border-accent has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent">
          <FileUp aria-hidden size={20} className="text-accent" />
          <span className="text-sm font-medium">{file ? file.name : "Pilih file CSV atau Excel"}</span>
          <span className="text-[13px] text-muted">{file ? `${file.rows.length} baris terbaca. Pilih lagi untuk mengganti.` : "Baris pertama berisi judul kolom. Maksimal 1.000 baris, 5 MB."}</span>
          <input className="absolute inset-0 size-full cursor-pointer opacity-0" type="file" accept=".csv,.xlsx" aria-label="File CSV atau Excel" onChange={(e) => load(e.target.files?.[0])} />
        </label>
        </div>
      </section>
      {file && map && result && (
        <>
          <section className="card space-y-4">
            <Step n={2} title="Cocokkan kolom" note="Sudah kami tebak dari judul kolom. Periksa sebentar." />
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {column("date", "Tanggal")}
              {choice("dateFormat", "Format tanggal", { dmy: "31/12/2026", mdy: "12/31/2026", ymd: "2026-12-31" })}
              {choice("mode", "Bentuk jumlah", { signed: "Satu kolom, minus atau DB = keluar", split: "Kolom masuk dan keluar terpisah" })}
              {map.mode === "signed" ? column("amount", "Jumlah") : <>{column("income", "Uang masuk")}{column("expense", "Uang keluar")}</>}
              {choice("numberFormat", "Format angka", { id: "1.234.567,89", en: "1,234,567.89" })}
              {column("note", "Keterangan", true)}
              {column("category", "Kategori", true)}
            </div>
          </section>
          <section className="card space-y-3">
            <Step n={3} title="Periksa lalu impor" note={`${result.ok.length} transaksi siap${result.errors.length ? `, ${result.errors.length} baris dilewati` : ""}. Duplikat akan dilewati saat disimpan.`} />
            <div className="max-h-80 overflow-auto" tabIndex={0} role="region" aria-label="Pratinjau transaksi">
              <table className="w-full text-left text-sm whitespace-nowrap">
                <thead className="sticky top-0 bg-sunk text-[12px] tracking-[0.06em] text-muted uppercase"><tr>{["Baris", "Tanggal", "Jenis", "Jumlah", "Keterangan", "Kategori"].map((h) => <th key={h} scope="col" className={`px-2 py-2 font-medium ${h === "Jumlah" ? "text-right" : ""}`}>{h}</th>)}</tr></thead>
                <tbody>
                  {result.ok.map((r) => (
                    <tr key={r.line} className="border-t border-line">
                      <td className="px-2 py-2">{r.line}</td><td className="px-2 py-2">{formatDate(r.occurred_on)}</td>
                      <td className="px-2 py-2">{r.kind === "income" ? "Masuk" : "Keluar"}</td>
                      <td className={`px-2 py-2 text-right ${r.kind === "income" ? "text-positive" : ""}`}><Money value={r.kind === "income" ? Number(r.amount) : -Number(r.amount)} signed /></td>
                      <td className="max-w-60 px-2 py-2 whitespace-normal break-words">{r.note}</td><td className="px-2 py-2">{r.category}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {result.errors.slice(0, 5).map((e) => <p key={e.line} className="text-sm text-warning">Baris {e.line}: {e.message}</p>)}
            {result.errors.length > 5 && <p className="text-sm text-warning">dan {result.errors.length - 5} baris lain.</p>}
            <button
              className="btn w-full sm:w-auto" disabled={pending || !result.ok.length || Boolean(state.message)}
              onClick={() => start(async () => {
                const rows = result.ok.map(({ kind, amount, occurred_on, note, category }) => ({ kind, amount, occurred_on, note, category }));
                try {
                  setState(await importRows({ account, filename: file.name, rows }));
                } catch {
                  setState({ error: "Impor gagal. Coba lagi." });
                }
              })}
            >{pending ? "Mengimpor…" : `Impor ${result.ok.length} transaksi`}</button>
          </section>
        </>
      )}
      <p aria-live="polite" className={`flex items-center gap-2 text-sm empty:hidden ${state.error ? "text-negative" : "text-positive"}`}>{state.message && <CircleCheck aria-hidden size={16} />}{state.error ?? state.message}</p>
    </div>
  );
}

function Step({ n, title, note }: { n: number; title: string; note?: string }) {
  return (
    <div className="flex items-start gap-3">
      <span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-full bg-accent text-[13px] font-medium text-on-accent">{n}</span>
      <div>
        <h2 className="font-medium">{title}</h2>
        {note && <p className="text-[13px] text-muted">{note}</p>}
      </div>
    </div>
  );
}
