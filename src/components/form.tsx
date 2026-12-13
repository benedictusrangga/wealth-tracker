"use client";
import {
  createContext, startTransition, useActionState, useContext, useEffect, useId, useRef,
  type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes,
} from "react";
import type { FormState } from "@/lib/form";
import { useCloseModal } from "./modal";

export type FormAction = (state: FormState, form: FormData) => Promise<FormState>;
const Errors = createContext<Record<string, string>>({});

export function ActionForm({ action, children, submit = "Simpan", reset, hidden, danger, cancel, className = "grid gap-4 sm:grid-cols-2" }: {
  action: FormAction; children?: ReactNode; submit?: string; reset?: boolean; hidden?: Record<string, string>;
  danger?: boolean; cancel?: string; className?: string;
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
      ref={ref} className={className}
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
      <div className="flex flex-wrap items-center gap-3 sm:col-span-full">
        <button className={danger ? "btn-danger" : "btn"} disabled={pending}>{pending ? "Memproses…" : submit}</button>
        {cancel && <button type="button" className="btn-line" onClick={() => close?.()}>{cancel}</button>}
        <p aria-live="polite" className={`text-sm ${state.error ? "text-danger" : "text-success"}`}>{state.error ?? state.message}</p>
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
      {note && <p id={`${id}-note`} className={`mt-1 text-sm ${error ? "text-danger" : "text-muted"}`}>{note}</p>}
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
