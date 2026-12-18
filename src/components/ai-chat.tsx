"use client";
import { useState, useTransition } from "react";
import { Sparkles } from "lucide-react";
import { askAssistant, summarizeNews, type ChatMessage } from "@/app/(app)/ai/actions";

const SUGGESTIONS = [
  "Ke mana uang saya paling banyak keluar bulan ini?",
  "Apakah tujuan saya realistis?",
  "Utang mana yang sebaiknya dilunasi lebih dulu?",
];

export function AiChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  const send = (text: string) => {
    const question = text.trim();
    if (!question || pending) return;
    const next = [...messages, { role: "user" as const, text: question.slice(0, 2000) }].slice(-12);
    setMessages(next);
    setInput("");
    setError("");
    start(async () => {
      try {
        const res = await askAssistant(next);
        if (res.error !== undefined) return setError(res.error);
        setMessages([...next, { role: "model", text: res.answer.slice(0, 2000) }]);
      } catch {
        setError("Gagal menghubungi server.");
      }
    });
  };

  return (
    <section className="card space-y-4">
      <div className="flex items-center gap-3">
        <span aria-hidden className="grid size-9 place-items-center rounded-xl bg-(--info-soft) text-(--info)"><Sparkles size={17} /></span>
        <div>
          <h2 className="font-medium">Tanya asisten</h2>
          <p className="text-[13px] text-muted">Jawaban memakai angka keuangan Anda sendiri.</p>
        </div>
      </div>
      <div className="space-y-3" aria-live="polite">
        {messages.map((m, i) => (
          <p key={i} className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${m.role === "user" ? "ml-auto rounded-br-md bg-accent text-on-accent" : "rounded-bl-md bg-sunk"}`}>
            <span className="mb-1 block text-xs font-semibold">{m.role === "user" ? "Anda" : "Asisten AI"}</span>{m.text}
          </p>
        ))}
        {pending && <p className="flex w-fit items-center gap-1.5 rounded-2xl rounded-bl-md bg-sunk px-4 py-3 text-sm text-muted"><span className="skeleton size-2 rounded-full" /><span className="skeleton size-2 rounded-full" /><span className="skeleton size-2 rounded-full" /><span className="sr-only">Asisten sedang menulis</span></p>}
        {error && <p className="text-sm text-negative">{error}</p>}
      </div>
      {!messages.length && (
        <div className="flex flex-wrap gap-2">
          {SUGGESTIONS.map((s) => <button key={s} type="button" className="chip h-auto py-2 text-left whitespace-normal" onClick={() => send(s)}>{s}</button>)}
        </div>
      )}
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); send(input); }}>
        <label className="sr-only" htmlFor="ai-question">Pertanyaan</label>
        <input id="ai-question" className="input flex-1" maxLength={2000} value={input} onChange={(e) => setInput(e.target.value)} placeholder="Tanya tentang keuangan Anda…" autoComplete="off" />
        <button className="btn" disabled={pending || !input.trim()}>Kirim</button>
      </form>
      <p className="text-[13px] text-muted">Ringkasan angka keuangan Anda (tanpa email) dikirim ke Google Gemini. Jawaban AI bisa keliru dan bukan nasihat keuangan atau investasi.</p>
    </section>
  );
}

export function NewsSummary({ feeds }: { feeds: { topic: string; titles: string[] }[] }) {
  const [summary, setSummary] = useState("");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  if (!feeds.length) return null;
  return (
    <section className="card space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-3 font-medium"><span aria-hidden className="grid size-9 place-items-center rounded-xl bg-(--info-soft) text-(--info)"><Sparkles size={17} /></span>Ringkasan AI</h2>
        <button
          className="btn-line" disabled={pending}
          onClick={() => start(async () => {
            setError("");
            try {
              const res = await summarizeNews(feeds);
              if (res.error !== undefined) setError(res.error);
              else setSummary(res.summary);
            } catch {
              setError("Gagal menghubungi server.");
            }
          })}
        >{pending ? "Meringkas…" : summary ? "Ringkas ulang" : "Ringkas berita"}</button>
      </div>
      <div aria-live="polite">
        {summary && <p className="text-sm leading-relaxed whitespace-pre-wrap">{summary}</p>}
        {error && <p className="text-sm text-negative">{error}</p>}
      </div>
      {summary && <p className="text-[13px] text-muted">Dibuat AI dari judul berita saja; bisa keliru. Bukan saran beli atau jual.</p>}
    </section>
  );
}
