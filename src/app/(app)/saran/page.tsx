import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, ChevronRight, CircleAlert, Clock } from "lucide-react";
import { AiChat } from "@/components/ai-chat";
import { CardRanking } from "@/components/card-ranking";
import { Badge, Loading, Meter, PageHeader, SectionTitle } from "@/components/ui";
import { guessSpend } from "@/lib/cards";
import { getCashflow, getOverview } from "@/lib/data";
import { scoreLevel, shiftMonth } from "@/lib/finance";
import { formatMonth } from "@/lib/format";

export const metadata: Metadata = { title: "Saran" };

async function Advice() {
  const [o, cashflow] = await Promise.all([getOverview(), getCashflow()]);
  const last = cashflow(shiftMonth(o.month, -1));
  const basis = last.expense > 0 ? last : o.now;
  const score = o.health.score;
  const level = score === null ? null : scoreLevel(score);
  const ICON = { bad: CircleAlert, warn: Clock, neutral: ArrowRight } as const;
  const TONE = { bad: "bg-negative-soft text-negative", warn: "bg-warning-soft text-warning", neutral: "bg-accent-soft text-accent" } as const;
  return (
    <>
      <section className="rise card grid gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,2fr)] lg:p-6">
        <div className="space-y-3">
          <p className="eyebrow">Kesehatan keuangan · {formatMonth(o.month)}</p>
          {score === null ? (
            <p className="text-sm text-muted">Data belum cukup. Catat pemasukan dan pengeluaran dulu, lalu skor muncul di sini.</p>
          ) : (
            <>
              <p className="font-semibold tracking-tight text-[3.5rem] leading-none">{score}<span className="ml-1 font-sans text-lg text-muted">/100</span></p>
              <Badge tone={level!.tone}>{level!.label}</Badge>
              <p className="text-[13px] text-muted">
                {o.base === 0 ? "Belum ada data arus kas." : o.usesCurrentMonth ? "Memakai bulan berjalan, jadi masih bisa berubah." : `Arus kas memakai rata-rata ${o.base} bulan lengkap terakhir.`}
                {o.issues > 0 && " Sebagian aset belum dihitung."}
              </p>
            </>
          )}
        </div>
        <ul className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
          {o.health.parts.map((p) => (
            <li key={p.label} className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-medium">{p.label} <span className="font-normal text-muted">· bobot {p.weight}%</span></p>
                <span className="text-sm font-medium num">{Math.round(p.score)}</span>
              </div>
              <Meter value={p.score} label={p.label} tone={scoreLevel(p.score).tone} />
              <p className="text-[13px] text-muted">{p.detail}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="rise-2 space-y-3">
        <SectionTitle description="Diurutkan dari yang paling mendesak.">Prioritas bulan ini</SectionTitle>
        {!o.actions.length ? <p className="card text-sm text-muted">Tidak ada yang mendesak. Pertahankan kebiasaan bulan ini.</p> : (
          <ol className="card rows p-0 md:p-0">
            {o.actions.map((a) => {
              const Icon = ICON[a.tone];
              return (
                <li key={a.title}>
                  <Link className="flex items-center gap-4 px-5 py-4 transition-colors hover:bg-sunk md:px-6" href={a.href}>
                    <span aria-hidden className={`grid size-9 shrink-0 place-items-center rounded-xl ${TONE[a.tone]}`}><Icon size={17} /></span>
                    <span className="min-w-0 flex-1"><span className="font-medium">{a.title}</span><span className="block text-[13px] text-muted">{a.reason}</span></span>
                    <ChevronRight aria-hidden size={18} className="shrink-0 text-muted" />
                  </Link>
                </li>
              );
            })}
          </ol>
        )}
      </section>

      <div className="rise-3"><AiChat /></div>

      <section className="card space-y-4">
        <div>
          <h2 className="font-medium">Perbandingan kartu berdasarkan pengeluaran</h2>
          <p className="text-[13px] text-muted">Tebakan awal dari pengeluaran {formatMonth(basis.month)}, dan bisa Anda ubah. Membandingkan 3 kartu yang ketentuannya terbaca di situs resmi bank, belum seluruh pasar.</p>
        </div>
        <CardRanking initial={guessSpend(basis.categories.filter((c) => c.kind === "expense"))} />
      </section>
      <p className="text-[13px] text-muted">Informasi umum berbasis aturan, bukan nasihat keuangan atau investasi.</p>
    </>
  );
}

export default function Page() {
  return (
    <>
      <PageHeader title="Saran" description="Skor, aksi bulan ini, dan kartu kredit yang cocok dengan pengeluaran Anda." />
      <Suspense fallback={<Loading variant="list" />}><Advice /></Suspense>
    </>
  );
}
