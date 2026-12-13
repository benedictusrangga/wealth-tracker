"use client";
import { useActionState } from "react";
import type { FormState } from "@/app/auth/actions";

type Field = { name: "name" | "email" | "password"; label: string; autoComplete: string };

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
  return (
    <form action={formAction} className="space-y-4">
      {fields.map((field) => (
        <label key={field.name} className="block">
          <span className="label">{field.label}</span>
          <input
            className="input"
            name={field.name}
            type={field.name === "name" ? "text" : field.name}
            autoComplete={field.autoComplete}
            minLength={field.autoComplete === "new-password" ? 8 : undefined}
            required
          />
        </label>
      ))}
      <p aria-live="polite" className={state.error ? "text-sm text-danger" : "text-sm text-success"}>
        {state.error ?? state.message}
      </p>
      <button className="btn w-full" disabled={pending}>
        {pending ? "Memproses…" : submit}
      </button>
    </form>
  );
}
