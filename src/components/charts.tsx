"use client";
import { CartesianGrid, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatCompact, formatDate, formatPercent, formatRupiah } from "@/lib/format";
import { CLASS_COLORS } from "@/lib/labels";

const TIP = {
  contentStyle: { background: "var(--surface)", borderColor: "var(--line)", borderRadius: 8 },
  itemStyle: { color: "var(--ink)" },
};

export function AllocationChart({ data }: { data: { key: string; label: string; value: number }[] }) {
  const total = data.reduce((s, d) => s + d.value, 0);
  const slices = data.map((d) => ({ ...d, fill: CLASS_COLORS[d.key] }));
  return (
    <div className="grid items-center gap-4 sm:grid-cols-[176px_minmax(0,1fr)] lg:in-[.lg\:col-span-2]:grid-cols-1">
      <div className="h-44" aria-hidden>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={slices} dataKey="value" nameKey="label" innerRadius="62%" outerRadius="100%" stroke="var(--surface)" strokeWidth={2} isAnimationActive={false} />
            <Tooltip formatter={(value) => formatRupiah(Number(value))} {...TIP} />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <table className="w-full text-sm">
        <caption className="sr-only">Alokasi aset</caption>
        <tbody>
          {slices.map((d) => (
            <tr key={d.key} className="border-t border-line first:border-0">
              <th scope="row" className="py-2 text-left font-normal">
                <span aria-hidden className="mr-2 inline-block size-3 rounded-sm" style={{ background: d.fill }} />{d.label}
              </th>
              <td className="py-2 text-right tabular-nums">{formatRupiah(d.value)}</td>
              <td className="w-16 py-2 text-right text-muted tabular-nums">{formatPercent((d.value / total) * 100, 1)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function TrendChart({ data }: { data: { day: string; value: number }[] }) {
  return (
    <>
      <div className="h-72" aria-hidden>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
            <CartesianGrid vertical={false} stroke="var(--line)" />
            <XAxis dataKey="day" tickFormatter={formatDate} minTickGap={48} tick={{ fill: "var(--muted)", fontSize: 12 }} stroke="var(--line)" tickLine={false} />
            <YAxis width={64} domain={["auto", "auto"]} tickFormatter={formatCompact} tick={{ fill: "var(--muted)", fontSize: 12 }} axisLine={false} tickLine={false} />
            <Tooltip labelFormatter={(day) => formatDate(String(day))} formatter={(value) => formatRupiah(Number(value))} cursor={{ stroke: "var(--muted)" }} {...TIP} />
            <Line dataKey="value" name="Net worth" stroke="var(--series-1)" strokeWidth={2} dot={false} activeDot={{ r: 5, stroke: "var(--surface)", strokeWidth: 2 }} isAnimationActive={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <details className="text-sm">
        <summary className="flex min-h-11 cursor-pointer items-center text-accent">Lihat tabel</summary>
        <table className="w-full">
          <tbody>
            {data.slice(-30).reverse().map((d) => (
              <tr key={d.day} className="border-t border-line">
                <th scope="row" className="py-2 text-left font-normal">{formatDate(d.day)}</th>
                <td className="py-2 text-right tabular-nums">{formatRupiah(d.value)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </>
  );
}
