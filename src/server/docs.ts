import "server-only";

import { readFileSync } from "node:fs";
import path from "node:path";
import { DOC_PAGES, docFile, docPath, type Found } from "@/lib/docs";
import { headings, plain, slug as anchor } from "@/lib/markdown";

// Read while building. The same files are served as they are, so people and AI assistants read the same text.
const read = (slug: string) => readFileSync(path.join(process.cwd(), "public", docFile(slug)), "utf8").replaceAll("\r\n", "\n").trim();

export type Doc = { title: string; lede: string; body: string; source: string };
/** A page's title, its first paragraph and the rest. */
export function doc(slug: string): Doc {
  const source = read(slug), [head, lede, ...rest] = source.split("\n\n");
  return { title: head.replace(/^# /, ""), lede, body: rest.join("\n\n"), source };
}

/** Every page in one file, for AI assistants. */
export const everything = () => DOC_PAGES.map((p) => read(p.slug)).join("\n\n---\n\n") + "\n";

/** Every page cut at its headings, for search. */
export const searchIndex = (): Found[] => DOC_PAGES.flatMap((p) => {
  const d = doc(p.slug), at = docPath(p.slug), code: string[] = [];
  // a # inside code isn't a heading
  const parts = d.body.replace(/```[\s\S]*?```/g, (c) => `\u0000${code.push(c) - 1}\u0000`).split(/^(?=#{2,3} )/m).map((s) => s.replace(/\u0000(\d+)\u0000/g, (_, n) => code[+n].replace(/^```.*$/gm, "")));
  const intro = parts[0]?.startsWith("#") ? "" : (parts.shift() ?? "");
  return [
    { page: p.name, group: p.group, title: d.title, href: at, text: plain(`${d.lede}\n${intro}`) },
    ...parts.map((s) => { const [h, ...text] = s.split("\n"), title = h.replace(/^#+ /, ""); return { page: p.name, group: p.group, title, href: `${at}#${anchor(title)}`, text: plain(text.join("\n")) }; }),
  ];
});
export { headings };
