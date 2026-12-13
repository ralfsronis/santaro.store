"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { fallbackUrl, srcSet } from "@/lib/media";
import { t, type Locale } from "@/lib/i18n/config";
import type { GalleryItem } from "./types";
import { play } from "@/lib/sound";

type Dict = { close: string; prev: string; next: string; details: string; zoom: string };

function darken(hex: string | null, k = 0.28) {
  if (!hex) return "#171512";
  const n = parseInt(hex.slice(1), 16);
  const r = Math.round(((n >> 16) & 255) * k);
  const g = Math.round(((n >> 8) & 255) * k);
  const b = Math.round((n & 255) * k);
  return `rgb(${r} ${g} ${b})`;
}

/**
 * Full-screen viewer: ← → / Esc on keyboard, swipe on touch, pinch or double-tap to zoom,
 * drag to pan while zoomed. The backdrop takes a dark tone of the painting's own colour.
 */
export function Lightbox({ items, index, locale, dict, onClose, onIndex }: { items: GalleryItem[]; index: number; locale: Locale; dict: Dict; onClose: () => void; onIndex: (i: number) => void }) {
  const item = items[index];
  const dialog = useRef<HTMLDivElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [gesturing, setGesturing] = useState(false);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef<{ startDist: number; startZoom: number; startX: number; startY: number; startPan: { x: number; y: number }; moved: boolean; lastTap: number }>({
    startDist: 0,
    startZoom: 1,
    startX: 0,
    startY: 0,
    startPan: { x: 0, y: 0 },
    moved: false,
    lastTap: 0,
  });

  const go = useCallback(
    (d: number) => {
      setZoom(1);
      setPan({ x: 0, y: 0 });
      play("tick");
      onIndex((index + d + items.length) % items.length);
    },
    [index, items.length, onIndex],
  );

  useEffect(() => {
    const prevFocus = document.activeElement as HTMLElement | null;
    closeBtn.current?.focus();
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = "";
      prevFocus?.focus?.();
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight") go(1);
      else if (e.key === "ArrowLeft") go(-1);
      else if (e.key === "Tab" && dialog.current) {
        // focus trap
        const f = dialog.current.querySelectorAll<HTMLElement>("a[href], button");
        const first = f[0];
        const last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [go, onClose]);

  // preload neighbours
  useEffect(() => {
    for (const d of [1, -1]) {
      const n = items[(index + d + items.length) % items.length];
      const img = new Image();
      img.src = fallbackUrl(n.image);
    }
  }, [index, items]);

  const onPointerDown = (e: React.PointerEvent) => {
    (e.target as Element).setPointerCapture?.(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    setGesturing(true);
    const g = gesture.current;
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      g.startDist = Math.hypot(a.x - b.x, a.y - b.y);
      g.startZoom = zoom;
    } else {
      g.startX = e.clientX;
      g.startY = e.clientY;
      g.startPan = pan;
      g.moved = false;
    }
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const g = gesture.current;
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      setZoom(Math.min(4, Math.max(1, (g.startZoom * dist) / g.startDist)));
      g.moved = true;
    } else if (zoom > 1) {
      setPan({ x: g.startPan.x + e.clientX - g.startX, y: g.startPan.y + e.clientY - g.startY });
      g.moved = true;
    } else if (Math.abs(e.clientX - g.startX) > 8) {
      g.moved = true;
    }
  };
  const onPointerUp = (e: React.PointerEvent) => {
    const g = gesture.current;
    const wasPinch = pointers.current.size === 2;
    pointers.current.delete(e.pointerId);
    setGesturing(pointers.current.size > 0);
    if (wasPinch) {
      if (zoom <= 1.02) setPan({ x: 0, y: 0 });
      return;
    }
    const dx = e.clientX - g.startX;
    if (zoom === 1 && Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(e.clientY - g.startY)) {
      go(dx < 0 ? 1 : -1);
      return;
    }
    if (!g.moved) {
      const now = performance.now();
      if (now - g.lastTap < 300) {
        setZoom((z) => (z > 1 ? 1 : 2.2));
        setPan({ x: 0, y: 0 });
        g.lastTap = 0;
      } else g.lastTap = now;
    }
  };

  const title = t(item.title, locale);
  const caption = t(item.caption, locale);

  return (
    <div
      ref={dialog}
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-[90] flex flex-col text-paper"
      style={{ background: darken(item.image.color), transition: "background-color 500ms var(--ease-out)" }}
    >
      <div className="flex items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <p className="meta tabular-nums text-paper/70" aria-live="polite">
          <span key={index} className="pop-in">
            {String(index + 1).padStart(2, "0")}
          </span>{" "}
          / {String(items.length).padStart(2, "0")}
        </p>
        <button ref={closeBtn} type="button" onClick={onClose} className="flex h-11 w-11 items-center justify-center rounded-full bg-paper/10 transition-colors hover:bg-paper/20">
          <span className="sr-only">{dict.close}</span>
          <svg aria-hidden width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M3 3l12 12M15 3L3 15" />
          </svg>
        </button>
      </div>

      <div
        className="relative flex min-h-0 flex-1 touch-none items-center justify-center overflow-hidden px-2 sm:px-16"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onWheel={(e) => {
          if (!e.ctrlKey) return;
          setZoom((z) => Math.min(4, Math.max(1, z - e.deltaY * 0.01)));
        }}
      >
        <picture key={item.slug} className="page-in block h-full w-full">
          <source type="image/avif" srcSet={srcSet(item.image, "avif")} sizes="100vw" />
          <source type="image/webp" srcSet={srcSet(item.image, "webp")} sizes="100vw" />
          <img
            src={fallbackUrl(item.image)}
            alt={t(item.image.alt, locale)}
            draggable={false}
            className="h-full w-full select-none object-contain"
            style={{
              transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
              transition: gesturing ? "none" : "transform 320ms var(--ease-out)",
              cursor: zoom > 1 ? "grab" : "zoom-in",
            }}
          />
        </picture>
        <button
          type="button"
          onClick={() => go(-1)}
          className="absolute left-2 top-1/2 hidden h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-paper/10 transition-colors hover:bg-paper/25 sm:flex"
        >
          <span className="sr-only">{dict.prev}</span>
          <svg aria-hidden width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 4l-6 6 6 6" />
          </svg>
        </button>
        <button
          type="button"
          onClick={() => go(1)}
          className="absolute right-2 top-1/2 hidden h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-paper/10 transition-colors hover:bg-paper/25 sm:flex"
        >
          <span className="sr-only">{dict.next}</span>
          <svg aria-hidden width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M8 4l6 6-6 6" />
          </svg>
        </button>
      </div>

      <div className="flex flex-wrap items-end justify-between gap-4 px-4 pb-5 pt-3 sm:px-6">
        <div>
          <h2 className="display text-[clamp(28px,4vw,48px)]">{title}</h2>
          {(caption || item.year) && (
            <p className="meta mt-1 text-paper/70">
              {[caption, item.year].filter(Boolean).join(" · ")}
            </p>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => go(-1)} className="flex h-11 w-11 items-center justify-center rounded-full bg-paper/10 sm:hidden">
            <span className="sr-only">{dict.prev}</span>
            <span aria-hidden>←</span>
          </button>
          <button type="button" onClick={() => go(1)} className="flex h-11 w-11 items-center justify-center rounded-full bg-paper/10 sm:hidden">
            <span className="sr-only">{dict.next}</span>
            <span aria-hidden>→</span>
          </button>
          <Link href={item.href} className="group flex h-11 items-center gap-2 rounded-full bg-paper px-4 text-soot">
            {dict.details}
            <span aria-hidden className="transition-transform duration-[var(--duration-ui)] ease-[var(--ease-out)] group-hover:translate-x-1">
              →
            </span>
          </Link>
        </div>
      </div>
    </div>
  );
}
