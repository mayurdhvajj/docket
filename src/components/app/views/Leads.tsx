"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Download, Mail, MessageCircle, RefreshCw, Search, Trash2 } from "lucide-react";
import { cx } from "@/lib/format";
import { Page } from "../Shell";
import { Button, Empty, Input, PageHeader, Panel, Segmented, Stat, Tag, toast } from "../ui";

type Lead = {
  id: string; kind: "waitlist" | "signup"; created_at: string; name: string | null; email: string | null; phone: string | null; business: string | null;
  category: string | null; city: string | null; channels: string | null; volume: string | null; message: string | null; source: string | null; verified?: string | null;
};

const when = (iso: string) => new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

export function LeadsView() {
  const [leads, setLeads] = useState<Lead[] | null>(null);
  const [store, setStore] = useState("");
  const [error, setError] = useState("");
  const [kind, setKind] = useState<"all" | "signup" | "waitlist">("all");
  const [q, setQ] = useState("");
  const [week, setWeek] = useState(0);

  const load = useCallback(async () => {
    const r = await fetch("/api/app/leads", { cache: "no-store" });
    const j = (await r.json().catch(() => ({}))) as { leads?: Lead[]; store?: string; error?: string };
    if (r.ok) {
      const list = j.leads ?? [];
      const now = Date.now();
      setLeads(list);
      setWeek(list.filter((l) => now - Date.parse(l.created_at) < 7 * 864e5).length);
      setStore(j.store ?? "");
      setError("");
    }
    else setError(j.error ?? "Could not load sign-ups");
  }, []);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial fetch
    void load();
  }, [load]);

  const rows = useMemo(() => {
    const t = q.trim().toLowerCase();
    return (leads ?? []).filter((l) => (kind === "all" || l.kind === kind) && (!t || [l.name, l.business, l.email, l.phone, l.city, l.category].some((v) => v?.toLowerCase().includes(t))));
  }, [leads, kind, q]);

  return (
    <Page>
      <PageHeader
        title="Sign-ups"
        sub={`People who joined the waitlist or signed up on your website${store ? ` · stored in ${store}` : ""}`}
        actions={<>
          <Button onClick={() => load()}><RefreshCw size={13} /> Refresh</Button>
          <a href="/api/app/leads?format=csv"><Button variant="primary"><Download size={13} /> Export CSV</Button></a>
        </>}
      />
      {error && <p className="mb-4 rounded-xl bg-bad-soft px-4 py-2.5 text-[13px] text-bad">{error}</p>}
      <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Total" value={leads?.length ?? "–"} />
        <Stat label="Sign-ups" value={leads?.filter((l) => l.kind === "signup").length ?? "–"} />
        <Stat label="Waitlist" value={leads?.filter((l) => l.kind === "waitlist").length ?? "–"} />
        <Stat label="Last 7 days" value={leads ? week : "–"} tone={week ? "ok" : undefined} />
      </div>
      <Panel>
        <div className="flex flex-wrap items-center gap-2 border-b border-line p-3">
          <Segmented value={kind} onChange={setKind} size="sm" options={[{ value: "all", label: "All" }, { value: "signup", label: "Sign-ups" }, { value: "waitlist", label: "Waitlist" }]} />
          <div className="relative ml-auto w-full max-w-[280px]">
            <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-3" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, business, email…" className="pl-8" />
          </div>
        </div>
        {!leads ? (
          <p className="p-6 text-[13px] text-ink-3">Loading…</p>
        ) : !rows.length ? (
          <Empty title={leads.length ? "No matches" : "No sign-ups yet"} sub={leads.length ? "Try another search." : "Entries from the website's waitlist and sign-up page appear here."} />
        ) : (
          <ul className="divide-y divide-line">
            {rows.map((l) => (
              <li key={l.id} className="grid gap-2 px-4 py-3 text-[13px] md:grid-cols-[1.4fr_1.2fr_1fr_auto] md:items-center">
                <div className="min-w-0">
                  <p className="flex items-center gap-2 font-semibold"><span className="truncate">{l.business ?? l.name ?? l.email}</span> <Tag tone={l.kind === "signup" ? "accent" : "neutral"}>{l.kind === "signup" ? "Sign-up" : "Waitlist"}</Tag></p>
                  <p className="truncate text-ink-3">{[l.name, l.category, l.city].filter(Boolean).join(" · ") || "-"}</p>
                </div>
                <div className="min-w-0 text-ink-2">
                  {l.phone && <p className="font-mono text-[12.5px]">+{l.phone}</p>}
                  {l.email && <p className="truncate">{l.email}{l.verified === "google" && <span className="ml-1.5 rounded bg-ok-soft px-1 py-px text-[10.5px] font-semibold text-ok" title="Email verified by Google sign-in">Google ✓</span>}</p>}
                </div>
                <div className="min-w-0 text-ink-3">
                  {[l.channels, l.volume && `${l.volume} orders/mo`].filter(Boolean).join(" · ") || "-"}
                  {l.message && <p className={cx("mt-0.5 line-clamp-2 text-ink-2")} title={l.message}>“{l.message}”</p>}
                </div>
                <div className="flex items-center gap-1.5 md:justify-end">
                  <span className="mr-1 whitespace-nowrap text-[11.5px] text-ink-3">{when(l.created_at)}</span>
                  {l.email && <a href={`mailto:${l.email}?subject=${encodeURIComponent("Welcome to Docket")}`}><Button size="sm" aria-label="Email"><Mail size={13} /></Button></a>}
                  {l.phone && <a href={`https://wa.me/${l.phone}?text=${encodeURIComponent(`Hi${l.name ? ` ${l.name.split(" ")[0]}` : ""}! Thanks for signing up for Docket.`)}`} target="_blank" rel="noreferrer"><Button size="sm" aria-label="Message on WhatsApp"><MessageCircle size={13} /></Button></a>}
                  <Button
                    size="sm"
                    variant="subtle"
                    aria-label="Delete"
                    onClick={async () => {
                      if (!confirm(`Delete ${l.business ?? l.name ?? l.email}'s entry? This can't be undone.`)) return;
                      const r = await fetch("/api/app/leads", { method: "DELETE", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: l.id }) });
                      if (r.ok) { setLeads((x) => x?.filter((y) => y.id !== l.id) ?? null); toast("Deleted"); }
                      else toast("Could not delete", "bad");
                    }}
                  >
                    <Trash2 size={13} />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </Page>
  );
}
