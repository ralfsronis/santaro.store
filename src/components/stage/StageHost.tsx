"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type MouseEvent } from "react";
import { useClientValue, useMediaQuery } from "@/lib/use-client";
import type { gsap as Gsap } from "gsap";
import { CHERRY_THEME, pointer, screen, useStage, type CherryId } from "./store";
import posterLabels from "@/content/poster-labels.json";
import { href, type Locale } from "@/lib/i18n/config";
import type { Dict } from "@/lib/i18n/dictionary";
import { play } from "@/lib/sound";

const Scene = dynamic(() => import("./Scene"), { ssr: false });

const ROUTE: Record<CherryId, "about" | "gallery"> = { world: "about", character: "gallery" };

let webgl2: boolean | undefined;
function supportsWebGL2() {
  if (webgl2 !== undefined) return webgl2;
  try {
    const c = document.createElement("canvas");
    webgl2 = Boolean(c.getContext("webgl2"));
  } catch {
    webgl2 = false;
  }
  return webgl2;
}
const hasOrientation = () => typeof DeviceOrientationEvent !== "undefined";

/**
 * GSAP only drives the cherry transition overlay, which can only run once the home scene is
 * live, so it is loaded on demand (prefetched while the scene mounts) instead of shipping
 * with every page.
 */
let G: typeof Gsap | null = null;
let gsapLoading: Promise<typeof Gsap> | null = null;
const loadGsap = () => (gsapLoading ??= import("gsap").then((m) => (G = m.gsap)));
const withGsap = (fn: (g: typeof Gsap) => void) => (G ? fn(G) : void loadGsap().then(fn));

/**
 * Lives in the locale layout so the WebGL scene survives navigation: it is created the
 * first time the visitor is on the home page, then paused (frameloop "never") and hidden
 * on other routes, and resumes instantly when they come back — which lets the camera
 * move reverse into the home view.
 */
const cover = (W: number, H: number, x: number, y: number) => ({
  x: `calc(50vw + ${(x - W / 2).toFixed(1)} * max(100vw / ${W}, 100dvh / ${H}))`,
  y: `calc(50dvh + ${(y - H / 2).toFixed(1)} * max(100vw / ${W}, 100dvh / ${H}))`,
});
function posterAnchor(id: CherryId): CSSProperties {
  const l = posterLabels.landscape;
  const p = posterLabels.portrait;
  const a = cover(l.width, l.height, l[id].x, l[id].y);
  const b = cover(p.width, p.height, p[id].x, p[id].y);
  return { ["--l-land-x" as string]: a.x, ["--l-land-y" as string]: a.y, ["--l-port-x" as string]: b.x, ["--l-port-y" as string]: b.y };
}

export function StageHost({ locale, dict }: { locale: Locale; dict: Pick<Dict, "home.world" | "home.worldSub" | "home.character" | "home.characterSub" | "home.hint" | "home.hintTouch" | "home.altNav" | "home.gyro"> }) {
  const pathname = usePathname();
  const router = useRouter();
  const search = useSearchParams();
  const poster = search.get("poster") === "1";
  // scripts/render-poster.ts reads the label anchors from here
  useEffect(() => {
    if (poster) (window as unknown as { __krScreen?: typeof screen }).__krScreen = screen;
  }, [poster]);
  const home = href(locale, "home");
  const onHome = pathname === home;
  const [mount, setMount] = useState(false);
  // browser capabilities: null/false during SSR + hydration, real values right after
  const webgl = useClientValue(supportsWebGL2);
  const reduced = useMediaQuery("(prefers-reduced-motion: reduce)");
  const touch = useMediaQuery("(hover: none)");
  const [gyroOn, setGyroOn] = useState(false);
  const gyroAvailable = Boolean(useClientValue(hasOrientation)) && touch && !gyroOn;
  const ready = useStage((s) => s.ready);
  const hovered = useStage((s) => s.hovered);
  const focused = useStage((s) => s.focused);
  const transition = useStage((s) => s.transition);
  const overlay = useRef<HTMLDivElement>(null);
  const labels = { world: useRef<HTMLAnchorElement>(null), character: useRef<HTMLAnchorElement>(null) };
  const prevPath = useRef(pathname);

  // lazy mount on the home page (idle, so it never competes with first paint)
  useEffect(() => {
    if (!onHome || mount || webgl === false || webgl === null) return;
    const ric = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 200));
    const id = ric(() => {
      setMount(true);
      void loadGsap(); // ready before the first cherry click
    }, { timeout: 900 });
    return () => (window.cancelIdleCallback ?? clearTimeout)(id as number);
  }, [onHome, mount, webgl]);

  // pointer → normalised coords (shared with the scene without React renders)
  useEffect(() => {
    const move = (e: PointerEvent) => {
      if (pointer.gyro) return;
      pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
      pointer.active = true;
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, []);

  // DOM labels follow the cherries every frame (first position set before paint: no jump)
  useLayoutEffect(() => {
    if (!onHome || !ready) return;
    let raf = 0;
    const loop = () => {
      for (const id of ["world", "character"] as CherryId[]) {
        const el = labels[id].current;
        const p = screen[id];
        if (el && p.r > 0) {
          const half = el.offsetWidth / 2 + 4; // keep the whole label on screen
          const x = Math.min(Math.max(p.x, half), window.innerWidth - half);
          el.style.transform = `translate3d(${Math.round(x)}px, ${Math.round(p.y + p.r * 1.02)}px, 0) translateX(-50%)`;
        }
      }
      raf = requestAnimationFrame(loop);
    };
    loop();
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onHome, ready]);

  // outgoing transition: colour wipe from the selected cherry
  useEffect(() => {
    if (!transition || transition.phase !== "leaving" || !overlay.current) return;
    const { bg } = CHERRY_THEME[transition.target];
    const p = screen[transition.target];
    const el = overlay.current;
    const dur = reduced ? 0.25 : window.innerWidth < 768 ? 0.75 : 1.05;
    withGsap((gsap) => {
      gsap.killTweensOf(el);
      gsap.set(el, { display: "block", backgroundColor: bg, opacity: 1, clipPath: `circle(0px at ${p.x}px ${p.y}px)` });
      gsap.to(el, {
        clipPath: `circle(${Math.hypot(window.innerWidth, window.innerHeight)}px at ${p.x}px ${p.y}px)`,
        duration: dur * 0.6,
        delay: dur * 0.38,
        ease: "power3.in",
      });
    });
  }, [transition, reduced]);

  // route changes: reveal the destination, or reverse into home
  useEffect(() => {
    const prev = prevPath.current;
    prevPath.current = pathname;
    if (prev === pathname) return;
    const el = overlay.current;
    const s = useStage.getState();
    if (!onHome) {
      // arrived on a section page: fade the colour wipe away while the page plays its entrance
      s.arrive();
      if (el && el.style.display === "block") {
        withGsap((gsap) => gsap.to(el, { opacity: 0, duration: 0.45, delay: 0.08, ease: "power2.out", onComplete: () => gsap.set(el, { display: "none" }) }));
      }
      if (s.transition?.phase === "leaving") s.settle();
      return;
    }
    // back on home: if we came from a cherry's section and the scene exists, reverse the move
    const target = s.lastVisited;
    const fromSection = target && prev.includes(href(locale, ROUTE[target]).split("/").pop()!);
    if (target && fromSection && s.ready && el) {
      const { bg } = CHERRY_THEME[target];
      G?.killTweensOf(el);
      Object.assign(el.style, { display: "block", backgroundColor: bg, opacity: "1", clipPath: "none" });
      s.returnHome();
      requestAnimationFrame(() => withGsap((gsap) => {
        const p = screen[target];
        gsap.fromTo(
          el,
          { clipPath: `circle(${Math.hypot(window.innerWidth, window.innerHeight)}px at ${p.x}px ${p.y}px)` },
          {
            clipPath: `circle(0px at ${p.x}px ${p.y}px)`,
            duration: reduced ? 0.2 : 0.7,
            ease: "power3.out",
            onComplete: () => gsap.set(el, { display: "none" }),
          },
        );
      }));
    } else if (el) {
      G?.killTweensOf(el);
      el.style.display = "none";
    }
  }, [pathname, onHome, locale, reduced]);

  const enter = (id: CherryId) => (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    if (!ready || !mount) return; // no 3D: plain navigation
    e.preventDefault();
    play("pop");
    useStage.getState().leave(id);
  };

  const enableGyro = async () => {
    const DOE = DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<"granted" | "denied"> };
    try {
      if (DOE.requestPermission && (await DOE.requestPermission()) !== "granted") return;
    } catch {
      return;
    }
    pointer.gyro = true;
    window.addEventListener("deviceorientation", (e) => {
      pointer.x = Math.max(-1, Math.min(1, (e.gamma ?? 0) / 30));
      pointer.y = Math.max(-1, Math.min(1, ((e.beta ?? 45) - 45) / 30));
    });
    setGyroOn(true);
  };

  const active = onHome || transition?.phase === "leaving";
  const label = (id: CherryId) => {
    const isOn = hovered === id || focused === id;
    const main = id === "world" ? dict["home.world"] : dict["home.character"];
    const sub = id === "world" ? dict["home.worldSub"] : dict["home.characterSub"];
    return (
      <Link
        ref={labels[id]}
        href={href(locale, ROUTE[id])}
        onClick={enter(id)}
        onMouseEnter={() => useStage.getState().setHovered(id)}
        onMouseLeave={() => useStage.getState().setHovered(null)}
        onFocus={() => useStage.getState().setFocused(id)}
        onBlur={() => useStage.getState().setFocused(null)}
        data-cherry={id}
        className={[
          "group pointer-events-auto absolute top-0 left-0 flex flex-col items-center gap-1 rounded-lg px-3 py-2 text-center will-change-transform max-sm:bg-paper/85 max-sm:backdrop-blur-sm",
          // before the live scene is ready (or without WebGL) labels sit under the cherries of the poster,
          // using the same object-fit: cover maths as the <picture>
          // (translate, not left/top: the hand-over to the live transform is then not a layout shift)
          // (x is clamped so a label near the edge of a narrow screen stays fully on screen)
          ready ? "" : "[translate:calc(clamp(5.5rem,var(--l-land-x),100vw_-_5.5rem)_-_50%)_var(--l-land-y)] portrait:[translate:calc(clamp(5.5rem,var(--l-port-x),100vw_-_5.5rem)_-_50%)_var(--l-port-y)]",
        ].join(" ")}
        style={posterAnchor(id)}
      >
        <span className={`display text-[clamp(22px,3.2vw,40px)] transition-transform duration-300 ease-[var(--ease-out)] ${isOn ? "-translate-y-1" : ""}`}>
          <span className={isOn ? "shimmer" : ""}>{main}</span>
        </span>
        <span className="meta text-ink-3 max-sm:max-w-[8.5rem] max-sm:text-balance">{sub}</span>
      </Link>
    );
  };

  if (poster) {
    return (
      <div className="fixed inset-0 z-10" style={{ background: "transparent" }}>
        {mount && <Scene active reducedMotion poster onNavigate={() => {}} />}
      </div>
    );
  }

  return (
    <>
      <div
        className="fixed inset-0 z-10 transition-opacity duration-500"
        style={{ visibility: active ? "visible" : "hidden", opacity: onHome || transition ? 1 : 0, pointerEvents: onHome ? "auto" : "none" }}
        aria-hidden={!onHome}
      >
        {mount && webgl && (
          <div className="absolute inset-0 transition-opacity duration-700" style={{ opacity: ready ? 1 : 0 }}>
            <Scene active={Boolean(active)} reducedMotion={reduced} onNavigate={(id) => router.push(href(locale, ROUTE[id]))} />
          </div>
        )}
      </div>

      {onHome && (
        <nav aria-label={dict["home.altNav"]} className="pointer-events-none fixed inset-0 z-20">
          {label("world")}
          {label("character")}
        </nav>
      )}

      {onHome && (
        <div className="pointer-events-none fixed inset-x-0 bottom-5 z-20 flex flex-col items-center gap-2">
          {gyroAvailable && ready && (
            <button type="button" onClick={enableGyro} className="meta pointer-events-auto rounded-full border border-soot/15 px-3 py-2">
              {dict["home.gyro"]}
            </button>
          )}
          <p className="meta text-ink-3" aria-hidden>
            <span className="mr-2 inline-block h-2 w-2 translate-y-[-1px] rounded-full bg-spray" />
            {touch ? dict["home.hintTouch"] : dict["home.hint"]}
          </p>
        </div>
      )}

      <div ref={overlay} className="pointer-events-none fixed inset-0 z-[70] hidden" aria-hidden />
    </>
  );
}
