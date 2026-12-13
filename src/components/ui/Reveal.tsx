"use client";

import { useEffect, useRef, useState, type ElementType, type ReactNode } from "react";
import { useMediaQuery } from "@/lib/use-client";

type Props = {
  as?: ElementType;
  className?: string;
  children: ReactNode;
};

/**
 * Marks its subtree as revealed once it scrolls into view. React owns the
 * data-revealed attribute, so server HTML and hydration always agree; the
 * hidden state only applies under `.js` (set before paint), so no-JS visitors
 * see everything.
 */
export function Reveal({ as: Tag = "div", className, children }: Props) {
  const ref = useRef<HTMLElement>(null);
  const [seen, setSeen] = useState(false);
  const reduced = useMediaQuery("(prefers-reduced-motion: reduce)");
  const shown = seen || reduced;

  useEffect(() => {
    const el = ref.current;
    if (!el || shown) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e?.isIntersecting) {
          setSeen(true);
          io.disconnect();
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.05 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [shown]);

  return (
    <Tag ref={ref} className={className} data-reveal="" data-revealed={shown ? "" : undefined}>
      {children}
    </Tag>
  );
}
