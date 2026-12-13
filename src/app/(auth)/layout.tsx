export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="grid min-h-dvh place-items-center p-4">
      <div className="card w-full max-w-sm space-y-5">
        <p className="text-sm font-semibold text-accent">Wealth Tracker</p>
        {children}
      </div>
    </main>
  );
}
