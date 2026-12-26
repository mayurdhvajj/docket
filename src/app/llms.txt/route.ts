import { DOCS, docFile } from "@/lib/docs";
import { plain } from "@/lib/markdown";
import { SITE } from "@/lib/site";
import { doc } from "@/server/docs";

/** A list of the docs for AI assistants. See llmstxt.org. */
export const GET = () => {
  const at = (p: string) => `https://www.${SITE.domain}${p}`;
  return new Response([
    "# Docket", "", "> Order management for small shops that sell in chats and on their own website.", "",
    `Everything in one file: [developers.md](${at("/developers.md")}). The helper for websites: [docket.mjs](${at("/docket.mjs")}).`,
    ...DOCS.flatMap((g) => ["", `## ${g.title}`, "", ...g.pages.map((p) => { const d = doc(p.slug); return `- [${d.title}](${at(docFile(p.slug))}): ${plain(d.lede)}`; })]), "",
  ].join("\n"), { headers: { "content-type": "text/plain; charset=utf-8" } });
};
