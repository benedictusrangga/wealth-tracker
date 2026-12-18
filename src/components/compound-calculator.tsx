"use client";
import { useState, useTransition } from "react";
import { capitalSources, saveGoal } from "@/app/(app)/actions";
import { ActionForm, Field, Select } from "./form";
import { Money } from "./ui";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { calculateCompound, FREQUENCIES, type Frequency } from "@/lib/compound";
import { formatCompact, formatPercent, formatRupiah, parseMoney, todayJakarta } from "@/lib/format";
import { GOAL_KINDS } from "@/lib/labels";

const groupDigits = (text: string) =>
  text.replace(/\D/g, "").slice(0, 13).replace(/^0+(?=\d)/, "").replace(/\B(?=(\d{3})+$)/g, ".");
const SERIES = {
  total: ["Nilai total", "var(--series-1)"],
  contributed: ["Total kontribusi", "var(--series-2)"],
} as const;

export function CompoundCalculator() {
  const [initial, setInitial] = useState("10.000.000");
  const [monthly, setMonthly] = useState("1.000.000");
  const [years, setYears] = useState("10");
  const [rate, setRate] = useState("6");
  const [frequency, setFrequency] = useState<Frequency>("Bulanan");

  const [sources, setSources] = useState<{ name: string; value: number }[] | null>(null);
  const [sourceError, setSourceError] = useState("");
  const [loading, start] = useTransition();
  const [goalDate, setGoalDate] = useState<string | null>(null);

  const values = {
    initial: Number(parseMoney(initial) ?? NaN),
    monthly: Number(parseMoney(monthly) ?? NaN),
    years: Number(years),
    ratePercent: Number(rate.replace(",", ".")),
  };
  const error = !(values.initial > 0)
    ? "Investasi awal harus lebih dari 0."
    : !(values.monthly >= 0)
      ? "Kontribusi bulanan minimal 0."
      : !(Number.isInteger(values.years) && values.years >= 1 && values.years <= 50)
        ? "Jangka waktu harus 1-50 tahun (bilangan bulat)."
        : !(values.ratePercent > 0 && values.ratePercent <= 50)
          ? "Pertumbuhan harus lebih dari 0% sampai 50%."
          : null;
  const result = error ? null : calculateCompound({ ...values, frequency });

  return (
    <div className="space-y-6">
      <section className="card grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-label="Parameter investasi"><h2 className="col-span-full text-lg font-semibold">Asumsi perhitungan</h2>
        <label>
          <span className="label">Investasi awal (Rp)</span>
          <input className="input" inputMode="numeric" value={initial} onChange={(e) => setInitial(groupDigits(e.target.value))} />
        </label>
        <label>
          <span className="label">Kontribusi bulanan (Rp)</span>
          <input className="input" inputMode="numeric" value={monthly} onChange={(e) => setMonthly(groupDigits(e.target.value))} />
        </label>
        <label>
          <span className="label">Jangka waktu (tahun)</span>
          <input className="input" inputMode="numeric" value={years} onChange={(e) => { setYears(e.target.value); setGoalDate(null); }} />
        </label>
        <label>
          <span className="label">Pertumbuhan per tahun (%)</span>
          <input className="input" inputMode="decimal" value={rate} onChange={(e) => setRate(e.target.value)} />
        </label>
        <label>
          <span className="label">Frekuensi bunga majemuk</span>
          <select className="input" value={frequency} onChange={(e) => setFrequency(e.target.value as Frequency)}>
            {Object.keys(FREQUENCIES).map((name) => <option key={name}>{name}</option>)}
          </select>
        </label>
        <p aria-live="polite" className="self-end text-sm text-negative">{error}</p>
        <div className="sm:col-span-full">
          {sources?.length ? (
            <label className="block">
              <span className="label">Isi investasi awal dari aset Anda</span>
              <select className="input" defaultValue="" onChange={(e) => e.target.value && setInitial(groupDigits(e.target.value))}>
                <option value="">Pilih sumber</option>
                {sources.map((s, i) => <option key={i} value={s.value}>{s.name}: {formatRupiah(s.value)}</option>)}
              </select>
            </label>
          ) : (
            <button
              type="button" className="btn-line" disabled={loading}
              onClick={() => start(async () => {
                try {
                  const list = await capitalSources();
                  setSources(list);
                  setSourceError(list === null ? "Masuk dulu untuk memakai data aset." : list.length ? "" : "Belum ada aset dengan nilai lengkap.");
                } catch {
                  setSourceError("Aset gagal dimuat. Coba lagi.");
                }
              })}
            >{loading ? "Memuat…" : "Isi modal dari aset saya"}</button>
          )}
          <p aria-live="polite" className="mt-1 text-sm text-muted">{sourceError}</p>
        </div>
      </section>

      {result && (
        <>
          <section className="card space-y-4" aria-label="Hasil">
            <div>
              <p className="eyebrow">Nilai akhir setelah {values.years} tahun</p>
              <p className="mt-2 text-3xl font-semibold tracking-tight lg:text-5xl"><Money value={result.last.total} display /></p>
            </div>
            <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl bg-line *:bg-sunk *:px-4 *:py-3 lg:grid-cols-3">
              {[
                ["Total kontribusi", formatRupiah(result.last.contributed)],
                ["Total bunga", formatRupiah(result.last.interest)],
                ["Total pertumbuhan", formatPercent(result.last.growthPercent)],
                ["Pertumbuhan modal awal", formatRupiah(result.last.initialGrowth)],
                ["Pertumbuhan kontribusi", formatRupiah(result.last.depositGrowth)],
                ["Rata-rata pertumbuhan per bulan", formatRupiah(result.averageMonthlyGrowth)],
              ].map(([label, value]) => (
                <div key={label}>
                  <dt className="text-[13px] text-muted">{label}</dt>
                  <dd className="font-semibold num money">{value}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section className="card space-y-3">
            <h2 className="font-medium">Jadikan tujuan</h2>
            {goalDate ? (
              <ActionForm
                action={saveGoal} submit="Simpan tujuan"
                hidden={{ target_amount: String(Math.round(result.last.total)), monthly_plan: monthly, target_date: goalDate }}
              >
                <Field name="name" label="Nama tujuan" maxLength={80} required />
                <Select name="kind" label="Jenis" options={GOAL_KINDS} />
                <p className="text-sm text-muted sm:col-span-full">
                  Target {formatRupiah(result.last.total)} dalam {values.years} tahun, setoran {formatRupiah(values.monthly)} per bulan.
                  Kebutuhan bulanan di halaman Tujuan dihitung tanpa pertumbuhan, jadi bisa lebih besar.
                </p>
              </ActionForm>
            ) : (
              <button
                type="button" className="btn-line"
                onClick={() => {
                  const [y, m, d] = todayJakarta().split("-");
                  const day = m === "02" && d === "29" ? "28" : d;
                  setGoalDate(`${Number(y) + values.years}-${m}-${day}`);
                }}
              >Simpan hasil sebagai tujuan</button>
            )}
          </section>

          <section className="card">
            <h2 className="font-medium">Proyeksi nilai</h2>
            <ul className="my-3 flex flex-wrap gap-4 text-sm text-muted">
              {Object.values(SERIES).map(([label, color]) => (
                <li key={label} className="flex items-center gap-2">
                  <span aria-hidden className="w-5 border-t-2" style={{ borderColor: color, borderStyle: label === SERIES.contributed[0] ? "dashed" : "solid" }} /> {label}
                </li>
              ))}
            </ul>
            <div className="h-56 lg:h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={result.rows} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
                  <CartesianGrid vertical={false} stroke="var(--line)" />
                  <XAxis dataKey="year" tick={{ fill: "var(--muted)", fontSize: 12 }} stroke="var(--line)" tickLine={false} />
                  <YAxis width={64} tickFormatter={formatCompact} tick={{ fill: "var(--muted)", fontSize: 12 }} axisLine={false} tickLine={false} />
                  <Tooltip
                    labelFormatter={(year) => `Tahun ${year}`}
                    formatter={(value) => formatRupiah(Number(value))}
                    contentStyle={{ background: "var(--surface)", borderColor: "var(--line)", borderRadius: 12, fontSize: 13 }}
                    itemStyle={{ color: "var(--ink)" }}
                    cursor={{ stroke: "var(--muted)" }}
                  />
                  {Object.entries(SERIES).map(([key, [label, color]]) => (
                    <Line
                      key={key} dataKey={key} name={label} stroke={color} strokeDasharray={key === "contributed" ? "5 4" : undefined} strokeWidth={2} dot={false}
                      activeDot={{ r: 5, stroke: "var(--surface)", strokeWidth: 2 }} isAnimationActive={false}
                    />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </div>
          </section>

          <details className="card group">
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between font-medium">Tabel tahunan<span className="text-sm font-normal text-accent group-open:hidden">Tampilkan</span><span className="hidden text-sm font-normal text-accent group-open:inline">Sembunyikan</span></summary>
            <div className="mt-3 overflow-x-auto" tabIndex={0} role="region" aria-label="Tabel tahunan">
              <table className="w-full text-right text-sm whitespace-nowrap tabular-nums">
                <thead className="text-[12px] tracking-[0.06em] text-muted uppercase">
                  <tr>
                    {["Tahun", "Total kontribusi", "Total bunga", "Total pertumbuhan", "Nilai total"].map((head) => (
                      <th key={head} scope="col" className="px-3 py-2 font-medium first:text-left">{head}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {result.rows.map((row) => (
                    <tr key={row.year} className="border-t border-line">
                      <th scope="row" className="px-3 py-2 text-left font-normal">{row.year}</th>
                      <td className="px-3 py-2">{formatRupiah(row.contributed)}</td>
                      <td className="px-3 py-2">{formatRupiah(row.interest)}</td>
                      <td className="px-3 py-2">{formatPercent(row.growthPercent)}</td>
                      <td className="px-3 py-2 font-semibold">{formatRupiah(row.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </>
      )}
      <p className="text-[13px] text-muted">
        Proyeksi ini bukan jaminan hasil dan belum menghitung inflasi, pajak, atau biaya. Kontribusi digabung dan
        masuk di akhir tiap periode compounding.
      </p>
    </div>
  );
}
