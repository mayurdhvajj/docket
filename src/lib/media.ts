// Photos and recordings made in the browser.

import { useEffect, useRef, useState } from "react";

/** Makes a photo small enough to send, and drops its location data on the way. */
export async function shrink(file: File, most = 1000, quality = 0.75): Promise<Blob> {
  const img = await createImageBitmap(file), scale = Math.min(1, most / Math.max(img.width, img.height));
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(img.width * scale));
  c.height = Math.max(1, Math.round(img.height * scale));
  const g = c.getContext("2d")!;
  g.fillStyle = "#fff";
  g.fillRect(0, 0, c.width, c.height);
  g.drawImage(img, 0, 0, c.width, c.height);
  return new Promise((ok, fail) => c.toBlob((b) => (b ? ok(b) : fail(new Error("no picture"))), "image/jpeg", quality));
}

/** Records from the microphone. `toggle` starts, and stops early. It also stops by itself after `seconds`. */
export function useRecorder(seconds: number, onDone: (b: Blob) => void, onError: (text: string) => void) {
  const [recording, setRecording] = useState(false);
  const recorder = useRef<MediaRecorder | null>(null), gone = useRef(false), done = useRef(onDone), starting = useRef(false);
  useEffect(() => { done.current = onDone; });
  useEffect(() => { gone.current = false; return () => { gone.current = true; recorder.current?.stream.getTracks().forEach((t) => t.stop()); }; }, []);

  async function toggle() {
    if (recorder.current?.state === "recording") return recorder.current.stop();
    if (starting.current) return;
    onError("");
    starting.current = true;
    let stream: MediaStream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch { return onError("Docket can't hear you. Allow the microphone, or type instead."); } finally { starting.current = false; }
    // The person may have left the page while the browser was asking.
    if (gone.current) return stream.getTracks().forEach((t) => t.stop());
    const type = ["audio/webm;codecs=opus", "audio/mp4"].find((t) => MediaRecorder.isTypeSupported(t));
    const r = new MediaRecorder(stream, { ...(type ? { mimeType: type } : {}), audioBitsPerSecond: 32_000 }), parts: Blob[] = [];
    recorder.current = r;
    const stop = setTimeout(() => r.state === "recording" && r.stop(), seconds * 1000);
    r.ondataavailable = (e) => parts.push(e.data);
    r.onstop = () => {
      clearTimeout(stop);
      stream.getTracks().forEach((t) => t.stop());
      if (gone.current) return;
      setRecording(false);
      done.current(new Blob(parts, { type: r.mimeType.split(";")[0] }));
    };
    r.start();
    setRecording(true);
  }
  return { recording, toggle };
}
