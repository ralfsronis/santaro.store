"use client";
/**
 * Tiny synthesised sound kit (no audio files to download). Disabled by default;
 * the visitor's choice is remembered in localStorage.
 */
const KEY = "kr-sound";
let ctx: AudioContext | null = null;
let enabled = false;
let ambient: { stop: () => void } | null = null;
const listeners = new Set<(on: boolean) => void>();

export function soundEnabled() {
  return enabled;
}

export function initSoundPreference() {
  try {
    enabled = localStorage.getItem(KEY) === "on";
  } catch {
    enabled = false;
  }
  return enabled;
}

/** useSyncExternalStore adapters: the preference lives in localStorage, read lazily once. */
let loaded = false;
export function soundSnapshot() {
  if (!loaded) {
    loaded = true;
    initSoundPreference();
  }
  return enabled;
}
export function subscribeSound(cb: () => void) {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

export function onSoundChange(fn: (on: boolean) => void) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function audio() {
  if (!ctx) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ctx = new AC();
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

export function setSound(on: boolean) {
  enabled = on;
  try {
    localStorage.setItem(KEY, on ? "on" : "off");
  } catch {}
  if (on) {
    audio();
    startAmbient();
    play("tick");
  } else {
    ambient?.stop();
    ambient = null;
  }
  listeners.forEach((l) => l(on));
}

function startAmbient() {
  if (ambient || !enabled) return;
  const a = audio();
  // Low filtered noise bed, like distant traffic under a bridge. Very quiet.
  const len = a.sampleRate * 2;
  const buf = a.createBuffer(1, len, a.sampleRate);
  const data = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
    data[i] = last * 3.5;
  }
  const src = a.createBufferSource();
  src.buffer = buf;
  src.loop = true;
  const filter = a.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 420;
  const gain = a.createGain();
  gain.gain.value = 0;
  gain.gain.linearRampToValueAtTime(0.035, a.currentTime + 2);
  src.connect(filter).connect(gain).connect(a.destination);
  src.start();
  ambient = {
    stop: () => {
      gain.gain.linearRampToValueAtTime(0, a.currentTime + 0.4);
      setTimeout(() => src.stop(), 500);
    },
  };
}

type Sfx = "tick" | "hover" | "pop" | "whoosh" | "success" | "error";

export function play(kind: Sfx) {
  if (!enabled || typeof window === "undefined") return;
  const a = audio();
  const t = a.currentTime;
  const out = a.createGain();
  out.connect(a.destination);

  const tone = (freq: number, dur: number, type: OscillatorType = "sine", vol = 0.12, slideTo?: number, delay = 0) => {
    const o = a.createOscillator();
    const g = a.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t + delay);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + delay + dur);
    g.gain.setValueAtTime(0.0001, t + delay);
    g.gain.exponentialRampToValueAtTime(vol, t + delay + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + delay + dur);
    o.connect(g).connect(out);
    o.start(t + delay);
    o.stop(t + delay + dur + 0.02);
  };

  switch (kind) {
    case "tick":
      tone(1800, 0.04, "triangle", 0.05);
      break;
    case "hover":
      tone(520, 0.09, "sine", 0.05, 760);
      break;
    case "pop":
      // cork-like pop: fast downward chirp + click
      tone(900, 0.12, "sine", 0.22, 140);
      tone(2400, 0.02, "square", 0.03);
      break;
    case "whoosh": {
      const len = a.sampleRate * 0.7;
      const buf = a.createBuffer(1, len, a.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.sin((Math.PI * i) / len);
      const src = a.createBufferSource();
      src.buffer = buf;
      const f = a.createBiquadFilter();
      f.type = "bandpass";
      f.frequency.setValueAtTime(300, t);
      f.frequency.exponentialRampToValueAtTime(2400, t + 0.6);
      f.Q.value = 0.8;
      const g = a.createGain();
      g.gain.value = 0.18;
      src.connect(f).connect(g).connect(out);
      src.start(t);
      break;
    }
    case "success":
      tone(660, 0.12, "triangle", 0.08);
      tone(990, 0.18, "triangle", 0.08, undefined, 0.09);
      break;
    case "error":
      tone(220, 0.16, "sawtooth", 0.04, 160);
      break;
  }
}
