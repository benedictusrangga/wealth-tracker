import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ChevronRight } from "lucide-react";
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
  return (
    <>
      <section className="card grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <div className="space-y-3">
          <h2 className="text-lg font-semibold">Skor kesehatan</h2>
          <p className="text-sm text-muted">{formatMonth(o.month)}</p>
          {o.health.score === null ? (
            <p className="text-muted">Data belum cukup. Catat pemasukan dan pengeluaran dulu.</p>
          ) : (
            <>
              <p className="text-5xl font-semibold tabular-nums">{o.health.score}<span className="text-lg text-muted">/100</span></p>
              <Badge tone={scoreLevel(o.health.score).tone}>{scoreLevel(o.health.score).label}</Badge>
              <p className="text-sm text-muted">
                {o.base === 0 ? "Tanpa data arus kas." : o.usesCurrentMonth ? "Memakai bulan berjalan, jadi masih bisa berubah." : `Arus kas memakai rata-rata ${o.base} bulan lengkap terakhir.`}
                {o.issues > 0 && " Sebagian aset belum dihitung."}
              </p>
            </>
          )}
        </div>
        <div className="space-y-4">
          {o.health.parts.map((p) => (
            <div key={p.label} className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p><span className="font-medium">{p.label}</span> <span className="text-sm text-muted">bobot {p.weight}%</span></p>
                <Badge tone={scoreLevel(p.score).tone}>{scoreLevel(p.score).label}</Badge>
              </div>
              <Meter value={p.score} label={p.label} />
              <p className="text-sm text-muted">{p.detail}</p>
            </div>
          ))}
        </div>
      </section>
      <AiChat />
      <section className="space-y-3">
        <SectionTitle>Aksi bulan ini</SectionTitle>
        <ol className="grid gap-3 lg:grid-cols-2">
          {o.actions.map((a, i) => (
            <li key={a.title}>
              <Link className="card flex h-full items-center gap-4 transition-colors hover:border-accent" href={a.href}>
                <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full bg-soft font-semibold text-accent">{i + 1}</span>
                <span className="min-w-0 flex-1"><span className="font-medium">{a.title}</span><span className="block text-sm text-muted">{a.reason}</span></span>
                <ChevronRight aria-hidden size={18} className="shrink-0" />
              </Link>
            </li>
          ))}
        </ol>
      </section>
      <section className="card space-y-4">
        <div>
          <h2 className="text-lg font-semibold">Kartu kredit paling menguntungkan</h2>
          <p className="text-sm text-muted">Tebakan awal dari pengeluaran {formatMonth(basis.month)}, bisa diubah. Membandingkan 3 kartu yang ketentuannya terbaca di situs resmi bank, belum seluruh pasar.</p>
        </div>
        <CardRanking initial={guessSpend(basis.categories.filter((c) => c.kind === "expense"))} />
      </section>
      <p className="text-sm text-muted">Informasi umum berbasis aturan, bukan nasihat keuangan atau investasi.</p>
    </>
  );
}

export default function Page() {
  return (
    <>
      <PageHeader title="Saran" description="Skor, aksi bulan ini, dan kartu kredit yang cocok dengan pengeluaran Anda." />
      <Suspense fallback={<Loading />}><Advice /></Suspense>
    </>
  );
}
