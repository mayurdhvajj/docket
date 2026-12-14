"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUp, Mic, Sparkles, Trash2 } from "lucide-react";
import { useStore } from "@/lib/store";
import { askAssistant, clearAssistant } from "@/lib/actions";
import { SUGGESTED_QUESTIONS } from "@/lib/engine/assistant";
import { cx } from "@/lib/format";
import { Page } from "../Shell";
import { Button, PageHeader, Panel } from "../ui";

export function AssistantView() {
  const s = useStore();
  const [q, setQ] = useState("");
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    end.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [s.assistant.length]);

  const ask = (text: string) => {
    if (!text.trim()) return;
    askAssistant(text.trim());
    setQ("");
  };

  return (
    <Page className="flex min-h-full flex-col">
      <PageHeader
        title="AI Assistant"
        sub="Ask your business anything in English, Hinglish or Gujarati. Answers come from your own orders, payments and history."
        actions={s.assistant.length ? <Button size="sm" onClick={clearAssistant}><Trash2 size={13} /> Clear</Button> : undefined}
      />
      <div className="grid flex-1 gap-4 xl:grid-cols-[minmax(0,1fr)_300px]">
        <Panel className="flex min-h-[520px] flex-col">
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
            {!s.assistant.length && (
              <div className="grid h-full place-items-center py-10 text-center">
                <div>
                  <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-accent-soft text-accent"><Sparkles size={22} /></span>
                  <p className="mt-3 font-display text-[20px] font-semibold tracking-[-0.02em]">What do you want to know?</p>
                  <p className="mt-1 text-[13px] text-ink-3">Try “Ketlu payment pending che?” or “Which products are reducing my margins?”</p>
                  <div className="mx-auto mt-5 flex max-w-xl flex-wrap justify-center gap-2">
                    {SUGGESTED_QUESTIONS.slice(0, 6).map((x) => (
                      <button key={x} onClick={() => ask(x)} className="rounded-full border border-line bg-surface px-3 py-1.5 text-[12.5px] hover:border-ink/30 hover:bg-bg">{x}</button>
                    ))}
                  </div>
                </div>
              </div>
            )}
            {s.assistant.map((m) => (
              <div key={m.id} className={cx("flex", m.from === "owner" ? "justify-end" : "justify-start")}>
                <div className={cx("max-w-[86%] rounded-2xl px-4 py-2.5 text-[13.5px] leading-relaxed", m.from === "owner" ? "rounded-br-md bg-ink text-white" : "rounded-bl-md border border-line bg-bg")}>
                  {m.from === "ai" && <p className="mb-1 flex items-center gap-1 text-[10.5px] font-semibold uppercase tracking-wide text-accent-ink"><Sparkles size={11} /> Docket</p>}
                  <p>{m.text}</p>
                  {m.table && (
                    <div className="mt-2.5 overflow-x-auto rounded-xl border border-line bg-surface">
                      <table className="w-full text-left text-[12px]">
                        <thead><tr className="border-b border-line bg-bg-2/50">{m.table.head.map((h) => <th key={h} className="whitespace-nowrap px-3 py-1.5 font-semibold text-ink-2">{h}</th>)}</tr></thead>
                        <tbody>
                          {m.table.rows.map((r, i) => (
                            <tr key={i} className="border-b border-line-2 last:border-0">{r.map((c, j) => <td key={j} className={cx("whitespace-nowrap px-3 py-1.5", j > 0 && "tabular-nums")}>{c}</td>)}</tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            ))}
            <div ref={end} />
          </div>
          <form onSubmit={(e) => { e.preventDefault(); ask(q); }} className="flex items-center gap-2 border-t border-line p-3">
            <button type="button" title="Voice questions work in the WhatsApp assistant" className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-ink-3 hover:bg-bg-2" aria-label="Voice"><Mic size={17} /></button>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ask about profit, payments, orders, suppliers…" className="h-10 min-w-0 flex-1 rounded-xl border border-line bg-bg px-3 text-[13.5px] outline-none focus:border-ink/30 focus:bg-surface" />
            <Button variant="accent" type="submit" className="h-10 w-10 !px-0" aria-label="Ask"><ArrowUp size={17} /></Button>
          </form>
        </Panel>
        <div className="space-y-4">
          <Panel className="p-4">
            <p className="text-[13px] font-semibold">Try asking</p>
            <ul className="mt-2 space-y-1">
              {SUGGESTED_QUESTIONS.map((x) => (
                <li key={x}><button onClick={() => ask(x)} className="w-full rounded-lg px-2 py-1.5 text-left text-[12.5px] text-ink-2 hover:bg-bg-2 hover:text-ink">{x}</button></li>
              ))}
            </ul>
          </Panel>
          <Panel className="p-4">
            <p className="text-[13px] font-semibold">Also on WhatsApp</p>
            <p className="mt-1 text-[12px] leading-relaxed text-ink-3">Send the same questions to the Docket business number as text or a voice note, e.g. “Tomorrow dispatch karvana orders batavo”. You get the answer in your language.</p>
          </Panel>
          <p className="px-1 text-[11px] leading-relaxed text-ink-3">How it works: the language model picks which report to run; the numbers come from deterministic queries over your data, so they are never made up.</p>
        </div>
      </div>
    </Page>
  );
}
