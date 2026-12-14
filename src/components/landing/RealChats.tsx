import { ArrowLeft, BadgeCheck, Camera, CheckCheck, Heart, Image as ImageIcon, Mic, MoreVertical, Paperclip, Phone, Play, Smile, Sparkles, Video } from "lucide-react";
import { Em, Reveal, SectionHead } from "./ui";
import { cx } from "./styles";

const wrap = "mx-auto max-w-[1200px] px-5 sm:px-6";

/* ---------- shared phone frame ---------- */

function Handset({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cx("relative w-[300px] shrink-0 rounded-[44px] bg-[#111] p-[9px] shadow-[0_40px_80px_-30px_rgb(30_20_10/0.55),0_0_0_1px_rgb(0_0_0/0.08)]", className)}>
      <div className="relative flex h-[640px] flex-col overflow-hidden rounded-[36px] bg-white">
        <div aria-hidden className="absolute left-1/2 top-2 z-20 h-[22px] w-[86px] -translate-x-1/2 rounded-full bg-[#111]" />
        {children}
      </div>
    </div>
  );
}

function StatusBar({ dark = false }: { dark?: boolean }) {
  return (
    <div className={cx("flex h-9 shrink-0 items-end justify-between px-6 pb-1 text-[12px] font-semibold", dark ? "text-white" : "text-black")}>
      <span>9:41</span>
      <span className="flex items-center gap-1" aria-hidden>
        <span className="flex items-end gap-[2px]">{[4, 6, 8, 10].map((h) => <span key={h} className="w-[3px] rounded-sm bg-current" style={{ height: h }} />)}</span>
        <span className="ml-1 h-[10px] w-[20px] rounded-[3px] border border-current p-[1px]"><span className="block h-full w-3/4 rounded-[1px] bg-current" /></span>
      </span>
    </div>
  );
}

/** A floating note explaining what Docket did. */
function Callout({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cx("absolute z-30 hidden max-w-[210px] items-start gap-2 rounded-2xl border border-line bg-surface px-3.5 py-2.5 text-[12.5px] leading-snug text-ink-2 shadow-float lg:flex", className)}>
      <span className="mt-px grid h-5 w-5 shrink-0 place-items-center rounded-full bg-accent text-white"><Sparkles size={11} /></span>
      <span>{children}</span>
    </div>
  );
}

/* ---------- WhatsApp ---------- */

function WaIn({ children, time }: { children: React.ReactNode; time: string }) {
  return (
    <div className="flex justify-start">
      <div className="relative max-w-[82%] rounded-lg rounded-tl-none bg-white px-2 pb-1 pt-1.5 text-[13px] leading-[1.35] text-[#111b21] shadow-[0_1px_0.5px_rgb(0_0_0/0.13)]">
        {children}
        <span className="float-right ml-2 mt-1.5 text-[10px] text-[#667781]">{time}</span>
      </div>
    </div>
  );
}
function WaOut({ children, time }: { children: React.ReactNode; time: string }) {
  return (
    <div className="flex justify-end">
      <div className="relative max-w-[84%] rounded-lg rounded-tr-none bg-[#d9fdd3] px-2 pb-1 pt-1.5 text-[13px] leading-[1.35] text-[#111b21] shadow-[0_1px_0.5px_rgb(0_0_0/0.13)]">
        {children}
        <span className="float-right ml-2 mt-1.5 flex items-center gap-0.5 text-[10px] text-[#667781]">{time}<CheckCheck size={14} className="text-[#53bdeb]" /></span>
      </div>
    </div>
  );
}

function WhatsAppChat() {
  return (
    <Handset>
      <div className="bg-[#008069] text-white">
        <StatusBar dark />
        <div className="flex items-center gap-2 px-2 pb-2.5 pt-1">
          <ArrowLeft size={20} />
          <span className="grid h-9 w-9 place-items-center rounded-full bg-[#f6c9a8] text-[13px] font-bold text-[#8a3b12]">RM</span>
          <div className="min-w-0 flex-1 leading-tight">
            <p className="truncate text-[15px] font-semibold">Riddhi Mehta</p>
            <p className="text-[11.5px] text-white/80">online</p>
          </div>
          <Video size={19} />
          <Phone size={18} className="mx-1" />
          <MoreVertical size={19} />
        </div>
      </div>
      <div
        className="flex flex-1 flex-col justify-end space-y-1.5 overflow-hidden px-2.5 py-2"
        style={{ backgroundColor: "#efeae2", backgroundImage: "radial-gradient(rgb(0 0 0 / 0.045) 1px, transparent 1px)", backgroundSize: "14px 14px" }}
      >
        <div className="mx-auto w-fit rounded-md bg-white/90 px-2 py-0.5 text-[11px] text-[#54656f] shadow-sm">TODAY</div>
        <WaIn time="10:42">Hii 😊 anniversary mate gift hamper joie che</WaIn>
        <div className="flex justify-start">
          <div className="flex w-[82%] items-center gap-2 rounded-lg rounded-tl-none bg-white px-2 py-2 shadow-[0_1px_0.5px_rgb(0_0_0/0.13)]">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#f6c9a8] text-[11px] font-bold text-[#8a3b12]">RM</span>
            <Play size={18} className="shrink-0 fill-[#54656f] text-[#54656f]" />
            <span className="flex flex-1 items-center gap-[2px]" aria-hidden>
              {[5, 9, 13, 7, 15, 10, 6, 12, 16, 8, 11, 5, 9, 14, 7, 10, 6, 12, 8, 5].map((h, i) => <span key={i} className="w-[2.5px] rounded-full bg-[#8696a0]" style={{ height: h }} />)}
            </span>
            <span className="flex flex-col items-end text-[10px] text-[#667781]"><Mic size={12} className="text-[#53bdeb]" />0:21</span>
          </div>
        </div>
        <WaIn time="10:43">Budget 3500 sudhi, 20 tarikh pehla Surat ma delivery joie 🙏</WaIn>
        <WaOut time="10:44">
          Happy anniversary in advance 🎉 Aa box tamara budget ma perfect che 👇
          <span className="mt-1.5 block overflow-hidden rounded-md bg-[#c9f1c0]">
            <span className="flex h-[74px] items-center justify-center gap-1.5 bg-[linear-gradient(135deg,#ff8a5c,#ffcf9e)] text-[22px]">🎁🕯️🖼️🍫</span>
            <span className="block px-2 py-1.5">
              <span className="block text-[12.5px] font-semibold">Anniversary box · 12 gifts · ₹3,499</span>
              <span className="block text-[11px] text-[#54656f]">docket.in/q/rid20a</span>
            </span>
          </span>
        </WaOut>
        <WaIn time="10:47">Wow 😍 photo frame ma amara 2 photo muki shaksho?</WaIn>
        <WaOut time="10:47">Haa bilkul! Photos aa j link par upload kari do. ₹1,750 advance thi order confirm thai jase ✨</WaOut>
        <WaIn time="10:52">Payment done ✅</WaIn>
      </div>
      <div className="flex items-center gap-1.5 bg-[#efeae2] px-1.5 pb-3 pt-1">
        <div className="flex h-10 flex-1 items-center gap-2 rounded-full bg-white px-3 text-[#8696a0]">
          <Smile size={19} /><span className="flex-1 text-[14px]">Message</span><Paperclip size={18} /><Camera size={18} />
        </div>
        <span className="grid h-10 w-10 place-items-center rounded-full bg-[#00a884] text-white"><Mic size={18} /></span>
      </div>
    </Handset>
  );
}

/* ---------- Instagram ---------- */

function IgIn({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-end gap-1.5">
      <span className="h-6 w-6 shrink-0 rounded-full bg-[linear-gradient(135deg,#c5a3ff,#ff9ec7)]" />
      <div className="max-w-[74%] rounded-[20px] bg-[#efefef] px-3 py-2 text-[13px] leading-[1.35] text-black">{children}</div>
    </div>
  );
}
function IgOut({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className="flex justify-end">
      <div className={cx("max-w-[78%] rounded-[20px] bg-[linear-gradient(160deg,#a033ff,#5b5bff_60%,#3a8bff)] px-3 py-2 text-[13px] leading-[1.35] text-white", className)}>{children}</div>
    </div>
  );
}

function InstagramChat() {
  return (
    <Handset>
      <div className="border-b border-[#efefef] bg-white">
        <StatusBar />
        <div className="flex items-center gap-2.5 px-3 pb-2.5 pt-1 text-black">
          <ArrowLeft size={22} />
          <span className="rounded-full bg-[linear-gradient(45deg,#feda75,#fa7e1e,#d62976,#962fbf)] p-[2px]">
            <span className="block h-8 w-8 rounded-full border-2 border-white bg-[linear-gradient(135deg,#c5a3ff,#ff9ec7)]" />
          </span>
          <div className="min-w-0 flex-1 leading-tight">
            <p className="truncate text-[14.5px] font-semibold">Sneha Kapoor</p>
            <p className="text-[11.5px] text-[#737373]">Active now</p>
          </div>
          <Phone size={20} />
          <Video size={22} className="ml-1" />
        </div>
      </div>
      <div className="flex flex-1 flex-col justify-end space-y-2 overflow-hidden bg-white px-3 py-3">
        <p className="text-center text-[11px] text-[#737373]">Today 4:12 PM</p>
        <div className="flex items-end gap-1.5">
          <span className="h-6 w-6 shrink-0 rounded-full bg-[linear-gradient(135deg,#c5a3ff,#ff9ec7)]" />
          <div className="w-[150px] overflow-hidden rounded-[18px] bg-[#efefef]">
            <div className="relative flex h-[150px] items-center justify-center bg-[linear-gradient(160deg,#ffd9e6,#ffb3cc_50%,#ff8fb3)] text-[44px]">
              🎀
              <span className="absolute left-2 top-2 flex items-center gap-1 text-[10.5px] font-semibold text-white drop-shadow"><span className="h-4 w-4 rounded-full bg-white/70" />yourshop.gifts</span>
              <Play size={22} className="absolute fill-white text-white" />
            </div>
            <p className="px-2.5 py-1.5 text-[11px] text-[#737373]">Reel · Pink hamper 💗</p>
          </div>
        </div>
        <IgIn>How much for this in pink? Need 25 for my sister&apos;s bridal shower 🎀</IgIn>
        <IgOut>Aww congratulations to her! 💕 25 pink boxes come to ₹8,750 (₹350 each), ready in 6 days. Details: docket.in/q/snk25p</IgOut>
        <IgIn>Can you do ₹300 each?</IgIn>
        <IgOut>We can do ₹320 each if you confirm today ✨</IgOut>
        <div className="relative w-fit">
          <IgIn>Deal!! 🥳</IgIn>
          <span className="absolute -bottom-2 left-9 grid h-5 w-5 place-items-center rounded-full border-2 border-white bg-[#efefef]"><Heart size={10} className="fill-[#ff3040] text-[#ff3040]" /></span>
        </div>
        <p className="pt-1 text-right text-[11px] text-[#737373]">Seen</p>
      </div>
      <div className="px-2.5 pb-3 pt-1">
        <div className="flex h-11 items-center gap-2 rounded-full bg-[#efefef] px-1.5 text-[#737373]">
          <span className="grid h-8 w-8 place-items-center rounded-full bg-[#3797f0] text-white"><Camera size={16} /></span>
          <span className="flex-1 text-[14px]">Message...</span>
          <Mic size={20} /><ImageIcon size={20} /><Smile size={20} className="mr-2" />
        </div>
      </div>
    </Handset>
  );
}

/* ---------- section ---------- */

export function RealChats() {
  return (
    <section className="overflow-hidden py-24 sm:py-28">
      <div className={wrap}>
        <SectionHead
          center
          eyebrow="Where your customers already are"
          title={<>They keep chatting. <Em>Docket does the rest.</Em></>}
          lede="No new app for your customers. They message you on WhatsApp or Instagram like always, in Gujarati, Hindi or English. Docket reads every message, prices the order from your costs and drafts the reply. You tap send."
        />
        <div className="flex flex-col items-center justify-center gap-10 md:flex-row md:items-start md:gap-14 lg:gap-24">
          <Reveal className="relative">
            <Callout className="-left-52 top-36">Voice note transcribed from Gujarati: <b className="text-ink">anniversary, ₹3,500, Surat, before the 20th</b></Callout>
            <Callout className="-left-52 top-[330px]">Box built from your catalogue at <b className="text-ok">36% margin</b>. You approved the reply.</Callout>
            <WhatsAppChat />
            <p className="mt-4 flex items-center justify-center gap-1.5 text-[13px] text-ink-3"><BadgeCheck size={14} className="text-[#25d366]" /> WhatsApp Business</p>
          </Reveal>
          <Reveal delay={120} className="relative md:mt-16">
            <Callout className="-right-52 top-40">Reel recognised as your <b className="text-ink">pink hamper</b>, priced for 25 pieces</Callout>
            <Callout className="-right-52 top-[340px]">Counter-offer kept above your <b className="text-ink">25% margin floor</b>: ₹320, not ₹300</Callout>
            <InstagramChat />
            <p className="mt-4 flex items-center justify-center gap-1.5 text-[13px] text-ink-3"><BadgeCheck size={14} className="text-[#d62976]" /> Instagram DMs</p>
          </Reveal>
        </div>
        <p className="mt-10 text-center text-[12.5px] text-ink-3">Illustrative conversations based on real enquiries. Names and details changed.</p>
      </div>
    </section>
  );
}
