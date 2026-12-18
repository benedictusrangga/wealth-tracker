"use client";

import { Check, Monitor, Moon, Sun } from "lucide-react";
import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";

const options = [
  { value: "light", label: "Terang", Icon: Sun },
  { value: "dark", label: "Gelap", Icon: Moon },
  { value: "system", label: "Ikuti sistem", Icon: Monitor },
] as const;

const read = () => document.documentElement.dataset.theme || "system";
function subscribe(refresh: () => void) {
  function sync(event: StorageEvent) {
    if (event.key !== "wt-theme" && event.key !== null) return;
    document.documentElement.dataset.theme = event.newValue || "system";
    refresh();
  }
  window.addEventListener("storage", sync);
  window.addEventListener("wt-theme", refresh);
  return () => {
    window.removeEventListener("storage", sync);
    window.removeEventListener("wt-theme", refresh);
  };
}

export function ThemeSwitcher() {
  const selected = useSyncExternalStore(subscribe, read, () => "system");
  const [open, setOpen] = useState(false);
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    root.current?.querySelector<HTMLInputElement>("input:checked")?.focus();
    function outside(event: Event) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
    };
  }, [open]);

  return (
    <div className="relative" ref={root}

      onKeyDown={e => {
        if (open && (e.key === "Escape" || e.key === "Enter")) {
          e.preventDefault();
          setOpen(false);
          button.current?.focus();
        }
      }}>
      <button ref={button} type="button" className="btn-quiet size-11 p-0" aria-label="Pilih tema"
        title="Pilih tema" aria-expanded={open} aria-controls={open ? id : undefined}
        onClick={() => setOpen(!open)}>
        <Sun className="theme-day" size={19} aria-hidden />
        <Moon className="theme-night" size={19} aria-hidden />
      </button>
      {open && <fieldset id={id} className="theme-list absolute top-full right-0 mt-1 w-48 rounded-xl border border-line bg-surface p-2">
        <legend className="sr-only">Tema tampilan</legend>
        <p className="eyebrow px-3 py-2" aria-hidden>Tema tampilan</p>
        {options.map(({ value, label, Icon }) => (
          <label key={value} className="relative flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-3 text-sm hover:bg-sunk has-checked:bg-accent-soft has-checked:text-accent">
            <input type="radio" name={id} value={value} checked={selected === value} className="absolute inset-0 size-full cursor-pointer opacity-0"
              onChange={() => {
                document.documentElement.dataset.theme = value;
                try { localStorage.setItem("wt-theme", value); } catch {}
                window.dispatchEvent(new Event("wt-theme"));
              }} />
            <Icon size={17} aria-hidden />{label}
            {selected === value && <Check size={16} className="ml-auto" aria-hidden />}
          </label>
        ))}
      </fieldset>}
    </div>
  );
}
