// A live call with a Sarvam voice agent: sends the microphone, plays what comes back.
// Written against the message format of Sarvam's own web package. That package also installs desktop sound libraries and a second copy of Node, which a website doesn't need.

export type CallState = "connecting" | "listening" | "looking" | "speaking";
type Said = { role: "user" | "assistant"; text: string };
type Handlers = { onState: (s: CallState) => void; onSaid: (s: Said) => void; /** `problem` is null when the call simply ended. */ onEnd: (problem: string | null) => void };
export type Call = { stop: () => void; mute: (on: boolean) => void; /** Stops what is being said, without ending. */ hush: () => void; /** How loud it is now, from 0 to 1: the assistant while it speaks, otherwise the microphone. */ level: () => number };

const IN = 16_000, OUT = 22_050, CHUNK = 480; // 30 ms of sound at a time
const CAPTURE = `registerProcessor("capture", class extends AudioWorkletProcessor { process(i) { const c = i[0]?.[0]; if (c) this.port.postMessage(c.slice(0)); return true; } });`;

const toText = (b: Uint8Array) => { let s = ""; for (const x of b) s += String.fromCharCode(x); return btoa(s); };
function toSound(text: string): Float32Array<ArrayBuffer> {
  let b = Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
  if (b.length > 44 && String.fromCharCode(...b.subarray(0, 4)) === "RIFF") b = b.slice(44);
  const v = new DataView(b.buffer), out = new Float32Array(b.length >> 1);
  for (let i = 0; i < out.length; i++) out[i] = v.getInt16(i * 2, true) / 32768;
  return out;
}

/** Must start from a press. Asks for the microphone first, so saying no to it doesn't use up a call. */
export async function startCall(open: () => Promise<{ url: string; code: string; seconds: number; facts: string }>, on: Handlers): Promise<Call> {
  const ctx = new AudioContext();
  let mic: MediaStream | null = null, ws: WebSocket | null = null, over = false, muted = false, state = "", next = 0;
  let quiet: ReturnType<typeof setTimeout> | undefined, limit: ReturnType<typeof setTimeout> | undefined;
  const playing = new Set<AudioBufferSourceNode>();
  const set = (s: CallState) => { if (!over && s !== state) { state = s; on.onState(s); } };
  const end = (problem: string | null = null) => {
    if (over) return;
    over = true;
    clearTimeout(quiet); clearTimeout(limit);
    mic?.getTracks().forEach((t) => t.stop());
    ws?.close();
    void ctx.close();
    on.onEnd(problem);
  };
  const send = (type: string, more: object) => { if (ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ type, origin: "client", timestamp: Date.now() / 1000, ...more })); };
  const heard = ctx.createAnalyser(), told = ctx.createAnalyser(), wave = new Uint8Array(heard.fftSize = told.fftSize = 512);
  const level = () => {
    if (over || (muted && state !== "speaking")) return 0;
    (state === "speaking" ? told : heard).getByteTimeDomainData(wave);
    return Math.min(1, Math.sqrt(wave.reduce((s, x) => s + ((x - 128) / 128) ** 2, 0) / wave.length) * 4);
  };
  const hush = () => { for (const p of playing) p.stop(); playing.clear(); next = 0; clearTimeout(quiet); };
  const call: Call = { stop: () => end(), mute: (x) => { muted = x; }, hush: () => { hush(); set("listening"); }, level };

  set("connecting");
  try {
    void ctx.resume();
    try { mic = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); }
    catch { throw new Error("Docket can't hear you. Allow the microphone, or type instead."); }
    const file = URL.createObjectURL(new Blob([CAPTURE], { type: "application/javascript" }));
    await ctx.audioWorklet.addModule(file).finally(() => URL.revokeObjectURL(file));
    const { url, code, seconds, facts } = await open();
    if (over) return call;

    // Microphone: brought down to 16,000 samples a second and sent in small pieces.
    const source = ctx.createMediaStreamSource(mic), tap = new AudioWorkletNode(ctx, "capture"), silent = ctx.createGain(), step = ctx.sampleRate / IN;
    let at = 0, last = 0, ready = false, piece = new DataView(new ArrayBuffer(CHUNK * 2)), n = 0;
    tap.port.onmessage = ({ data }: MessageEvent<Float32Array>) => {
      if (ws?.readyState !== WebSocket.OPEN || over) return;
      for (; at < data.length; at += step) {
        const i = Math.floor(at), a = i ? data[i - 1] : last, x = muted ? 0 : a + (data[i] - a) * (at - i);
        piece.setInt16(n++ * 2, Math.max(-1, Math.min(1, x)) * 32767, true);
        if (n === CHUNK) { send("client.media.audio_chunk", { audio_base64: toText(new Uint8Array(piece.buffer)), format: "audio/wav", sample_rate: IN }); piece = new DataView(new ArrayBuffer(CHUNK * 2)); n = 0; }
      }
      at -= data.length;
      last = data[data.length - 1];
    };
    silent.gain.value = 0;
    source.connect(heard);
    told.connect(ctx.destination);
    source.connect(tap).connect(silent).connect(ctx.destination);

    /** Back to listening once everything received has been heard. */
    const settle = (then: () => void) => { clearTimeout(quiet); quiet = setTimeout(then, Math.max(0, next - ctx.currentTime) * 1000 + 200); };
    const play = (sound: Float32Array<ArrayBuffer>) => {
      if (!sound.length) return;
      const b = ctx.createBuffer(1, sound.length, OUT), s = ctx.createBufferSource();
      b.copyToChannel(sound, 0);
      s.buffer = b;
      s.connect(told);
      s.onended = () => playing.delete(s);
      playing.add(s);
      next = Math.max(next, ctx.currentTime);
      s.start(next);
      next += b.duration;
      set("speaking");
      settle(() => set("listening"));
    };

    ws = new WebSocket(url);
    const wait = setTimeout(() => { if (!ready) end("The call couldn't connect. Please try again."); }, 15_000);
    // Sarvam says it's connected only once it hears the microphone, so sound is sent from the start, not after "connected".
    ws.onopen = () => send("client.action.interaction_start", { agent_variables: { docket_call: code, shop_today: facts } });
    ws.onmessage = (e) => {
      if (over || typeof e.data !== "string") return;
      let m: { type?: string; event_id?: string; audio_base64?: string; role?: string; content?: string };
      try { m = JSON.parse(e.data); } catch { return; }
      const kind = m.type?.split(".").at(-1);
      if (kind === "ping") send("client.system.pong", { event_id: m.event_id });
      else if (kind === "interaction_connected") { ready = true; clearTimeout(wait); set("listening"); limit = setTimeout(() => end(), seconds * 1000); }
      else if (kind === "audio_chunk" && m.audio_base64) play(toSound(m.audio_base64));
      else if (kind === "user_interrupt") { hush(); set("listening"); }
      else if (kind === "tool_call" && state !== "speaking") set("looking");
      else if (kind === "transcription" && m.content?.trim()) on.onSaid({ role: m.role === "user" ? "user" : "assistant", text: m.content.trim() });
      else if (kind === "interaction_end") settle(() => end());
    };
    // Anything still being said is heard first.
    ws.onclose = () => { clearTimeout(wait); if (ready) settle(() => end()); else end("The call couldn't connect. Please try again."); };
  } catch (e) {
    end((e as Error).message || "The call couldn't start. Please try again.");
  }
  return call;
}
