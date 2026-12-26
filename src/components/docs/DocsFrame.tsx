"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Menu, Search, X } from "lucide-react";
import { LogoMark } from "@/components/Logo";
import { cx } from "@/components/landing/styles";
import { DOC_PAGES, DOCS, docPath, STATE, type Found, type State } from "@/lib/docs";

const DOT: Record<State, string> = { works: "bg-ok", partly: "bg-[#d98a00]", soon: "border border-ink-3" };

function Pages({ onPick }: { onPick?: () => void }) {
  const path = usePathname();
  return (
    <nav aria-label="Docs" className="space-y-6">
      {DOCS.map((g) => (
        <div key={g.title}>
          <p className="px-3 text-[13px] font-semibold text-ink">{g.title}</p>
          <ul className="mt-1">
            {g.pages.map((p) => {
              const on = path === docPath(p.slug);
              return (
                <li key={p.slug}>
                  <Link href={docPath(p.slug)} onClick={onPick} aria-current={on ? "page" : undefined} className={cx("flex min-h-11 items-center gap-2 rounded-lg px-3 py-1.5 text-[15px] leading-snug lg:min-h-9 lg:text-[14.5px]", on ? "bg-accent-soft font-medium text-accent-ink" : "text-ink-2 hover:bg-bg-2 hover:text-ink")}>
                    <span className="flex-1">{p.name}</span>
                    {p.state && <><span aria-hidden title={STATE[p.state]} className={cx("h-2 w-2 shrink-0 rounded-full", DOT[p.state])} /><span className="sr-only">, {STATE[p.state].toLowerCase()}</span></>}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
      <ul className="space-y-1 border-t border-line px-3 pt-4 text-[13px] text-ink-3">
        {(Object.keys(STATE) as State[]).map((s) => <li key={s} className="flex items-center gap-2"><span aria-hidden className={cx("h-2 w-2 rounded-full", DOT[s])} />{STATE[s]}</li>)}
      </ul>
    </nav>
  );
}

/** The best matches: words in a title count more than words in the text, and every word has to be there. */
function look(all: Found[], q: string): Found[] {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  return all.map((f) => {
    const t = f.title.toLowerCase(), p = f.page.toLowerCase(), x = f.text.toLowerCase();
    let score = 0;
    for (const w of words) { const s = (t.startsWith(w) ? 12 : t.includes(w) ? 8 : 0) + (p.includes(w) ? 4 : 0) + (x.includes(w) ? 2 : 0); if (!s) return { f, score: 0 }; score += s; }
    return { f, score: score + (f.href.includes("#") ? 0 : 1) };
  }).filter((r) => r.score).sort((a, b) => b.score - a.score).slice(0, 12).map((r) => r.f);
}
function Marked({ text, q }: { text: string; q: string }) {
  const words = q.split(/\s+/).filter(Boolean).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (!words.length) return text;
  return text.split(new RegExp(`(${words.join("|")})`, "gi")).map((s, i) => (i % 2 ? <mark key={i} className="bg-transparent font-semibold text-accent-ink">{s}</mark> : s));
}
/** The words around the first match. */
const around = (text: string, q: string) => { const at = Math.max(0, text.toLowerCase().indexOf(q.toLowerCase().split(/\s+/)[0]) - 40), from = at ? text.indexOf(" ", at) + 1 : 0; return `${from ? "…" : ""}${text.slice(from, from + 130)}`; };

function Finder({ close }: { close: () => void }) {
  const router = useRouter(), box = useRef<HTMLDialogElement>(null), [all, setAll] = useState<Found[] | null>(null), [q, setQ] = useState(""), [at, setAt] = useState(0), [error, setError] = useState(false);
  useEffect(() => { box.current?.showModal(); fetch("/developers/search.json").then((r) => (r.ok ? r.json() : Promise.reject())).then(setAll, () => setError(true)); }, []);
  const hits = useMemo(() => look(all ?? [], q), [all, q]);
  const open = (f?: Found) => { if (!f) return; close(); router.push(f.href); };
  function key(e: KeyboardEvent) {
    if (e.key === "Enter") { e.preventDefault(); open(hits[at]); }
    const step = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
    if (!step || !hits.length) return;
    e.preventDefault();
    const n = (at + step + hits.length) % hits.length; setAt(n); document.getElementById(`hit${n}`)?.scrollIntoView({ block: "nearest", behavior: "instant" });
  }
  return (
    <dialog ref={box} aria-label="Search the docs" onClose={close} onClick={(e) => { if (e.target === box.current) close(); }} className="mx-auto mb-0 mt-3 w-[min(640px,calc(100vw-24px))] overflow-hidden rounded-2xl border border-line bg-surface p-0 text-ink shadow-card backdrop:bg-ink/35 sm:mt-[12vh]">
      <div className="flex items-center gap-3 border-b border-line px-4">
        <Search size={18} aria-hidden className="shrink-0 text-ink-3" />
        <input autoFocus role="combobox" aria-label="Search the docs" aria-expanded={hits.length > 0} aria-controls="hits" aria-activedescendant={hits.length ? `hit${at}` : undefined} value={q} onChange={(e) => { setQ(e.target.value); setAt(0); }} onKeyDown={key} placeholder="Search the docs" className="h-14 min-w-0 flex-1 bg-transparent text-[17px] !outline-none placeholder:text-ink-3" />
        <button type="button" onClick={close} aria-label="Close search" className="grid h-11 w-11 shrink-0 place-items-center rounded-lg text-ink-2 hover:text-ink"><X size={18} aria-hidden /></button>
      </div>
      <ul id="hits" role="listbox" aria-label="Results" className="max-h-[min(60dvh,460px)] overflow-y-auto p-2">
        {hits.map((f, i) => (
          <li key={f.href} id={`hit${i}`} role="option" aria-selected={i === at} onClick={() => open(f)} onMouseMove={() => setAt(i)} className={cx("cursor-pointer rounded-lg px-3 py-2.5", i === at && "bg-bg-2")}>
            <span className="block text-[12.5px] text-ink-3">{f.group} · {f.page}</span>
            <span className="block text-[15.5px] font-medium"><Marked text={f.title} q={q} /></span>
            <span className="block truncate text-[14px] text-ink-2"><Marked text={around(f.text, q)} q={q} /></span>
          </li>
        ))}
      </ul>
      {(!hits.length || error) && <p role="status" className="px-5 pb-6 pt-2 text-[15px] text-ink-2">{error ? "Search couldn't load. Try again in a moment." : q.trim() ? (all ? `Nothing found for “${q.trim()}”.` : "Loading…") : "Try “signature”, “cancelled” or “WhatsApp”."}</p>}
    </dialog>
  );
}

/** The frame of the docs: a bar with search on top, every page on the left, and on phones a menu. */
export function DocsFrame({ children }: { children: ReactNode }) {
  const [menu, setMenu] = useState(false), [find, setFind] = useState(false), drawer = useRef<HTMLDialogElement>(null), path = usePathname();
  const here = DOC_PAGES.find((p) => docPath(p.slug) === path);
  useEffect(() => {
    const key = (e: globalThis.KeyboardEvent) => {
      const typing = e.target instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
      if (((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") || (e.key === "/" && !typing)) { e.preventDefault(); setMenu(false); setFind(true); }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  useEffect(() => { const d = drawer.current; if (menu && !d?.open) d?.showModal(); if (!menu && d?.open) d.close(); }, [menu]);
  return (
    <>
      <a href="#content" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[60] focus:rounded-lg focus:bg-ink focus:px-4 focus:py-3 focus:text-white">Skip to the page</a>
      <header className="sticky top-0 z-40 border-b border-line bg-bg">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center gap-3 px-4 sm:px-6">
          <Link href="/" aria-label="Docket home" className="inline-flex min-h-11 items-center gap-2"><LogoMark size={26} /><span className="font-display text-[22px] font-semibold leading-none tracking-[-0.04em]">docket</span></Link>
          <Link href="/developers" className="mr-auto border-l border-line pl-3 text-[15px] text-ink-2 hover:text-ink lg:mr-0">Docs</Link>
          <button type="button" onClick={() => setFind(true)} aria-label="Search the docs" className="flex h-11 items-center gap-2.5 rounded-xl border border-line bg-surface text-[15px] text-ink-3 hover:border-ink/30 max-lg:w-11 max-lg:justify-center lg:mx-auto lg:w-[min(420px,36vw)] lg:px-3.5">
            <Search size={17} aria-hidden /><span className="flex-1 text-left max-lg:hidden">Search the docs</span><kbd className="rounded-md border border-line px-1.5 font-sans text-[12px] leading-5 max-lg:hidden">Ctrl K</kbd>
          </button>
          <nav aria-label="Site" className="flex items-center gap-1 text-[15px] max-sm:hidden">
            <Link href="/demo" className="px-3 py-2.5 text-ink-2 hover:text-ink">Live demo</Link>
            <Link href="/login" className="inline-flex h-10 items-center rounded-full bg-ink px-4 font-medium text-white hover:bg-[#33322e]">Log in</Link>
          </nav>
        </div>
        <button type="button" onClick={() => setMenu(true)} aria-haspopup="dialog" className="flex min-h-12 w-full items-center gap-2.5 border-t border-line px-4 text-left text-[14.5px] sm:px-6 lg:hidden"><Menu size={18} aria-hidden /><span className="sr-only">Open the menu. </span>{here ? <><span className="text-ink-3">{here.group}</span><span aria-hidden className="text-ink-3">/</span><span className="truncate font-medium">{here.name}</span></> : "Menu"}</button>
      </header>
      <dialog ref={drawer} aria-label="Docs menu" onClose={() => setMenu(false)} onClick={(e) => { if (e.target === drawer.current) setMenu(false); }} className="m-0 h-dvh max-h-none w-[min(320px,88vw)] max-w-none overflow-y-auto border-r border-line bg-bg p-0 text-ink backdrop:bg-ink/35 lg:hidden">
        <div className="p-4 pb-10">
          <div className="mb-3 flex items-center justify-between pl-3"><span className="font-display text-[20px] font-medium">Docs</span><button type="button" onClick={() => setMenu(false)} aria-label="Close the menu" className="grid h-11 w-11 place-items-center rounded-lg text-ink-2"><X size={19} aria-hidden /></button></div>
          <Pages onPick={() => setMenu(false)} />
          <ul className="mt-4 border-t border-line pt-3 text-[15px] sm:hidden"><li><Link href="/demo" className="flex min-h-11 items-center px-3 text-ink-2">Live demo</Link></li><li><Link href="/login" className="flex min-h-11 items-center px-3 text-ink-2">Log in</Link></li></ul>
        </div>
      </dialog>
      <div className="mx-auto max-w-[1440px] lg:grid lg:grid-cols-[272px_minmax(0,1fr)]">
        <aside className="sticky top-16 hidden h-[calc(100dvh-4rem)] overflow-y-auto border-r border-line px-3 py-8 [scrollbar-width:thin] lg:block"><Pages /></aside>
        {children}
      </div>
      {find && <Finder close={() => setFind(false)} />}
    </>
  );
}
