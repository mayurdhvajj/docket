import Link from "next/link";
import { ArrowRight, Info, Lightbulb, TriangleAlert } from "lucide-react";
import { Fragment, type ReactNode } from "react";
import { cx } from "@/components/landing/styles";
import { CodeBlock } from "@/components/docs/CodeBlock";
import { highlight } from "./highlight";

// Shows our docs, written in a small part of Markdown: headings, paragraphs, lists, tables, code and notes.
// Code next to code with `tab=` becomes one block with tabs, and a list of links with a description becomes cards.

const SITE = "https://www.mydocket.store";
export const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
/** Only the words, for search. */
export const plain = (md: string) => md.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/^> \[!\w+\]$/gm, "").replace(/^[|\s-]+$/gm, " ").replace(/[*`|]|^> ?|^- /gm, " ").replace(/\s+/g, " ").trim();

const noCode = (md: string) => md.replace(/```[\s\S]*?```/g, "");
export type Heading = { text: string; id: string; deep: boolean };
/** The headings, for a list of contents. */
export const headings = (md: string): Heading[] => [...noCode(md).matchAll(/^(##|###) (.+)$/gm)].map((m) => ({ text: m[2], id: slug(m[2]), deep: m[1] === "###" }));

export function Inline({ children }: { children: string }) {
  return <>{children.split(/(`[^`]+`|\*\*.+?\*\*|\[[^\]]+\]\([^)]+\))/g).map((p, i) => {
    const link = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(p);
    if (link) {
      const to = link[2].replace(SITE, ""), file = /\.\w+$/.test(to), label = <Inline>{link[1]}</Inline>, look = "font-medium text-ink underline decoration-accent underline-offset-4 hover:decoration-2";
      return to.startsWith("/") && !file ? <Link key={i} href={to} className={look}>{label}</Link> : <a key={i} href={to} className={look}>{label}</a>;
    }
    if (p.length > 2 && p.startsWith("`")) return <code key={i} className={cx("rounded-md border border-line bg-bg-2 px-1.5 py-0.5 text-[0.86em] text-ink", p.length < 26 ? "whitespace-nowrap" : "[overflow-wrap:anywhere]")}>{p.slice(1, -1)}</code>;
    if (p.length > 4 && p.startsWith("**")) return <strong key={i} className="font-semibold text-ink"><Inline>{p.slice(2, -2)}</Inline></strong>;
    return <Fragment key={i}>{p}</Fragment>;
  })}</>;
}
const cells = (row: string) => row.replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
/** "Works now" and the like stand out in a table. */
function Cell({ children: c }: { children: string }) {
  const s = /^\*\*(Works now|Works|Partly works|Not yet|No)\.?\*\*(.*)$/.exec(c);
  if (!s) return <Inline>{c}</Inline>;
  return <><span className={cx("inline-block whitespace-nowrap rounded-full px-2.5 text-[13px] font-medium leading-6", s[1].startsWith("Works") ? "bg-ok-soft text-ok" : s[1] === "Partly works" ? "bg-warn-soft text-warn" : "bg-bg-2 text-ink-2")}>{s[1]}</span>{s[2] && <span className="mt-1 block"><Inline>{s[2].trim()}</Inline></span>}</>;
}

const NOTES = {
  NOTE: { name: "Note", icon: Info, look: "border-line bg-bg-2", tone: "text-ink" },
  TIP: { name: "Tip", icon: Lightbulb, look: "border-ok/25 bg-ok-soft/50", tone: "text-ok" },
  WARNING: { name: "Important", icon: TriangleAlert, look: "border-warn/25 bg-warn-soft/60", tone: "text-warn" },
};
const METHOD: Record<string, string> = { GET: "bg-[#e3edfd] text-[#1d56b0]", POST: "bg-ok-soft text-ok", PATCH: "bg-warn-soft text-warn" };
const CARD = /^- \[([^\]]+)\]\(([^)]+)\): (.+)$/;

export function Markdown({ children }: { children: string }) {
  const out: ReactNode[] = [], lines = children.split("\n");
  for (let i = 0; i < lines.length; ) {
    const l = lines[i], key = i, take = (ok: (s: string) => boolean) => { const got: string[] = []; while (i < lines.length && ok(lines[i])) got.push(lines[i++]); return got; };
    const h = /^(##|###) (.+)$/.exec(l), call = /^`(GET|POST|PATCH) (\/\S+)`$/.exec(l);
    if (l.startsWith("```")) {
      const codes: { code: string; view: ReactNode; label: string; title: string }[] = [];
      for (;;) {
        const [, lang, more] = /^```(\w*) ?(.*)$/.exec(lines[i++])!, tab = /tab=(.+?)(?= title=|$)/.exec(more)?.[1] ?? "", title = /title=(.+)$/.exec(more)?.[1] ?? "";
        const code = take((s) => !s.startsWith("```")).join("\n"); i++;
        codes.push({ code, view: highlight(code, lang), label: tab, title });
        let next = i; while (lines[next] === "") next++;
        if (!tab || !/^```\w* tab=/.test(lines[next] ?? "")) break;
        i = next;
      }
      out.push(<CodeBlock key={key} codes={codes} wrap={/^```text/.test(l)} />);
    } else if (h) {
      const id = slug(h[2]), H = h[1] === "##" ? "h2" : "h3";
      out.push(<H key={key} id={id} className={cx("group scroll-mt-24 font-display font-medium tracking-[-0.02em] text-ink", H === "h2" ? "mt-14 text-[26px] leading-tight first:mt-0" : "mt-9 text-[20px] leading-snug")}><a href={`#${id}`} className="hover:underline hover:decoration-line hover:underline-offset-4">{h[2]}<span aria-hidden className="ml-2 text-ink-3 opacity-0 group-hover:opacity-100">#</span></a></H>); i++;
    } else if (call) {
      out.push(<p key={key} className="flex items-center gap-3 rounded-xl border border-line bg-surface px-3 py-2.5"><b className={cx("rounded-md px-2 text-[12.5px] font-semibold leading-6", METHOD[call[1]])}>{call[1]}</b><code className="min-w-0 text-[14.5px] text-ink [overflow-wrap:anywhere]">{call[2]}</code></p>); i++;
    } else if (l.startsWith("> [!")) {
      const n = NOTES[/^> \[!(\w+)\]/.exec(l)![1] as keyof typeof NOTES]; i++;
      const text = take((s) => s.startsWith(">")).map((s) => s.replace(/^> ?/, "")).join(" ");
      out.push(<aside key={key} className={cx("flex gap-3 rounded-xl border px-4 py-3.5 text-[15.5px] leading-relaxed", n.look)}><n.icon size={18} aria-hidden className={cx("mt-1 shrink-0", n.tone)} /><p className="min-w-0"><strong className={cx("font-semibold", n.tone)}>{n.name}.</strong> <Inline>{text}</Inline></p></aside>);
    } else if (l.startsWith("|")) {
      const [head, , ...rows] = take((s) => s.startsWith("|"));
      out.push(
        <div key={key} tabIndex={0} role="group" aria-label="Table" className="overflow-x-auto rounded-xl border border-line bg-surface">
          <table className="w-full border-collapse text-left text-[15px] leading-snug">
            <thead><tr className="border-b border-line bg-bg-2">{cells(head).map((c, n) => <th key={n} scope="col" className="px-4 py-2.5 text-[14px] font-semibold text-ink">{c ? <Inline>{c}</Inline> : <span className="sr-only">Description</span>}</th>)}</tr></thead>
            <tbody>{rows.map((r, k) => <tr key={k} className="border-b border-line-2 align-top last:border-0">{cells(r).map((c, n) => <td key={n} className="px-4 py-3"><Cell>{c}</Cell></td>)}</tr>)}</tbody>
          </table>
        </div>);
    } else if (CARD.test(l)) {
      const cards = take((s) => CARD.test(s)).map((s) => CARD.exec(s)!);
      out.push(<ul key={key} className="grid gap-3 sm:grid-cols-2">{cards.map(([, name, to, text]) => <li key={to}><Link href={to.replace(SITE, "")} className="group flex h-full flex-col rounded-xl border border-line bg-surface p-4 transition-colors hover:border-ink/40"><span className="flex items-center justify-between gap-2 font-semibold text-ink">{name}<ArrowRight size={16} aria-hidden className="text-ink-3 transition-transform group-hover:translate-x-0.5 group-hover:text-accent" /></span><span className="mt-1 text-[14.5px] leading-snug text-ink-2">{text}</span></Link></li>)}</ul>);
    } else if (/^- /.test(l)) out.push(<ul key={key} className="list-disc space-y-2 pl-5 marker:text-ink-3">{take((s) => /^- /.test(s)).map((s) => <li key={s} className="pl-1"><Inline>{s.slice(2)}</Inline></li>)}</ul>);
    else if (/^\d+\. /.test(l)) out.push(<ol key={key} className="list-decimal space-y-2 pl-5 marker:text-ink-3">{take((s) => /^\d+\. /.test(s)).map((s) => <li key={s} className="pl-1"><Inline>{s.replace(/^\d+\. /, "")}</Inline></li>)}</ol>);
    else if (!l.trim()) i++;
    else out.push(<p key={key}><Inline>{take((s) => !!s.trim() && !/^(#|\||- |\d+\. |```|>)/.test(s)).join(" ")}</Inline></p>);
  }
  return <div className="space-y-5 text-[16px] leading-[1.7] text-ink-2">{out}</div>;
}
