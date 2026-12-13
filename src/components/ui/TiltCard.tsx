"use client";

import { useRef, type ReactNode } from "react";

/**
 * Perspective tilt that follows the pointer (fine pointers only). Max ±6°,
 * eased back to rest on leave. Disabled for reduced motion via CSS.
 */
export function TiltCard({ children, max = 6, className = "" }: { children: ReactNode; max?: number; className?: string }) {
  const el = useRef<HTMLDivElement>(null);
  const raf = useRef(0);
  const onMove = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse" || !el.current) return;
    const r = el.current.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(() => {
      if (!el.current) return;
      el.current.style.transform = `perspective(1100px) rotateX(${(-y * max).toFixed(2)}deg) rotateY(${(x * max).toFixed(2)}deg)`;
      el.current.style.setProperty("--glare-x", `${(x + 0.5) * 100}%`);
      el.current.style.setProperty("--glare-y", `${(y + 0.5) * 100}%`);
    });
  };
  const onLeave = () => {
    cancelAnimationFrame(raf.current);
    if (el.current) el.current.style.transform = "";
  };
  return (
    <div
      ref={el}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      className={`relative transition-transform duration-500 ease-[var(--ease-out)] will-change-transform motion-reduce:!transform-none ${className}`}
      style={{ transformStyle: "preserve-3d" }}
    >
      {children}
    </div>
  );
}
