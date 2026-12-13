import { create } from "zustand";

export type CherryId = "world" | "character";

export const CHERRY_THEME: Record<CherryId, { bg: string; fg: string }> = {
  world: { bg: "#1b4fd8", fg: "#faf9f6" },     // ocean blue — About me
  character: { bg: "#ff3417", fg: "#171512" }, // spray red — Gallery
};

type Phase = "idle" | "leaving" | "returning";

type StageState = {
  hovered: CherryId | null;
  pressed: CherryId | null;
  focused: CherryId | null;
  /** Set when a cherry was clicked; drives the outgoing camera move. */
  transition: { target: CherryId; phase: Phase; startedAt: number } | null;
  /** Remembered so returning home can reverse the move. */
  lastVisited: CherryId | null;
  ready: boolean;
  /** Screen position (px) of each cherry centre, written by the scene every frame. */
  setHovered: (id: CherryId | null) => void;
  setPressed: (id: CherryId | null) => void;
  setFocused: (id: CherryId | null) => void;
  setReady: (ready: boolean) => void;
  leave: (target: CherryId) => void;
  arrive: () => void;
  returnHome: () => void;
  settle: () => void;
};

export const useStage = create<StageState>((set, get) => ({
  hovered: null,
  pressed: null,
  focused: null,
  transition: null,
  lastVisited: null,
  ready: false,
  setHovered: (hovered) => set({ hovered }),
  setPressed: (pressed) => set({ pressed }),
  setFocused: (focused) => set({ focused }),
  setReady: (ready) => set({ ready }),
  leave: (target) => {
    if (get().transition?.phase === "leaving") return;
    set({ transition: { target, phase: "leaving", startedAt: performance.now() }, lastVisited: target });
  },
  arrive: () => set({ hovered: null, pressed: null }),
  returnHome: () => {
    const last = get().lastVisited;
    if (!last) return;
    set({ transition: { target: last, phase: "returning", startedAt: performance.now() } });
  },
  settle: () => set({ transition: null }),
}));

/** Pointer in normalised device coords, shared without re-rendering React. */
export const pointer = { x: 0, y: 0, active: false, gyro: false };

/** Per-frame screen positions of the cherries (written by the scene, read by DOM labels). */
export const screen = {
  world: { x: 0, y: 0, r: 0 },
  character: { x: 0, y: 0, r: 0 },
};
