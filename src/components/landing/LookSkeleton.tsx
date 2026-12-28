import type { CSSProperties } from "react";
import { cx, wrap } from "./styles";

export type Look = "classic" | "lively";

// The top of each homepage before it's here, with the real one's sizes, so little moves when it arrives. The switch lands on data-slot.
const Bone = ({ className, style }: { className: string; style?: CSSProperties }) => <span className={cx("block animate-bone rounded-xl bg-[#1a1a18]/12", className)} style={style} />;
const Slot = () => <div data-slot className="h-[54px] w-[180px] shrink-0" />;

export function LookSkeleton({ look, indian }: { look: Look; indian: boolean }) {
  if (look === "classic") return (
    <div className="h-full bg-[#fdfdfc] pt-16">
      <div className={cx(wrap, "flex flex-col items-center pt-6 sm:pt-8")}>
        <Slot />
        <Bone className="mt-9 h-[clamp(40px,7.6vw,92px)] w-[72%] sm:mt-14" />
        <Bone className="mt-3 h-[clamp(40px,7.6vw,92px)] w-[52%]" />
        <Bone className="mt-9 h-5 w-[min(520px,86%)]" /><Bone className="mt-3 h-5 w-[min(400px,64%)]" />
        <div className="mt-8 flex gap-3"><Bone className="h-12 w-40 rounded-full" /><Bone className="h-12 w-36 rounded-full" /></div>
        <Bone className="mt-14 h-[420px] w-full rounded-2xl" />
      </div>
    </div>
  );
  const line = indian ? "h-[clamp(36px,10.4vw,86px)] min-[901px]:h-[clamp(43px,5.5vw,100px)]" : "h-[11.8vw] min-[901px]:h-[clamp(53px,6.4vw,118px)]";
  return (
    <div className="relative h-full bg-[#ffd94f]">
      <div className={cx(wrap, "flex h-full flex-col items-start pt-[5.5rem] min-[901px]:pt-24")}>
        <Slot />
        <div className="my-auto w-full pb-12 max-[900px]:mt-[1.1rem] max-[900px]:mb-0">
          <div className={cx(line, "py-[0.4vw]")}><Bone className="h-full w-[min(84vw,620px)]" /></div><div className={cx(line, "py-[0.4vw]")}><Bone className="h-full w-[min(62vw,460px)]" /></div>
          <div className="mt-6 space-y-3"><Bone className="h-5 w-[min(78vw,540px)]" /><Bone className="h-5 w-[min(72vw,500px)]" /><Bone className="h-5 w-32" /></div>
          <div className="mt-7 flex gap-3"><Bone className="h-12 w-40 rounded-full min-[901px]:h-14" /><Bone className="h-12 w-36 rounded-full min-[901px]:h-14" /></div>
        </div>
      </div>
      <SlipSkeleton />
    </div>
  );
}

/** Where the order slip will hang. The lively homepage shows it too, until the drawing starts. */
export const SlipSkeleton = () => (
  <div aria-hidden className="slip-bone"><b />{[62, 46, 78, 54, 70].map((w) => <span key={w}><i style={{ width: "26%" }} /><i style={{ width: `${w}%` }} /></span>)}</div>
);
