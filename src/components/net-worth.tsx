"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { daysBetween } from "@/lib/finance";
import { formatCompact, formatDate, formatRupiah } from "@/lib/format";
import { Badge, Delta, Money } from "./ui";

type Point = { day: string; value: number };
const RANGES = [
  { key: "1B", label: "1B", title: "1 bulan", days: 31 },
  { key: "3B", label: "3B", title: "3 bulan", days: 92 },
  { key: "6B", label: "6B", title: "6 bulan", days: 183 },
  { key: "1T", label: "1T", title: "1 tahun", days: 366 },
  { key: "all", label: "Semua", title: "semua waktu", days: Infinity },
] as const;
type RangeKey = (typeof RANGES)[number]["key"];

const shortDate = (day: string) =>
  new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${day}T00:00:00Z`));

export function NetWorthHero({ compact = false, series, netWorth, assets, liabilities, issues }: {
  compact?: boolean; series: Point[]; netWorth: number; assets: number; liabilities: number; issues: number;
}) {
  const last = series.at(-1)?.day;
  const span = series.length > 1 ? daysBetween(series[0].day, last!) : 0;
  const [range, setRange] = useState<RangeKey>(span > 92 ? "3B" : "all");
  const [hover, setHover] = useState<number | null>(null);

  const data = useMemo(() => {
    const r = RANGES.find((x) => x.key === range)!;
    return last ? series.filter((p) => daysBetween(p.day, last) <= r.days) : series;
  }, [series, range, last]);

  const point = !compact && hover !== null ? data[hover] : null;
  const shown = point?.value ?? netWorth;
  const start = data[0];
  // Saat ada aset tanpa harga, angka hari ini belum lengkap dan tidak dibandingkan dengan tren.
  const end = point ?? (issues === 0 ? { value: netWorth } : null);
  const change = start && end && data.length > 1 ? end.value - start.value : null;
  const percent = change !== null && start.value > 0 ? (change / Math.abs(start.value)) * 100 : null;
  const rangeTitle = RANGES.find((x) => x.key === range)!.title;

  return (
    <section aria-labelledby="kb" className={compact ? "worth card overview" : "worth card space-y-5"}>
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
        <div className="min-w-0">
          <h2 id="kb" className="eyebrow">Kekayaan bersih{point && <span className="normal-case tracking-normal"> · {formatDate(point.day)}</span>}</h2>
          <p className="mt-2 text-[clamp(1.7rem,4vw,3rem)] font-semibold leading-tight tracking-[-0.05em]" aria-live="polite">
            <Money value={shown} display />
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm">
            {change !== null && (
              <span className="inline-flex flex-wrap items-center gap-1.5">
                <Delta value={change} percent={percent} />
                <span className="text-muted">sejak {formatDate(start.day)}</span>
              </span>
            )}
            {issues > 0 && (
              <Link href="/aset" className="rounded-full focus-visible:outline-offset-1">
                <Badge tone="warn">{issues} item belum dihitung</Badge>
              </Link>
            )}
          </div>
        </div>
        <dl className="flex flex-wrap gap-x-8 gap-y-3">
          <div><dt className="text-[13px] text-muted">Total aset</dt><dd className="mt-0.5 text-lg font-semibold"><Money value={assets} /></dd></div>
          <div><dt className="text-[13px] text-muted">Total utang</dt><dd className="mt-0.5 text-lg font-semibold"><Money value={liabilities} /></dd></div>
        </dl>
      </div>

      <div className="border-t border-line pt-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-2">
          <h3 className="text-sm font-medium text-muted">{compact ? "Tren (Rp)" : "Tren kekayaan bersih (Rp)"}</h3>
          {series.length > 1 && (
            <div className="segmented" role="group" aria-label="Rentang waktu">
              {RANGES.map((r) => (
                <button key={r.key} type="button" aria-pressed={range === r.key} onClick={() => { setRange(r.key); setHover(null); }} aria-label={r.title} title={r.title}>{r.label}</button>
              ))}
            </div>
          )}
        </div>
        {data.length > 1 ? (
          <>
            <div className={compact ? "trend-plot" : "h-48 md:h-56"}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={data} margin={{ top: 12, right: 12, left: 12, bottom: 0 }}
                  onMouseMove={(s) => { if (compact) return; const i = Number(s?.activeTooltipIndex); setHover(Number.isFinite(i) ? i : null); }}
                  onMouseLeave={() => setHover(null)}
                >
                  <defs>
                    <linearGradient id="nw-fill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--accent)" stopOpacity={compact ? 0.11 : 0.18} />
                      <stop offset="100%" stopColor="var(--accent)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  {compact && <CartesianGrid vertical={false} stroke="var(--line)" strokeDasharray="3 4" />}
                  <XAxis dataKey="day" tickFormatter={shortDate} minTickGap={56} tick={{ fill: "var(--muted)", fontSize: 12 }} axisLine={false} tickLine={false} dy={6} />
                  <YAxis orientation="right" width={56} domain={["auto", "auto"]} tickFormatter={formatCompact} tick={{ fill: "var(--muted)", fontSize: 12 }} axisLine={false} tickLine={false} tickCount={4} />
                  <Tooltip content={({active, payload}) => {
                    const item: Point | undefined = payload?.[0]?.payload;
                    if (!compact || !active || !item) return null;
                    return <div className="rounded-lg border border-line bg-surface px-3 py-2 text-sm shadow-sm">
                      <p className="text-muted">{formatDate(item.day)}</p>
                      <Money className="font-semibold" value={item.value} />
                    </div>;
                  }} cursor={{ stroke: "var(--control)", strokeDasharray: "3 3" }} />
                  <Area
                    dataKey="value" type="monotone" stroke="var(--accent)" strokeWidth={2} fill="url(#nw-fill)" isAnimationActive={false}
                    activeDot={{ r: 4.5, fill: "var(--accent)", stroke: "var(--surface)", strokeWidth: 2 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            <details className="max-h-72 overflow-auto text-sm">
              <summary className="flex min-h-11 cursor-pointer list-none items-center text-muted hover:text-ink">Lihat sebagai tabel</summary>
              <table className="mb-3 w-full">
                <caption className="sr-only">Kekayaan bersih per tanggal, {rangeTitle}</caption>
                <tbody className="rows">
                  {[...data].reverse().map((d) => (
                    <tr key={d.day}>
                      <th scope="row" className="py-2 text-left font-normal text-muted">{formatDate(d.day)}</th>
                      <td className="py-2 text-right"><span className="money">{formatRupiah(d.value)}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </details>
          </>
        ) : (
          <p className="px-3 pt-6 pb-8 text-muted">{series.length > 1 ? "Belum ada dua catatan dalam rentang ini. Pilih rentang yang lebih panjang." : "Grafik muncul setelah ada catatan dari dua hari berbeda. Buka Ringkasan lagi besok."}</p>
        )}
      </div>
    </section>
  );
}
