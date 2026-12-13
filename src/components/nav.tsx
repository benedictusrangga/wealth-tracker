"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeftRight, Calculator, CreditCard, Ellipsis, Import, LayoutGrid, Lightbulb, Newspaper, Plus, Settings,
  Target, Wallet, type LucideIcon,
} from "lucide-react";

export type NavItem = { label: string; icon: LucideIcon; href: string; keywords?: string; about?: string };
export const ITEMS: NavItem[] = [
  { label: "Ringkasan", icon: LayoutGrid, href: "/", keywords: "beranda dashboard kekayaan bersih" },
  { label: "Aset", icon: Wallet, href: "/aset", keywords: "investasi saham crypto emas rekening bank" },
  { label: "Arus Kas", icon: ArrowLeftRight, href: "/arus-kas", keywords: "transaksi pemasukan pengeluaran bulan" },
  { label: "Utang & Cicilan", icon: CreditCard, href: "/utang", keywords: "kpr pinjaman paylater kartu kredit", about: "KPR, kendaraan, paylater, dan jatuh tempo" },
  { label: "Tujuan", icon: Target, href: "/tujuan", keywords: "target rumah dana darurat pensiun", about: "Target dan setoran per bulan" },
  { label: "Saran", icon: Lightbulb, href: "/saran", keywords: "skor kesehatan asisten ai kartu kredit", about: "Skor kesehatan, asisten, dan kartu kredit" },
  { label: "Kalkulator", icon: Calculator, href: "/kalkulator", keywords: "bunga majemuk simulasi", about: "Simulasi bunga majemuk" },
  { label: "Impor Data", icon: Import, href: "/impor", keywords: "csv excel mutasi bank", about: "Mutasi bank dari CSV atau Excel" },
  { label: "Berita", icon: Newspaper, href: "/berita", keywords: "news pasar", about: "Kabar terbaru aset Anda" },
  { label: "Pengaturan", icon: Settings, href: "/pengaturan", keywords: "profil kategori ekspor akun sandi", about: "Profil, kategori, dan cadangan data" },
];
const at = (...paths: string[]) => ITEMS.filter((i) => paths.includes(i.href));
const GROUPS = [
  { title: "Keuangan", items: at("/", "/aset", "/arus-kas", "/utang") },
  { title: "Rencana", items: at("/tujuan", "/saran", "/kalkulator") },
  { title: "Alat", items: at("/impor", "/berita", "/pengaturan") },
];
const MAIN = at("/", "/aset", "/arus-kas");
const REST = ITEMS.filter((i) => !MAIN.includes(i));
const ITEM =
  "group flex min-h-10 items-center gap-3 rounded-[10px] px-3 text-[14px] text-muted transition-colors duration-150 hover:bg-sunk hover:text-ink aria-[current=page]:bg-surface aria-[current=page]:font-medium aria-[current=page]:text-ink aria-[current=page]:shadow-[0_0_0_1px_var(--line)]";

export function Nav() {
  const path = usePathname();
  return (
    <nav aria-label="Menu utama" className="flex-1 space-y-6 overflow-y-auto px-1 pt-4">
      {GROUPS.map((group) => (
        <div key={group.title}>
          <p className="eyebrow px-3 pb-2">{group.title}</p>
          <ul className="space-y-0.5">
            {group.items.map(({ label, icon: Icon, href }) => (
              <li key={href}>
                <Link href={href} aria-current={path === href ? "page" : undefined} className={ITEM}>
                  <Icon aria-hidden size={18} strokeWidth={1.75} className="group-aria-[current=page]:text-accent" /> {label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}

const TAB = "flex min-h-14 flex-col items-center justify-center gap-1 text-[11px] font-medium text-muted transition-colors aria-[current=page]:text-accent";

export function BottomNav() {
  const path = usePathname();
  const inRest = path === "/lainnya" || REST.some((i) => i.href === path);
  const tab = ({ label, icon: Icon, href }: NavItem, current: boolean) => (
    <li key={href}>
      <Link href={href} aria-current={current ? "page" : undefined} className={TAB}>
        <Icon aria-hidden size={21} strokeWidth={current ? 2.1 : 1.75} /> {label}
      </Link>
    </li>
  );
  return (
    <nav aria-label="Menu utama" className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
      <ul className="grid grid-cols-5 items-center">
        {tab(MAIN[0], path === "/")}
        {tab(MAIN[1], path === "/aset")}
        <li className="flex justify-center">
          <Link
            href="/catat" aria-current={path === "/catat" ? "page" : undefined}
            className="grid size-12 place-items-center rounded-2xl bg-accent text-on-accent shadow-[0_6px_16px_-6px_var(--accent)] transition-transform active:scale-95"
          >
            <Plus aria-hidden size={24} strokeWidth={2.2} /><span className="sr-only">Catat transaksi</span>
          </Link>
        </li>
        {tab(MAIN[2], path === "/arus-kas")}
        {tab({ label: "Lainnya", icon: Ellipsis, href: "/lainnya" }, inRest)}
      </ul>
    </nav>
  );
}

export function MoreMenu() {
  return (
    <ul className="card rows p-0 md:p-0">
      {REST.map(({ label, icon: Icon, href, about }) => (
        <li key={href}>
          <Link href={href} className="flex min-h-16 items-center gap-4 px-5 transition-colors hover:bg-sunk">
            <span aria-hidden className="grid size-10 place-items-center rounded-xl bg-sunk text-accent"><Icon size={19} strokeWidth={1.75} /></span>
            <span className="min-w-0"><span className="block font-medium">{label}</span><span className="block truncate text-[13px] text-muted">{about}</span></span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
