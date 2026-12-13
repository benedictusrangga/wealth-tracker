import Link from "next/link";
import { Suspense } from "react";
import { LogOut, Plus } from "lucide-react";
import { signOut } from "@/app/auth/actions";
import { BottomNav, Nav } from "@/components/nav";
import { getUser } from "@/lib/auth";

async function Account() {
  const user = await getUser();
  if (!user) return <Link className="link flex min-h-11 items-center" href="/masuk">Masuk</Link>;
  return (
    <div className="flex items-center gap-2">
      <Link className="btn hidden md:inline-flex" href="/catat"><Plus aria-hidden size={18} /> Catat</Link>
      <span className="hidden max-w-52 truncate pl-2 text-sm text-muted lg:block">{user.email}</span>
      <form action={signOut}>
        <button className="btn-quiet"><LogOut aria-hidden size={16} /> Keluar</button>
      </form>
    </div>
  );
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh md:grid md:grid-cols-[232px_minmax(0,1fr)]">
      <a href="#isi" className="btn sr-only z-50 focus:not-sr-only focus:fixed focus:top-2 focus:left-2">Lompat ke isi</a>
      <aside className="hidden border-r border-line bg-surface p-3 md:sticky md:top-0 md:block md:h-dvh md:overflow-y-auto">
        <p className="px-3 py-3 text-lg font-semibold">Wealth Tracker</p>
        <Suspense>
          <Nav />
        </Suspense>
      </aside>
      <div className="min-w-0">
        <header className="flex min-h-16 items-center justify-between border-b border-line bg-surface px-4 md:px-8">
          <p className="font-semibold md:invisible">Wealth Tracker</p>
          <Suspense>
            <Account />
          </Suspense>
        </header>
        <main id="isi" tabIndex={-1} className="mx-auto max-w-6xl space-y-6 px-4 pt-6 pb-[calc(7rem+env(safe-area-inset-bottom))] outline-none md:p-8">{children}</main>
      </div>
      <Suspense>
        <BottomNav />
      </Suspense>
    </div>
  );
}
