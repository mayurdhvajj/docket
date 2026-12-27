import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { ChannelBadge } from "@/components/ChannelBadge";
import { CHANNELS, docPath, STATE, type State } from "@/lib/docs";
import { siteTr } from "@/server/site";
import { cx, section, wrap } from "./styles";
import { SectionHead } from "./ui";

const LOOK: Record<State, string> = { works: "bg-ok-soft text-ok", soon: "bg-bg-2 text-ink-2" };

/** Where orders can come from, and plainly which of those work today. */
export function Channels() {
  const tr = siteTr();
  const rows: { ch: keyof typeof CHANNELS; name: string; now?: string; not?: string }[] = [
    { ch: "website", name: tr("Your website"), now: tr("Orders placed on your website come to Docket. Change a status in Docket and your website shows it too.") },
    { ch: "whatsapp", name: "WhatsApp", now: tr("Docket reads chats, photos and voice notes, fills in the order and replies."), not: tr("Once Meta approves us, we can connect any business.") },
    { ch: "instagram", name: "Instagram", now: tr("Docket reads text messages, fills in the order and replies. It can't open photos or voice notes there yet."), not: tr("Once Meta approves us, we can connect any business.") },
    { ch: "email", name: tr("Email"), not: tr("Docket can't read orders sent by email yet.") },
  ];
  return (
    <section id="channels" className={cx(section, "bg-bg-2")}>
      <div className={wrap}>
        <SectionHead title={tr("Where your orders come from.")} lede={tr("What works today, and what doesn't yet.")} />
        <ul className="grid gap-4 md:grid-cols-2">
          {rows.map(({ ch, name, now, not }) => (
            <li key={ch} className="flex flex-col rounded-2xl border border-line bg-surface p-5 sm:p-6">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                <ChannelBadge ch={ch} size={28} />
                <h3 className="font-display text-[22px] font-medium leading-tight tracking-[-0.02em]">{name}</h3>
                <span className={cx("ml-auto rounded-full px-3 text-[13.5px] font-medium leading-7", LOOK[CHANNELS[ch]])}>{tr(STATE[CHANNELS[ch]])}</span>
              </div>
              {now && <p className="mt-4 text-[16px] leading-relaxed text-ink-2">{now}</p>}
              {not && <p className={cx("text-[16px] leading-relaxed text-ink-2", now ? "mt-2" : "mt-4")}>{not}</p>}
              <Link href={docPath(ch)} className="mt-auto inline-flex min-h-11 items-center gap-1.5 self-start pt-4 text-[15.5px] font-medium underline decoration-accent underline-offset-4">{tr("Read the docs")}<span className="sr-only">, {name}</span><ArrowRight size={16} aria-hidden /></Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
