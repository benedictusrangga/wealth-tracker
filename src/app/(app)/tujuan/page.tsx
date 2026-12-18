import type { Metadata } from "next";
import { Suspense } from "react";
import { addAllocation, saveGoal } from "../actions";
import { Pencil, Plus, Target, Wallet } from "lucide-react";
import { DeleteButton } from "@/components/delete-button";
import { ActionForm, Field, Select } from "@/components/form";
import { Badge, Empty, Loading, Meter, Money, PageHeader, SectionTitle, Stat, StatCards } from "@/components/ui";
import { Modal } from "@/components/modal";
import { getOverview, type Goal } from "@/lib/data";
import { formatDate, formatPercent, moneyToInput } from "@/lib/format";
import { GOAL_KINDS } from "@/lib/labels";

export const metadata: Metadata = { title: "Tujuan" };

function GoalForm({ goal }: { goal?: Goal }) {
  return (
    <ActionForm action={saveGoal} reset={!goal} hidden={goal && { id: goal.id }}>
      <Field name="name" label="Nama tujuan" defaultValue={goal?.name} placeholder="DP rumah" maxLength={80} required />
      <Select name="kind" label="Jenis" options={GOAL_KINDS} defaultValue={goal?.kind} />
      <Field name="target_amount" label="Target (Rp)" money defaultValue={goal && moneyToInput(goal.target_amount)} required />
      <Field name="target_date" label="Target tanggal" type="date" defaultValue={goal?.target_date} required />
      <Field name="monthly_plan" label="Rencana setoran per bulan (Rp)" money defaultValue={goal ? moneyToInput(goal.monthly_plan) : "0"} />
    </ActionForm>
  );
}

async function Goals() {
  const o = await getOverview();
  const addGoal = <Modal title="Tambah tujuan" className="btn" trigger={<><Plus aria-hidden size={17} />Tambah tujuan</>}><GoalForm /></Modal>;
  const sources = [
    ...o.accounts.filter((a) => a.kind !== "credit_card").map((a) => ({ id: `account:${a.id}`, name: a.name })),
    ...o.holdings.map((h) => ({ id: `holding:${h.id}`, name: h.name })),
  ];
  const totalTarget = o.goals.reduce((s, g) => s + g.target_amount, 0);
  const totalNow = o.goals.reduce((s, g) => s + Math.min(g.current, g.target_amount), 0);
  const plan = o.goals.filter((g) => !g.done).reduce((s, g) => s + g.monthly_plan, 0);
  const need = o.goals.filter((g) => !g.done && !g.late).reduce((s, g) => s + g.required, 0);
  if (!o.goals.length) return <Empty icon={<Target size={22} />} title="Belum ada tujuan" action={addGoal}>Tetapkan target rumah, kendaraan, pernikahan, pendidikan, atau pensiun, lalu pantau setoran bulanannya.</Empty>;
  return (
    <>
      <StatCards className="rise">
        <Stat label="Terkumpul" value={<Money value={totalNow} />} sub={<span className="text-muted">dari <Money value={totalTarget} /></span>} />
        <Stat label="Progres total" value={totalTarget > 0 ? formatPercent((totalNow / totalTarget) * 100, 0) : "–"} />
        <Stat label="Rencana setoran" value={<Money value={plan} />} sub={<span className="text-muted">per bulan</span>} />
        <Stat label="Kebutuhan setoran" value={<Money value={need} />} tone={need > plan * 1.01 ? "text-warning" : ""} sub={<span className="text-muted">{need > plan * 1.01 ? <>kurang <Money value={need - plan} /> per bulan</> : "rencana sudah cukup"}</span>} />
      </StatCards>
      <section className="rise-2 space-y-3">
        <SectionTitle action={addGoal}>Tujuan Anda</SectionTitle>
        <ul className="grid gap-4 lg:grid-cols-2">
          {o.goals.map((g) => {
            const percent = g.target_amount > 0 ? (g.current / g.target_amount) * 100 : 0;
            const short = !g.done && !g.late && g.required > g.monthly_plan * 1.01;
            const tone = g.done ? "good" : g.late ? "bad" : short ? "warn" : "good";
            return (
              <li key={g.id} className="card flex flex-col gap-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="text-lg font-semibold tracking-tight">{g.name}</h3>
                    <p className="text-[13px] text-muted">{GOAL_KINDS[g.kind as keyof typeof GOAL_KINDS]} · target {formatDate(g.target_date)}</p>
                  </div>
                  <Badge tone={g.complete ? tone : "warn"}>{!g.complete ? "Data sebagian" : g.done ? "Tercapai" : g.late ? "Tanggal terlewat" : short ? "Setoran kurang" : "Sesuai rencana"}</Badge>
                </div>
                <div className="space-y-2">
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="text-[1.75rem] leading-none font-semibold tracking-[-0.02em]"><Money value={g.current} /></p>
                    <p className="text-sm font-medium num">{formatPercent(Math.min(percent, 100), 0)}</p>
                  </div>
                  <Meter value={percent} label={`Progres ${g.name}`} tone={g.done ? "good" : "accent"} />
                  <p className="text-[13px] text-muted">Target <Money value={g.target_amount} />{g.complete && <> · Sisa <Money value={Math.max(0, g.target_amount - g.current)} /></>}</p>
                </div>
                <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl bg-line text-sm *:bg-sunk *:px-4 *:py-3">
                  <div><dt className="text-[13px] text-muted">Rencana per bulan</dt><dd className="font-medium"><Money value={g.monthly_plan} /></dd></div>
                  <div><dt className="text-[13px] text-muted">Perlu per bulan</dt><dd className={`font-medium ${short ? "text-warning" : ""}`}>{!g.complete ? "Belum tersedia" : g.done ? "Sudah tercapai" : g.late ? "Tanggal terlewat" : <Money value={g.required} />}</dd></div>
                </dl>
                {!g.complete && <p className="text-[13px] text-warning">Sebagian sumber dana belum punya harga atau kurs.</p>}
                <div className="mt-auto flex flex-wrap gap-2 border-t border-line pt-3">
                  <Modal title={`Sumber dana ${g.name}`} trigger={<><Wallet aria-hidden size={16} />Sumber dana ({g.allocations.length})</>}>
                    {g.allocations.length > 0 && (
                      <ul className="rows">
                        {g.allocations.map((a) => (
                          <li key={a.id} className="flex items-center justify-between gap-2 py-2.5 text-sm">
                            <span>{a.name}<span className="block text-[13px] text-muted">{formatPercent(a.percent)}{a.idr !== null && <> · <Money value={a.idr} /></>}</span></span>
                            <DeleteButton compact table="goal_allocations" id={a.id} name={`alokasi ${a.name}`} />
                          </li>
                        ))}
                      </ul>
                    )}
                    <ActionForm action={addAllocation} reset hidden={{ goal_id: g.id }} submit="Tambah sumber">
                      <Select name="source" label="Sumber dana" options={sources} empty="Pilih rekening atau aset" required />
                      <Field name="percent" label="Porsi (%)" defaultValue="100" money required hint="Bagian dari saldo atau aset itu yang disisihkan untuk tujuan ini." />
                    </ActionForm>
                  </Modal>
                  <Modal title={`Ubah ${g.name}`} className="btn-quiet" trigger={<><Pencil aria-hidden size={16} />Ubah</>}>
                    <GoalForm goal={g} />
                    <DeleteButton table="goals" id={g.id} name={g.name} label="Hapus tujuan" />
                  </Modal>
                </div>
              </li>
            );
          })}
        </ul>
      </section>
      <p className="text-[13px] text-muted">Kebutuhan per bulan dihitung tanpa asumsi pertumbuhan. Sumber dana hanya menandai uang untuk tujuan, tidak menambah kekayaan bersih.</p>
    </>
  );
}

export default function Page() {
  return (
    <>
      <PageHeader title="Tujuan" description="Target besar Anda dan berapa yang perlu disisihkan setiap bulan." />
      <Suspense fallback={<Loading variant="list" />}><Goals /></Suspense>
    </>
  );
}
