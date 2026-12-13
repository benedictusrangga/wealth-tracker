"use client";
import { useState } from "react";
import { rankCards, SPEND_LABELS, type Spend } from "@/lib/cards";
import { Money } from "@/components/ui";
import { formatDate, parseMoney } from "@/lib/format";

const group = (n: number) => new Intl.NumberFormat("id-ID").format(Math.round(n));

export function CardRanking({ initial }: { initial: Spend }) {
  const keys = Object.keys(SPEND_LABELS) as (keyof Spend)[];
  const [texts, setTexts] = useState(() => Object.fromEntries(keys.map((k) => [k, group(initial[k])])) as Record<keyof Spend, string>);
  const [mile, setMile] = useState("100");
  const read = (value: string) => Number(parseMoney(value || "0") ?? NaN);
  const spend = Object.fromEntries(keys.map((k) => [k, read(texts[k])])) as Spend;
  const invalid = [...Object.values(spend), read(mile)].some((n) => !(n >= 0));
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {keys.map((key) => (
          <label key={key}>
            <span className="label">{SPEND_LABELS[key]} per bulan (Rp)</span>
            <input className="input" inputMode="numeric" value={texts[key]} onChange={(e) => setTexts({ ...texts, [key]: e.target.value })} />
          </label>
        ))}
        <label>
          <span className="label">Asumsi nilai 1 mile (Rp)</span>
          <input className="input" inputMode="numeric" value={mile} onChange={(e) => setMile(e.target.value)} />
        </label>
      </div>
      <p aria-live="polite" className="text-sm text-negative empty:hidden">{invalid && "Isi angka 0 atau lebih, misalnya 1.500.000."}</p>
      {!invalid && (
        <ol className="space-y-3">
          {rankCards(spend, read(mile)).map(({ card, value }, i) => (
            <li key={card.name} className={`rounded-2xl border p-4 ${i === 0 && value > 0 ? "border-accent/40 bg-accent-soft" : "border-line"}`}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex items-center gap-3">
                  <span aria-hidden className={`grid size-8 place-items-center rounded-full text-sm font-medium ${i === 0 && value > 0 ? "bg-accent text-on-accent" : "bg-sunk text-muted"}`}>{i + 1}</span>
                  <h3 className="font-medium">{card.name} <span className="block text-[13px] font-normal text-muted">{card.type}</span></h3>
                </div>
                <p className="font-semibold">± <Money value={value} /><span className="text-[13px] font-normal text-muted"> per bulan</span></p>
              </div>
              <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-muted">{card.notes.map((n) => <li key={n}>{n}</li>)}</ul>
              <p className="mt-3 text-[13px]"><a className="link" href={card.source} target="_blank" rel="noreferrer">Sumber resmi</a>, diperiksa {formatDate(card.checked)}</p>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
