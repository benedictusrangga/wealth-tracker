"use client";
import { Trash2 } from "lucide-react";
import { removeRow } from "@/app/(app)/actions";
import { ActionForm } from "./form";
import { Modal } from "./modal";

export function DeleteButton({ table, id, name, label = "Hapus", compact }: {
  table: string; id: string; name: string; label?: string; compact?: boolean;
}) {
  return (
    <Modal
      title={`${label}?`} className="btn-quiet text-negative" label={compact ? `${label} ${name}` : undefined}
      trigger={<><Trash2 aria-hidden size={16} />{!compact && label}</>}
    >
      <p className="rounded-xl bg-negative-soft px-4 py-3 text-sm"><strong className="font-medium">{name}</strong> akan dihapus. Tindakan ini tidak bisa dibatalkan.</p>
      <ActionForm action={removeRow} hidden={{ table, id }} submit={label} danger cancel="Batal" className="" />
    </Modal>
  );
}
