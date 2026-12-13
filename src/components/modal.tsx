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
      <span role="status" className="self-center text-sm text-positive empty:hidden">{note}</span>
      <dialog
        ref={ref} aria-labelledby={id}
        onClose={(e) => { if (e.target === e.currentTarget) setOpen(false); }}
        className="modal max-h-[min(92dvh,48rem)] overflow-y-auto border border-line bg-surface p-0 text-left whitespace-normal text-ink shadow-[0_24px_64px_-24px_rgb(20_20_19/0.35)]"
      >
        <div className="sticky top-0 z-10 bg-surface/95 px-5 pt-2 pb-3 backdrop-blur sm:px-6 sm:pt-4">
          <span aria-hidden className="mx-auto mb-2 block h-1 w-10 rounded-full bg-line sm:hidden" />
          <div className="flex items-center justify-between gap-3">
            <h2 id={id} className="min-w-0 font-display text-[1.625rem] leading-tight break-words">{title}</h2>
            <button type="button" className="btn-quiet -mr-2 size-10 shrink-0 justify-center p-0" aria-label="Tutup" onClick={() => close()}><X aria-hidden size={20} /></button>
          </div>
        </div>
        <div className="space-y-5 px-5 pt-1 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:px-6"><Close value={close}>{open && children}</Close></div>
      </dialog>
    </div>
  );
}
