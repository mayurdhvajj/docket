import type { Metadata } from "next";
import { ArrowLeft, ArrowRight } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cx } from "@/components/landing/styles";
import { PageTools, Toc } from "@/components/docs/PageTools";
import { DOC_PAGES, docFile, docPath, STATE } from "@/lib/docs";
import { headings, Inline, Markdown, plain } from "@/lib/markdown";
import { shareImage } from "@/lib/share";
import { doc } from "@/server/docs";

type Props = PageProps<"/developers/[[...slug]]">;
async function find(params: Props["params"]) {
  const name = (await params).slug?.join("/") ?? "", at = DOC_PAGES.findIndex((p) => p.slug === name);
  if (at < 0) notFound();
  return at;
}

export const generateStaticParams = () => DOC_PAGES.map((p) => ({ slug: p.slug ? [p.slug] : [] }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = DOC_PAGES[await find(params)], { title, lede } = doc(slug), full = slug ? `${title} · Docket Docs` : "Docket Docs", description = plain(lede);
  return { title: full, description, openGraph: { ...shareImage("docs"), title: full, description }, alternates: { canonical: docPath(slug), types: { "text/markdown": docFile(slug) } } };
}

export default async function Page({ params }: Props) {
  const at = await find(params), page = DOC_PAGES[at], { title, lede, body, source } = doc(page.slug), toc = headings(body), before = DOC_PAGES[at - 1], after = DOC_PAGES[at + 1];
  return (
    <div className="mx-auto w-full max-w-[1120px] px-5 sm:px-8 xl:grid xl:grid-cols-[minmax(0,1fr)_216px] xl:gap-14">
      <main id="content" tabIndex={-1} className="min-w-0 pb-20 pt-9 outline-none sm:pt-12 xl:max-w-[760px]">
        <p className="flex items-center gap-2 text-[14.5px] font-medium text-accent-ink">{page.group}{page.state && <span className={cx("rounded-full px-2.5 text-[13px] leading-6", page.state === "works" ? "bg-ok-soft text-ok" : "bg-bg-2 text-ink-2")}>{STATE[page.state]}</span>}</p>
        <h1 className="mt-2 font-display text-[clamp(32px,4vw,44px)] font-medium leading-[1.08] tracking-[-0.03em] text-balance">{title}</h1>
        <p className="mt-4 text-[18px] leading-relaxed text-ink-2"><Inline>{lede}</Inline></p>
        <PageTools source={source} file={docFile(page.slug)} />
        <article className="mt-10 border-t border-line pt-10"><Markdown>{body}</Markdown></article>
        <nav aria-label="Next and previous page" className="mt-16 grid gap-3 border-t border-line pt-8 sm:grid-cols-2">
          {before && <Link href={docPath(before.slug)} className="rounded-xl border border-line bg-surface p-4 hover:border-ink/40"><span className="flex items-center gap-1.5 text-[13.5px] text-ink-3"><ArrowLeft size={14} aria-hidden />Previous</span><span className="mt-1 block font-medium">{before.name}</span></Link>}
          {after && <Link href={docPath(after.slug)} className="rounded-xl border border-line bg-surface p-4 text-right hover:border-ink/40 sm:col-start-2"><span className="flex items-center justify-end gap-1.5 text-[13.5px] text-ink-3">Next<ArrowRight size={14} aria-hidden /></span><span className="mt-1 block font-medium">{after.name}</span></Link>}
        </nav>
        <p className="mt-8 text-[14.5px] text-ink-3">Something wrong or unclear? <Link href="/contact" className="font-medium text-ink underline decoration-accent underline-offset-4">Write to us</Link>.</p>
      </main>
      <div className="hidden xl:block"><div className="sticky top-16 max-h-[calc(100dvh-4rem)] overflow-y-auto pb-8 pt-12"><Toc items={toc} /></div></div>
    </div>
  );
}
