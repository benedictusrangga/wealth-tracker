import type { Metadata } from "next";
import { Suspense } from "react";
import { addPayment, saveLoan } from "../actions";
import { CreditCard, Pencil, Plus } from "lucide-react";
import { DeleteButton } from "@/components/delete-button";
import { ActionForm, Field, Select } from "@/components/form";
import { Badge, Empty, Loading, Meter, PageHeader, SectionTitle, Stat, StatCards } from "@/components/ui";
import { Modal } from "@/components/modal";
import { getOverview, type Loan } from "@/lib/data";
import { formatDate, formatMoney, formatRupiah, moneyToInput } from "@/lib/format";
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

async function Loans() {
  const o = await getOverview();
  const addLoan = <Modal title="Tambah utang" className="btn" trigger={<><Plus aria-hidden size={18} />Tambah utang</>}><LoanForm /></Modal>;
  const cards = o.accounts.filter((a) => a.balance < 0);
  const rupiahAccounts = o.accounts.filter((a) => a.currency === "IDR");
  return (
    <>
      <StatCards>
          <Stat label="Total utang" value={formatRupiah(o.liabilities)} />
          <Stat label="Belum dibayar bulan ini" value={formatRupiah(o.free.unpaidDues)} />
      </StatCards>
      <SectionTitle action={o.loans.length ? addLoan : undefined}>Cicilan & pinjaman</SectionTitle>
      {!o.loans.length && <Empty icon={<CreditCard size={24} />} title="Belum ada utang" action={addLoan}>Catat KPR, kendaraan, paylater, atau pinjaman lain untuk memantau jatuh tempo.</Empty>}
      <ul className="space-y-3">
        {o.loans.map((l) => {
          const interest = Math.round(l.interest);
          const principal = Math.min(l.remaining, Math.max(0, l.monthly_payment - interest));
          return (
            <li key={l.id} className="card space-y-3">
              <div className="flex flex-wrap justify-between gap-2">
                <div>
                  <h2 className="text-lg font-semibold">{l.name}</h2>
                  <p className="text-sm text-muted">{LOAN_KINDS[l.kind as keyof typeof LOAN_KINDS]}</p>
                </div>
                <p className="text-right font-semibold tabular-nums">Sisa {formatRupiah(l.remaining)}</p>
              </div>
              <Meter value={(1 - l.remaining / l.opening_principal) * 100} label={`Pokok ${l.name} terbayar`} />
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={l.due === null ? "good" : l.days! < 0 ? "bad" : l.unpaid <= 0.5 ? "good" : "warn"}>
                  {l.due === null ? "Lunas" : l.days! < 0 ? `Terlambat ${-l.days!} hari` : l.unpaid <= 0.5 ? "Aman bulan ini" : l.days === 0 ? "Jatuh tempo hari ini" : `${l.days} hari lagi`}
                </Badge>
                {l.due && <span className="text-sm text-muted">{l.unpaid > 0.5 ? "Jatuh tempo" : "Berikutnya"} {formatDate(l.due)}, {formatRupiah(l.unpaid > 0.5 ? l.unpaid : l.payment)}</span>}
              </div>
              {l.remaining > 0 && l.interest >= l.monthly_payment && <p className="text-danger">Cicilan tidak menutup bunga, sehingga pokok tidak berkurang.</p>}
              <div className="flex flex-wrap gap-2">
              {l.remaining > 0 && (
                <Modal title={`Bayar ${l.name}`} className="btn" trigger="Catat pembayaran">
                  <ActionForm action={addPayment} hidden={{ liability_id: l.id }}>
                    <Field key={`p${l.remaining}`} name="principal" label="Pokok (Rp)" money defaultValue={moneyToInput(principal)} hint="Perkiraan. Sesuaikan dengan rincian bank." />
                    <Field key={`i${l.remaining}`} name="interest" label="Bunga dan denda (Rp)" money defaultValue={moneyToInput(interest)} />
                    <Select name="account_id" label="Dibayar dari" options={rupiahAccounts} empty="Tidak mengubah saldo rekening" />
                    <Field name="paid_on" label="Tanggal bayar" type="date" max={o.today} defaultValue={o.today} required />
                  </ActionForm>
                </Modal>
              )}
              <Modal title={`Riwayat ${l.name}`} trigger={`Riwayat (${l.payments.length})`}>
                {!l.payments.length && <p className="text-muted">Belum ada pembayaran.</p>}
                <ul className="divide-y divide-line">
                  {l.payments.map((p) => (
                    <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                      <span>{formatDate(p.paid_on)} · pokok {formatRupiah(p.principal)} · bunga {formatRupiah(p.interest)}</span>
                      <DeleteButton compact table="liability_payments" id={p.id} name={`pembayaran ${formatDate(p.paid_on)}`} />
                    </li>
                  ))}
                </ul>
              </Modal>
              <Modal title={`Ubah ${l.name}`} trigger={<><Pencil aria-hidden size={16} />Ubah</>}>
                <LoanForm loan={l} />
                <DeleteButton table="liabilities" id={l.id} name={`${l.name} beserta riwayatnya`} label="Hapus utang" />
              </Modal>
              </div>
            </li>
          );
        })}
      </ul>
      {cards.length > 0 && (
        <section className="card space-y-2">
          <h2 className="text-lg font-semibold">Kartu dan rekening bersaldo negatif</h2>
          {cards.map((a) => <p key={a.id} className="flex justify-between gap-3"><span>{a.name}</span><span className="tabular-nums">{formatMoney(-a.balance, a.currency)}</span></p>)}
          <p className="text-sm text-muted">Membayar tagihan kartu dicatat sebagai transfer ke kartu tersebut.</p>
        </section>
      )}
    </>
  );
}

export default function Page() {
  return (
    <>
      <PageHeader title="Utang & Cicilan" />
      <Suspense fallback={<Loading />}><Loans /></Suspense>
    </>
  );
}
