export const inr = (n: number) => (n < 0 ? "−" : "") + "₹" + Math.round(Math.abs(n)).toLocaleString("en-IN");
export const pct = (n: number, digits = 1) => (Number.isFinite(n) ? n.toFixed(digits) : "0") + "%";
export const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(" ");
export const plural = (n: number, one: string, many = one + "s") => `${n} ${n === 1 ? one : many}`;
export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .map((s) => s[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
/** Round a price down to a friendly x99 ending, e.g. 5000 -> 4999. */
export const friendlyPrice = (n: number) => (n >= 200 ? Math.floor((n + 1) / 100) * 100 - 1 : Math.round(n));
