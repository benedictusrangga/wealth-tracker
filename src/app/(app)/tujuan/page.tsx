import type { Metadata } from "next";
import { Suspense } from "react";
import { addAllocation, saveGoal } from "../actions";
import { Pencil, Plus, Target } from "lucide-react";
import { DeleteButton } from "@/components/delete-button";
import { ActionForm, Field, Select } from "@/components/form";
import { Badge, Empty, Loading, Meter, PageHeader, Stat } from "@/components/ui";
import { Modal } from "@/components/modal";
import { getOverview, type Goal } from "@/lib/data";
import { formatDate, formatPercent, formatRupiah, moneyToInput } from "@/lib/format";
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
  const addGoal = <Modal title="Tambah tujuan" className="btn" trigger={<><Plus aria-hidden size={18} />Tambah tujuan</>}><GoalForm /></Modal>;
  const sources = [
    ...o.accounts.filter((a) => a.kind !== "credit_card").map((a) => ({ id: `account:${a.id}`, name: a.name })),
    ...o.holdings.map((h) => ({ id: `holding:${h.id}`, name: h.name })),
  ];
  return (
    <>
      {o.goals.length ? <div className="flex justify-end gap-2">{addGoal}</div> : <Empty icon={<Target size={24} />} title="Belum ada tujuan" action={addGoal}>Tetapkan target rumah, mobil, nikah, pendidikan, atau pensiun.</Empty>}
      <ul className="grid gap-4 xl:grid-cols-2">
        {o.goals.map((g) => {
          const percent = (g.current / g.target_amount) * 100;
          return (
            <li key={g.id} className="card space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2"><div>
                <h2 className="text-lg font-semibold">{g.name}</h2>
                <p className="text-sm text-muted">{GOAL_KINDS[g.kind as keyof typeof GOAL_KINDS]} · target {formatDate(g.target_date)}</p>
              </div>
              <Badge tone={g.done ? "good" : g.late ? "bad" : g.required > g.monthly_plan * 1.01 ? "warn" : "good"}>
                {g.done ? "Tercapai" : g.late ? "Tanggal terlewat" : g.required > g.monthly_plan * 1.01 ? "Setoran kurang" : "Sesuai rencana"}
              </Badge>
              </div>
              <Meter value={percent} label={`Progres ${g.name}`} />
              <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4 xl:grid-cols-2">
                <Stat label="Terkumpul" value={`${formatRupiah(g.current)} (${formatPercent(percent, 1)})`} />
                <Stat label="Target" value={formatRupiah(g.target_amount)} />
                <Stat label="Rencana per bulan" value={formatRupiah(g.monthly_plan)} />
                <Stat label="Kebutuhan per bulan" value={g.done ? "Tercapai" : g.late ? "Tanggal terlewat" : formatRupiah(g.required)} tone={!g.done && g.required > g.monthly_plan ? "text-danger" : "text-success"} />
              </dl>
              {!g.complete && <p className="text-danger">Sebagian sumber dana belum punya harga atau kurs.</p>}
              <div className="flex flex-wrap gap-2">
              <Modal title={`Sumber dana ${g.name}`} trigger={`Sumber dana (${g.allocations.length})`}>
                <ul className="divide-y divide-line">
                  {g.allocations.map((a) => (
                    <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                      <span>{a.name} · {formatPercent(a.percent)}{a.idr !== null && ` · ${formatRupiah(a.idr)}`}</span>
                      <DeleteButton compact table="goal_allocations" id={a.id} name={`alokasi ${a.name}`} />
                    </li>
                  ))}
                </ul>
                <ActionForm action={addAllocation} reset hidden={{ goal_id: g.id }} submit="Tambah sumber">
                  <Select name="source" label="Sumber dana" options={sources} empty="Pilih rekening atau aset" required />
                  <Field name="percent" label="Porsi (%)" defaultValue="100" money required />
                </ActionForm>
              </Modal>
              <Modal title={`Ubah ${g.name}`} trigger={<><Pencil aria-hidden size={16} />Ubah</>}>
                <GoalForm goal={g} />
                <DeleteButton table="goals" id={g.id} name={g.name} label="Hapus tujuan" />
              </Modal>
              </div>
            </li>
          );
        })}
      </ul>
      <p className="text-sm text-muted">Kebutuhan per bulan dihitung tanpa asumsi pertumbuhan. Alokasi tidak menambah net worth.</p>
    </>
  );
}

export default function Page() {
  return (
    <>
      <PageHeader title="Tujuan" />
      <Suspense fallback={<Loading />}><Goals /></Suspense>
    </>
  );
}
