"use client";

import { useLayoutEffect, useRef, useState } from "react";

/**
 * Renders children at a fixed design size, scaled to fit the container.
 * On phones it stays at `phone` scale and scrolls sideways instead, so the text is readable. `skip` is how much of the left to start past.
 */
export function ScaledFrame({ width, height, phone = 0, skip = 0, children }: { width: number; height: number; phone?: number; skip?: number; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fit = () => setScale(Math.max(window.innerWidth < 640 ? phone : 0, Math.min(1, el.clientWidth / width)));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [width, phone]);
  useLayoutEffect(() => {
    if (ref.current) ref.current.scrollLeft = skip * scale;
  }, [scale, skip]);
  return (
    <div ref={ref} className="no-scrollbar w-full overflow-x-auto overflow-y-hidden overscroll-x-contain" style={{ height: height * scale }}>
      <div style={{ width: width * scale, height: height * scale }} className="overflow-hidden">
        <div style={{ width, height, transform: `scale(${scale})`, transformOrigin: "top left" }}>{children}</div>
      </div>
    </div>
  );
}
