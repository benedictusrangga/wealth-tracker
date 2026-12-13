"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeftRight, Calculator, CreditCard, Ellipsis, Import, LayoutDashboard, Lightbulb, Newspaper, Plus, Settings,
  Target, Wallet,
} from "lucide-react";

const ITEMS = [
  { label: "Ringkasan", icon: LayoutDashboard, href: "/" },
  { label: "Aset", icon: Wallet, href: "/aset" },
  { label: "Catat", icon: Plus, href: "/catat" },
  { label: "Arus Kas", icon: ArrowLeftRight, href: "/arus-kas" },
  { label: "Utang & Cicilan", icon: CreditCard, href: "/utang" },
  { label: "Tujuan", icon: Target, href: "/tujuan" },
  { label: "Kalkulator", icon: Calculator, href: "/kalkulator" },
  { label: "Saran", icon: Lightbulb, href: "/saran" },
  { label: "Berita", icon: Newspaper, href: "/berita" },
  { label: "Impor Data", icon: Import, href: "/impor" },
  { label: "Pengaturan", icon: Settings, href: "/pengaturan" },
];
const MAIN = ITEMS.slice(0, 4);
const REST = ITEMS.slice(4);
const pick = (...paths: string[]) => ITEMS.filter((i) => paths.includes(i.href));
const GROUPS = [
  { title: "Keuangan", items: pick("/", "/aset", "/arus-kas", "/utang") },
  { title: "Rencana", items: pick("/tujuan", "/saran", "/kalkulator") },
  { title: "Data & info", items: pick("/catat", "/impor", "/berita", "/pengaturan") },
];
const ITEM = "flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm transition-colors hover:bg-soft aria-[current=page]:bg-soft aria-[current=page]:font-semibold aria-[current=page]:text-accent";

export function Nav() {
  const path = usePathname();
  return (
    <nav aria-label="Menu utama" className="hidden md:block">
      {GROUPS.map((group) => (
        <div key={group.title} className="mb-4">
          <p className="px-3 pb-1 text-sm text-muted">{group.title}</p>
          <ul className="flex flex-col gap-1">
            {group.items.map(({ label, icon: Icon, href }) => (
              <li key={href}>
                <Link href={href} aria-current={path === href ? "page" : undefined} className={ITEM}>
                  <Icon aria-hidden size={18} /> {label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}

export function BottomNav() {
  const path = usePathname();
  const inRest = path === "/lainnya" || REST.some((i) => i.href === path);
  return (
    <nav aria-label="Menu utama" className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] md:hidden">
      <ul className="grid grid-cols-5">
        {[...MAIN, { label: "Lainnya", icon: Ellipsis, href: "/lainnya" }].map(({ label, icon: Icon, href }) => (
          <li key={href}>
            <Link
              href={href}
              aria-current={path === href || (href === "/lainnya" && inRest) ? "page" : undefined}
              className="flex min-h-14 flex-col items-center justify-center gap-1 text-xs text-muted aria-[current=page]:font-semibold aria-[current=page]:text-accent"
            >
              <Icon aria-hidden size={20} /> {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function MoreMenu() {
  return (
    <ul className="card space-y-1">
      {REST.map(({ label, icon: Icon, href }) => (
        <li key={href}><Link href={href} className={ITEM}><Icon aria-hidden size={18} /> {label}</Link></li>
      ))}
    </ul>
  );
}
