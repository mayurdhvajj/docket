import { Fragment, type ReactNode } from "react";
import { cx } from "@/components/landing/styles";
import { CopyCode } from "@/components/site/CopyCode";

// Shows our own guides, written in a small part of Markdown: headings, paragraphs, lists, tables and code.

const SITE = "https://www.mydocket.store";
export const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

function inline(s: string): ReactNode[] {
  return s.split(/(`[^`]+`|\*\*.+?\*\*|\[[^\]]+\]\([^)]+\))/g).map((p, i) => {
    const link = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(p);
    if (link) return <a key={i} href={link[2].replace(SITE, "")}>{link[1]}</a>;
    if (p.length > 2 && p.startsWith("`")) return <code key={i} className={cx("rounded bg-bg-2 px-1.5 py-0.5 text-[0.88em] text-ink", p.length < 26 ? "whitespace-nowrap" : "[overflow-wrap:anywhere]")}>{p.slice(1, -1)}</code>;
    if (p.length > 4 && p.startsWith("**")) return <strong key={i}>{inline(p.slice(2, -2))}</strong>;
    return <Fragment key={i}>{p}</Fragment>;
  });
}
const cells = (row: string) => row.replace(/^\||\|$/g, "").split("|").map((c) => c.trim());

/** The headings, for a list of contents. */
export const headings = (md: string) => [...md.replace(/```[\s\S]*?```/g, "").matchAll(/^## (.+)$/gm)].map((m) => m[1]);

export function Markdown({ children }: { children: string }) {
  const out: ReactNode[] = [], lines = children.replaceAll("\r\n", "\n").split("\n");
  for (let i = 0; i < lines.length; ) {
    const l = lines[i], take = (ok: (s: string) => boolean) => { const got: string[] = []; while (i < lines.length && ok(lines[i])) got.push(lines[i++]); return got; };
    if (l.startsWith("```")) { i++; const code = take((s) => !s.startsWith("```")).join("\n"); i++; out.push(<CopyCode key={i} code={code} wrap={l === "```text"} />); }
    else if (l.startsWith("## ")) { out.push(<h2 key={i} id={slug(l.slice(3))} className="scroll-mt-24">{l.slice(3)}</h2>); i++; }
    else if (/^\|/.test(l)) {
      const [head, , ...rows] = take((s) => s.startsWith("|"));
      out.push(
        <div key={i} className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-[15px] leading-snug">
            <thead><tr className="border-b border-ink">{cells(head).map((c, n) => <th key={n} scope="col" className="py-2.5 pr-5 font-semibold text-ink">{c}</th>)}</tr></thead>
            <tbody>{rows.map((r, k) => <tr key={k} className="border-b border-line align-top">{cells(r).map((c, n) => <td key={n} className="py-2.5 pr-5">{inline(c)}</td>)}</tr>)}</tbody>
          </table>
        </div>);
    } else if (/^- /.test(l)) out.push(<ul key={i}>{take((s) => /^- /.test(s)).map((s) => <li key={s}>{inline(s.slice(2))}</li>)}</ul>);
    else if (/^\d+\. /.test(l)) out.push(<ol key={i}>{take((s) => /^\d+\. /.test(s)).map((s) => <li key={s}>{inline(s.replace(/^\d+\. /, ""))}</li>)}</ol>);
    else if (!l.trim() || l.startsWith("# ")) i++;
    else out.push(<p key={i}>{inline(take((s) => !!s.trim() && !/^(#|\||- |\d+\. |```)/.test(s)).join(" "))}</p>);
  }
  return <>{out}</>;
}
