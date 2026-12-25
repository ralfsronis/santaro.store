"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { createCherryGeometry, createLeafGeometry, createStemGeometry } from "./geometry";

/**
 * The glass cherry. Its body is a lens onto the painted wall: the fragment shader samples the
 * 2D "world" canvas at the fragment's own screen position (bent a little at the edges, like thick
 * glass), so what you see through it lines up with the faint wordmark behind. On "dive" the
 * cherry flies at the camera until the lens fills the screen; the page then shows the same canvas
 * full-screen and stops rendering.
 */

export type Phase = "lens" | "diving" | "inside" | "returning";
export type LensShared = {
  /** where the cherry wants to be, in NDC (-1…1) */
  tx: number;
  ty: number;
  pointer: boolean;
  phase: Phase;
  t0: number;
  version: number; // bumped whenever the world canvas was repainted
  reduced: boolean;
  onCovered?: () => void;
  onReturned?: () => void;
};

const DIVE_MS = 1400;
const RETURN_MS = 900;

const vertex = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vView = -mv.xyz;
    gl_Position = projectionMatrix * mv;
  }
`;

const fragment = /* glsl */ `
  uniform sampler2D uWorld;
  uniform vec2 uRes;
  uniform float uDive;
  varying vec3 vNormal;
  varying vec3 vView;

  void main() {
    vec3 N = normalize(vNormal);
    vec3 V = normalize(vView);
    float facing = clamp(dot(N, V), 0.0, 1.0);
    float fres = pow(1.0 - facing, 2.6);
    float glass = 1.0 - uDive; // the lens effects fade out as it fills the screen

    vec2 uv = gl_FragCoord.xy / uRes;
    vec2 bend = N.xy * (0.004 + 0.03 * fres) * glass;
    vec3 col;
    col.r = texture2D(uWorld, uv - bend).r;
    col.g = texture2D(uWorld, uv - bend * 1.12).g;
    col.b = texture2D(uWorld, uv - bend * 1.25).b;

    // cherry glass: clear in the middle, deep red towards the rim
    vec3 tint = mix(vec3(1.0, 0.97, 0.95), vec3(0.92, 0.16, 0.12), smoothstep(0.3, 0.95, fres));
    col *= mix(vec3(1.0), tint, glass);
    col = mix(col, vec3(0.38, 0.03, 0.04), smoothstep(0.7, 1.0, fres) * 0.9 * glass);

    // studio reflections: a key highlight, a soft window band and a warm rim
    vec3 L = normalize(vec3(-0.45, 0.75, 0.5));
    float spec = pow(max(dot(N, normalize(L + V)), 0.0), 120.0) * 1.4;
    float band = smoothstep(0.62, 0.7, N.y * 0.8 - N.x * 0.35) * smoothstep(0.92, 0.78, N.y * 0.8 - N.x * 0.35) * 0.22;
    vec3 rim = vec3(1.0, 0.55, 0.45) * pow(1.0 - facing, 5.0) * 0.55;
    col += (vec3(spec) + band + rim) * glass;

    gl_FragColor = vec4(col, 1.0);
  }
`;

const ease = {
  inCubic: (t: number) => t * t * t,
  outCubic: (t: number) => 1 - Math.pow(1 - t, 3),
  inOut: (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
};

function Cherry({ world, shared, onReady }: { world: HTMLCanvasElement; shared: React.RefObject<LensShared>; onReady: () => void }) {
  const group = useRef<THREE.Group>(null);
  const spin = useRef<THREE.Group>(null);
  const leaf = useRef<THREE.Group>(null);
  const { gl, viewport } = useThree();
  const body = useMemo(() => createCherryGeometry(96, 72), []);
  const stem = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.78, 0), new THREE.Vector3(0.12, 1.25, 0.05), new THREE.Vector3(0.42, 1.72, -0.02)]);
    return createStemGeometry(curve);
  }, []);
  const leafGeo = useMemo(() => createLeafGeometry(), []);
  const texture = useMemo(() => {
    const t = new THREE.CanvasTexture(world);
    t.minFilter = THREE.LinearFilter;
    t.generateMipmaps = false;
    return t;
  }, [world]);
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: { uWorld: { value: texture }, uRes: { value: new THREE.Vector2(1, 1) }, uDive: { value: 0 } },
        vertexShader: vertex,
        fragmentShader: fragment,
      }),
    [texture],
  );
  useEffect(() => () => {
    texture.dispose();
    material.dispose();
  }, [texture, material]);

  const sim = useRef({ x: 0.3, y: 0.05, vx: 0, vy: 0, version: -1, ready: false, last: 0 });
  const res = useMemo(() => new THREE.Vector2(), []);

  useFrame((state, rawDt) => {
    const s = shared.current;
    const g = group.current;
    const sp = spin.current;
    if (!s || !g || !sp) return;
    const dt = Math.min(rawDt, 1 / 20);
    const m = sim.current;
    const t = state.clock.elapsedTime;

    if (m.version !== s.version) {
      m.version = s.version;
      texture.needsUpdate = true;
    }
    gl.getDrawingBufferSize(res);
    material.uniforms.uRes.value.copy(res);

    // size: ~33% of the width on landscape screens, ~62% on phones, never taller than 42% of the height
    const portrait = viewport.width < viewport.height;
    const base = Math.min(viewport.height * 0.42, viewport.width * (portrait ? 0.62 : 0.33)) / 2.1;

    // follow the target (pointer, finger or idle drift) with a soft lag
    let tx = s.tx;
    let ty = s.ty;
    if (!s.pointer && !s.reduced) {
      tx += Math.sin(t * 0.35) * 0.12;
      ty += Math.sin(t * 0.52 + 1) * 0.08;
    }
    const k = 1 - Math.exp(-dt * (s.pointer ? 5.5 : 2));
    const nx = m.x + (tx - m.x) * k;
    const ny = m.y + (ty - m.y) * k;
    m.vx = (nx - m.x) / Math.max(dt, 1e-3);
    m.vy = (ny - m.y) / Math.max(dt, 1e-3);
    m.x = nx;
    m.y = ny;

    // keep the whole cherry on screen
    const halfW = viewport.width / 2 - base * 1.15;
    const halfH = viewport.height / 2 - base * 1.35;
    const px = THREE.MathUtils.clamp((m.x * viewport.width) / 2, -halfW, halfW);
    const py = THREE.MathUtils.clamp((m.y * viewport.height) / 2, -halfH, halfH) - base * 0.2;

    let p = 0; // 0 = floating lens, 1 = lens fills the screen
    const now = performance.now();
    if (s.phase === "diving") {
      p = Math.min(1, (now - s.t0) / (s.reduced ? 1 : DIVE_MS));
      if (p >= 1 && s.onCovered) {
        const cb = s.onCovered;
        s.onCovered = undefined;
        cb();
      }
    } else if (s.phase === "returning") {
      p = 1 - Math.min(1, (now - s.t0) / (s.reduced ? 1 : RETURN_MS));
      if (p <= 0 && s.onReturned) {
        const cb = s.onReturned;
        s.onReturned = undefined;
        cb();
      }
    } else if (s.phase === "inside") {
      p = 1;
    }
    const e = s.phase === "returning" ? ease.outCubic(p) : ease.inOut(p);
    const cover = (Math.hypot(viewport.width, viewport.height) / 1.25) / base; // lens wider than the screen diagonal
    const scale = base * THREE.MathUtils.lerp(1, cover, ease.inCubic(e));
    g.position.set(THREE.MathUtils.lerp(px, 0, e), THREE.MathUtils.lerp(py, 0, e), 0);
    g.scale.setScalar(scale);

    // tilt with movement, idle sway; straighten up while diving
    const sway = s.reduced ? 0 : Math.sin(t * 0.6) * 0.22;
    const tiltZ = THREE.MathUtils.clamp(-m.vx * 0.09, -0.45, 0.45);
    const tiltX = THREE.MathUtils.clamp(m.vy * 0.09, -0.4, 0.4);
    const kk = 1 - Math.exp(-dt * 6);
    sp.rotation.z += (THREE.MathUtils.lerp(tiltZ, 0, e) - sp.rotation.z) * kk;
    sp.rotation.x += (THREE.MathUtils.lerp(tiltX, 0, e) - sp.rotation.x) * kk;
    sp.rotation.y += (THREE.MathUtils.lerp(sway + m.x * 0.35, 0, e) - sp.rotation.y) * kk;
    material.uniforms.uDive.value = THREE.MathUtils.smoothstep(e, 0.55, 1);
    if (leaf.current) leaf.current.rotation.z = 0.55 + Math.sin(t * 1.3) * 0.07;

    if (!m.ready) {
      m.ready = true;
      onReady();
    }
  });

  return (
    <group ref={group}>
      <group ref={spin}>
        <mesh geometry={body} material={material} />
        <mesh geometry={stem}>
          <meshPhysicalMaterial color="#3f8f2a" roughness={0.35} clearcoat={0.6} clearcoatRoughness={0.2} />
        </mesh>
        <group ref={leaf} position={[0.42, 1.7, -0.02]} rotation={[-0.35, 0.4, 0.55]} scale={0.5}>
          <mesh geometry={leafGeo}>
            <meshPhysicalMaterial color="#35d16a" roughness={0.38} clearcoat={0.8} clearcoatRoughness={0.15} side={THREE.DoubleSide} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

type SceneProps = { world: HTMLCanvasElement; shared: React.RefObject<LensShared>; active: boolean; onReady: () => void };

export default function LensScene({ world, shared, active, onReady }: SceneProps) {
  return (
    <Canvas
      className="!pointer-events-none !absolute inset-0"
      dpr={[1, 2]}
      flat
      frameloop={active ? "always" : "never"}
      camera={{ position: [0, 0, 10], fov: 30 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      aria-hidden
    >
      <ambientLight intensity={0.9} />
      <directionalLight position={[-3, 5, 4]} intensity={2.2} />
      <directionalLight position={[4, -2, 3]} intensity={0.5} />
      <Cherry world={world} shared={shared} onReady={onReady} />
    </Canvas>
  );
}
