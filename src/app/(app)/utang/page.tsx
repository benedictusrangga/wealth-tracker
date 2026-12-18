import type { Metadata } from "next";
import { Suspense } from "react";
import { addPayment, saveLoan } from "../actions";
import { CreditCard, History, Pencil, Plus } from "lucide-react";
import { DeleteButton } from "@/components/delete-button";
import { ActionForm, Field, Select } from "@/components/form";
import { Badge, Empty, Loading, Meter, Money, PageHeader, SectionTitle, Stat, StatCards } from "@/components/ui";
import { Modal } from "@/components/modal";
import { getOverview, type Loan, type Overview } from "@/lib/data";
import { formatDate, formatPercent, moneyToInput } from "@/lib/format";
import { LOAN_KINDS } from "@/lib/labels";

export const metadata: Metadata = { title: "Utang & Cicilan" };

function LoanForm({ loan }: { loan?: Loan }) {
  return (
    <ActionForm action={saveLoan} reset={!loan} hidden={loan && { id: loan.id }}>
      <Field name="name" label="Nama" defaultValue={loan?.name} placeholder="KPR rumah" maxLength={80} required />
      <Select name="kind" label="Jenis" options={LOAN_KINDS} defaultValue={loan?.kind} />
      <Field name="opening_principal" label="Sisa pokok saat mulai dicatat (Rp)" money defaultValue={loan && moneyToInput(loan.opening_principal)} required />
      <Field name="annual_rate" label="Bunga efektif per tahun (%)" money defaultValue={loan ? String(loan.annual_rate).replace(".", ",") : "0"} />
      <Field name="monthly_payment" label="Cicilan per bulan (Rp)" money defaultValue={loan && moneyToInput(loan.monthly_payment)} required />
      <Field name="due_day" label="Tanggal jatuh tempo" type="number" min={1} max={31} defaultValue={loan?.due_day} hint="1-31, mengikuti akhir bulan jika tanggalnya tidak ada." required />
    </ActionForm>
  );
}

function status(l: Overview["loans"][number]) {
  if (l.due === null) return { tone: "good" as const, text: "Lunas" };
  if (l.days! < 0) return { tone: "bad" as const, text: `Terlambat ${-l.days!} hari` };
  if (l.unpaid <= 0.5) return { tone: "good" as const, text: "Sudah dibayar bulan ini" };
  if (l.days === 0) return { tone: "warn" as const, text: "Jatuh tempo hari ini" };
  return { tone: l.days! <= 7 ? "warn" as const : "neutral" as const, text: `${l.days} hari lagi` };
}

async function Loans() {
  const o = await getOverview();
  const addLoan = <Modal title="Tambah utang" className="btn" trigger={<><Plus aria-hidden size={17} />Tambah utang</>}><LoanForm /></Modal>;
  const cards = o.accounts.filter((a) => a.balance < 0);
  const rupiahAccounts = o.accounts.filter((a) => a.currency === "IDR");
  const active = o.loans.filter((l) => l.remaining > 0);
  const monthly = active.reduce((s, l) => s + l.payment, 0);
  const next = active.filter((l) => l.due && l.unpaid > 0.5).sort((a, b) => a.days! - b.days!)[0];
  const ratio = o.free.income > 0 ? (monthly / o.free.income) * 100 : null;
  return (
    <>
      <StatCards className="rise">
        <Stat label="Sisa utang" value={<Money value={o.liabilities} />} sub={<span className="text-muted">Termasuk kartu kredit</span>} />
        <Stat label="Cicilan per bulan" value={<Money value={monthly} />}
          sub={ratio !== null && <span className={ratio > 30 ? "text-warning" : "text-muted"}>{formatPercent(ratio, 0)} dari pemasukan bulan ini</span>} />
        <Stat label="Belum dibayar bulan ini" value={<Money value={o.free.unpaidDues} />} tone={o.free.unpaidDues > 0 ? "" : "text-positive"} />
        <Stat label="Jatuh tempo berikutnya" value={next ? formatDate(next.due!) : "–"} sub={next && <span className="text-muted">{next.name}</span>} />
      </StatCards>

      <section className="rise-2 space-y-3">
        <SectionTitle action={o.loans.length ? addLoan : undefined}>Cicilan & pinjaman</SectionTitle>
        {!o.loans.length && <Empty icon={<CreditCard size={22} />} title="Belum ada utang" action={addLoan}>Catat KPR, kendaraan, paylater, atau pinjaman lain supaya jatuh temponya terpantau.</Empty>}
        <ul className="grid gap-4 lg:grid-cols-2">
          {o.loans.map((l) => {
            const interest = Math.round(l.interest);
            const principal = Math.min(l.remaining, Math.max(0, l.monthly_payment - interest));
            const paid = l.opening_principal > 0 ? (1 - l.remaining / l.opening_principal) * 100 : 100;
            const st = status(l);
            return (
              <li key={l.id} className="card flex flex-col gap-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="text-lg font-semibold tracking-tight">{l.name}</h3>
                    <p className="text-[13px] text-muted">{LOAN_KINDS[l.kind as keyof typeof LOAN_KINDS]}{l.annual_rate > 0 && ` · bunga ${formatPercent(l.annual_rate, 2)} per tahun`}</p>
                  </div>
                  <Badge tone={st.tone}>{st.text}</Badge>
                </div>
                <div className="space-y-2">
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="text-[1.75rem] leading-none font-semibold tracking-[-0.02em]"><Money value={l.remaining} /></p>
                    <p className="text-[13px] text-muted">sisa pokok</p>
                  </div>
                  <Meter value={paid} label={`Pokok ${l.name} terbayar`} tone={l.remaining <= 0 ? "good" : "accent"} />
                  <p className="text-[13px] text-muted">{formatPercent(paid, 0)} dari <Money value={l.opening_principal} /> sudah terbayar</p>
                </div>
                {l.due && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-sunk px-4 py-3 text-sm">
                    <span className="text-muted">{l.unpaid > 0.5 ? "Jatuh tempo" : "Berikutnya"} {formatDate(l.due)}</span>
                    <span className="text-base font-semibold"><Money value={l.unpaid > 0.5 ? l.unpaid : l.payment} /></span>
                  </div>
                )}
                {l.remaining > 0 && l.interest >= l.monthly_payment && <p className="rounded-xl bg-negative-soft px-4 py-3 text-sm text-negative">Cicilan tidak menutup bunga, jadi pokoknya tidak berkurang.</p>}
                <div className="mt-auto flex flex-wrap gap-2 border-t border-line pt-3">
                  {l.remaining > 0 && (
                    <Modal title={`Bayar ${l.name}`} className="btn" trigger="Catat pembayaran">
                      <ActionForm action={addPayment} hidden={{ liability_id: l.id }}>
                        <p className="sm:col-span-full text-sm text-muted">Hanya pembayaran pokok yang mengurangi sisa utang. Masukkan bunga dan denda secara terpisah.</p>
                        <Field key={`p${l.remaining}`} name="principal" label="Pokok (Rp)" money defaultValue={moneyToInput(principal)} hint="Perkiraan. Sesuaikan dengan rincian dari bank." />
                        <Field key={`i${l.remaining}`} name="interest" label="Bunga dan denda (Rp)" money defaultValue={moneyToInput(interest)} />
                        <Select name="account_id" label="Dibayar dari" options={rupiahAccounts} empty="Tidak mengubah saldo rekening" />
                        <Field name="paid_on" label="Tanggal bayar" type="date" max={o.today} defaultValue={o.today} required />
                      </ActionForm>
                    </Modal>
                  )}
                  <Modal title={`Riwayat ${l.name}`} trigger={<><History aria-hidden size={16} />Riwayat ({l.payments.length})</>}>
                    {!l.payments.length && <p className="text-sm text-muted">Belum ada pembayaran.</p>}
                    <ul className="rows">
                      {l.payments.map((p) => (
                        <li key={p.id} className="flex items-center justify-between gap-2 py-2.5 text-sm">
                          <span>{formatDate(p.paid_on)}<span className="block text-[13px] text-muted">Pokok <Money value={p.principal} />, bunga <Money value={p.interest} /></span></span>
                          <DeleteButton compact table="liability_payments" id={p.id} name={`pembayaran ${formatDate(p.paid_on)}`} />
                        </li>
                      ))}
                    </ul>
                  </Modal>
                  <Modal title={`Ubah ${l.name}`} className="btn-quiet" trigger={<><Pencil aria-hidden size={16} />Ubah</>}>
                    <LoanForm loan={l} />
                    <DeleteButton table="liabilities" id={l.id} name={`${l.name} beserta riwayatnya`} label="Hapus utang" />
                  </Modal>
                </div>
              </li>
            );
          })}
        </ul>
      </section>
      {cards.length > 0 && (
        <section className="rise-3 space-y-3">
          <SectionTitle description="Membayar tagihan kartu dicatat sebagai transfer ke kartu tersebut.">Kartu kredit dan saldo minus</SectionTitle>
          <ul className="card rows py-1 md:py-1">
            {cards.map((a) => (
              <li key={a.id} className="flex items-center justify-between gap-3 py-3">
                <span>{a.name}</span><span className="font-medium"><Money value={-a.balance} currency={a.currency} /></span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

export default function Page() {
  return (
    <>
      <PageHeader title="Utang & Cicilan" description="Sisa pokok, jatuh tempo, dan pembayaran setiap pinjaman." />
      <Suspense fallback={<Loading variant="list" />}><Loans /></Suspense>
    </>
  );
}
