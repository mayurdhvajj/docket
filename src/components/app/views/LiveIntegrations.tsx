"use client";

import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Circle, Copy, RefreshCw, Send, XCircle } from "lucide-react";
import { useStore } from "@/lib/store";
import { updateBusiness } from "@/lib/actions";
import { cx } from "@/lib/format";
import { Page } from "../Shell";
import { Button, ChannelBadge, Field, Input, PageHeader, Panel, PanelHead, Tag, toast } from "../ui";

type Check = { ok: boolean; detail: string } | null;
type Ev = { id: string; kind: string; received_at: string };
type Status = {
  publicUrl: string;
  publicUrlSet: boolean;
  verifyTokenSet: boolean;
  whatsapp: { webhookUrl: string; tokenSet: boolean; phoneNumberIdSet: boolean; appSecretSet: boolean; ready: boolean; check: Check; events: Ev[] };
  instagram: { webhookUrl: string; tokenSet: boolean; appSecretSet: boolean; host: string; ready: boolean; check: Check; events: Ev[] };
};

const copy = (t: string) => {
  void navigator.clipboard.writeText(t);
  toast("Copied");
};

function Item({ ok, label, hint }: { ok: boolean; label: string; hint?: string }) {
  return (
    <li className="flex items-start gap-2 py-1 text-[12.5px]">
      {ok ? <CheckCircle2 size={15} className="mt-px shrink-0 text-ok" /> : <Circle size={15} className="mt-px shrink-0 text-ink-3" />}
      <span>
        <span className={ok ? "text-ink" : "text-ink-2"}>{label}</span>
        {hint && !ok && <span className="block font-mono text-[11px] text-ink-3">{hint}</span>}
      </span>
    </li>
  );
}

function CopyRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="mt-2">
      <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-3">{label}</p>
      <div className="mt-1 flex items-center gap-1.5">
        <code className="min-w-0 flex-1 truncate rounded-lg border border-line bg-bg px-2.5 py-1.5 font-mono text-[12px]">{value}</code>
        <Button size="sm" onClick={() => copy(value)} aria-label={`Copy ${label}`}><Copy size={12} /></Button>
      </div>
    </div>
  );
}

function TestSend({ channel, disabled }: { channel: "whatsapp" | "instagram"; disabled: boolean }) {
  const [to, setTo] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="mt-3 flex gap-1.5"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        const r = await fetch("/api/app/test-message", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ channel, to }) });
        const j = (await r.json().catch(() => ({}))) as { error?: string };
        setBusy(false);
        if (r.ok) toast("Test message sent", "ok");
        else toast(j.error ?? "Could not send", "bad");
      }}
    >
      <Input value={to} onChange={(e) => setTo(e.target.value)} placeholder={channel === "whatsapp" ? "Your number, e.g. 919876543210" : "IGSID of someone who messaged you"} className="flex-1" disabled={disabled} />
      <Button type="submit" disabled={disabled || busy || !to.trim()}><Send size={13} /> {busy ? "Sending…" : "Send test"}</Button>
    </form>
  );
}

function Events({ events }: { events: Ev[] }) {
  if (!events.length) return <p className="mt-3 text-[12px] text-ink-3">No webhook events received yet.</p>;
  return (
    <div className="mt-3">
      <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-3">Latest webhook events</p>
      <ul className="mt-1 divide-y divide-line rounded-lg border border-line text-[12px]">
        {events.map((e) => (
          <li key={e.id} className="flex justify-between gap-2 px-2.5 py-1.5">
            <span className="font-mono">{e.kind}</span>
            <span className="text-ink-3">{new Date(e.received_at).toLocaleString("en-IN", { dateStyle: "short", timeStyle: "short" })}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ConnState({ ready, check }: { ready: boolean; check: Check }) {
  if (check) return check.ok ? <Tag tone="ok">Connected</Tag> : <Tag tone="bad">Token problem</Tag>;
  return ready ? <Tag tone="accent">Configured</Tag> : <Tag>Not connected</Tag>;
}

export function LiveIntegrationsView() {
  const s = useStore();
  const [st, setSt] = useState<Status | null>(null);
  const [checking, setChecking] = useState(false);
  const [biz, setBiz] = useState(s.business);

  const load = useCallback(async (check = false) => {
    if (check) setChecking(true);
    const r = await fetch(`/api/app/status${check ? "?check=1" : ""}`, { cache: "no-store" });
    if (r.ok) setSt((await r.json()) as Status);
    setChecking(false);
  }, []);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial fetch of server status
    void load();
  }, [load]);

  const wa = st?.whatsapp;
  const ig = st?.instagram;

  return (
    <Page>
      <PageHeader
        title="Integrations & setup"
        sub="Connect your WhatsApp Business number and Instagram account. Keys live in your server's environment, never in the browser."
        actions={<Button onClick={() => load(true)} disabled={checking}><RefreshCw size={13} className={cx(checking && "animate-spin")} /> {checking ? "Checking…" : "Check connections"}</Button>}
      />

      <Panel className="mb-4">
        <PanelHead title="Your business" sub="Shown to customers on quote links and in replies" />
        <form
          className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4"
          onSubmit={(e) => {
            e.preventDefault();
            updateBusiness({ name: biz.name.trim() || "My business", owner: biz.owner.trim(), city: biz.city.trim(), upiId: biz.upiId?.trim() });
            toast("Business details saved", "ok");
          }}
        >
          <Field label="Business name"><Input value={biz.name} onChange={(e) => setBiz({ ...biz, name: e.target.value })} /></Field>
          <Field label="Your name"><Input value={biz.owner} onChange={(e) => setBiz({ ...biz, owner: e.target.value })} /></Field>
          <Field label="City"><Input value={biz.city} onChange={(e) => setBiz({ ...biz, city: e.target.value })} /></Field>
          <Field label="UPI ID for advances" hint="Shown on the customer's quote page"><Input value={biz.upiId ?? ""} onChange={(e) => setBiz({ ...biz, upiId: e.target.value })} placeholder="yourshop@okicici" /></Field>
          <div className="sm:col-span-2 lg:col-span-4"><Button type="submit" variant="primary">Save</Button></div>
        </form>
      </Panel>

      {!st ? (
        <p className="text-[13px] text-ink-3">Loading connection status…</p>
      ) : (
        <>
          {!st.publicUrlSet && (
            <div className="mb-4 rounded-xl border border-warn/30 bg-warn-soft px-4 py-3 text-[12.5px] text-warn">
              <b>PUBLIC_BASE_URL is not set.</b> Meta can only reach a public https address, and quote links sent to customers use it. Deploy the app, or run a tunnel (for example <code className="font-mono">cloudflared tunnel --url http://localhost:3000</code>) and put its address in <code className="font-mono">.env.local</code>.
            </div>
          )}
          <div className="grid gap-4 lg:grid-cols-2">
            <Panel>
              <PanelHead title={<span className="flex items-center gap-2"><ChannelBadge ch="whatsapp" size={22} /> WhatsApp Cloud API</span>} right={wa && <ConnState ready={wa.ready} check={wa.check} />} />
              <div className="p-4">
                {wa?.check && <p className={cx("mb-2 flex items-center gap-1.5 text-[12.5px]", wa.check.ok ? "text-ok" : "text-bad")}>{wa.check.ok ? <CheckCircle2 size={14} /> : <XCircle size={14} />} {wa.check.detail}</p>}
                <ul>
                  <Item ok={!!wa?.tokenSet} label="Access token" hint="WHATSAPP_ACCESS_TOKEN (System User token)" />
                  <Item ok={!!wa?.phoneNumberIdSet} label="Phone number id" hint="WHATSAPP_PHONE_NUMBER_ID" />
                  <Item ok={!!wa?.appSecretSet} label="App secret (checks webhook signatures)" hint="WHATSAPP_APP_SECRET or META_APP_SECRET" />
                  <Item ok={st.verifyTokenSet} label="Webhook verify token" hint="META_VERIFY_TOKEN (any random string)" />
                </ul>
                {wa && <CopyRow label="Callback URL" value={wa.webhookUrl} />}
                <p className="mt-2 text-[11.5px] text-ink-3">Meta App Dashboard → WhatsApp → Configuration → Webhook: paste this URL and your verify token, then subscribe to <b>messages</b>.</p>
                <TestSend channel="whatsapp" disabled={!wa?.ready} />
                <p className="mt-1.5 text-[11.5px] text-ink-3">WhatsApp only delivers free-form messages within 24 hours of the person&apos;s last message, so message your business number first.</p>
                {wa && <Events events={wa.events} />}
              </div>
            </Panel>

            <Panel>
              <PanelHead title={<span className="flex items-center gap-2"><ChannelBadge ch="instagram" size={22} /> Instagram Messaging API</span>} right={ig && <ConnState ready={ig.ready} check={ig.check} />} />
              <div className="p-4">
                {ig?.check && <p className={cx("mb-2 flex items-center gap-1.5 text-[12.5px]", ig.check.ok ? "text-ok" : "text-bad")}>{ig.check.ok ? <CheckCircle2 size={14} /> : <XCircle size={14} />} {ig.check.detail}</p>}
                <ul>
                  <Item ok={!!ig?.tokenSet} label="Access token" hint="INSTAGRAM_ACCESS_TOKEN (Instagram Login token)" />
                  <Item ok={!!ig?.appSecretSet} label="App secret (checks webhook signatures)" hint="INSTAGRAM_APP_SECRET or META_APP_SECRET" />
                  <Item ok={st.verifyTokenSet} label="Webhook verify token" hint="META_VERIFY_TOKEN" />
                </ul>
                {ig && <CopyRow label="Callback URL" value={ig.webhookUrl} />}
                <p className="mt-2 text-[11.5px] text-ink-3">Meta App Dashboard → Instagram → API setup with Instagram login → Webhooks: paste this URL and your verify token, subscribe to <b>messages</b> and <b>messaging_seen</b>. API host: <span className="font-mono">{ig?.host}</span>.</p>
                <TestSend channel="instagram" disabled={!ig?.ready} />
                {ig && <Events events={ig.events} />}
              </div>
            </Panel>
          </div>

          <Panel className="mt-4">
            <PanelHead title="How messages flow" />
            <ol className="list-decimal space-y-1.5 py-4 pl-9 pr-4 text-[12.5px] text-ink-2">
              <li>A customer messages your WhatsApp number or Instagram account. Meta calls your webhook; Docket checks the signature and ignores duplicates.</li>
              <li>The message appears in the Inbox, is read for quantity, budget, date, items and payment claims, and updates the enquiry.</li>
              <li>Docket drafts a reply in the customer&apos;s language. Your <b>Automations</b> mode decides whether it waits for you (Copilot starts on for a new workspace) or goes out on its own.</li>
              <li>When a reply is approved or auto-sent, it is delivered through the API. Sent, delivered, read and failed ticks show under each message.</li>
              <li>Quote links in replies open your public quote page at <span className="font-mono">{st.publicUrl}/quote/…</span>, where the customer approves and tells you they have paid. You confirm payments yourself in Payments.</li>
            </ol>
          </Panel>
        </>
      )}
    </Page>
  );
}
