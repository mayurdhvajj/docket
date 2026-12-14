"use client";

// Client store. Three modes share one API so every screen works unchanged:
//  - demo:   sample data, saved in this browser (localStorage)
//  - live:   your real workspace, loaded from and saved to the server (/api/app/*)
//  - portal: one customer's quote, loaded from the public quote API (/api/public/quote/*)
// Screens call commands through dispatch(): the command runs here at once (instant UI), then the
// server runs the same command and its state replaces ours.

import { useSyncExternalStore } from "react";
import { makeSeed } from "./seed";
import { emptyState } from "./empty";
import { setLiveClock } from "./dates";
import { runCommand, type CommandArgs, type CommandName, type CommandResult } from "./commands";
import type { State } from "./types";

export type StoreMode = "demo" | "live" | "portal";
export type StoreStatus = { mode: StoreMode; ready: boolean; syncing: boolean; error?: string; unauthorized?: boolean; notFound?: boolean };

const KEY = "docket-demo-v4";
const SEED = makeSeed();
let state: State = SEED;
let status: StoreStatus = { mode: "demo", ready: true, syncing: false };
const SERVER_STATUS: StoreStatus = { mode: "demo", ready: false, syncing: false };
let hydrated = false;
let portalToken = "";
let version = 0;
let pending = 0;
let pollTimer: ReturnType<typeof setInterval> | undefined;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((l) => l());
}
function setStatus(patch: Partial<StoreStatus>) {
  status = { ...status, ...patch };
  emit();
}

/* ---------------- demo (localStorage) ---------------- */

function loadDemo() {
  state = SEED;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as State;
      if (parsed.version === SEED.version) state = parsed;
    }
  } catch {
    /* ignore corrupt storage */
  }
}

function hydrate() {
  if (hydrated || typeof window === "undefined") return;
  hydrated = true;
  if (status.mode === "demo") loadDemo();
  window.addEventListener("storage", (e) => {
    if (status.mode === "demo" && e.key === KEY && e.newValue) {
      state = JSON.parse(e.newValue);
      emit();
    }
  });
}

let saveTimer: ReturnType<typeof setTimeout> | undefined;
function persist() {
  if (typeof window === "undefined" || status.mode !== "demo") return;
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => window.localStorage.setItem(KEY, JSON.stringify(state)), 120);
}

/* ---------------- live + portal (server) ---------------- */

const apiBase = () => (status.mode === "portal" ? `/api/public/quote/${encodeURIComponent(portalToken)}` : "/api/app");

async function fetchState(initial = false) {
  if (status.mode === "demo" || (pending && !initial)) return;
  const mode = status.mode;
  try {
    const res = await fetch(`${apiBase()}/state${initial ? "" : `?v=${version}`}`, { cache: "no-store" });
    if (mode !== status.mode) return;
    if (res.status === 401) return setStatus({ unauthorized: true, ready: false });
    if (res.status === 404) return setStatus({ notFound: true, ready: false });
    if (!res.ok) throw new Error(`Server returned ${res.status}`);
    const body = (await res.json()) as { state?: State; version: number; unchanged?: boolean };
    if (pending && !initial) return;
    if (!body.unchanged && body.state) {
      state = body.state;
      version = body.version;
    }
    setStatus({ ready: true, error: undefined });
  } catch (e) {
    setStatus({ error: e instanceof Error ? e.message : "Could not reach the server" });
  }
}

let queue: Promise<void> = Promise.resolve();
function sendCommand(name: string, args: unknown[]) {
  pending++;
  setStatus({ syncing: true });
  const mode = status.mode;
  queue = queue.then(async () => {
    let resync = false;
    try {
      const res = await fetch(`${apiBase()}/command`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name, args }),
      });
      if (res.status === 401) { setStatus({ unauthorized: true }); return; }
      const body = (await res.json().catch(() => ({}))) as { state?: State; version?: number; error?: string };
      if (!res.ok) throw new Error(body.error ?? `Server returned ${res.status}`);
      // Only the reply to the newest change replaces local state, so a slow reply can't undo a newer edit.
      if (mode === status.mode && body.state && pending === 1) {
        state = body.state;
        version = body.version ?? version;
      }
      setStatus({ error: undefined });
    } catch (e) {
      setStatus({ error: e instanceof Error ? e.message : "Change not saved" });
      resync = true;
    } finally {
      pending--;
      setStatus({ syncing: pending > 0 });
    }
    if (resync) await fetchState(true); // show what the server really has
  });
}

function startPolling() {
  clearInterval(pollTimer);
  pollTimer = setInterval(() => {
    if (document.visibilityState === "visible") void fetchState();
  }, 3000);
}

/** Switch the store to demo, live or portal data. Called by each shell on mount. */
export function switchMode(mode: StoreMode, token = "") {
  if (typeof window === "undefined") return;
  if (status.mode === mode && (mode !== "portal" || token === portalToken) && (mode === "demo" || status.ready)) return;
  clearInterval(pollTimer);
  hydrated = true;
  portalToken = token;
  version = 0;
  if (mode === "demo") {
    setLiveClock(false);
    status = { mode, ready: true, syncing: false };
    loadDemo();
    emit();
    return;
  }
  setLiveClock(true);
  state = emptyState();
  status = { mode, ready: false, syncing: false };
  emit();
  void fetchState(true);
  startPolling();
}

/** Re-fetch now (after login, or when the owner presses "Sync"). */
export const refreshNow = () => fetchState(true);

/* ---------------- public API ---------------- */

export function getState() {
  return state;
}

function mutate(fn: (draft: State) => void) {
  const draft = structuredClone(state);
  fn(draft);
  state = draft;
  persist();
  emit();
}

/** Run a command: instantly here, and on the server when live. Returns the command's result. */
export function dispatch<N extends CommandName>(name: N, args: CommandArgs<N>): CommandResult<N> {
  let result!: CommandResult<N>;
  mutate((d) => {
    result = runCommand(d, name, args);
  });
  if (status.mode !== "demo") sendCommand(name, args as unknown[]);
  return result;
}

export function resetDemo() {
  if (status.mode !== "demo") return;
  state = makeSeed();
  if (typeof window !== "undefined") window.localStorage.removeItem(KEY);
  emit();
}

function subscribe(l: () => void) {
  listeners.add(l);
  if (!hydrated) {
    hydrate();
    queueMicrotask(emit);
  }
  return () => listeners.delete(l);
}

/** Read the whole state. Derive slices with useMemo in the component (selectors must not allocate). */
export function useStore(): State {
  return useSyncExternalStore(subscribe, getState, () => SEED);
}
export function useStoreStatus(): StoreStatus {
  return useSyncExternalStore(subscribe, () => status, () => SERVER_STATUS);
}

export { newId } from "./commands";

/** Where the dashboard lives for the current mode: /dashboard (demo) or /app (live). */
export const base = () => (status.mode === "live" ? "/app" : "/dashboard");

/** The customer-facing quote link, as shown in the dashboard. */
export const quoteUrl = (token: string) =>
  status.mode === "live" && typeof window !== "undefined" ? `${window.location.origin}/quote/${token}` : `docket.in/q/${token}`;
/** In-app path of a quote's customer page. */
export const quotePath = (token: string) => `${status.mode === "live" ? "/quote" : "/q"}/${token}`;
