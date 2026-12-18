import "./workspace.css";
import { ThemeSwitcher } from "@/components/theme-switcher";
import Link from "next/link";
import { Suspense } from "react";
import { BottomNav, Nav } from "@/components/nav";
import { AccountMenu, CatatButton, CommandMenu, PrivacyToggle } from "@/components/shell";
import { Logo } from "@/components/ui";
import { getUser } from "@/lib/auth";

async function Account({ wide }: { wide?: boolean }) {
  const user = await getUser();
  if (!user) return <Link className="btn-line" href="/masuk">Masuk</Link>;
  const local = user.email.split("@")[0] ?? "";
  const name = user.name || (local ? local[0].toUpperCase() + local.slice(1) : "");
  return <AccountMenu name={name} email={user.email} wide={wide} />;
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="workspace min-h-dvh lg:grid lg:grid-cols-[218px_minmax(0,1fr)] xl:grid-cols-[230px_minmax(0,1fr)]">
      <a href="#isi" className="btn sr-only z-50 focus:not-sr-only focus:fixed focus:top-2 focus:left-2">Lompat ke isi</a>
      <aside className="rail hidden border-r border-line lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:px-3 lg:py-4">
        <Link href="/" className="flex items-center gap-2.5 rounded-[10px] px-3 py-1.5">
          <Logo />
          <span className="text-lg font-semibold leading-none tracking-[-0.04em]">Wealth Tracker</span>
        </Link>
        <Suspense>
          <Nav />
        </Suspense>
        <div className="border-t border-line pt-3">
          <Suspense fallback={<div className="skeleton h-11" />}>
            <Account wide />
          </Suspense>
        </div>
      </aside>
      <div className="min-w-0">
        <header className="sticky top-0 z-20 flex h-15 items-center gap-2 border-b border-line bg-surface px-4 lg:px-8">
          <Link href="/" className="flex items-center gap-2 lg:hidden" aria-label="Wealth Tracker, ke Ringkasan">
            <Logo size={26} />
            <span className="text-base font-semibold tracking-tight leading-none">Wealth Tracker</span>
          </Link>
          <div className="flex flex-1 justify-end lg:justify-start">
            <CommandMenu />
          </div>
          <PrivacyToggle />
          <ThemeSwitcher />
          <CatatButton />
          <div className="lg:hidden">
            <Suspense fallback={<div className="skeleton size-9 rounded-full" />}>
              <Account />
            </Suspense>
          </div>
        </header>
        <main
          id="isi" tabIndex={-1}
          className="mx-auto max-w-[1320px] space-y-5 px-4 pt-6 pb-[calc(7rem+env(safe-area-inset-bottom))] outline-none lg:px-8 lg:pt-7 lg:pb-16"
        >{children}</main>
      </div>
      <Suspense>
        <BottomNav />
      </Suspense>
    </div>
  );
}
