// The demo runs on a fixed "today" (deterministic and safe for static prerendering).
// The live workspace switches to the real clock in India time with setLiveClock().
export const DEMO_TODAY = "2026-12-14";
export const DEMO_NOW = "2026-12-14T11:05";
export let TODAY = DEMO_TODAY;
export let NOW = DEMO_NOW;
export let LIVE_CLOCK = false;

/** Current India time as "YYYY-MM-DDTHH:MM". */
export function istNow(d = new Date()) {
  const t = new Date(d.getTime() + 330 * 60_000);
  return t.toISOString().slice(0, 16);
}
export function setLiveClock(on: boolean) {
  LIVE_CLOCK = on;
  if (on) tickClock();
  else { TODAY = DEMO_TODAY; NOW = DEMO_NOW; }
}
/** Refresh TODAY/NOW from the real clock (live mode only). */
export function tickClock() {
  if (!LIVE_CLOCK) return;
  NOW = istNow();
  TODAY = NOW.slice(0, 10);
}

const toUTC = (d: string) => {
  const [y, m, day] = d.slice(0, 10).split("-").map(Number);
  return Date.UTC(y, m - 1, day);
};
export const addDays = (d: string, n: number) => new Date(toUTC(d) + n * 864e5).toISOString().slice(0, 10);
export const daysBetween = (a: string, b: string) => Math.round((toUTC(b) - toUTC(a)) / 864e5); // b - a

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export const MONTH_NAMES = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];

export function fmtDate(d?: string, opts: { year?: boolean; dow?: boolean } = {}) {
  if (!d) return "—";
  const t = new Date(toUTC(d));
  const s = `${t.getUTCDate()} ${MONTHS[t.getUTCMonth()]}${opts.year ? " " + t.getUTCFullYear() : ""}`;
  return opts.dow ? `${DOW[t.getUTCDay()]}, ${s}` : s;
}
export function fmtTime(dt?: string) {
  if (!dt) return "";
  const date = dt.slice(0, 10);
  const time = dt.slice(11, 16);
  if (date === TODAY) return time;
  if (daysBetween(date, TODAY) === 1) return "Yesterday";
  return fmtDate(date);
}
export function relDays(d: string) {
  const n = daysBetween(TODAY, d);
  if (n === 0) return "today";
  if (n === 1) return "tomorrow";
  if (n === -1) return "yesterday";
  return n > 0 ? `in ${n} days` : `${-n} days ago`;
}
export const dowIndex = (d: string) => new Date(toUTC(d)).getUTCDay();
export const DOW_NAMES = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
