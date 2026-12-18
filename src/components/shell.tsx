"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { CornerDownLeft, Eye, EyeOff, LogOut, Plus, Search, Settings } from "lucide-react";
import { signOut } from "@/app/auth/actions";
import { ITEMS } from "./nav";

/* ---------- Sembunyikan saldo ---------- */

const KEY = "wt-privat";
const EVENT = "wt-privat";
const readPrivacy = () => document.documentElement.hasAttribute("data-privat");
const subscribe = (cb: () => void) => {
  window.addEventListener(EVENT, cb);
  return () => window.removeEventListener(EVENT, cb);
};
export function togglePrivacy() {
  const on = !readPrivacy();
  document.documentElement.toggleAttribute("data-privat", on);
  try { localStorage.setItem(KEY, on ? "1" : "0"); } catch {}
  window.dispatchEvent(new Event(EVENT));
}
const usePrivacy = () => useSyncExternalStore(subscribe, readPrivacy, () => false);

export function PrivacyToggle() {
  const on = usePrivacy();
  return (
    <button
      type="button" className="btn-quiet size-11 justify-center p-0" aria-pressed={on} onClick={togglePrivacy}
      title={on ? "Tampilkan saldo (H)" : "Sembunyikan saldo (H)"}
    >
      {on ? <EyeOff aria-hidden size={19} strokeWidth={1.75} /> : <Eye aria-hidden size={19} strokeWidth={1.75} />}
      <span className="sr-only">Sembunyikan saldo</span>
    </button>
  );
}

/* ---------- Menu akun ---------- */

const initials = (name: string, email: string) =>
  (name.trim() || email).split(/[\s@._-]+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("") || "?";

export function AccountMenu({ name, email, wide }: { name: string; email: string; wide?: boolean }) {
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const close = (e: Event) => {
      const el = ref.current;
      if (!el?.open) return;
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !el.contains(e.target as Node)) {
        el.open = false;
        if (e instanceof KeyboardEvent) el.querySelector("summary")?.focus();
      }
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => { document.removeEventListener("pointerdown", close); document.removeEventListener("keydown", close); };
  }, []);
  const avatar = (
    <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full bg-accent-soft text-[12px] font-semibold text-accent">
      {initials(name, email)}
    </span>
  );
  return (
    <details ref={ref} className="relative">
      <summary
        className={`flex min-h-11 cursor-pointer list-none items-center gap-3 rounded-[10px] transition-colors hover:bg-sunk ${wide ? "w-full px-2" : "px-1.5"}`}
        aria-label={`Akun ${name || email}`}
      >
        {avatar}
        {wide && (
          <span className="min-w-0 text-left">
            <span className="block truncate text-sm font-medium">{name || "Akun saya"}</span>
            <span className="block truncate text-xs text-muted">{email}</span>
          </span>
        )}
      </summary>
      <div className={`absolute z-40 w-64 rounded-2xl border border-line bg-surface p-1.5 shadow-[0_12px_32px_-12px_rgb(20_20_19/0.25)] ${wide ? "bottom-full left-0 mb-2" : "top-full right-0 mt-2"}`}>
        <div className="px-3 py-2.5">
          <p className="truncate text-sm font-medium">{name || "Akun saya"}</p>
          <p className="truncate text-xs text-muted">{email}</p>
        </div>
        <div className="my-1 h-px bg-line" />
        <Link href="/pengaturan" className="flex min-h-10 items-center gap-2.5 rounded-lg px-3 text-sm hover:bg-sunk" onClick={() => { if (ref.current) ref.current.open = false; }}>
          <Settings aria-hidden size={16} strokeWidth={1.75} /> Pengaturan
        </Link>
        <form action={signOut}>
          <button className="flex min-h-10 w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 text-sm text-negative hover:bg-negative-soft">
            <LogOut aria-hidden size={16} strokeWidth={1.75} /> Keluar
          </button>
        </form>
      </div>
    </details>
  );
}

/* ---------- Palet perintah (⌘K) ---------- */

type Command = { id: string; label: string; group: string; hint?: string; keywords?: string; href?: string };

const COMMANDS: Command[] = [
  { id: "catat", label: "Catat transaksi", group: "Aksi", hint: "N", keywords: "tambah pengeluaran pemasukan transfer", href: "/catat" },
  { id: "aset-baru", label: "Tambah aset atau rekening", group: "Aksi", keywords: "saham crypto emas bank", href: "/aset" },
  { id: "impor", label: "Impor mutasi bank", group: "Aksi", keywords: "csv excel pdf", href: "/impor" },
  { id: "privat", label: "Sembunyikan atau tampilkan saldo", group: "Aksi", hint: "H", keywords: "privasi blur" },
  ...ITEMS.map((i) => ({ id: i.href, label: i.label, group: "Halaman", keywords: i.keywords, href: i.href })),
];
const normalize = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
const noop = () => () => {};
const typing = (target: EventTarget | null) =>
  target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));

export function CommandMenu() {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const id = useId();
  const mac = useSyncExternalStore(noop, () => /Mac|iPhone|iPad/.test(navigator.platform), () => true);

  const close = useCallback(() => dialog.current?.close(), []);
  const open = useCallback(() => {
    setQuery("");
    setActive(0);
    if (!dialog.current?.open) dialog.current?.showModal();
    requestAnimationFrame(() => input.current?.focus());
  }, []);

  const run = (c: Command | undefined) => {
    if (!c) return;
    close();
    if (c.href) router.push(c.href);
    else togglePrivacy();
  };

  const results = useMemo(() => {
    const q = normalize(query.trim());
    if (!q) return COMMANDS;
    return COMMANDS.filter((c) => q.split(/\s+/).every((w) => normalize(`${c.label} ${c.keywords ?? ""}`).includes(w)));
  }, [query]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (document.querySelector("dialog[open]") && !dialog.current?.open) return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); if (dialog.current?.open) close(); else open(); return; }
      if (e.metaKey || e.ctrlKey || e.altKey || typing(e.target) || dialog.current?.open) return;
      if (e.key === "n" || e.key === "N") { e.preventDefault(); router.push("/catat"); }
      if (e.key === "h" || e.key === "H") { e.preventDefault(); togglePrivacy(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, close, router]);

  const onListKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(results.length - 1, a + 1)); }
    if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(0, a - 1)); }
    if (e.key === "Enter") { e.preventDefault(); run(results[active]); }
  };
  useEffect(() => {
    document.getElementById(`${id}-${active}`)?.scrollIntoView({ block: "nearest" });
  }, [active, id]);

  return (
    <>
      <button
        type="button" onClick={open}
        className="group hidden min-h-10 w-full max-w-xs cursor-pointer items-center gap-2.5 rounded-lg border border-transparent bg-sunk px-3 text-sm text-muted transition-colors hover:border-control md:flex"
      >
        <Search aria-hidden size={16} strokeWidth={1.75} />
        <span className="flex-1 text-left">Cari menu atau aksi…</span>
        <kbd className="rounded-md border border-line bg-sunk px-1.5 py-0.5 font-sans text-[11px] text-muted">{mac ? "⌘" : "Ctrl"} K</kbd>
      </button>
      <button type="button" onClick={open} className="btn-quiet size-11 justify-center p-0 md:hidden">
        <Search aria-hidden size={19} strokeWidth={1.75} /><span className="sr-only">Cari menu atau aksi</span>
      </button>
      <dialog
        ref={dialog} aria-label="Cari menu atau aksi" onClick={(e) => { if (e.target === e.currentTarget) close(); }}
        className="mx-auto mt-[12vh] w-[min(100vw-1.5rem,36rem)] overflow-hidden rounded-2xl border border-line bg-surface p-0 text-ink shadow-[0_24px_64px_-16px_rgb(20_20_19/0.35)]"
      >
        <div className="flex items-center gap-3 border-b border-line px-4">
          <Search aria-hidden size={18} className="shrink-0 text-muted" />
          <input
            ref={input} value={query} onChange={(e) => { setQuery(e.target.value); setActive(0); }} onKeyDown={onListKey}
            aria-label="Cari menu atau aksi" role="combobox" aria-expanded="true" aria-controls={`${id}-list`} aria-activedescendant={results[active] ? `${id}-${active}` : undefined}
            aria-autocomplete="list" placeholder="Ketik nama menu atau aksi…" autoComplete="off" spellCheck={false}
            className="min-h-14 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted"
          />
          <kbd className="hidden rounded-md border border-line bg-sunk px-1.5 py-0.5 text-[11px] text-muted sm:block">Esc</kbd>
        </div>
        <ul id={`${id}-list`} role="listbox" aria-label="Hasil" className="max-h-[min(60dvh,24rem)] overflow-y-auto p-2">
          {!results.length && <li className="px-3 py-8 text-center text-sm text-muted">Tidak ada yang cocok dengan “{query}”.</li>}
          {results.map((c, i) => {
            const header = i === 0 || results[i - 1].group !== c.group ? c.group : null;
            return (
              <li key={c.id} role="presentation">
                {header && <p role="presentation" className="eyebrow px-3 pt-3 pb-1.5">{header}</p>}
                <div
                  id={`${id}-${i}`} role="option" aria-selected={i === active} onMouseMove={() => setActive(i)} onClick={() => run(c)}
                  className="flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-[10px] px-3 text-sm aria-selected:bg-sunk"
                >
                  <span>{c.label}</span>
                  {c.hint ? <kbd className="rounded-md border border-line px-1.5 py-0.5 text-[11px] text-muted">{c.hint}</kbd>
                    : i === active && <CornerDownLeft aria-hidden size={14} className="text-muted" />}
                </div>
              </li>
            );
          })}
        </ul>
      </dialog>
    </>
  );
}

export function CatatButton() {
  return (
    <Link className="btn hidden lg:inline-flex" href="/catat" title="Catat transaksi (N)">
      <Plus aria-hidden size={17} strokeWidth={2.2} /> Catat
      <kbd className="ml-0.5 rounded border border-on-accent/30 px-1 text-[11px] leading-4 font-normal opacity-80">N</kbd>
    </Link>
  );
}
