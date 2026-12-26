"use client";

import { ArrowUpRight, Check, Copy } from "lucide-react";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { cx } from "@/components/landing/styles";
import { Working } from "@/components/Working";
import { api } from "@/lib/client";
import type { SiteKey, SiteLink } from "@/lib/inbox";
import { when } from "@/lib/tr";
import { act, panel } from "./bits";
import { useTr } from "./Frame";

type Fetched = { added: number; updated: number; skipped: string[]; next: string | null };
const PATH = "/api/shop/site";

/** Connects the shop's own website: its key, where changes are sent, and its older orders. */
export function SiteOrders() {
  const tr = useTr();
  const [site, setSite] = useState<SiteLink | null>(null);
  const [secret, setSecret] = useState(""), [copied, setCopied] = useState(false);
  const [sure, setSure] = useState<"" | "new" | "off">("");
  const [busy, setBusy] = useState<"" | "key" | "url" | "fetch">("");
  const [url, setUrl] = useState("");
  const [got, setGot] = useState<{ added: number; updated: number; skipped: string[] } | null>(null);
  const [error, setError] = useState("");
  const load = useCallback(() => api<SiteLink>(PATH).then((r) => { setSite(r); setUrl(r.url ?? ""); }, (e) => setError((e as Error).message)), []);
  useEffect(() => { void load(); }, [load]);

  async function run(what: "key" | "url" | "fetch", work: () => Promise<void>) {
    setBusy(what); setError("");
    try { await work(); } catch (e) { setError((e as Error).message); }
    setBusy("");
  }
  const change = (method: "POST" | "DELETE") => run("key", async () => {
    const r = await api<{ key: SiteKey | null; secret?: string }>("/api/shop/key", method);
    setSite((s) => s && { ...s, key: r.key }); setSecret(r.secret ?? ""); setCopied(false); setSure("");
  });
  const connect = (to: string) => run("url", async () => { const r = await api<SiteLink>(PATH, "PUT", { url: to }); setSite(r); setUrl(r.url ?? ""); setGot(null); });
  // One page at a time, so a shop with thousands of orders doesn't time out.
  const bringIn = () => run("fetch", async () => {
    const all = { added: 0, updated: 0, skipped: [] as string[] };
    setGot(all);
    for (let cursor: string | null = null, i = 0; i < 500; i++) {
      const r: Fetched = await api<Fetched>(PATH, "POST", { cursor });
      all.added += r.added; all.updated += r.updated; all.skipped = [...all.skipped, ...r.skipped].slice(0, 5);
      setGot({ ...all });
      if (!(cursor = r.next)) break;
    }
  });
  const copy = () => navigator.clipboard.writeText(secret).then(() => setCopied(true), () => setError("Couldn't copy it. Select the key and copy it yourself."));
  const key = site?.key;

  return (
    <section className={cx(panel, "p-4 md:p-5")}>
      <h2 className="text-[17px] font-medium">{tr("Website orders")}</h2>
      <p className="mt-0.5 max-w-3xl text-[14px] text-ink-2">{tr("Orders placed on your own website show up on your Orders screen. Move one here, and your website shows the new status too.")}</p>
      <a href="/developers/website" target="_blank" rel="noopener" className="mt-1 inline-flex min-h-10 items-center gap-1 text-[14px] font-medium underline decoration-accent underline-offset-4">{tr("Guide for your developer or AI assistant")}<ArrowUpRight size={15} aria-hidden /></a>
      {secret && (
        <div className="mt-3 rounded-xl bg-warn-soft p-3">
          <p className="text-[14px] text-warn">{tr("Copy this key now. You won't see it again. Keep it on your website's server, never inside a web page.")}</p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <code className="min-w-0 flex-1 select-all rounded-lg border border-line bg-surface px-3 py-2.5 text-[13.5px] [overflow-wrap:anywhere]">{secret}</code>
            <button type="button" onClick={copy} className={cx(act.base, act.dark)}>{copied ? <Check size={15} aria-hidden /> : <Copy size={15} aria-hidden />}{copied ? tr("Copied") : tr("Copy")}</button>
          </div>
        </div>
      )}
      {site && !sure && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {key && <p className="mr-2 text-[14px] text-ink-2">{tr("Your key ends in")}{" "}<code className="font-semibold text-ink">{key.end}</code>, {when(new Date(key.at), tr.lang, { day: "numeric", month: "short", year: "numeric" })}</p>}
          <button type="button" disabled={!!busy} onClick={() => (key ? setSure("new") : void change("POST"))} className={cx(act.base, key ? act.line : act.dark)}>{busy === "key" ? <Working>{tr("Saving…")}</Working> : key ? tr("Make a new key") : tr("Make a key")}</button>
          {key && <button type="button" onClick={() => setSure("off")} className={cx(act.base, act.line)}>{tr("Turn off")}</button>}
        </div>
      )}
      {sure && (
        <div className="mt-3">
          <p className="text-[14px] text-ink-2">{tr("The key you have now stops working at once, so your website can't send orders with it any more.")}</p>
          <div className="mt-2 flex gap-2">
            <button type="button" disabled={!!busy} onClick={() => change(sure === "new" ? "POST" : "DELETE")} className={cx(act.base, act.dark)}>{busy ? <Working>{tr("Saving…")}</Working> : sure === "new" ? tr("Make a new key") : tr("Turn off")}</button>
            <button type="button" disabled={!!busy} onClick={() => setSure("")} className={cx(act.base, act.line)}>{tr("Cancel")}</button>
          </div>
        </div>
      )}
      {key && !site.demo && (
        <div className="mt-4 border-t border-line pt-4">
          <form onSubmit={(e: FormEvent) => { e.preventDefault(); void connect(url.trim()); }}>
            <label htmlFor="site-url" className="text-[14.5px] font-medium">{tr("Where to send changes")}</label>
            <p className="mt-0.5 text-[14px] text-ink-2">{tr("Your developer gives you this address, such as:")} <span className="[overflow-wrap:anywhere]">https://example.com/api/docket</span></p>
            <div className="mt-2 flex flex-wrap gap-2">
              <input id="site-url" type="url" required value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://" className="h-11 min-w-0 flex-[1_1_260px] rounded-xl border border-line bg-bg px-3 text-[16px]" />
              <button disabled={!!busy} className={cx(act.base, site.url ? act.line : act.dark)}>{busy === "url" ? <Working>{tr("Checking…")}</Working> : tr("Connect")}</button>
              {site.url && <button type="button" disabled={!!busy} onClick={() => connect("")} className={cx(act.base, act.line)}>{tr("Disconnect")}</button>}
            </div>
          </form>
          {site.url && (site.error
            ? <p className="mt-3 text-[14px] text-warn">{tr("The last change hasn't reached your website yet.")} {tr(site.error)}</p>
            : <p className="mt-3 flex items-center gap-1.5 text-[14px] text-ok"><Check size={15} aria-hidden />{tr("Connected. Changes you make here show on your website.")}</p>)}
          {site.url && <button type="button" disabled={!!busy} onClick={bringIn} className={cx(act.base, act.line, "mt-3")}>{busy === "fetch" ? <Working>{tr("Bringing in older orders…")}</Working> : tr("Bring in older orders")}</button>}
          <div role="status">
            {got && <p className="mt-2 text-[14px] text-ink-2">{tr(`Orders added: ${got.added}. Orders updated: ${got.updated}.`)}</p>}
            {got && got.skipped.length > 0 && <div className="mt-1 text-[14px] text-warn"><p>{tr("Some orders couldn't be added. Show this to your developer:")}</p><ul className="mt-1 list-disc pl-5 [overflow-wrap:anywhere]">{got.skipped.map((s) => <li key={s}>{s}</li>)}</ul></div>}
          </div>
        </div>
      )}
      {error && <p role="alert" className="mt-2 text-[14px] text-bad">{tr(error)}</p>}
    </section>
  );
}
