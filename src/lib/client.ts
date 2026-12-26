// Small helpers shared by the app's screens.

import { useEffect } from "react";
import { leaveTo } from "./leave";
import { when, type Lang } from "./tr";

const POLL_MS = 4000;

async function ask<T>(path: string, init: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, init);
  } catch {
    throw new Error("Couldn't reach Docket. Check your connection.");
  }
  if (res.status === 401) leaveTo("/login");
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.error ?? "Something went wrong. Please try again.");
  return data as T;
}
/** Calls our API. Sends people to log in if their session has ended. */
export const api = <T,>(path: string, method = "GET", body?: unknown) => ask<T>(path, { method, headers: body ? { "content-type": "application/json" } : undefined, body: body ? JSON.stringify(body) : undefined });
/** Sends a form with a file in it. */
export const sendForm = <T,>(path: string, form: FormData) => ask<T>(path, { method: "POST", body: form });
/** Sends one photo, PDF or recording. */
export const upload = <T,>(path: string, file: Blob) => ask<T>(path, { method: "POST", headers: { "content-type": file.type || "application/octet-stream" }, body: file });

/** Runs now and every few seconds, one at a time, and rests while the tab is hidden. */
export function usePoll(run: () => Promise<void>, every = POLL_MS) {
  useEffect(() => {
    let stop = false;
    let timer: ReturnType<typeof setTimeout>;
    const tick = async () => {
      if (!document.hidden) await run();
      if (!stop) timer = setTimeout(tick, every);
    };
    void tick();
    return () => { stop = true; clearTimeout(timer); };
  }, [run, every]);
}

export const dueDay = (d: string, lang: Lang = "en") => when(new Date(d + "T00:00:00"), lang, { day: "numeric", month: "short" });
