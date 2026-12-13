"use client";
import { createContext, useCallback, useContext, useId, useRef, useState, type ReactNode } from "react";
import { X } from "lucide-react";

const Close = createContext<((note?: string) => void) | null>(null);
/** null jika tidak berada di dalam dialog. */
export const useCloseModal = () => useContext(Close);

/** <dialog> bawaan menjaga fokus, Escape, dan mengembalikan fokus ke tombol pembuka. */
export function Modal({ title, trigger, className = "btn-line", label, children }: {
  title: string; trigger: ReactNode; className?: string; label?: string; children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");
  const id = useId();
  const close = useCallback((message = "") => {
    setNote(message);
    ref.current?.close();
  }, []);
  return (
    <div className="inline-flex items-center gap-2">
      <button
        type="button" className={className} aria-label={label} aria-haspopup="dialog"
        onClick={() => { setNote(""); setOpen(true); ref.current?.showModal(); }}
      >{trigger}</button>
      <span role="status" className="self-center text-sm text-success empty:hidden">{note}</span>
      <dialog
        ref={ref} aria-labelledby={id}
        onClose={(e) => { if (e.target === e.currentTarget) setOpen(false); }}
        className="m-auto max-h-[min(92dvh,48rem)] w-[min(100vw-1.5rem,40rem)] overflow-y-auto rounded-xl border border-line bg-surface p-0 text-left whitespace-normal text-ink"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-line bg-surface px-5 py-3">
          <h2 id={id} className="min-w-0 text-lg font-semibold break-words">{title}</h2>
          <button type="button" className="btn-quiet shrink-0" aria-label="Tutup" onClick={() => close()}><X aria-hidden size={20} /></button>
        </div>
        <div className="space-y-5 p-5"><Close value={close}>{open && children}</Close></div>
      </dialog>
    </div>
  );
}
