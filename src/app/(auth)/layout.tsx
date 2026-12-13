import { Lock, ShieldCheck, Sparkles } from "lucide-react";
import { Logo } from "@/components/ui";

const POINTS = [
  { icon: ShieldCheck, text: "Data hanya bisa dibaca oleh akun Anda sendiri." },
  { icon: Lock, text: "Sembunyikan semua saldo dengan satu tombol saat di tempat umum." },
  { icon: Sparkles, text: "Catat pengeluaran cukup dengan mengetik, misalnya “kopi 35rb”." },
];

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="grid min-h-dvh lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
      <aside className="relative hidden overflow-hidden bg-[#1f4d3a] p-12 text-[#f6f4ef] lg:flex lg:flex-col lg:justify-between xl:p-16">
        <div aria-hidden className="pointer-events-none absolute -right-40 -bottom-40 size-[34rem] rounded-full border border-white/10" />
        <div aria-hidden className="pointer-events-none absolute -right-20 -bottom-20 size-[22rem] rounded-full border border-white/10" />
        <div className="flex items-center gap-2.5">
          <span className="grid size-9 place-items-center rounded-xl bg-[#f6f4ef]/10"><Logo size={24} mono className="text-[#f6f4ef]" /></span>
          <span className="font-display text-[1.5rem]">Wealth Tracker</span>
        </div>
        <div className="max-w-md space-y-8">
          <h2 className="font-display text-[3.25rem] leading-[1.05] tracking-[-0.01em]">Semua kekayaan Anda, dalam satu tempat yang tenang.</h2>
          <ul className="space-y-4">
            {POINTS.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-start gap-3 text-[15px] text-[#f6f4ef]/80">
                <Icon aria-hidden size={18} className="mt-0.5 shrink-0 text-[#a9d8bd]" />{text}
              </li>
            ))}
          </ul>
        </div>
        <p className="text-[13px] text-[#f6f4ef]/55">Rekening, investasi, utang, dan tujuan dalam satu tempat.</p>
      </aside>
      <div className="flex flex-col px-5 py-8 sm:px-10">
        <div className="flex items-center gap-2 lg:hidden">
          <Logo />
          <span className="font-display text-[1.375rem]">Wealth Tracker</span>
        </div>
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 py-10">{children}</div>
      </div>
    </main>
  );
}
