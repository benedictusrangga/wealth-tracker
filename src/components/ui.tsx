import type { ReactNode } from "react";
import { CircleAlert, CircleCheck, Clock } from "lucide-react";

export const Loading = () => (
  <div role="status" className="space-y-6">
    <span className="sr-only">Memuat…</span>
    <div className="card h-40 animate-pulse bg-soft" />
    <div className="card h-64 animate-pulse bg-soft" />
  </div>
);

export function PageHeader({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-2xl font-semibold">{title}</h1>
        {description && <p className="mt-1 max-w-prose text-muted">{description}</p>}
      </div>
      {action}
    </header>
  );
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="text-lg font-semibold">{children}</h2>
      {action}
    </div>
  );
}

export function Empty({ icon, title, children, action }: { icon: ReactNode; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="card flex flex-col items-center gap-3 py-10 text-center">
      <span aria-hidden className="grid size-12 place-items-center rounded-full bg-soft text-accent">{icon}</span>
      <p className="text-lg font-semibold">{title}</p>
      {children && <p className="max-w-prose text-muted">{children}</p>}
      {action}
    </div>
  );
}

export function Disclosure({ title, children, open, small }: { title: ReactNode; children: ReactNode; open?: boolean; small?: boolean }) {
  return (
    <details open={open} className={small ? "" : "card py-2"}>
      <summary className={`flex min-h-11 cursor-pointer items-center before:mr-2 before:content-['+'] [[open]>&]:before:content-['−'] ${small ? "text-sm text-accent" : "font-medium"}`}>{title}</summary>
      <div className="mt-3 mb-3 space-y-4">{children}</div>
    </details>
  );
}

const TONES = {
  good: { className: "text-success", Icon: CircleCheck },
  warn: { className: "text-warn", Icon: Clock },
  bad: { className: "text-danger", Icon: CircleAlert },
};
export type Tone = keyof typeof TONES;
/** Status selalu berupa ikon dan teks, bukan warna saja. */
export function Badge({ tone, children }: { tone: Tone; children: ReactNode }) {
  const { className, Icon } = TONES[tone];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full bg-soft px-2.5 py-1 text-sm font-medium ${className}`}>
      <Icon aria-hidden size={16} className="shrink-0" />{children}
    </span>
  );
}

export function Meter({ value, label }: { value: number; label: string }) {
  const percent = Math.max(0, Math.min(100, value));
  return (
    <div role="progressbar" aria-label={label} aria-valuenow={Math.round(percent)} aria-valuemin={0} aria-valuemax={100} className="h-2 overflow-hidden rounded-full bg-line">
      <div className="meter-fill h-full rounded-full bg-accent" style={{ width: `${percent}%` }} />
    </div>
  );
}

export function Stat({ label, value, tone = "", icon }: { label: string; value: string; tone?: string; icon?: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="flex items-center gap-1.5 text-sm text-muted">{icon}{label}</dt>
      <dd className={`text-base font-semibold tracking-tight break-words tabular-nums sm:text-lg ${tone}`}>{value}</dd>
    </div>
  );
}

/** Empat angka utama di atas halaman. */
export function StatCards({ children }: { children: ReactNode }) {
  return <dl className="grid grid-cols-2 gap-3 *:rounded-xl *:border *:border-line *:bg-surface *:p-3 sm:*:p-4 lg:grid-cols-4">{children}</dl>;
}
