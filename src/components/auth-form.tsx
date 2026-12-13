"use client";
import { useActionState, useState } from "react";
import { CircleAlert, CircleCheck, Eye, EyeOff, LoaderCircle } from "lucide-react";
import type { FormState } from "@/app/auth/actions";

type Field = { name: "name" | "email" | "password"; label: string; autoComplete: string; hint?: string };

export function AuthForm({
  action,
  fields,
  submit,
}: {
  action: (state: FormState, form: FormData) => Promise<FormState>;
  fields: Field[];
  submit: string;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  const [show, setShow] = useState(false);
  return (
    <form action={formAction} className="space-y-4">
      {fields.map((field) => {
        const password = field.name === "password";
        const id = `auth-${field.name}`;
        return (
          <div key={field.name}>
            <label className="label" htmlFor={id}>{field.label}</label>
            <div className="relative">
              <input
                id={id}
                className={`input ${password ? "pr-12" : ""}`}
                name={field.name}
                type={password ? (show ? "text" : "password") : field.name === "name" ? "text" : field.name}
                autoComplete={field.autoComplete}
                inputMode={field.name === "email" ? "email" : undefined}
                autoCapitalize={field.name === "name" ? "words" : "none"}
                spellCheck={false}
                minLength={field.autoComplete === "new-password" ? 8 : undefined}
                aria-describedby={field.hint ? `${id}-hint` : undefined}
                required
              />
              {password && (
                <button
                  type="button" onClick={() => setShow(!show)}
                  className="absolute top-1/2 right-1 grid size-10 -translate-y-1/2 place-items-center rounded-lg text-muted hover:text-ink"
                  aria-label={show ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"} aria-pressed={show}
                >{show ? <EyeOff aria-hidden size={18} /> : <Eye aria-hidden size={18} />}</button>
              )}
            </div>
            {field.hint && <p id={`${id}-hint`} className="mt-1.5 text-[13px] text-muted">{field.hint}</p>}
          </div>
        );
      })}
      <p aria-live="polite" className={`flex items-start gap-2 rounded-xl px-3.5 py-2.5 text-sm empty:hidden ${state.error ? "bg-negative-soft text-negative" : "bg-positive-soft text-positive"}`}>
        {state.error ? <CircleAlert aria-hidden size={16} className="mt-0.5 shrink-0" /> : state.message ? <CircleCheck aria-hidden size={16} className="mt-0.5 shrink-0" /> : null}
        {state.error ?? state.message}
      </p>
      <button className="btn h-12 w-full" disabled={pending}>
        {pending ? <><LoaderCircle aria-hidden size={17} className="animate-spin" />Memproses…</> : submit}
      </button>
    </form>
  );
}
