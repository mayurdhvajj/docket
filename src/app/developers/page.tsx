import type { Metadata } from "next";
import { readFileSync } from "node:fs";
import path from "node:path";
import { PageShell, Prose } from "@/components/site/PageShell";
import { headings, Markdown, slug } from "@/lib/markdown";

export const metadata: Metadata = {
  title: "Connect a website · Docket", description: "Send your website's orders to Docket and show every status change on your website. With a guide AI assistants can follow.",
  alternates: { types: { "text/markdown": "/developers.md" } },
};

// The same file is served as it is at /developers.md, so people and AI assistants read the same guide.
const GUIDE = readFileSync(path.join(process.cwd(), "public", "developers.md"), "utf8");

export default function Page() {
  return (
    <PageShell eyebrow="For developers" title="Connect a website to Docket" lede={<p>Working with an AI assistant? Give it <a href="/developers.md" className="font-medium text-ink underline decoration-accent underline-offset-4">this guide as plain text</a>.</p>}>
      <nav aria-label="On this page" className="mb-10 border-y border-line py-4">
        <ul className="grid gap-x-8 sm:grid-cols-2">{headings(GUIDE).map((h) => <li key={h}><a href={`#${slug(h)}`} className="block py-1.5 text-[15px] text-ink-2 hover:text-ink">{h}</a></li>)}</ul>
      </nav>
      <Prose><Markdown>{GUIDE}</Markdown></Prose>
    </PageShell>
  );
}
