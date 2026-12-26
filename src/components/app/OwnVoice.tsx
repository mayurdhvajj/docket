"use client";

import { Mic, Play, Square } from "lucide-react";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { btn, cx } from "@/components/landing/styles";
import { Select } from "@/components/Pick";
import { Working } from "@/components/Working";
import { api, sendForm } from "@/lib/client";
import { toWav, useRecorder } from "@/lib/media";
import { LANGUAGES, type Language } from "@/lib/orders";
import { SAMPLES } from "@/lib/voice";
import { panel } from "./bits";
import { useTr } from "@/components/app/Frame";

type State = { demo: boolean; voice: string | null; saved: { id: string; name: string }[] };
const field = "mt-1 block h-11 w-full min-w-0 rounded-xl border border-line bg-bg px-3 text-[16px] font-normal";
const MOST = 15, LEAST = 8;
const HEAR = Object.keys(SAMPLES) as (keyof typeof SAMPLES)[];

/** The voice customers hear in voice replies: the shop's own, or Docket's. */
export function OwnVoice({ ai }: { ai: boolean }) {
  const tr = useTr();
  const [s, setS] = useState<State | null>(null);
  const [adding, setAdding] = useState(false);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [heard, setHeard] = useState<{ url: string; language: string } | null>(null);
  const load = useCallback(() => api<State>("/api/shop/voice").then(setS, (e) => setError((e as Error).message)), []);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => () => { if (heard) URL.revokeObjectURL(heard.url); }, [heard]);

  async function run(what: string, job: () => Promise<void>) {
    setBusy(what); setError("");
    try { await job(); } catch (e) { setError((e as Error).message); }
    setBusy("");
  }
  const hear = (language: (typeof HEAR)[number]) => run(language, async () => {
    const r = await fetch("/api/shop/voice/hear", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ language }) });
    if (!r.ok) throw new Error((await r.json().catch(() => null))?.error ?? "Couldn't play this voice. Please try again.");
    setHeard({ url: URL.createObjectURL(await r.blob()), language });
  });
  const done = (x: State) => { setS(x); setAdding(false); setHeard(null); };

  return (
    <section aria-labelledby="own-voice" className={cx(panel, "p-4 md:p-5")}>
      <h2 id="own-voice" className="text-[17px] font-medium">{tr("Voice for voice notes")}</h2>
      <p className="mt-0.5 text-[14px] text-ink-2">{tr("Customers can hear your own voice when Docket answers with a voice note. You record it once, and it speaks all 11 languages.")}</p>
      {!s ? !error && <p className="mt-4 text-[14px] text-ink-3">{tr("Loading…")}</p> : s.demo ? (
        <p className="mt-4 rounded-xl bg-bg-2 px-3.5 py-3 text-[14px] text-ink-2">{tr("Off in the demo, because anyone can open it. Here, Docket's standard voice answers.")}</p>
      ) : (
        <>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line px-3.5 py-3">
            <p className="text-[15px]"><span className="block text-[13px] text-ink-3">{tr("Speaking now")}</span><span className="font-medium">{s.voice ?? tr("Docket's standard voice")}</span></p>
            <div className="flex flex-wrap gap-2">
              {s.voice && HEAR.map((l) => <button key={l} type="button" onClick={() => hear(l)} disabled={!!busy} className={cx(btn.base, btn.ghost, "h-11 px-4 text-[14px] disabled:opacity-50")}>{busy === l ? <Working>{tr("Speaking…")}</Working> : <><Play size={14} aria-hidden />{tr(LANGUAGES[l])}</>}</button>)}
              {!adding && <button type="button" onClick={() => { setAdding(true); setError(""); }} disabled={!!busy} className={cx(btn.base, s.voice ? btn.ghost : btn.primary, "h-11 px-4 text-[14px] disabled:opacity-50")}>{s.voice ? tr("Change") : tr("Add your voice")}</button>}
              {s.voice && !adding && <button type="button" onClick={() => run("remove", async () => done(await api<State>("/api/shop/voice", "DELETE")))} disabled={!!busy} className="h-11 px-3 text-[14px] text-ink-3 hover:text-bad disabled:opacity-50">{busy === "remove" ? <Working>{tr("Removing…")}</Working> : tr("Remove")}</button>}
            </div>
          </div>
          {heard && <audio key={heard.url} src={heard.url} controls autoPlay aria-label={tr(`Your voice in ${LANGUAGES[heard.language as Language]}`)} className="mt-3 h-11 w-full max-w-md" />}
          {adding && <Add ai={ai} saved={s.saved} onDone={done} onCancel={() => setAdding(false)} />}
        </>
      )}
      {error && <p role="alert" className="mt-3 text-[14px] text-bad">{tr(error)}</p>}
    </section>
  );
}

function Add({ ai, saved, onDone, onCancel }: { ai: boolean; saved: State["saved"]; onDone: (s: State) => void; onCancel: () => void }) {
  const tr = useTr();
  const [from, setFrom] = useState(saved.length ? saved[0].id : "record");
  const [language, setLanguage] = useState<Language>("en-IN"), [name, setName] = useState(""), [agreed, setAgreed] = useState(false);
  const [clip, setClip] = useState<{ wav: Blob; url: string } | null>(null);
  const [busy, setBusy] = useState(false), [error, setError] = useState("");
  const { recording, toggle } = useRecorder(MOST, async (b) => {
    try {
      const wav = await toWav(b, LEAST, MOST);
      if (wav) setClip({ wav, url: URL.createObjectURL(wav) });
      else setError(`That was too short. Read for at least ${LEAST} seconds.`);
    } catch { setError("Docket couldn't use that recording. Please try again."); }
  }, setError, 128_000);
  useEffect(() => () => { if (clip) URL.revokeObjectURL(clip.url); }, [clip]);
  const read = Object.hasOwn(SAMPLES, language) ? SAMPLES[language as keyof typeof SAMPLES].read : null, record = from === "record";

  async function save(e: FormEvent) {
    e.preventDefault();
    setBusy(true); setError("");
    try {
      if (!record) return onDone(await api<State>("/api/shop/voice", "PUT", { id: from, agreed }));
      const f = new FormData();
      f.append("clip", clip!.wav, "voice.wav"); f.append("name", name); f.append("language", language); f.append("agreed", agreed ? "yes" : "");
      onDone(await sendForm<State>("/api/shop/voice", f));
    } catch (x) { setError((x as Error).message); } finally { setBusy(false); }
  }
  return (
    <form onSubmit={save} className="mt-4 space-y-4 border-t border-line pt-4">
      {saved.length > 0 && <label className="block max-w-md text-[14px] font-medium">{tr("Which voice?")}<Select label={tr("Which voice?")} value={from} onChange={(v) => { setFrom(v); setAgreed(false); setError(""); }} options={[...saved.map((v) => ({ value: v.id, label: tr(`${v.name}, saved in your Sarvam account`) })), { value: "record", label: tr("Record a new one") }]} className={cx(field, "!flex")} /></label>}
      {record && (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-[14px] font-medium">{tr("Whose voice is it?")}<input value={name} required maxLength={60} onChange={(e) => setName(e.target.value)} placeholder={tr("Your name")} className={field} /></label>
            <label className="block text-[14px] font-medium">{tr("Language you'll speak")}<Select label={tr("Language you'll speak")} value={language} onChange={(v) => { setLanguage(v); setClip(null); }} options={(Object.entries(LANGUAGES) as [Language, string][]).map(([value, v]) => ({ value, label: tr(v) }))} className={cx(field, "!flex")} /></label>
          </div>
          <div className="rounded-xl bg-bg-2 px-4 py-3.5">
            <p className="text-[13px] text-ink-3">{read ? tr("Read this out, the way you talk to customers") : tr(`Talk to a customer in ${LANGUAGES[language]} for 10 to 15 seconds: greet them, and say their order has started`)}</p>
            {read && <p lang={language} className="mt-1.5 text-[17px] leading-relaxed">{read}</p>}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" onClick={() => { if (!recording) setClip(null); void toggle(); }} disabled={busy || !ai} className={cx(btn.base, "h-11 px-4 text-[14px] disabled:opacity-50", recording ? "bg-bad text-white" : btn.ghost)}>{recording ? <><Square size={14} aria-hidden />{tr("Stop")}</> : <><Mic size={16} aria-hidden />{clip ? tr("Record again") : tr("Record")}</>}</button>
            {recording && <p role="status" className="text-[14px] text-ink-2">{tr(`Recording. It stops by itself after ${MOST} seconds.`)}</p>}
            {clip && <audio src={clip.url} controls aria-label={tr("Your recording")} className="h-11 max-w-full" />}
          </div>
          {!ai && <p className="text-[14px] text-ink-2">{tr("Turn on AI help above first.")}</p>}
        </>
      )}
      <label className="flex items-start gap-3 text-[14px]"><input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-ink" /><span><span className="font-medium">{tr("This is my voice, or this person has agreed to it")}</span><span className="block text-[13px] leading-snug text-ink-3">{tr(`Sarvam AI keeps a copy of the voice so it can speak your replies. ${record ? "Removing it here deletes it there too." : "Removing it here only stops Docket from using it."}`)}</span></span></label>
      <div className="flex items-center gap-3">
        <button disabled={busy || recording || !agreed || (record && (!clip || !name.trim()))} className={cx(btn.base, btn.primary, btn.md, "disabled:opacity-50")}>{busy ? <Working>{record ? tr("Making your voice…") : tr("Saving…")}</Working> : tr("Use this voice")}</button>
        <button type="button" onClick={onCancel} disabled={busy} className="h-11 px-3 text-[14px] text-ink-2 hover:text-ink">{tr("Cancel")}</button>
      </div>
      {error && <p role="alert" className="text-[14px] text-bad">{tr(error)}</p>}
    </form>
  );
}
