"use client";

import { useEffect, useRef, useState } from "react";

/** True once the element is about to scroll into view. Used to hold back heavy or third-party code until it's needed. */
export function useNear<T extends HTMLElement>(margin = "500px") {
  const ref = useRef<T>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        setNear(true);
        io.disconnect();
      },
      { rootMargin: margin },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [margin]);
  return [ref, near] as const;
}
