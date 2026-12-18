import type { ReactNode } from "react";
import { ArrowDownRight, ArrowUpRight, ChevronDown, CircleAlert, CircleCheck, Clock, Info } from "lucide-react";

/** Tanda Wealth Tracker: tiga daun bertingkat. */
export function Logo({ size = 28, mono, className = "" }: { size?: number; mono?: boolean; className?: string }) {
  return (
    <svg aria-hidden width={size} height={size} viewBox="0 0 32 32" className={`shrink-0 ${className}`}>
      <path fill={mono ? "currentColor" : "var(--accent)"} d="M1 7Q15 7 15 21V31Q1 31 1 17ZM17 19V12Q17 1 31 1V6Q31 17 17 19ZM17 31Q17 20 31 16V20Q31 31 17 31Z" />
    </svg>
  );
}

/**
 * Uang dengan "Rp" kecil dan angka tabular. Sen disembunyikan kecuali `precise`.
 * Diberi kelas `money` agar bisa disamarkan oleh mode privat.
 */
export function Money({ value, currency = "IDR", precise, signed, display, className = "" }: {
  value: number | string; currency?: string; precise?: boolean; signed?: boolean; display?: boolean; className?: string;
}) {
  const n = Number(value);
  if (value == null || !String(value).trim() || !Number.isFinite(n)) return <span aria-label="Belum tersedia">—</span>;
  const parts = new Intl.NumberFormat("id-ID", {
    style: "currency", currency, minimumFractionDigits: 0, maximumFractionDigits: precise || currency !== "IDR" ? 2 : 0,
  }).formatToParts(Math.abs(n));
  const cur = parts.filter((p) => p.type === "currency").map((p) => p.value).join("");
  const digits = parts.filter((p) => p.type !== "currency" && p.type !== "literal").map((p) => p.value).join("");
  const rounded = Number(digits.replace(/\./g, "").replace(",", ".")) === 0;
  const sign = rounded ? "" : n < 0 ? "−" : signed && n > 0 ? "+" : "";
  return (
    <span className={`money ${display ? "money-display" : ""} ${className}`}>
      {sign}<span className="cur">{cur}</span>{digits}
    </span>
  );
}

export function Delta({ value, percent, inverse, money = true, className = "" }: {
  value: number; percent?: number | null; inverse?: boolean; money?: boolean; className?: string;
}) {
  const up = value > 0;
  const flat = Math.abs(value) < 0.5;
  const good = flat ? null : inverse ? !up : up;
  const tone = good === null ? "text-muted" : good ? "text-positive" : "text-negative";
  const Icon = up ? ArrowUpRight : ArrowDownRight;
  const pct = percent !== null && percent !== undefined && Number.isFinite(percent) && Math.abs(percent) >= 0.05
    ? `${percent > 0 ? "+" : percent < 0 ? "−" : ""}${new Intl.NumberFormat("id-ID", { maximumFractionDigits: 1 }).format(Math.abs(percent))}%`
    : null;
  return (
    <span className={`inline-flex items-center gap-1 font-medium ${tone} ${className}`}>
      {!flat && <Icon aria-hidden size={15} strokeWidth={2.2} className="shrink-0" />}
      <span className="sr-only">{flat ? "Tetap" : up ? "Naik" : "Turun"}</span>
      {!money && !pct && <span>{flat ? 'Tetap' : percent == null ? 'Tanpa pembanding' : '<0,1%'}</span>}
      {money && <Money value={value} signed className="[&_.cur]:text-current [&_.cur]:text-[length:1em]" />}
      {pct && <span className="num">{money ? `(${pct})` : pct}</span>}
    </span>
  );
}

type LoadingVariant = "overview" | "list" | "form";
/** Kerangka mengikuti bentuk halaman, bukan kotak abu-abu acak. */
export function Loading({ variant = "list" }: { variant?: LoadingVariant }) {
  return (
    <div role="status" className="space-y-8">
      <span className="sr-only">Memuat…</span>
      {variant === "overview" && (
        <>
          <div className="space-y-3"><div className="skeleton h-3 w-28" /><div className="skeleton h-14 w-72 max-w-full" /><div className="skeleton h-4 w-52" /></div>
          <div className="skeleton h-64 w-full rounded-2xl" />
          <div className="grid grid-cols-2 gap-px lg:grid-cols-4">{[0, 1, 2, 3].map((i) => <div key={i} className="skeleton h-20" />)}</div>
        </>
      )}
      {variant === "list" && (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{[0, 1, 2, 3].map((i) => <div key={i} className="skeleton h-20" />)}</div>
          <div className="card space-y-4">{[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="flex items-center gap-3"><div className="skeleton size-9 rounded-full" /><div className="flex-1 space-y-2"><div className="skeleton h-3.5 w-1/3" /><div className="skeleton h-3 w-1/4" /></div><div className="skeleton h-4 w-24" /></div>
          ))}</div>
        </>
      )}
      {variant === "form" && (
        <div className="card max-w-2xl space-y-5"><div className="skeleton h-10 w-64" /><div className="skeleton h-16 w-full" /><div className="skeleton h-11 w-full" /><div className="skeleton h-11 w-2/3" /></div>
      )}
    </div>
  );
}

export function PageHeader({ title, description, action, eyebrow }: { title: string; description?: ReactNode; action?: ReactNode; eyebrow?: string }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {eyebrow && <p className="eyebrow mb-1">{eyebrow}</p>}
        <h1 className="text-3xl font-semibold leading-tight tracking-[-0.04em] md:text-4xl">{title}</h1>
        {description && <p className="mt-2 max-w-prose text-muted">{description}</p>}
      </div>
      {action && <div className="flex flex-wrap items-center gap-2">{action}</div>}
    </header>
  );
}

export function SectionTitle({ children, action, description }: { children: ReactNode; action?: ReactNode; description?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-3 gap-y-1">
      <div className="min-w-0">
        <h2 className="text-lg font-semibold tracking-[-0.01em]">{children}</h2>
        {description && <p className="text-sm text-muted">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function Empty({ icon, title, children, action }: { icon: ReactNode; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-line bg-surface px-6 py-12 text-center">
      <span aria-hidden className="grid size-12 place-items-center rounded-full bg-accent-soft text-accent">{icon}</span>
      <p className="text-xl font-semibold leading-tight">{title}</p>
      {children && <p className="max-w-md text-muted">{children}</p>}
      {action && <div className="mt-1 flex flex-wrap justify-center gap-2">{action}</div>}
    </div>
  );
}

export function Disclosure({ title, children, open, small }: { title: ReactNode; children: ReactNode; open?: boolean; small?: boolean }) {
  return (
    <details open={open} className={`group ${small ? "" : "card py-2 md:py-2"}`}>
      <summary className={`flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 ${small ? "text-sm font-medium text-accent" : "font-medium"}`}>
        <span className="min-w-0">{title}</span>
        <ChevronDown aria-hidden size={18} className="shrink-0 text-muted transition-transform duration-200 group-open:rotate-180" />
      </summary>
      <div className="mt-2 mb-3 space-y-4">{children}</div>
    </details>
  );
}

const TONES = {
  good: { className: "bg-positive-soft text-positive", Icon: CircleCheck },
  warn: { className: "bg-warning-soft text-warning", Icon: Clock },
  bad: { className: "bg-negative-soft text-negative", Icon: CircleAlert },
  neutral: { className: "bg-sunk text-muted", Icon: Info },
};
export type Tone = keyof typeof TONES;
/** Status selalu berupa ikon dan teks, bukan warna saja. */
export function Badge({ tone, children, className = "" }: { tone: Tone; children: ReactNode; className?: string }) {
  const { className: toneClass, Icon } = TONES[tone];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[13px] leading-none font-medium whitespace-nowrap ${toneClass} ${className}`}>
      <Icon aria-hidden size={14} className="shrink-0" />{children}
    </span>
  );
}

const METER = { accent: "bg-accent", good: "bg-positive", warn: "bg-warning", bad: "bg-negative", neutral: "bg-control" };
export function Meter({ value, label, tone = "accent", className = "" }: { value: number; label: string; tone?: keyof typeof METER; className?: string }) {
  const percent = Math.max(0, Math.min(100, value));
  return (
    <div
      role="progressbar" aria-label={label} aria-valuenow={Math.round(percent)} aria-valuemin={0} aria-valuemax={100}
      className={`h-1.5 overflow-hidden rounded-full bg-sunk ${className}`}
    >
      <div className={`meter-fill h-full rounded-full ${METER[tone]} transition-[width] duration-300 ease-out`} style={{ width: `${percent}%` }} />
    </div>
  );
}

export function Stat({ label, value, tone = "", icon, sub }: { label: string; value: ReactNode; tone?: string; icon?: ReactNode; sub?: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="flex items-center gap-1.5 text-[13px] text-muted">{icon}{label}</dt>
      <dd className={`mt-1 text-lg font-semibold tracking-[-0.01em] break-words num md:text-xl ${tone}`}>{value}</dd>
      {sub && <dd className="mt-0.5 text-[13px]">{sub}</dd>}
    </div>
  );
}

/** Angka utama sebagai satu strip bergaris tipis, bukan empat kotak terpisah. */
export function StatCards({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <dl className={`metrics grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line *:bg-surface *:p-4 md:*:p-5 lg:grid-cols-4 ${className}`}>
      {children}
    </dl>
  );
}
