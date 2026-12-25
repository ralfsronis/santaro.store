"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { useClientValue, useMediaQuery } from "@/lib/use-client";
import { play } from "@/lib/sound";
import { loadImage, measureWordmark, paintWorld } from "./paint";
import type { LensShared, Phase } from "./LensScene";

const LensScene = dynamic(() => import("./LensScene"), { ssr: false });

export type World = { key: string; label: string; src: string; thumb: string; focal: [number, number] };
type Dict = {
  lensLine: string;
  insideLine: string;
  dive: string;
  back: string;
  worlds: string;
  gallery: string;
  about: string;
  dragHint: string;
  sceneLabel: string;
};
type Props = { artistName: string; role: string; worlds: World[]; dict: Dict; galleryHref: string; aboutHref: string };

let webgl2: boolean | undefined;
function supportsWebGL2() {
  if (webgl2 !== undefined) return webgl2;
  try {
    webgl2 = Boolean(document.createElement("canvas").getContext("webgl2"));
  } catch {
    webgl2 = false;
  }
  return webgl2;
}

// where the cherry floats before the visitor moves (NDC); the CSS lens uses the same spot
const START = { x: 0.32, y: 0.06 };

export function LensHero({ artistName, role, worlds, dict, galleryHref, aboutHref }: Props) {
  const hero = useRef<HTMLElement>(null);
  const wordmark = useRef<HTMLHeadingElement>(null);
  const world = useRef<HTMLCanvasElement>(null);
  const galleryLink = useRef<HTMLAnchorElement>(null);
  const diveButton = useRef<HTMLButtonElement>(null);
  const keyboard = useRef(false); // last interaction was the keyboard → show focus rings when focus moves
  const shared = useRef<LensShared>({ tx: START.x, ty: START.y, pointer: false, phase: "lens", t0: 0, version: 0, reduced: false });

  const webgl = useClientValue(supportsWebGL2);
  const reduced = useMediaQuery("(prefers-reduced-motion: reduce)");
  const touch = useMediaQuery("(hover: none)");
  const [phase, setPhase] = useState<Phase>("lens");
  const [index, setIndex] = useState(0);
  const [painted, setPainted] = useState(false);
  const [load3d, setLoad3d] = useState(false);
  const [sceneReady, setSceneReady] = useState(false);
  const [worldCanvas, setWorldCanvas] = useState<HTMLCanvasElement | null>(null);
  const use3d = Boolean(webgl) && load3d;
  useEffect(() => {
    shared.current.reduced = reduced;
  }, [reduced]);

  // paint the current world (again on resize and once the display font is in)
  const paint = useCallback(async () => {
    const h = hero.current;
    const w = wordmark.current;
    const c = world.current;
    if (!h || !w || !c) return;
    const item = worlds[index];
    const [img] = await Promise.all([loadImage(item.src), document.fonts?.ready]);
    await document.fonts?.load(`400 64px "Archivo Black"`).catch(() => undefined);
    paintWorld(c, img, measureWordmark(h, w), Math.min(window.devicePixelRatio || 1, 2), item.focal);
    shared.current.version++;
    setPainted(true);
  }, [index, worlds]);

  useEffect(() => {
    void paint();
    let t = 0;
    const onResize = () => {
      clearTimeout(t);
      t = window.setTimeout(() => void paint(), 120);
    };
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      clearTimeout(t);
    };
  }, [paint]);

  // warm the other worlds once idle, and only then fetch three.js (keeps first paint light)
  useEffect(() => {
    const idle = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 600));
    const id = idle(() => {
      worlds.forEach((w) => void loadImage(w.src).catch(() => undefined));
      setLoad3d(true);
    });
    return () => (window.cancelIdleCallback ?? clearTimeout)(id as number);
  }, [worlds]);

  useEffect(() => {
    if (world.current) setWorldCanvas(world.current);
  }, []);

  // pointer → target. Mouse: follow freely. Touch: drag the cherry with a finger.
  useEffect(() => {
    const h = hero.current;
    if (!h) return;
    const lens = h.style;
    let raf = 0;
    let cx = START.x;
    let cy = START.y;
    let dragging = false;
    const set = (e: PointerEvent) => {
      const r = h.getBoundingClientRect();
      shared.current.tx = ((e.clientX - r.left) / r.width) * 2 - 1;
      shared.current.ty = -(((e.clientY - r.top) / r.height) * 2 - 1);
      shared.current.pointer = true;
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "mouse" || dragging) set(e);
    };
    const onDown = (e: PointerEvent) => {
      if (e.pointerType === "mouse") return;
      if ((e.target as Element).closest("a,button,input,label")) return;
      dragging = true;
      set(e);
    };
    const onUp = () => (dragging = false);
    // CSS lens (no WebGL): ease the mask towards the target
    const tick = () => {
      const s = shared.current;
      cx += (s.tx - cx) * 0.14;
      cy += (s.ty - cy) * 0.14;
      lens.setProperty("--lx", `${((cx + 1) / 2) * 100}%`);
      lens.setProperty("--ly", `${((1 - cy) / 2) * 100}%`);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    window.addEventListener("pointermove", onMove, { passive: true });
    h.addEventListener("pointerdown", onDown);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      h.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
  }, []);

  useEffect(() => {
    const onKey = () => (keyboard.current = true);
    const onPointer = () => (keyboard.current = false);
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onPointer);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onPointer);
    };
  }, []);

  const dive = () => {
    if (phase !== "lens") return;
    play("tick");
    const s = shared.current;
    if (use3d && sceneReady) {
      s.phase = "diving";
      s.t0 = performance.now();
      s.onCovered = () => {
        s.phase = "inside";
        setPhase("inside");
      };
      setPhase("diving");
    } else {
      // CSS lens: the mask grows to fill the screen
      setPhase("diving");
      window.setTimeout(() => setPhase("inside"), reduced ? 0 : 900);
    }
  };

  const back = () => {
    if (phase !== "inside") return;
    const s = shared.current;
    if (use3d && sceneReady) {
      s.phase = "returning";
      s.t0 = performance.now();
      s.onReturned = () => {
        s.phase = "lens";
        setPhase("lens");
      };
      setPhase("returning");
    } else {
      setPhase("returning");
      window.setTimeout(() => setPhase("lens"), reduced ? 0 : 700);
    }
  };

  // move focus with the scene so keyboard users aren't left on a vanished button
  const prevPhase = useRef<Phase>("lens");
  useEffect(() => {
    const was = prevPhase.current;
    prevPhase.current = phase;
    if (phase === "inside" && was === "diving") galleryLink.current?.focus({ preventScroll: true, focusVisible: keyboard.current } as FocusOptions);
    if (phase === "lens" && was === "returning") diveButton.current?.focus({ preventScroll: true, focusVisible: keyboard.current } as FocusOptions);
  }, [phase]);

  useEffect(() => {
    if (phase !== "inside") return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && back();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const inside = phase === "inside";
  const live3d = use3d && sceneReady;
  // the 2D world canvas: hidden behind the WebGL lens, CSS-masked without WebGL, full-screen inside
  const worldMode = live3d ? (inside ? "full" : "hidden") : phase === "diving" || inside ? "full" : "lens";

  return (
    <section
      ref={hero}
      aria-label={dict.sceneLabel}
      data-phase={phase}
      className="lens-hero relative h-[100svh] min-h-[480px] select-none overflow-hidden"
      style={{ "--lx": `${((START.x + 1) / 2) * 100}%`, "--ly": `${((1 - START.y) / 2) * 100}%` } as CSSProperties}
    >
      {/* haze */}
      <div aria-hidden className="absolute inset-0 bg-[radial-gradient(120%_80%_at_50%_42%,#ffffff_0%,#f4f2ee_55%,#e9e5de_100%)]" />

      {/* the wordmark, faint — the lens shows it painted on the wall */}
      <h1
        ref={wordmark}
        aria-label={artistName}
        className="display lens-wordmark pointer-events-none absolute inset-x-0 top-1/2 -translate-y-[54%] text-center text-[clamp(64px,12.4vw,320px)] leading-[0.86] text-soot/[0.08] blur-[1px] portrait:text-[clamp(72px,25vw,260px)]"
      >
        {["Killa", "Rary"].map((word, wi) => (
          <span key={word} aria-hidden className="inline-block portrait:block">
            {[...word].map((ch, i) => (
              <span key={i} data-ch={ch}>
                {ch}
              </span>
            ))}
            {wi === 0 && <span className="portrait:hidden">&nbsp;</span>}
          </span>
        ))}
      </h1>

      {/* no-JS / pre-paint: the first wall seen through a round lens */}
      {!painted && (
        // eslint-disable-next-line @next/next/no-img-element -- decorative still before the canvas is painted
        <img src={worlds[0].src} alt="" aria-hidden className="lens-mask absolute inset-0 h-full w-full object-cover" style={{ objectPosition: `${worlds[0].focal[0] * 100}% ${worlds[0].focal[1] * 100}%` }} />
      )}
      <canvas ref={world} aria-hidden data-mode={worldMode} className="lens-world absolute inset-0 h-full w-full" />

      {webgl && load3d && worldCanvas && (
        <div
          aria-hidden
          className={`absolute inset-0 ${phase === "returning" ? "" : "transition-opacity duration-500"} ${sceneReady && !inside ? "opacity-100" : "opacity-0"}`}
        >
          <LensScene
            world={worldCanvas}
            shared={shared}
            active={!inside}
            onReady={() => setSceneReady(true)}
          />
        </div>
      )}

      {/* keeps the header readable over the photo */}
      <div aria-hidden className={`pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-paper/80 to-transparent transition-opacity duration-500 ${inside ? "opacity-100" : "opacity-0"}`} />

      <div aria-hidden className={`pointer-events-none absolute inset-x-0 bottom-0 h-[42%] bg-gradient-to-t from-soot/75 via-soot/30 to-transparent transition-opacity duration-500 ${inside ? "opacity-100" : "opacity-0"}`} />

      {/* bottom bar */}
      <div className="absolute inset-x-0 bottom-0 z-10 grid grid-cols-[1fr_auto] items-end gap-x-4 gap-y-4 px-4 pb-5 sm:grid-cols-[1fr_auto_1fr] sm:px-6 sm:pb-6">
        <div className={`max-w-[22rem] transition-colors duration-500 sm:col-start-1 sm:row-start-1 ${inside ? "text-paper" : "text-soot"}`}>
          <p className={`meta mb-2 ${inside ? "text-paper/80" : "text-ink-3"}`}>{role}</p>
          <p className="relative h-[2.3em] overflow-hidden text-[clamp(24px,2.4vw,34px)] font-medium leading-[1.05] tracking-[-0.02em]" aria-live="polite">
            <span className={`lens-line absolute inset-0 ${inside ? "-translate-y-full opacity-0" : ""}`}>{dict.lensLine}</span>
            <span className={`lens-line absolute inset-0 ${inside ? "" : "translate-y-full opacity-0"}`}>{dict.insideLine}</span>
          </p>
        </div>

        <div className="col-span-2 row-start-2 flex justify-center gap-3 sm:col-span-1 sm:col-start-2 sm:row-start-1">
          {!inside ? (
            <button
              ref={diveButton}
              type="button"
              onClick={dive}
              disabled={phase !== "lens"}
              className="needs-js group inline-flex h-12 items-center gap-2 rounded-full bg-soot px-6 text-[15px] font-medium text-paper shadow-[0_10px_30px_-12px_rgb(23_21_18/0.6)] transition-transform duration-[var(--duration-tap)] ease-[var(--ease-out)] hover:scale-[1.04] active:scale-[0.97] disabled:opacity-90"
            >
              {dict.dive}
              <span aria-hidden className="transition-transform duration-300 group-hover:translate-y-0.5">
                ↓
              </span>
            </button>
          ) : (
            <>
              <Link
                ref={galleryLink}
                href={galleryHref}
                className="fade-in inline-flex h-12 items-center gap-2 rounded-full bg-soot px-6 text-[15px] font-medium text-paper shadow-[0_10px_30px_-12px_rgb(0_0_0/0.6)] transition-transform duration-[var(--duration-tap)] hover:scale-[1.04] active:scale-[0.97]"
              >
                {dict.gallery} <span aria-hidden>→</span>
              </Link>
              <Link
                href={aboutHref}
                className="fade-in inline-flex h-12 items-center rounded-full bg-paper px-6 text-[15px] font-medium text-soot shadow-[0_10px_30px_-12px_rgb(0_0_0/0.5)] transition-transform duration-[var(--duration-tap)] [animation-delay:80ms] hover:scale-[1.04] active:scale-[0.97]"
              >
                {dict.about}
              </Link>
              <button
                type="button"
                onClick={back}
                aria-label={dict.back}
                className="fade-in inline-flex h-12 w-12 items-center justify-center rounded-full bg-paper/85 text-soot backdrop-blur transition-transform [animation-delay:160ms] active:scale-[0.95]"
              >
                <span aria-hidden>↺</span>
              </button>
            </>
          )}
          {/* without JavaScript there is no dive: link straight on */}
          <noscript>
            <span className="flex gap-3">
              <a href={galleryHref} className="inline-flex h-12 items-center rounded-full bg-soot px-6 text-[15px] font-medium text-paper">
                {dict.gallery} →
              </a>
              <a href={aboutHref} className="inline-flex h-12 items-center rounded-full border border-soot/30 px-6 text-[15px] font-medium">
                {dict.about}
              </a>
            </span>
          </noscript>
        </div>

        <fieldset className="col-start-2 row-start-1 flex flex-col items-end gap-2 sm:col-start-3">
          <legend className={`meta mb-2 w-full text-right ${inside ? "text-paper/85" : "text-ink-3"}`}>
            <span className="hidden sm:inline">{dict.worlds}: </span>
            <span className={inside ? "text-paper" : "text-soot"}>{worlds[index].label}</span>
          </legend>
          <div className="flex gap-2">
            {worlds.map((w, i) => (
              <label key={w.key} className="relative cursor-pointer" title={w.label}>
                <input
                  type="radio"
                  name="lens-world"
                  className="peer sr-only"
                  checked={i === index}
                  onChange={() => {
                    setIndex(i);
                    play("tick");
                  }}
                />
                <span className="sr-only">{w.label}</span>
                <span
                  aria-hidden
                  className="block h-9 w-9 rounded-full bg-cover bg-center ring-2 ring-transparent ring-offset-2 ring-offset-paper transition-[transform,box-shadow] duration-200 peer-checked:ring-soot peer-focus-visible:ring-spray hover:scale-110 sm:h-10 sm:w-10"
                  style={{ backgroundImage: `url(${w.thumb})` }}
                />
              </label>
            ))}
          </div>
        </fieldset>
      </div>

      {touch && !inside && (
        <p aria-hidden className="meta pointer-events-none absolute inset-x-0 top-[calc(var(--chrome-h,64px)+8px)] text-center text-ink-3">
          {dict.dragHint}
        </p>
      )}
    </section>
  );
}
