"use client";

import { Search, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/client";
import type { ConversationItem } from "@/lib/inbox";
import { Avatar } from "./Avatar";
import { useTr } from "./Frame";

/** An order always belongs to a chat, so the first step is choosing the customer. */
export function NewOrder({ onClose }: { onClose: () => void }) {
  const tr = useTr();
  const box = useRef<HTMLDialogElement>(null), router = useRouter();
  const [chats, setChats] = useState<ConversationItem[] | null>(null);
  const [error, setError] = useState("");
  const [find, setFind] = useState("");
  useEffect(() => {
    if (!box.current?.open) box.current?.showModal();
    api<{ conversations: ConversationItem[] }>("/api/inbox").then((r) => setChats(r.conversations), (e: Error) => setError(e.message));
  }, []);
  const name = (c: ConversationItem) => c.name || (c.phone ? `+${c.phone}` : tr("WhatsApp customer"));
  const shown = (chats ?? []).filter((c) => `${name(c)} ${c.phone ?? ""}`.toLowerCase().includes(find.trim().toLowerCase())).slice(0, 50);
  return (
    <dialog ref={box} onClose={onClose} onClick={(e) => e.target === box.current && box.current?.close()} aria-labelledby="new-order" className="m-auto w-[min(440px,calc(100vw-32px))] rounded-2xl border border-line bg-surface p-0 text-ink shadow-card backdrop:bg-ink/30">
      <div className="p-4">
        <div className="flex items-center justify-between"><h2 id="new-order" className="text-[17px] font-semibold">{tr("Who is it for?")}</h2><button onClick={() => box.current?.close()} aria-label={tr("Close")} className="-m-2 grid h-11 w-11 place-items-center text-ink-3 hover:text-ink"><X size={19} aria-hidden /></button></div>
        <label className="mt-3 flex h-11 items-center gap-2 rounded-lg border border-line bg-bg px-3 text-ink-3 focus-within:border-ink/40"><Search size={16} aria-hidden /><span className="sr-only">{tr("Search customers")}</span><input autoFocus value={find} onChange={(e) => setFind(e.target.value)} placeholder={tr("Search by name or number")} className="h-full min-w-0 flex-1 bg-transparent text-[16px] text-ink outline-none" /></label>
      </div>
      <ul className="max-h-[50dvh] overflow-y-auto border-t border-line-2 p-2">
        {error && <li role="alert" className="p-3 text-[14.5px] text-bad">{tr(error)}</li>}
        {!chats && !error && <li className="p-3 text-[14.5px] text-ink-3">{tr("Loading your chats…")}</li>}
        {chats && !shown.length && <li className="p-3 text-[14.5px] leading-relaxed text-ink-2">{chats.length ? tr("No customer matches that.") : tr("Orders start from a chat. When a customer writes to your WhatsApp number, they appear here.")}</li>}
        {shown.map((c) => (
          <li key={c.id}><button onClick={() => { box.current?.close(); router.push(`/inbox?c=${c.id}&order=1`); }} className="flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left hover:bg-bg-2"><Avatar name={name(c)} size={34} /><span className="min-w-0"><b className="block truncate text-[15px] font-medium">{name(c)}</b><span className="block truncate text-[13.5px] text-ink-3">{c.body}</span></span></button></li>
        ))}
      </ul>
    </dialog>
  );
}
