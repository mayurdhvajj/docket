"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Check, CheckCircle2, Copy, Loader2, Gift, ImagePlus, Lock, PackageCheck, RotateCcw, ShieldCheck, Truck, X } from "lucide-react";
import { Logo } from "@/components/Logo";
import { useStore, useStoreStatus, switchMode } from "@/lib/store";
import { acceptQuote, acceptQuoteByToken, customerClaimPayment, customerSubmitDetails, customerUpdateQuote } from "@/lib/actions";
import { calcQuote } from "@/lib/engine/pricing";
import { TODAY, addDays, fmtDate } from "@/lib/dates";
import { cx, inr } from "@/lib/format";
import type { Order, Quote, State } from "@/lib/types";

/** The customer's quote page. `live` = a real quote from the server (/quote/…); otherwise demo data (/q/…). */
export function QuotePortal({ live = false }: { live?: boolean }) {
  const { token } = useParams<{ token: string }>();
  const s = useStore();
  const st = useStoreStatus();
  useEffect(() => {
    switchMode(live ? "portal" : "demo", live ? token : "");
  }, [live, token]);
  if (live) {
    if (st.notFound) return <LiveNotFound />;
    if (st.mode !== "portal" || !st.ready) {
      return <div className="grid min-h-dvh place-items-center text-[13px] text-ink-3"><span className="flex items-center gap-2"><Loader2 size={16} className="animate-spin" /> Loading your quote…</span></div>;
    }
  } else if (st.mode !== "demo") return null;
  const q = s.quotes.find((x) => x.token === token);
  if (!q) return live ? <LiveNotFound /> : <NotFound s={s} />;
  return <Portal s={s} q={q} live={live} />;
}

function LiveNotFound() {
  return (
    <Shell name="Docket" live>
      <div className="rounded-3xl border border-line bg-surface p-6 text-center">
        <p className="font-display text-[22px] font-semibold tracking-[-0.02em]">This quote link isn&apos;t valid</p>
        <p className="mt-1 text-[13px] text-ink-3">It may have been replaced by a newer version. Please ask the business for the latest link.</p>
      </div>
    </Shell>
  );
}

function Shell({ children, name, live = false }: { children: React.ReactNode; name: string; live?: boolean }) {
  return (
    <div className="min-h-dvh bg-bg">
      <header className="sticky top-0 z-20 border-b border-line bg-surface/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-[640px] items-center justify-between px-4">
          <div className="flex items-center gap-2">
            <span className="grid h-8 w-8 place-items-center rounded-full bg-accent text-white"><Gift size={16} /></span>
            <span className="font-display text-[17px] font-bold tracking-[-0.03em]">{name}</span>
          </div>
          <span className="flex items-center gap-1 text-[11px] text-ink-3"><Lock size={11} /> Private quote</span>
        </div>
      </header>
      <main className="mx-auto max-w-[640px] px-4 pb-16 pt-5">{children}</main>
      <footer className="flex flex-col items-center gap-1.5 pb-10 text-[11px] text-ink-3">
        <span>Powered by</span>
        <Logo href="/" size={20} />
        <span className="mt-1 max-w-xs text-center">{live ? `Your details are shared only with ${name}.` : "Demo page with sample data. No real orders, messages or payments."}</span>
      </footer>
    </div>
  );
}

function NotFound({ s }: { s: State }) {
  return (
    <Shell name="Docket">
      <div className="rounded-3xl border border-line bg-surface p-6 text-center">
        <p className="font-display text-[22px] font-semibold tracking-[-0.02em]">This quote link isn&apos;t valid</p>
        <p className="mt-1 text-[13px] text-ink-3">It may have expired or been replaced by a newer version. Try one of the demo quotes:</p>
        <div className="mt-4 flex flex-col gap-2">
          {["pri28x", "kav10"].map((t) => {
            const q = s.quotes.find((x) => x.token === t);
            const e = q && s.enquiries.find((x) => x.id === q.enquiryId);
            const c = e && s.customers.find((x) => x.id === e.customerId);
            return (
              <Link key={t} href={`/q/${t}`} className="rounded-xl border border-line px-4 py-3 text-left text-[13px] hover:bg-bg">
                <span className="font-semibold">{c?.name ?? "Demo quote"}</span> <span className="text-ink-3">· {e?.title ?? t}</span>
              </Link>
            );
          })}
        </div>
      </div>
    </Shell>
  );
}

const STEPS = ["Approved", "Advance paid", "Preparing", "Dispatched", "Delivered"];
const stepIndex = (o: Order) => ({ awaiting_advance: 0, in_production: 2, ready: 2, dispatched: 3, delivered: 4, cancelled: -1 })[o.status];

function Portal({ s, q, live }: { s: State; q: Quote; live: boolean }) {
  const e = s.enquiries.find((x) => x.id === q.enquiryId)!;
  const c = s.customers.find((x) => x.id === e.customerId)!;
  const order = s.orders.find((o) => o.enquiryId === e.id && o.quoteId === q.id) ?? (q.status === "accepted" ? s.orders.find((o) => o.enquiryId === e.id) : undefined);
  const calc = calcQuote(q, s.products, s.rules);
  const first = c.name.split(" ")[0];
  const locked = q.status !== "sent" && q.status !== "awaiting_approval" && q.status !== "draft";
  const superseded = q.status === "superseded";
  const deliverBy = e.req.deliverBy ?? addDays(TODAY, s.rules.prepDays + 2);
  const charge = s.rules.premiumPackagingCharge;
  const total = order ? order.total : calc.finalPrice;
  const paid = order ? s.payments.filter((p) => p.orderId === order.id && p.status === "verified" && p.kind !== "refund").reduce((a, p) => a + p.amount, 0) : 0;
  const advance = order ? Math.round((order.total * s.rules.advancePct) / 100) : Math.round((total * s.rules.advancePct) / 100);
  const [payOpen, setPayOpen] = useState(false);

  const setPackaging = (p: Quote["packaging"]) => {
    if (locked || p === q.packaging) return;
    customerUpdateQuote(q.token, { packaging: p, price: p === "premium" ? q.price + charge : Math.max(0, q.price - charge) });
  };

  const kept = q.items.filter((i) => i.customerStatus !== "rejected");
  const changesAsked = q.items.filter((i) => i.customerStatus === "rejected" || i.customerStatus === "replace").length;

  return (
    <Shell name={s.business.name} live={live}>
      {superseded && (
        <div className="mb-4 rounded-2xl bg-warn-soft px-4 py-3 text-[13px] text-warn">
          There&apos;s a newer version of this quote.{" "}
          {(() => {
            const latest = s.quotes.filter((x) => x.enquiryId === e.id && x.status !== "superseded" && x.status !== "draft" && x.status !== "awaiting_approval").at(-1);
            return latest ? <Link href={`${live ? "/quote" : "/q"}/${latest.token}`} className="font-semibold underline">See the latest version →</Link> : <>Ask {s.business.name} for the latest link.</>;
          })()}
        </div>
      )}

      {/* Hero */}
      <section className="relative overflow-hidden rounded-3xl bg-ink p-6 text-white">
        <div className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full bg-accent/40 blur-3xl" />
        <p className="text-[12.5px] text-white/60">For {first}{e.req.recipient ? `'s ${e.req.recipient.toLowerCase()}` : ""}{e.req.occasion ? ` · ${e.req.occasion}` : ""}</p>
        <h1 className="mt-1 font-display text-[30px] font-semibold leading-[1.05] tracking-[-0.03em]">
          Your {calc.itemCount}-gift box, <span className="font-serif font-normal italic text-accent">made by hand</span>
        </h1>
        <div className="mt-5 grid grid-cols-3 gap-2 text-[12px]">
          <div className="rounded-2xl bg-white/10 p-3"><p className="text-white/60">Total</p><p className="mt-0.5 font-display text-[18px] font-semibold">{inr(total)}</p></div>
          <div className="rounded-2xl bg-white/10 p-3"><p className="text-white/60">Gifts</p><p className="mt-0.5 font-display text-[18px] font-semibold">{calc.itemCount}</p></div>
          <div className="rounded-2xl bg-white/10 p-3"><p className="text-white/60">Delivery by</p><p className="mt-0.5 font-display text-[18px] font-semibold">{fmtDate(deliverBy)}</p></div>
        </div>
        <p className="mt-3 text-[11.5px] text-white/60">Includes {q.individuallyWrapped ? "individual wrapping, " : ""}{q.packaging} packaging and shipping{e.req.location ? ` to ${e.req.location}` : ""}.</p>
      </section>

      {/* Tracking */}
      {order && <Tracking order={order} paid={paid} advance={advance} onPay={() => setPayOpen(true)} />}

      {/* Items */}
      <section className="mt-6">
        <div className="mb-3 flex items-end justify-between">
          <h2 className="font-display text-[20px] font-semibold tracking-[-0.02em]">What&apos;s inside</h2>
          {!locked && <p className="text-[11.5px] text-ink-3">Tap to keep, remove or swap</p>}
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {q.items.map((i) => <ItemCard key={i.productId} s={s} q={q} item={i} locked={locked} />)}
        </div>
        {changesAsked > 0 && !locked && (
          <p className="mt-3 rounded-2xl bg-accent-soft px-4 py-3 text-[12.5px] text-accent-ink">
            {changesAsked} change{changesAsked > 1 ? "s" : ""} noted. {s.business.name} will confirm replacements and the final price before preparing.
          </p>
        )}
      </section>

      {/* Packaging */}
      <section className="mt-6">
        <h2 className="mb-3 font-display text-[20px] font-semibold tracking-[-0.02em]">Packaging</h2>
        <div className="grid grid-cols-2 gap-3">
          {(["standard", "premium"] as const).map((p) => (
            <button
              key={p}
              disabled={locked}
              onClick={() => setPackaging(p)}
              className={cx("rounded-2xl border-2 bg-surface p-4 text-left transition disabled:cursor-default", q.packaging === p ? "border-accent" : "border-line hover:border-ink/20")}
            >
              <div className="flex items-center justify-between">
                <span className="text-[22px]">{p === "premium" ? "🎁" : "📦"}</span>
                {q.packaging === p && <CheckCircle2 size={18} className="text-accent" />}
              </div>
              <p className="mt-2 text-[14px] font-semibold capitalize">{p} box</p>
              <p className="text-[12px] text-ink-3">{p === "premium" ? `Rigid gift box, ribbon & tissue${q.packaging === "premium" ? "" : ` · +${inr(charge)}`}` : "Sturdy kraft box with filler"}</p>
            </button>
          ))}
        </div>
      </section>

      {/* Details */}
      <DetailsForm s={s} q={q} />

      {/* Approve */}
      {!order && !superseded && (
        <section className="mt-6 rounded-3xl border border-line bg-surface p-5">
          <div className="flex items-end justify-between">
            <div>
              <p className="text-[12.5px] text-ink-3">{kept.length} items · {q.packaging} packaging</p>
              <p className="font-display text-[28px] font-semibold tracking-[-0.03em]">{inr(total)}</p>
            </div>
            <p className="text-right text-[11.5px] text-ink-3">{s.rules.advancePct}% advance to confirm<br /><b className="text-ink">{inr(advance)}</b></p>
          </div>
          <button
            onClick={() => { if (live) acceptQuoteByToken(q.token); else acceptQuote(q.id); setPayOpen(true); }}
            disabled={live ? q.status !== "sent" : q.status !== "sent" && q.status !== "awaiting_approval"}
            className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-accent text-[15px] font-semibold text-white transition hover:bg-accent-ink active:scale-[0.99] disabled:opacity-40"
          >
            <Check size={18} /> Approve quote
          </button>
          <p className="mt-2 text-center text-[11px] text-ink-3">You can still share photos and details after approving.</p>
        </section>
      )}

      {payOpen && order && paid < advance && (
        <UpiSheet
          amount={advance}
          orderId={order.id}
          business={s.business.name}
          upiId={s.business.upiId}
          claimed={s.payments.some((p) => p.orderId === order.id && p.status === "claimed")}
          onClose={() => setPayOpen(false)}
          onClaim={(ref) => customerClaimPayment(q.token, ref)}
        />
      )}
    </Shell>
  );
}

function ItemCard({ s, q, item, locked }: { s: State; q: Quote; item: Quote["items"][number]; locked: boolean }) {
  const p = s.products.find((x) => x.id === item.productId);
  const [note, setNote] = useState(item.replaceNote ?? "");
  if (!p) return null;
  const st = item.customerStatus;
  const set = (status: "accepted" | "rejected" | "replace", n?: string) => customerUpdateQuote(q.token, { itemStatus: { productId: p.id, status, note: n } });

  return (
    <div className={cx("overflow-hidden rounded-2xl border bg-surface transition", st === "rejected" ? "border-line opacity-60" : st === "replace" ? "border-warn/40" : "border-line")}>
      <div className="flex gap-3 p-3">
        <div className="grid h-16 w-16 shrink-0 place-items-center rounded-xl bg-[linear-gradient(135deg,var(--color-accent-soft),var(--color-bg-2))] text-[30px]">{p.emoji}</div>
        <div className="min-w-0 flex-1">
          <p className={cx("text-[14px] font-semibold leading-tight", st === "rejected" && "line-through")}>{p.name}{item.qty > 1 ? <span className="text-ink-3"> ×{item.qty}</span> : null}</p>
          <div className="mt-1 flex flex-wrap gap-1">
            {p.category === "personalised" && <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[10.5px] font-semibold text-accent-ink">Personalised</span>}
            {p.needsPhoto && <span className="rounded-full bg-bg-2 px-2 py-0.5 text-[10.5px] font-semibold text-ink-2">Uses your photo</span>}
            {st === "rejected" && <span className="rounded-full bg-bad-soft px-2 py-0.5 text-[10.5px] font-semibold text-bad">Removed</span>}
            {st === "replace" && <span className="rounded-full bg-warn-soft px-2 py-0.5 text-[10.5px] font-semibold text-warn">Swap requested</span>}
            {st === "accepted" && <span className="rounded-full bg-ok-soft px-2 py-0.5 text-[10.5px] font-semibold text-ok">Keeping</span>}
          </div>
        </div>
      </div>
      {!locked && (
        <div className="grid grid-cols-3 border-t border-line-2 text-[12px] font-semibold">
          <button onClick={() => set("accepted")} className={cx("flex items-center justify-center gap-1 py-2 hover:bg-bg", st === "accepted" && "bg-ok-soft text-ok")}><Check size={13} /> Keep</button>
          <button onClick={() => set("rejected")} className={cx("flex items-center justify-center gap-1 border-x border-line-2 py-2 hover:bg-bg", st === "rejected" && "bg-bad-soft text-bad")}><X size={13} /> Remove</button>
          <button onClick={() => set("replace", note)} className={cx("flex items-center justify-center gap-1 py-2 hover:bg-bg", st === "replace" && "bg-warn-soft text-warn")}><RotateCcw size={13} /> Swap</button>
        </div>
      )}
      {st === "replace" && !locked && (
        <div className="flex gap-2 border-t border-line-2 p-2">
          <input value={note} onChange={(ev) => setNote(ev.target.value)} placeholder="What would you like instead?" className="h-8 min-w-0 flex-1 rounded-lg border border-line px-2 text-[12.5px] outline-none focus:border-ink/30" />
          <button onClick={() => set("replace", note)} className="rounded-lg bg-ink px-3 text-[12px] font-semibold text-white">Save</button>
        </div>
      )}
    </div>
  );
}

function DetailsForm({ s, q }: { s: State; q: Quote }) {
  const e = s.enquiries.find((x) => x.id === q.enquiryId)!;
  const needsSize = q.items.some((i) => s.products.find((p) => p.id === i.productId)?.needsSize);
  const needsPhoto = q.items.some((i) => s.products.find((p) => p.id === i.productId)?.needsPhoto);
  const [f, setF] = useState<Record<string, string>>({
    "Delivery address": e.req.address ?? "",
    "PIN code": e.req.pin ?? "",
    "Recipient's name": e.req.recipientName ?? "",
    "Personal message": e.req.message ?? "",
    ...(needsSize ? { "Clothing size": e.req.sizes ?? "" } : {}),
  });
  const [photos, setPhotos] = useState(0);
  const [saved, setSaved] = useState(false);
  const received = e.req.photosReceived ?? 0;

  return (
    <section className="mt-6 rounded-3xl border border-line bg-surface p-5">
      <h2 className="font-display text-[20px] font-semibold tracking-[-0.02em]">Make it personal</h2>
      <p className="mt-0.5 text-[12.5px] text-ink-3">Share these once here, so nobody has to chase you on chat.</p>
      {needsPhoto && (
        <label className="mt-4 flex cursor-pointer items-center gap-3 rounded-2xl border-2 border-dashed border-line p-4 hover:border-accent/50">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-accent-soft text-accent-ink"><ImagePlus size={18} /></span>
          <span className="min-w-0 flex-1">
            <span className="block text-[13.5px] font-semibold">{photos ? `${photos} photo${photos > 1 ? "s" : ""} selected` : "Add photos for the personalised gifts"}</span>
            <span className="block text-[11.5px] text-ink-3">{received ? `${received} already received · ` : ""}2–3 clear photos work best. (Demo: files stay on your device.)</span>
          </span>
          <input type="file" accept="image/*" multiple className="sr-only" onChange={(ev) => setPhotos(ev.target.files?.length ?? 0)} />
        </label>
      )}
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {Object.keys(f).map((k) => (
          <label key={k} className={cx("block", (k === "Delivery address" || k === "Personal message") && "sm:col-span-2")}>
            <span className="mb-1 block text-[12px] font-medium text-ink-2">{k}</span>
            {k === "Personal message" ? (
              <textarea rows={2} value={f[k]} onChange={(ev) => setF({ ...f, [k]: ev.target.value })} className="w-full rounded-xl border border-line bg-bg px-3 py-2 text-[13.5px] outline-none focus:border-ink/30 focus:bg-surface" placeholder="Words for the card" />
            ) : (
              <input value={f[k]} onChange={(ev) => setF({ ...f, [k]: ev.target.value })} inputMode={k === "PIN code" ? "numeric" : undefined} className="h-10 w-full rounded-xl border border-line bg-bg px-3 text-[13.5px] outline-none focus:border-ink/30 focus:bg-surface" placeholder={k === "Clothing size" ? "S / M / L / XL" : ""} />
            )}
          </label>
        ))}
      </div>
      <button
        onClick={() => {
          const filled = Object.fromEntries(Object.entries(f).filter(([, v]) => v.trim()));
          customerSubmitDetails(q.token, filled, photos);
          setPhotos(0);
          setSaved(true);
        }}
        className="mt-4 h-11 w-full rounded-2xl bg-ink text-[14px] font-semibold text-white transition hover:bg-[#2b271f]"
      >
        Save details
      </button>
      {saved && <p className="mt-2 flex items-center justify-center gap-1.5 text-[12.5px] font-semibold text-ok"><CheckCircle2 size={14} /> Saved. {s.business.name} has everything they need.</p>}
    </section>
  );
}

function Tracking({ order, paid, advance, onPay }: { order: Order; paid: number; advance: number; onPay: () => void }) {
  const idx = stepIndex(order);
  const advancePaid = order.status !== "awaiting_advance";
  const current = advancePaid ? Math.max(1, idx) : 0;
  return (
    <section className="mt-5 rounded-3xl border border-line bg-surface p-5">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-[18px] font-semibold tracking-[-0.02em]">Order {order.id}</h2>
        <span className="text-[12px] text-ink-3">Deliver by {fmtDate(order.deliverBy)}</span>
      </div>
      <ol className="mt-4 grid grid-cols-5 gap-1">
        {STEPS.map((label, i) => {
          const done = i <= current;
          return (
            <li key={label} className="flex flex-col items-center text-center">
              <div className="relative flex w-full items-center">
                <div className={cx("h-0.5 flex-1", i === 0 ? "bg-transparent" : done ? "bg-accent" : "bg-line")} />
                <span className={cx("grid h-7 w-7 shrink-0 place-items-center rounded-full text-[11px] font-bold", done ? "bg-accent text-white" : "bg-bg-2 text-ink-3", i === current && "ring-4 ring-accent/20")}>
                  {done ? <Check size={13} /> : i + 1}
                </span>
                <div className={cx("h-0.5 flex-1", i === STEPS.length - 1 ? "bg-transparent" : i < current ? "bg-accent" : "bg-line")} />
              </div>
              <span className={cx("mt-1.5 text-[10.5px] leading-tight", done ? "font-semibold text-ink" : "text-ink-3")}>{label}</span>
            </li>
          );
        })}
      </ol>
      {!advancePaid && (
        <button onClick={onPay} className="mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-accent text-[15px] font-semibold text-white hover:bg-accent-ink">
          Pay {inr(advance)} advance to start
        </button>
      )}
      {advancePaid && (
        <div className="mt-4 grid grid-cols-2 gap-2 text-[12.5px]">
          <div className="rounded-2xl bg-ok-soft p-3 text-ok"><p className="flex items-center gap-1 font-semibold"><ShieldCheck size={14} /> Paid {inr(paid)}</p><p className="mt-0.5 opacity-80">Balance {inr(Math.max(0, order.total - paid))} before dispatch</p></div>
          <div className="rounded-2xl bg-bg p-3">
            {order.shipment ? (
              <>
                <p className="flex items-center gap-1 font-semibold"><Truck size={14} /> {order.shipment.carrier}</p>
                <p className="mt-0.5 font-mono text-[11.5px] text-ink-3">AWB {order.shipment.awb} · ETA {fmtDate(order.shipment.eta)}</p>
              </>
            ) : (
              <>
                <p className="flex items-center gap-1 font-semibold"><PackageCheck size={14} /> Being prepared</p>
                <p className="mt-0.5 text-ink-3">Tracking appears here once shipped</p>
              </>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

function UpiSheet({ amount, orderId, business, upiId, claimed, onClose, onClaim }: { amount: number; orderId: string; business: string; upiId?: string; claimed: boolean; onClose: () => void; onClaim: (ref: string) => void }) {
  const [ref, setRef] = useState("");
  const upiLink = upiId ? `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(business)}&am=${amount}&cu=INR&tn=${encodeURIComponent(`Order ${orderId}`)}` : "";
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center" role="dialog" aria-modal="true" aria-label="Pay advance">
      <button aria-label="Close" className="absolute inset-0 bg-ink/40 backdrop-blur-[2px]" onClick={onClose} />
      <div className="relative w-full max-w-[440px] animate-rise rounded-t-3xl bg-surface p-5 shadow-2xl sm:rounded-3xl">
        <p className="text-[12.5px] text-ink-3">Paying {business} · Order {orderId}</p>
        <p className="font-display text-[34px] font-semibold tracking-[-0.03em]">{inr(amount)}</p>
        <p className="text-[12px] text-ink-3">Advance to confirm your order</p>
        {claimed ? (
          <div className="mt-4 rounded-2xl bg-ok-soft px-4 py-3 text-[13px] text-ok">
            <b>Thank you!</b> {business} will check the payment and confirm your order on chat.
          </div>
        ) : upiId ? (
          <>
            <div className="mt-4 flex items-center justify-between rounded-xl border border-line px-3 py-2.5 text-[13px]">
              <span>UPI ID <b className="font-mono">{upiId}</b></span>
              <button type="button" onClick={() => navigator.clipboard.writeText(upiId)} className="flex items-center gap-1 text-[12px] font-semibold text-accent-ink"><Copy size={12} /> Copy</button>
            </div>
            <a href={upiLink} className="mt-2 flex h-11 w-full items-center justify-center rounded-2xl bg-accent text-[14px] font-semibold text-white sm:hidden">Open UPI app</a>
            <label className="mt-3 block text-[12px] font-semibold text-ink-2" htmlFor="utr">UPI reference (UTR), optional</label>
            <input id="utr" value={ref} onChange={(e) => setRef(e.target.value)} placeholder="12-digit number from your UPI app" className="mt-1 h-10 w-full rounded-lg border border-line bg-bg px-3 text-[14px] outline-none focus:border-ink/30" />
            <button onClick={() => onClaim(ref.trim())} className="mt-3 h-12 w-full rounded-2xl bg-ink text-[15px] font-semibold text-white transition hover:bg-[#2b271f]">I&apos;ve paid {inr(amount)}</button>
          </>
        ) : (
          <p className="mt-4 rounded-2xl bg-bg-2 px-4 py-3 text-[13px] text-ink-2">{business} will send you payment details on chat.</p>
        )}
        <button onClick={onClose} className="mt-2 h-10 w-full text-[13px] font-semibold text-ink-3">{claimed ? "Close" : "Pay later"}</button>
      </div>
    </div>
  );
}

