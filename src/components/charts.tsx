"use client";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatCompact, formatMonth, formatPercent, formatRupiah } from "@/lib/format";
import { CLASS_COLORS } from "@/lib/labels";
import { Money } from "./ui";

/** Satu batang bertumpuk menggantikan donat: lebih mudah dibandingkan dan muat di layar sempit. */
export function AllocationBar({ data }: { data: { key: string; label: string; value: number }[] }) {
  const total = data.reduce((s, d) => s + d.value, 0);
  const rows = [...data].sort((a, b) => b.value - a.value).map((d) => ({ ...d, fill: CLASS_COLORS[d.key], share: (d.value / total) * 100 }));
  return (
    <div className="space-y-5">
      <div aria-hidden className="flex h-3 gap-0.5 overflow-hidden rounded-full">
        {rows.map((d) => <div key={d.key} className="h-full first:rounded-l-full last:rounded-r-full" style={{ width: `${d.share}%`, background: d.fill, minWidth: 3 }} />)}
      </div>
      <table className="w-full text-sm">
        <caption className="sr-only">Alokasi aset</caption>
        <tbody className="rows">
          {rows.map((d) => (
            <tr key={d.key}>
              <th scope="row" className="py-2.5 text-left font-normal">
                <span aria-hidden className="mr-2.5 inline-block size-2.5 rounded-full align-middle" style={{ background: d.fill }} />{d.label}
              </th>
              <td className="py-2.5 text-right"><Money value={d.value} /></td>
              <td className="w-16 py-2.5 text-right text-muted num">{formatPercent(d.share, 1)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const monthShort = (month: string) =>
  new Intl.DateTimeFormat("id-ID", { month: "short", timeZone: "UTC" }).format(new Date(`${month}-01T00:00:00Z`));

/** Pemasukan dan pengeluaran beberapa bulan terakhir, bulan terpilih ditandai. */
export function CashflowBars({ data, current }: { data: { month: string; income: number; expense: number }[]; current: string }) {
  return (
    <>
      <div className="h-44" aria-hidden>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 0, left: 0, bottom: 0 }} barGap={3} barCategoryGap="28%">
            <XAxis dataKey="month" tickFormatter={monthShort} tick={{ fill: "var(--muted)", fontSize: 12 }} axisLine={false} tickLine={false} />
            <CartesianGrid vertical={false} stroke="var(--line)" strokeDasharray="3 4" />
            <YAxis width={52} tickFormatter={formatCompact} tick={{ fill: "var(--muted)", fontSize: 12 }} tickLine={false} axisLine={false} domain={[0, "auto"]} />
            <Tooltip
              cursor={{ fill: "var(--sunk)" }} labelFormatter={(m) => formatMonth(String(m))}
              formatter={(value, name) => [formatRupiah(Number(value)), name === "income" ? "Pemasukan" : "Pengeluaran"]}
              contentStyle={{ background: "var(--surface)", border: "1px solid var(--line)", borderRadius: 12, fontSize: 13 }}
              itemStyle={{ color: "var(--ink)" }} labelStyle={{ color: "var(--muted)" }}
            />
            <Bar dataKey="income" radius={[4, 4, 0, 0]} isAnimationActive={false} fill="var(--accent)" fillOpacity={1}
              shape={(props: unknown) => <Shaped {...(props as ShapeProps)} current={current} />} />
            <Bar dataKey="expense" radius={[4, 4, 0, 0]} isAnimationActive={false} fill="var(--series-3)"
              shape={(props: unknown) => <Shaped {...(props as ShapeProps)} current={current} />} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <p className="flex flex-wrap gap-4 text-[13px] text-muted">
        <span className="inline-flex items-center gap-2"><span aria-hidden className="size-2.5 rounded-full bg-accent" />Pemasukan</span>
        <span className="inline-flex items-center gap-2"><span aria-hidden className="size-2.5 rounded-full bg-(--series-3)" />Pengeluaran</span>
      </p>
      <details className="mt-2 text-sm">
        <summary className="flex min-h-11 cursor-pointer items-center text-accent">Rincian bulanan</summary>
        <div className="overflow-x-auto" role="region" tabIndex={0} aria-label="Arus kas per bulan">
        <table className="w-full text-right whitespace-nowrap [&_th:first-child]:text-left [&_td]:pl-3 [&_th]:py-2 [&_th]:font-medium">
        <caption className="sr-only">Pemasukan dan pengeluaran per bulan</caption>
        <thead><tr><th scope="col">Bulan</th><th scope="col">Pemasukan</th><th scope="col">Pengeluaran</th></tr></thead>
        <tbody className="rows">{data.map((d) => <tr key={d.month}><th scope="row">{formatMonth(d.month)}</th><td><Money value={d.income} /></td><td><Money value={d.expense} /></td></tr>)}</tbody>
      </table>
        </div>
      </details>
    </>
  );
}

type ShapeProps = { x: number; y: number; width: number; height: number; fill: string; payload: { month: string } };
function Shaped({ x, y, width, height, fill, payload, current }: ShapeProps & { current: string }) {
  if (!height || height < 0) return null;
  const r = Math.min(4, width / 2, height);
  const d = `M${x},${y + height}V${y + r}Q${x},${y} ${x + r},${y}H${x + width - r}Q${x + width},${y} ${x + width},${y + r}V${y + height}Z`;
  return <path d={d} fill={fill} opacity={payload.month === current ? 1 : 0.66} />;
}

