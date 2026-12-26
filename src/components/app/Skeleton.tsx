import type { ReactNode } from "react";
import { cx } from "@/components/landing/styles";
import { LogoMark } from "@/components/Logo";
import { panel } from "./bits";

// What a screen looks like before its data is here. Each one uses the real screen's grid and sizes, so nothing jumps when it arrives.
// They have no words, because they are made ahead of time, before we know the owner's language.

const list = (n: number) => Array.from({ length: n }, (_, i) => i);
/** A grey bar where words or a button will be. */
const Bone = ({ className }: { className: string }) => <span className={cx("block shrink-0 animate-bone bg-line", !className.includes("rounded") && "rounded-md", className)} />;
const Panel = ({ className, children }: { className?: string; children: ReactNode }) => <div className={cx(panel, "p-4 md:p-5", className)}>{children}</div>;
const Loading = ({ children, className }: { children: ReactNode; className?: string }) => <div role="status" className={className}><span className="sr-only">Loading…</span><div aria-hidden className="contents">{children}</div></div>;

/** The sidebar, top bar and phone tabs every screen sits in. `at` is the open one's place in the menu. */
function Frame({ at, children }: { at: number; children: ReactNode }) {
  const item = (i: number, w: string) => <div key={i} className={cx("flex h-9 items-center gap-2.5 rounded-lg px-2.5", i === at && "bg-surface ring-1 ring-line")}><Bone className="h-4 w-4" /><Bone className={cx("h-3.5", w)} /></div>;
  return (
    <Loading className="flex h-dvh flex-col bg-bg md:flex-row">
      <div className="hidden w-[232px] shrink-0 flex-col border-r border-line px-3 py-4 md:flex">
        <div className="flex items-center gap-2 px-2"><LogoMark size={26} /><span className="font-display text-[20px] font-bold tracking-[-0.04em]">docket</span></div>
        <div className="mt-4 flex h-[54px] items-center gap-2.5 rounded-lg border border-line bg-surface px-2.5"><Bone className="h-7 w-7" /><div className="space-y-1.5"><Bone className="h-3.5 w-28" /><Bone className="h-3 w-16" /></div></div>
        <div className="mt-5 flex flex-col gap-0.5">{["w-12", "w-12", "w-14", "w-20", "w-18"].map((w, i) => item(i, w))}<div className="h-8" />{["w-20", "w-32"].map((w, i) => item(i + 5, w))}</div>
        <div className="mt-auto space-y-2.5 rounded-xl border border-line bg-surface p-3"><div className="flex justify-between"><Bone className="h-4 w-14" /><Bone className="h-4 w-20" /></div><Bone className="h-3 w-full" /><Bone className="h-3 w-2/3" /><Bone className="h-1.5 w-full" /></div>
        <div className="mt-2 h-9" />
      </div>
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <div className="flex h-[61px] shrink-0 items-center gap-2 border-b border-line bg-surface px-4 md:h-[75px] md:gap-3 md:px-6">
          <div className="flex-1 space-y-2"><Bone className="h-5 w-32" /><Bone className="h-3 w-52 max-md:hidden" /></div>
          <Bone className="h-9 w-[300px] max-lg:hidden" />{["w-10 md:w-[74px]", "w-10", "w-10 md:w-28"].map((w) => <Bone key={w} className={cx("h-10 rounded-lg", w)} />)}
        </div>
        {children}
      </div>
      <div className="grid h-[57px] shrink-0 grid-cols-5 border-t border-line bg-surface md:hidden">{list(5).map((i) => <div key={i} className="flex flex-col items-center justify-center gap-1.5"><Bone className="h-5 w-5" /><Bone className="h-2.5 w-10" /></div>)}</div>
    </Loading>
  );
}
const Scroll = ({ children }: { children: ReactNode }) => <div className="min-h-0 flex-1 overflow-hidden px-4 py-4 md:px-6 md:py-6">{children}</div>;
const Row = ({ icon, end }: { icon?: boolean; end: string }) => <div className="flex items-center gap-3 py-3">{icon && <Bone className="h-8 w-8 rounded-full" />}<div className="min-w-0 flex-1 space-y-2"><Bone className="h-3.5 w-2/5" /><Bone className="h-3 w-4/5" /></div><Bone className={cx("h-9", end)} /></div>;

export const HomeSkeleton = () => (
  <Frame at={0}><Scroll><div className="mx-auto max-w-6xl space-y-4">
    {list(2).map((i) => <Panel key={i} className="flex flex-wrap items-center gap-3"><div className="min-w-0 flex-1 basis-60 space-y-2"><Bone className="h-4 w-1/3" /><Bone className="h-3.5 w-11/12" /></div><Bone className="h-10 w-full rounded-lg sm:w-36" /></Panel>)}
    <div className="grid grid-cols-2 gap-3 lg:gap-4 xl:grid-cols-4">{list(4).map((i) => <Panel key={i} className="space-y-3"><Bone className="h-3.5 w-24" /><Bone className="h-7 w-16" /><Bone className="h-3 w-4/5" /></Panel>)}</div>
    <div className="grid gap-4 lg:grid-cols-[7fr_5fr]">
      <Panel><div className="flex justify-between"><div className="space-y-2"><Bone className="h-4 w-36" /><Bone className="h-3 w-44" /></div><Bone className="h-6 w-16" /></div><div className="mt-5 flex h-48 items-end gap-1 pl-9">{[30, 45, 25, 60, 40, 70, 35, 55, 80, 50, 65, 45, 90, 75].map((h, i) => <div key={i} className="flex-1 rounded-t-md animate-bone bg-line" style={{ height: `${h}%` }} />)}</div><div className="h-7" /></Panel>
      <Panel><Bone className="h-4 w-40" /><div className="mt-1.5 divide-y divide-line-2">{list(4).map((i) => <Row key={i} icon end="w-16" />)}</div></Panel>
    </div>
  </div></Scroll></Frame>
);

export const InboxSkeleton = () => (
  <Frame at={1}><div className="grid min-h-0 flex-1 lg:grid-cols-[300px_1fr] xl:grid-cols-[320px_1fr]">
    <div className="overflow-hidden border-r border-line bg-surface">
      <div className="flex h-[53px] items-center gap-2 border-b border-line px-2.5"><Bone className="h-8 w-12" /><Bone className="h-8 w-28" /><Bone className="h-8 w-24" /></div>
      {list(8).map((i) => <div key={i} className="flex gap-3 border-b border-line-2 px-3.5 py-3.5"><Bone className="h-10 w-10 rounded-full" /><div className="min-w-0 flex-1 space-y-2"><div className="flex justify-between"><Bone className="h-3.5 w-24" /><Bone className="h-3 w-12" /></div><Bone className="h-3 w-11/12" /><Bone className="h-3 w-1/2" /></div></div>)}
    </div>
    <div className="bg-bg-2 max-lg:hidden" />
  </div></Frame>
);

export const OrdersSkeleton = () => (
  <Frame at={2}><div className="flex min-h-0 flex-1 flex-col">
    <div className="flex shrink-0 items-center gap-2 px-4 pt-4 md:px-6"><Bone className="h-9 w-24 rounded-lg" /><Bone className="h-9 w-32 rounded-lg" /><Bone className="ml-auto h-4 w-36 max-sm:hidden" /></div>
    <div className="grid grid-cols-3 gap-1.5 px-4 pt-3 md:hidden">{list(6).map((i) => <Bone key={i} className="h-[52px] rounded-xl" />)}</div>
    <div className="flex min-h-0 flex-1 gap-3 overflow-hidden px-4 py-4 md:px-6">{[3, 1, 2, 2, 1, 1].map((n, i) => <div key={i} className={`w-[186px] shrink-0 rounded-2xl bg-bg-2 p-2.5 max-md:w-full ${i ? "max-md:hidden" : ""}`}><div className="flex h-6 items-center justify-between px-1"><Bone className="h-3.5 w-20" /><Bone className="h-5 w-7 rounded-full" /></div><div className="mt-2 space-y-2">{list(n).map((k) => <div key={k} className="space-y-2.5 rounded-xl border border-line bg-surface p-3"><Bone className="h-3 w-12" /><Bone className="h-4 w-4/5" /><Bone className="h-3 w-1/2" /><div className="flex justify-between"><Bone className="h-3.5 w-14" /><Bone className="h-3.5 w-14" /></div><Bone className="h-6 w-24 rounded-full" /></div>)}</div></div>)}</div>
  </div></Frame>
);

export const QuotesSkeleton = () => (
  <Frame at={3}><Scroll><div className="mx-auto grid max-w-6xl gap-4 lg:grid-cols-[250px_1fr]">
    <div className="space-y-1.5">{list(4).map((i) => <div key={i} className="space-y-2 rounded-xl border border-line bg-surface p-3 max-lg:hidden"><div className="flex justify-between"><Bone className="h-3 w-12" /><Bone className="h-5 w-20 rounded-full" /></div><Bone className="h-4 w-3/4" /><div className="flex justify-between"><Bone className="h-3 w-20" /><Bone className="h-3.5 w-14" /></div></div>)}<Bone className="h-10 w-full rounded-lg lg:hidden" /></div>
    <div className="grid content-start gap-4 xl:grid-cols-[1fr_310px]">
      <Panel><Bone className="h-5 w-1/2" /><Bone className="mt-2 h-3.5 w-32" /><div className="mt-4 flex gap-2"><Bone className="h-10 w-24 rounded-lg" /><Bone className="h-10 w-28 rounded-lg" /></div><div className="mt-5 divide-y divide-line-2">{list(4).map((i) => <div key={i} className="flex justify-between py-3.5"><Bone className="h-3.5 w-2/5" /><Bone className="h-3.5 w-8" /><Bone className="h-3.5 w-14" /><Bone className="h-3.5 w-14" /></div>)}</div><Bone className="mt-5 h-44 w-full rounded-2xl" /></Panel>
      <div className="space-y-4"><Panel className="space-y-3"><Bone className="h-3.5 w-24" /><Bone className="h-8 w-28" />{list(2).map((i) => <div key={i} className="flex justify-between"><Bone className="h-3.5 w-20" /><Bone className="h-3.5 w-14" /></div>)}<Bone className="h-2.5 w-full rounded-full" /></Panel><Panel className="space-y-3"><Bone className="h-4 w-24" />{list(3).map((i) => <Bone key={i} className="h-3.5 w-4/5" />)}</Panel><Bone className="h-11 w-full rounded-lg" /></div>
    </div>
  </div></Scroll></Frame>
);

export const CatalogueSkeleton = () => (
  <Frame at={4}><Scroll><div className="mx-auto max-w-5xl"><Panel>
    <div className="flex flex-wrap items-start justify-between gap-3"><div className="w-full max-w-xl space-y-2.5"><Bone className="h-4 w-28" /><Bone className="h-3.5 w-full" /><Bone className="h-3.5 w-4/5" /></div><div className="flex gap-2"><Bone className="h-10 w-32 rounded-full" /><Bone className="h-10 w-28 rounded-full" /></div></div>
    <div className="mt-3 divide-y divide-line-2">{list(7).map((i) => <Row key={i} end="w-16" />)}</div>
  </Panel></div></Scroll></Frame>
);

export const RulesSkeleton = () => (
  <Frame at={6}><Scroll><div className="mx-auto max-w-5xl space-y-4">
    <Panel><Bone className="h-4 w-52" /><div className="mt-4 grid gap-3 md:grid-cols-3">{list(3).map((i) => <div key={i} className="space-y-2.5 rounded-xl border border-line p-4"><Bone className="h-4 w-20" /><Bone className="h-3 w-full" /><Bone className="h-3 w-full" /><Bone className="h-3 w-2/3" /></div>)}</div><Bone className="mt-5 h-3.5 w-3/4" /></Panel>
    <Panel><Bone className="h-4 w-24" /><Bone className="mt-2 h-3.5 w-64" /><div className="mt-5 grid grid-cols-2 gap-x-3 gap-y-5 md:grid-cols-4">{list(8).map((i) => <div key={i} className="space-y-2"><Bone className="h-3.5 w-24" /><Bone className="h-11 w-full rounded-xl" /><Bone className="h-3 w-4/5" /></div>)}</div><Bone className="mt-5 h-11 w-28 rounded-full" /></Panel>
  </div></Scroll></Frame>
);

export const AskSkeleton = () => (
  <Frame at={5}><div className="min-h-0 flex-1 px-4 py-5 md:px-6 md:py-6"><div className="mx-auto max-w-3xl"><Bone className="h-3.5 w-full" /><Bone className="mt-2.5 h-3.5 w-2/3" /><div className="mt-6 grid gap-2 sm:grid-cols-2">{list(4).map((i) => <Bone key={i} className="h-12 w-full rounded-xl" />)}</div></div></div><div className="shrink-0 border-t border-line bg-surface px-4 py-3 md:px-6"><div className="mx-auto flex max-w-3xl gap-2"><Bone className="h-11 min-w-0 flex-1 shrink rounded-xl" /><Bone className="h-11 w-16 rounded-full" /></div></div></Frame>
);

export const PlaySkeleton = () => (
  <Frame at={-1}><div className="grid h-[49px] shrink-0 grid-cols-2 items-center border-b border-line xl:hidden">{list(2).map((i) => <Bone key={i} className="mx-auto h-4 w-28" />)}</div><div className="flex min-h-0 flex-1">
    <div className="flex min-h-0 flex-1 justify-center bg-bg-2 xl:p-6"><div className="flex w-full flex-col overflow-hidden bg-bg-2 xl:max-w-[430px] xl:rounded-2xl xl:border xl:border-line">
      <div className="space-y-2.5 border-b border-line bg-surface p-4"><div className="flex gap-1">{list(7).map((i) => <div key={i} className="h-1 flex-1 animate-bone rounded-full bg-line" />)}</div><Bone className="h-4 w-36" /><Bone className="h-3.5 w-11/12" /></div>
      <div className="flex-1" />
      <div className="space-y-2.5 border-t border-line bg-surface p-3"><Bone className="h-9 w-64 rounded-full" /><Bone className="h-11 w-full rounded-full" /></div>
    </div></div>
    <div className="w-[380px] shrink-0 space-y-4 border-l border-line bg-surface p-4 max-xl:hidden"><Bone className="h-3.5 w-48" /><Bone className="h-10 w-full rounded-xl" /><Bone className="h-3 w-full" /><Bone className="h-3 w-4/5" />{list(4).map((i) => <div key={i} className="space-y-2 pt-2"><Bone className="h-3.5 w-24" /><Bone className="h-11 w-full rounded-xl" /></div>)}</div>
  </div></Frame>
);

/** The page a customer opens from WhatsApp to see their price. */
export const CustomerQuoteSkeleton = () => (
  <Loading className="mx-auto max-w-md"><div className="rounded-2xl border border-line bg-surface p-5 sm:p-6"><Bone className="h-4 w-32" /><Bone className="mt-3 h-8 w-48" /><div className="mt-6 divide-y divide-line-2">{list(4).map((i) => <div key={i} className="flex justify-between py-3.5"><Bone className="h-4 w-2/5" /><Bone className="h-4 w-16" /></div>)}</div><Bone className="mt-6 h-12 w-full rounded-full" /></div></Loading>
);

export const FormSkeleton = ({ fields }: { fields: number }) => <Loading className="mt-8 space-y-5">{list(fields).map((i) => <div key={i} className="space-y-2"><Bone className="h-4 w-28" /><Bone className="h-12 w-full rounded-xl" /></div>)}<Bone className="h-12 w-full rounded-full" /></Loading>;
