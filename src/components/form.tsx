"use client";
import {
  createContext, startTransition, useActionState, useContext, useEffect, useId, useRef,
  type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes,
} from "react";
import type { FormState } from "@/lib/form";
import { CircleCheck } from "lucide-react";
import { useCloseModal } from "./modal";

export type FormAction = (state: FormState, form: FormData) => Promise<FormState>;
const Errors = createContext<Record<string, string>>({});

export function ActionForm({ action, children, submit = "Simpan", reset, hidden, danger, cancel, onReset, wideSubmit, className = "grid gap-4 sm:grid-cols-2" }: {
  action: FormAction; children?: ReactNode; submit?: string; reset?: boolean; hidden?: Record<string, string>;
  danger?: boolean; cancel?: string; onReset?: () => void; wideSubmit?: boolean; className?: string;
}) {
  const [state, dispatch, pending] = useActionState(action, {});
  const ref = useRef<HTMLFormElement>(null);
  const close = useCloseModal();
  useEffect(() => {
    if (state.message && reset) ref.current?.reset();
    if (state.message) close?.(state.message);
    if (state.fields) ref.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
  }, [state, reset, close]);
  return (
    <form
      ref={ref} aria-busy={pending} className={className} onReset={onReset}
      // onSubmit, bukan action: isian tetap ada jika penyimpanan gagal.
      onSubmit={(event) => {
        event.preventDefault();
        if (pending) return;
        const data = new FormData(event.currentTarget);
        startTransition(() => dispatch(data));
      }}
    >
      {Object.entries(hidden ?? {}).map(([name, value]) => <input key={name} type="hidden" name={name} value={value} />)}
      <Errors value={state.fields ?? {}}>{children}</Errors>
      <div className="flex flex-wrap items-center gap-3 pt-1 sm:col-span-full">
        <button className={`${danger ? "btn-danger" : "btn"} ${wideSubmit ? "w-full sm:w-auto sm:min-w-40" : ""}`} disabled={pending}>
          {pending && <span aria-hidden className="size-4 animate-spin rounded-full border-2 border-current border-r-transparent" />}
          {pending ? (danger ? "Menghapus…" : "Menyimpan…") : submit}
        </button>
        {cancel && <button disabled={pending} type="button" className="btn-line" onClick={() => close?.()}>{cancel}</button>}
        <p role={state.error ? "alert" : "status"} className={`inline-flex items-center gap-1.5 text-sm font-medium ${state.error ? "text-negative" : "text-positive"}`}>
          {!pending && !state.error && state.message && <CircleCheck aria-hidden size={16} />}{!pending && (state.error ?? state.message)}
        </p>
      </div>
    </form>
  );
}

function Wrap({ name, label, hint, children }: {
  name: string; label: string; hint?: string;
  children: (props: { id: string; "aria-invalid"?: true; "aria-describedby"?: string }) => ReactNode;
}) {
  const id = useId();
  const error = useContext(Errors)[name];
  const note = error ?? hint;
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="label">{label}</label>
      {children({ id, "aria-invalid": error ? true : undefined, "aria-describedby": note ? `${id}-note` : undefined })}
      {note && <p id={`${id}-note`} className={`mt-1.5 text-[13px] ${error ? "text-negative" : "text-muted"}`}>{note}</p>}
    </div>
  );
}

type Base = { name: string; label: string; hint?: string };
export function Field({ label, hint, money, ...input }: Base & { money?: boolean } & Omit<InputHTMLAttributes<HTMLInputElement>, "name">) {
  return (
    <Wrap name={input.name} label={label} hint={hint}>
      {(aria) => <input className="input" autoComplete="off" inputMode={money ? "decimal" : undefined} {...input} {...aria} />}
    </Wrap>
  );
}
export function Select({ label, hint, options, empty, ...select }: Base & {
  options: Record<string, string> | { id: string; name: string }[]; empty?: string;
} & Omit<SelectHTMLAttributes<HTMLSelectElement>, "name">) {
  const list = Array.isArray(options) ? options.map((o) => [o.id, o.name]) : Object.entries(options);
  return (
    <Wrap name={select.name} label={label} hint={hint}>
      {(aria) => (
        <select className="input" {...select} {...aria}>
          {empty !== undefined && <option value="">{empty}</option>}
          {list.map(([value, name]) => <option key={value} value={value}>{name}</option>)}
        </select>
      )}
    </Wrap>
  );
}

/** Pilihan sebagai chip radio: lebih cepat dari dropdown untuk daftar pendek. */
export function ChipGroup({ name, label, options, value, onChange, defaultValue, empty }: {
  name: string; label: string; options: { id: string; name: string }[]; value?: string; onChange?: (value: string) => void;
  defaultValue?: string; empty?: string;
}) {
  const error = useContext(Errors)[name];
  const id = useId();
  const list = empty !== undefined ? [{ id: "", name: empty }, ...options] : options;
  return (
    <fieldset className="min-w-0 sm:col-span-full" aria-describedby={error ? `${id}-err` : undefined}>
      <legend className="label">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {list.map((o) => (
          <label key={o.id || "none"} className="chip">
            <input
              type="radio" className="sr-only" name={name} value={o.id}
              {...(value !== undefined ? { checked: value === o.id, onChange: () => onChange?.(o.id) } : { defaultChecked: (defaultValue ?? "") === o.id })}
            />
            {o.name}
          </label>
        ))}
      </div>
      {error && <p id={`${id}-err`} className="mt-1.5 text-[13px] text-negative">{error}</p>}
    </fieldset>
  );
}
