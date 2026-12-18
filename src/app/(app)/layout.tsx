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
    <div className="workspace min-h-dvh md:grid md:grid-cols-[214px_minmax(0,1fr)] xl:grid-cols-[248px_minmax(0,1fr)]">
      <a href="#isi" className="btn sr-only z-50 focus:not-sr-only focus:fixed focus:top-2 focus:left-2">Lompat ke isi</a>
      <aside className="rail hidden border-r border-line md:sticky md:top-0 md:flex md:h-dvh md:flex-col md:px-3 md:py-4">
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
        <header className="sticky top-0 z-20 flex h-16 items-center gap-2 border-b border-line bg-surface px-4 md:px-8">
          <Link href="/" className="flex items-center gap-2 md:hidden" aria-label="Wealth Tracker, ke Ringkasan">
            <Logo size={26} />
            <span className="text-base font-semibold tracking-tight leading-none">Wealth Tracker</span>
          </Link>
          <div className="flex flex-1 justify-end md:justify-start">
            <CommandMenu />
          </div>
          <PrivacyToggle />
          <CatatButton />
          <div className="md:hidden">
            <Suspense fallback={<div className="skeleton size-9 rounded-full" />}>
              <Account />
            </Suspense>
          </div>
        </header>
        <main
          id="isi" tabIndex={-1}
          className="mx-auto max-w-[1120px] space-y-6 px-4 pt-6 pb-[calc(7rem+env(safe-area-inset-bottom))] outline-none md:px-8 md:pt-10 md:pb-16"
        >{children}</main>
      </div>
      <Suspense>
        <BottomNav />
      </Suspense>
    </div>
  );
}
