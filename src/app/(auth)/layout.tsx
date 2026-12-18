import Link from "next/link";
import { Logo } from "@/components/ui";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="access grid min-h-dvh lg:grid-cols-2">
      <aside className="flex flex-col items-center px-5 pt-8 text-center lg:pt-[10vh]">
        <Link href="/mulai" className="flex items-center gap-2 text-xl font-semibold tracking-tight"><Logo size={32}/> Wealth Tracker</Link>
        <h2 className="mt-[9vh] hidden max-w-lg font-display text-6xl leading-[1.02] tracking-tight lg:block">Seluruh keuangan Anda,<br/><em>dalam satu pandangan.</em></h2>
      </aside>
      <div className="mx-auto flex w-full max-w-md flex-col justify-center gap-6 px-6 py-10">
        {children}
        <Link className="self-start text-sm text-muted hover:underline" href="/mulai">← Kembali ke beranda</Link>
      </div>
    </main>
  );
}
