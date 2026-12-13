"use client";

import * as THREE from "three";
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer, PerformanceMonitor, useTexture } from "@react-three/drei";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { createCherryGeometry, createExtruded, createHornGeometry, createLeafGeometry, createStemGeometry } from "./geometry";
import { pointer, screen, useStage, type CherryId } from "./store";
import { play } from "@/lib/sound";

// ───────────────────────── layout per viewport shape ─────────────────────────

type Layout = {
  world: [number, number, number];
  character: [number, number, number];
  scale: number;
  junction: [number, number, number];
  content: { w: number; h: number; cy: number };
};

function computeLayout(aspect: number): Layout {
  if (aspect < 0.75) {
    // portrait phones: cherries hang at different lengths, overlapping slightly, to stay large
    return {
      world: [-0.78, 0.35, 0],
      character: [0.82, -0.85, 0.25],
      scale: 1.12,
      junction: [0.15, 2.75, -0.2],
      content: { w: 4.1, h: 6.4, cy: 0.55 },
    };
  }
  if (aspect < 1.15) {
    return {
      world: [-1.2, 0.0, 0],
      character: [1.25, -0.4, 0.2],
      scale: 1.15,
      junction: [0.1, 2.5, -0.2],
      content: { w: 5.6, h: 5.6, cy: 0.5 },
    };
  }
  return {
    world: [-1.5, -0.2, 0],
    character: [1.55, -0.42, 0.2],
    scale: 1.24,
    junction: [0.1, 2.25, -0.2],
    content: { w: 6.4, h: 5.0, cy: 0.35 },
  };
}

const FOV = 30;

function fitDistance(layout: Layout, aspect: number) {
  const tan = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
  const byH = layout.content.h / (2 * tan);
  const byW = layout.content.w / (2 * tan * aspect);
  return Math.max(byH, byW) * 1.02;
}

// ───────────────────────── helpers ─────────────────────────

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
const damp = THREE.MathUtils.damp;

/** Spring used for the pendulum swing of each cherry around the stem junction. */
class Spring {
  x = 0;
  v = 0;
  constructor(public k = 28, public c = 3.2) {}
  step(target: number, dt: number) {
    const a = -this.k * (this.x - target) - this.c * this.v;
    this.v += a * dt;
    this.x += this.v * dt;
    return this.x;
  }
}

function surfacePoint(dir: [number, number, number], lift = 0) {
  const v = new THREE.Vector3(...dir).normalize();
  const r = 1 + lift;
  return new THREE.Vector3(v.x * r * 1.04, v.y * r * 0.94, v.z * r * 1.02);
}

function orientTo(obj: THREE.Object3D, dir: [number, number, number]) {
  const n = new THREE.Vector3(...dir).normalize();
  obj.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), n);
}

const ink = new THREE.MeshBasicMaterial({ color: "#171512", side: THREE.BackSide });

// ───────────────────────── Earth cherry ─────────────────────────

function EarthCherry({ quality, still = false }: { quality: number; still?: boolean }) {
  const [color, normal, height, rough] = useTexture([
    "/textures/earth-color.webp",
    "/textures/earth-normal.webp",
    "/textures/earth-height.webp",
    "/textures/earth-rough.webp",
  ]);
  useMemo(() => {
    color.colorSpace = THREE.SRGBColorSpace;
    color.anisotropy = 8;
    for (const t of [normal, height, rough]) t.colorSpace = THREE.NoColorSpace;
  }, [color, normal, height, rough]);

  const geo = useMemo(() => createCherryGeometry(Math.round(192 * quality), Math.round(144 * quality)), [quality]);
  const hullGeo = useMemo(() => createCherryGeometry(48, 36), []);
  const mat = useRef<THREE.MeshPhysicalMaterial>(null);
  const spin = useRef<THREE.Group>(null);
  const hovered = useStage((s) => s.hovered === "world" || s.focused === "world");

  useFrame((_, dt) => {
    if (!spin.current || !mat.current) return;
    const tr = useStage.getState().transition;
    const toward = tr && tr.target === "world";
    // Latvia (24°E, 57°N) turns to face the camera when the visitor enters "About me".
    const latviaY = -THREE.MathUtils.degToRad(24) - Math.PI / 2;
    if (toward) {
      const k = Math.min(1, (performance.now() - tr.startedAt) / 900);
      const current = spin.current.rotation.y;
      const target = latviaY + Math.round((current - latviaY) / (Math.PI * 2)) * Math.PI * 2;
      spin.current.rotation.y = THREE.MathUtils.lerp(current, target, easeOut(k) * 0.25 + 0.02);
      spin.current.rotation.x = damp(spin.current.rotation.x, 0.5, 4, dt);
    } else {
      // reduced motion / poster: the globe holds still on Europe unless hovered
      spin.current.rotation.y += dt * (hovered ? 0.45 : still ? 0 : 0.12);
      spin.current.rotation.x = damp(spin.current.rotation.x, 0, 3, dt);
    }
    mat.current.clearcoatRoughness = damp(mat.current.clearcoatRoughness, hovered ? 0.02 : 0.1, 6, dt);
    mat.current.envMapIntensity = damp(mat.current.envMapIntensity, hovered ? 1.45 : 1.05, 6, dt);
  });

  return (
    <group rotation={[0, 0, THREE.MathUtils.degToRad(-8)]}>
      <mesh geometry={hullGeo} material={ink} scale={1.045} />
      <group ref={spin} rotation={[0, -THREE.MathUtils.degToRad(24) - Math.PI / 2 + 0.25, 0]}>
        <mesh geometry={geo} castShadow>
          <meshPhysicalMaterial
            ref={mat}
            map={color}
            normalMap={normal}
            normalScale={new THREE.Vector2(0.9, 0.9)}
            displacementMap={height}
            displacementScale={0.05}
            roughnessMap={rough}
            roughness={1}
            clearcoat={1}
            clearcoatRoughness={0.1}
            envMapIntensity={1.05}
            emissiveMap={color}
            emissive="#ffffff"
            emissiveIntensity={0.12}
          />
        </mesh>
      </group>
    </group>
  );
}

// ───────────────────────── Character cherry ─────────────────────────

const BODY_RED = "#e01b0c";

function CharacterCherry({ quality, reducedMotion }: { quality: number; reducedMotion: boolean }) {
  const geo = useMemo(() => createCherryGeometry(Math.round(96 * quality), Math.round(72 * quality)), [quality]);
  const hullGeo = useMemo(() => createCherryGeometry(48, 36), []);
  const bodyMat = useRef<THREE.MeshPhysicalMaterial>(null);
  const eyes = useRef<THREE.Group>(null);
  const pupils = [useRef<THREE.Group>(null), useRef<THREE.Group>(null)];
  const brows = useRef<THREE.Group>(null);
  const mouth = useRef<THREE.Group>(null);
  const squash = useRef<THREE.Group>(null);
  const blink = useRef({ next: 2.5, t: -1 });
  const { camera } = useThree();

  const browGeo = useMemo(
    () =>
      createExtruded([
        [-0.22, 0.06],
        [0.2, -0.1],
        [0.23, 0.0],
        [-0.2, 0.15],
      ], 0.05, 0.025),
    [],
  );
  const mouthGeo = useMemo(
    () =>
      createExtruded(
        [
          [-0.36, 0.04],
          [-0.12, 0.07],
          [0.12, 0.05],
          [0.34, 0.1],
          [0.3, -0.04],
          [0.12, -0.13],
          [-0.08, -0.15],
          [-0.28, -0.08],
        ],
        0.04,
        0.025,
      ),
    [],
  );
  const toothGeo = useMemo(() => new THREE.ConeGeometry(0.035, 0.08, 8), []);
  const fangGeo = useMemo(() => new THREE.ConeGeometry(0.045, 0.12, 10), []);
  const hornGeos = useMemo(() => {
    const mk = (s: 1 | -1) =>
      createHornGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(0.18 * s, 0.22, 0.02),
          new THREE.Vector3(0.42 * s, 0.32, 0.05),
          new THREE.Vector3(0.6 * s, 0.52, 0.08),
        ]),
        0.15,
        Math.round(24 * quality),
        14,
      );
    return [mk(-1), mk(1)];
  }, [quality]);
  const spikeGeo = useMemo(() => new THREE.ConeGeometry(0.12, 0.38, 12), []);

  const eyeL = surfacePoint([-0.33, 0.16, 0.93], -0.02);
  const eyeR = surfacePoint([0.31, 0.15, 0.94], -0.02);
  const tmp = useMemo(() => ({ v: new THREE.Vector3(), w: new THREE.Vector3(), inv: new THREE.Matrix4() }), []);

  useFrame((state, dt) => {
    const s = useStage.getState();
    const hovered = s.hovered === "character" || s.focused === "character";
    const pressed = s.pressed === "character";
    const t = state.clock.elapsedTime;

    // idle squash & stretch
    if (squash.current) {
      const k = reducedMotion ? 0 : Math.sin(t * 2.1) * 0.016;
      const press = pressed ? -0.08 : 0;
      squash.current.scale.y = damp(squash.current.scale.y, 1 + k + press, 10, dt);
      squash.current.scale.x = damp(squash.current.scale.x, 1 - k * 0.5 - press * 0.45, 10, dt);
      squash.current.scale.z = squash.current.scale.x;
    }

    // blink
    const b = blink.current;
    if (b.t < 0 && t > b.next) b.t = 0;
    let lid = 1;
    if (b.t >= 0) {
      b.t += dt;
      const p = b.t / 0.16;
      lid = p < 0.5 ? 1 - p * 2 * 0.92 : 0.08 + (p - 0.5) * 2 * 0.92;
      if (p >= 1) {
        b.t = -1;
        b.next = t + 2.2 + Math.random() * 4;
        lid = 1;
      }
    }
    if (eyes.current) {
      const widen = hovered ? 1.12 : pressed ? 0.6 : 1;
      eyes.current.children.forEach((eye) => {
        eye.scale.y = damp(eye.scale.y, lid * widen, 30, dt);
        eye.scale.x = damp(eye.scale.x, hovered ? 1.06 : 1, 10, dt);
      });
    }

    // pupils follow the cursor (or look at the visitor during a transition)
    if (eyes.current) {
      const target = tmp.v;
      if (s.transition) target.copy(camera.position);
      else target.set(pointer.x, pointer.y, 0.6).unproject(camera);
      tmp.inv.copy(eyes.current.matrixWorld).invert();
      const local = tmp.w.copy(target).applyMatrix4(tmp.inv);
      pupils.forEach((ref, i) => {
        if (!ref.current) return;
        const origin = i === 0 ? eyeL : eyeR;
        const d = local.clone().sub(origin).normalize();
        const max = 0.085;
        ref.current.position.x = damp(ref.current.position.x, d.x * max, 12, dt);
        ref.current.position.y = damp(ref.current.position.y, d.y * max * 0.8, 12, dt);
      });
    }

    // brows: angry by default, lift when hovered
    if (brows.current) {
      brows.current.position.y = damp(brows.current.position.y, hovered ? 0.05 : 0, 10, dt);
    }
    if (mouth.current) {
      const grin = hovered ? 1.14 : 1;
      mouth.current.scale.x = damp(mouth.current.scale.x, grin, 10, dt);
      mouth.current.scale.y = damp(mouth.current.scale.y, hovered ? 1.25 : 1, 10, dt);
    }
    if (bodyMat.current) {
      // organic shimmer: iridescence breathes slowly; hover makes it glossier
      bodyMat.current.iridescence = 0.18 + (reducedMotion ? 0 : Math.sin(t * 0.7) * 0.08);
      bodyMat.current.clearcoatRoughness = damp(bodyMat.current.clearcoatRoughness, hovered ? 0.03 : 0.12, 6, dt);
      bodyMat.current.envMapIntensity = damp(bodyMat.current.envMapIntensity, hovered ? 1.5 : 1.1, 6, dt);
    }
  });

  return (
    <group rotation={[0, -0.28, 0]}>
      <group ref={squash}>
        <mesh geometry={hullGeo} material={ink} scale={1.045} />
        <mesh geometry={geo} castShadow>
          <meshPhysicalMaterial
            ref={bodyMat}
            color={BODY_RED}
            roughness={0.32}
            clearcoat={1}
            clearcoatRoughness={0.12}
            iridescence={0.18}
            iridescenceIOR={1.4}
            sheen={0.3}
            sheenColor="#ff8a6a"
            envMapIntensity={1.1}
          />
        </mesh>

        {/* horns */}
        {hornGeos.map((g, i) => {
          const base = surfacePoint([i === 0 ? -0.5 : 0.5, 0.8, 0.2], -0.06);
          return (
            <group key={i} position={base}>
              <mesh geometry={g} castShadow>
                <meshPhysicalMaterial color="#b3120a" roughness={0.3} clearcoat={1} clearcoatRoughness={0.1} />
              </mesh>
              <mesh geometry={g} material={ink} scale={1.08} />
            </group>
          );
        })}

        {/* cheek spikes, like the side points of the drawn Cherry */}
        {[-1, 1].map((s) => (
          <group key={s} position={surfacePoint([s * 0.97, -0.2, 0.18], -0.12)} rotation={[0, 0, s * -2.05]}>
            <mesh geometry={spikeGeo} position={[0, 0.17, 0]}>
              <meshPhysicalMaterial color={BODY_RED} roughness={0.32} clearcoat={1} clearcoatRoughness={0.12} />
            </mesh>
            <mesh geometry={spikeGeo} position={[0, 0.17, 0]} material={ink} scale={1.12} />
          </group>
        ))}

        {/* eyes */}
        <group ref={eyes}>
          {[eyeL, eyeR].map((p, i) => (
            <group key={i} position={p} ref={(g) => g && orientTo(g, [p.x, p.y, p.z])}>
              <mesh scale={[0.2, 0.22, 0.08]}>
                <sphereGeometry args={[1, 32, 24]} />
                <meshPhysicalMaterial color="#fbfaf5" roughness={0.18} clearcoat={1} />
              </mesh>
              <mesh scale={[0.225, 0.245, 0.07]} position={[0, 0, -0.01]} material={ink} />
              <group ref={pupils[i]}>
                <mesh position={[0, -0.02, 0.06]} scale={[0.1, 0.11, 0.04]}>
                  <sphereGeometry args={[1, 24, 16]} />
                  <meshStandardMaterial color="#171512" roughness={0.15} />
                </mesh>
                <mesh position={[-0.025, 0.03, 0.1]} scale={0.022}>
                  <sphereGeometry args={[1, 12, 8]} />
                  <meshBasicMaterial color="#ffffff" />
                </mesh>
              </group>
            </group>
          ))}
        </group>

        {/* angry brows */}
        <group ref={brows}>
          {[-1, 1].map((s) => {
            const p = surfacePoint([s * 0.31, 0.36, 0.88], 0.03);
            return (
              <group key={s} position={p} ref={(g) => g && orientTo(g, [p.x, p.y, p.z])}>
                <mesh geometry={browGeo} scale={[-s, 1, 1]} rotation={[0, 0, s * 0.18]}>
                  <meshStandardMaterial color="#171512" roughness={0.4} />
                </mesh>
              </group>
            );
          })}
        </group>

        {/* snarling mouth with teeth */}
        {(() => {
          const p = surfacePoint([0.02, -0.28, 0.96], 0.0);
          return (
            <group ref={mouth} position={p} rotation={[-0.28, 0.02, -0.16]}>
              <mesh geometry={mouthGeo}>
                <meshStandardMaterial color="#171512" roughness={0.35} />
              </mesh>
              {[-0.24, -0.12, 0, 0.12].map((x, i) => (
                <mesh key={i} geometry={toothGeo} position={[x, 0.04 + i * 0.004, 0.05]} rotation={[0, 0, Math.PI]}>
                  <meshStandardMaterial color="#fbfaf5" roughness={0.25} />
                </mesh>
              ))}
              <mesh geometry={fangGeo} position={[0.24, 0.03, 0.05]} rotation={[0, 0, Math.PI + 0.15]}>
                <meshStandardMaterial color="#fbfaf5" roughness={0.25} />
              </mesh>
              <mesh position={[-0.08, -0.08, 0.035]} scale={[0.09, 0.035, 0.02]}>
                <sphereGeometry args={[1, 16, 12]} />
                <meshStandardMaterial color="#ff5a7a" roughness={0.4} />
              </mesh>
            </group>
          );
        })()}
      </group>
    </group>
  );
}

// ───────────────────────── stems, leaf, rig ─────────────────────────

function Stem({ from, to }: { from: THREE.Vector3; to: THREE.Vector3 }) {
  const geo = useMemo(() => {
    const mid = from.clone().lerp(to, 0.5).add(new THREE.Vector3((to.x - from.x) * -0.25, 0.25, 0.08));
    const curve = new THREE.CatmullRomCurve3([from, mid, to]);
    return createStemGeometry(curve);
  }, [from, to]);
  return (
    <group>
      <mesh geometry={geo} castShadow>
        <meshPhysicalMaterial color="#3f8f2a" roughness={0.35} clearcoat={0.6} clearcoatRoughness={0.2} />
      </mesh>
    </group>
  );
}

function Leaf() {
  const geo = useMemo(() => createLeafGeometry(), []);
  const ref = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (!ref.current) return;
    const t = state.clock.elapsedTime;
    ref.current.rotation.z = 0.5 + Math.sin(t * 1.3) * 0.06 + Math.sin(t * 2.9) * 0.02;
    ref.current.rotation.x = -0.4 + Math.sin(t * 1.1 + 1) * 0.05;
  });
  return (
    <group ref={ref} rotation={[-0.4, 0.3, 0.5]} scale={0.72}>
      <mesh geometry={geo} castShadow>
        <meshPhysicalMaterial color="#35d16a" roughness={0.38} clearcoat={0.8} clearcoatRoughness={0.15} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0.95, 0, 0.12]} rotation={[0, -0.05, 0]} scale={[0.95, 0.012, 0.012]}>
        <cylinderGeometry args={[1, 1, 1, 6]} />
        <meshStandardMaterial color="#1f7a3a" />
      </mesh>
    </group>
  );
}

type CherryRig = {
  id: CherryId;
  pos: THREE.Vector3;
};

function Rig({ layout, reducedMotion, quality, onNavigate }: { layout: Layout; reducedMotion: boolean; quality: number; onNavigate: (id: CherryId) => void }) {
  const { camera, size, gl } = useThree();
  const rig = useRef<THREE.Group>(null);
  const pivots = { world: useRef<THREE.Group>(null), character: useRef<THREE.Group>(null) };
  const bodies = { world: useRef<THREE.Group>(null), character: useRef<THREE.Group>(null) };
  const springs = useMemo(() => ({ world: new Spring(26, 3), character: new Spring(30, 3.4) }), []);
  const setHovered = useStage((s) => s.setHovered);
  const setPressed = useStage((s) => s.setPressed);
  const lastHover = useRef<CherryId | null>(null);
  const junction = useMemo(() => new THREE.Vector3(...layout.junction), [layout]);
  const aspect = size.width / size.height;
  const baseZ = fitDistance(layout, aspect);
  const base = useMemo(() => new THREE.Vector3(0, layout.content.cy, baseZ), [layout, baseZ]);
  const tmp = useMemo(() => new THREE.Vector3(), []);
  const navigated = useRef(false);
  const settled = useRef(false);

  const rigs: CherryRig[] = useMemo(
    () => [
      { id: "world", pos: new THREE.Vector3(...layout.world) },
      { id: "character", pos: new THREE.Vector3(...layout.character) },
    ],
    [layout],
  );

  useEffect(() => {
    camera.position.copy(base);
    camera.lookAt(0, layout.content.cy - 0.15, 0);
  }, [camera, base, layout]);

  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 1 / 20);
    const s = useStage.getState();
    const t = state.clock.elapsedTime;
    const tr = s.transition;
    const cam = camera as THREE.PerspectiveCamera;

    // ── transition progress
    let p = 0; // 0 = home, 1 = fully inside the cherry
    const dur = reducedMotion ? 250 : size.width < 768 ? 750 : 1050;
    if (tr) {
      const k = Math.min(1, (performance.now() - tr.startedAt) / dur);
      p = tr.phase === "leaving" ? easeInOut(k) : 1 - easeInOut(k);
      if (tr.phase === "leaving" && k >= 0.78 && !navigated.current) {
        navigated.current = true;
        onNavigate(tr.target);
      }
      if (tr.phase === "returning" && k >= 1 && !settled.current) {
        settled.current = true;
        s.settle();
      }
    } else {
      navigated.current = false;
      settled.current = false;
    }

    // ── rig parallax (cursor / gyro)
    if (rig.current) {
      const px = reducedMotion ? 0 : pointer.x;
      const py = reducedMotion ? 0 : pointer.y;
      rig.current.rotation.y = damp(rig.current.rotation.y, px * 0.22 * (1 - p), 3.5, dt);
      rig.current.rotation.x = damp(rig.current.rotation.x, -py * 0.1 * (1 - p), 3.5, dt);
      rig.current.position.y = reducedMotion ? 0 : Math.sin(t * 0.8) * 0.06;
    }

    // ── each cherry: pendulum swing, hover lift, transition push
    for (const r of rigs) {
      const pivot = pivots[r.id].current;
      const body = bodies[r.id].current;
      if (!pivot || !body) continue;
      const isHover = s.hovered === r.id || s.focused === r.id;
      const isTarget = tr?.target === r.id;
      const idle = reducedMotion ? 0 : Math.sin(t * (r.id === "world" ? 0.9 : 1.05) + (r.id === "world" ? 0 : 1.7)) * 0.035;
      const sway = reducedMotion ? 0 : pointer.x * -0.05;
      pivot.rotation.z = springs[r.id].step(idle + sway, dt);
      // hover: move towards the visitor and grow slightly
      const lift = isHover && !tr ? 1 : 0;
      body.position.z = damp(body.position.z, r.pos.z + lift * 0.45, 7, dt);
      const sc = layout.scale * (1 + lift * 0.06);
      // the other cherry drifts away during a transition
      const away = tr && !isTarget ? p : 0;
      body.position.x = damp(body.position.x, r.pos.x + Math.sign(r.pos.x) * away * 3.2, 12, dt);
      const target = sc * (1 - away * 0.35);
      body.scale.setScalar(damp(body.scale.x, target, 9, dt));
    }

    // ── camera: home framing ↔ close-up inside the selected cherry
    const idleCam = reducedMotion ? 0 : 1;
    const homePos = tmp.set(
      base.x + Math.sin(t * 0.15) * 0.12 * idleCam + pointer.x * 0.25 * idleCam,
      base.y + Math.cos(t * 0.12) * 0.06 * idleCam + pointer.y * 0.15 * idleCam,
      base.z,
    );
    if (tr && bodies[tr.target].current) {
      const targetObj = bodies[tr.target].current!;
      const wp = new THREE.Vector3();
      targetObj.getWorldPosition(wp);
      const close = wp.clone().add(new THREE.Vector3(0, 0.05, layout.scale * 1.35));
      cam.position.lerpVectors(homePos, close, p);
      const look = new THREE.Vector3(0, layout.content.cy - 0.15, 0).lerp(wp, p);
      cam.lookAt(look);
      cam.fov = FOV - 6 * p;
    } else {
      cam.position.copy(homePos);
      cam.lookAt(0, layout.content.cy - 0.15, 0);
      cam.fov = FOV;
    }
    cam.updateProjectionMatrix();

    // ── write screen positions for the DOM labels
    for (const r of rigs) {
      const body = bodies[r.id].current;
      if (!body) continue;
      body.getWorldPosition(tmp);
      const edge = tmp.clone().add(new THREE.Vector3(layout.scale, 0, 0));
      tmp.project(cam);
      edge.project(cam);
      const x = (tmp.x * 0.5 + 0.5) * size.width;
      const y = (-tmp.y * 0.5 + 0.5) * size.height;
      const ex = (edge.x * 0.5 + 0.5) * size.width;
      screen[r.id] = { x, y, r: Math.abs(ex - x) };
    }

    // cursor
    const h = s.hovered;
    if (h !== lastHover.current) {
      gl.domElement.style.cursor = h ? "pointer" : "";
      if (h) play("hover");
      lastHover.current = h;
    }
  });

  const handlers = (id: CherryId) => ({
    onPointerOver: (e: ThreeEvent<PointerEvent>) => {
      e.stopPropagation();
      setHovered(id);
    },
    onPointerOut: () => setHovered(null),
    onPointerDown: (e: ThreeEvent<PointerEvent>) => {
      e.stopPropagation();
      setPressed(id);
      springs[id].v += id === "world" ? -1.2 : 1.2; // physical reaction: a swing
    },
    onPointerUp: () => setPressed(null),
    onClick: (e: ThreeEvent<MouseEvent>) => {
      e.stopPropagation();
      play("pop");
      setTimeout(() => play("whoosh"), 120);
      useStage.getState().leave(id);
    },
  });

  return (
    <group ref={rig}>
      <group position={junction}>
        <Leaf />
        <mesh>
          <sphereGeometry args={[0.07, 12, 10]} />
          <meshStandardMaterial color="#3f8f2a" />
        </mesh>
      </group>
      {rigs.map((r) => {
        const rel = r.pos.clone().sub(junction);
        const top = rel.clone().add(new THREE.Vector3(0, layout.scale * 0.78, 0));
        return (
          <group key={r.id} ref={pivots[r.id]} position={junction}>
            <Stem from={top} to={new THREE.Vector3(0, 0, 0)} />
            <group ref={bodies[r.id]} position={rel} scale={layout.scale}>
              {r.id === "world" ? <EarthCherry quality={quality} still={reducedMotion} /> : <CharacterCherry quality={quality} reducedMotion={reducedMotion} />}
              {/* invisible, slightly larger hit target: cheap and forgiving raycast */}
              <mesh {...handlers(r.id)} visible={false} scale={r.id === "character" ? 1.25 : 1.12}>
                <sphereGeometry args={[1, 16, 12]} />
                <meshBasicMaterial />
              </mesh>
            </group>
          </group>
        );
      })}
    </group>
  );
}

function FrameGate({ active }: { active: boolean }) {
  const setFrameloop = useThree((s) => s.setFrameloop);
  useEffect(() => {
    const apply = () => setFrameloop(active && !document.hidden ? "always" : "never");
    apply();
    document.addEventListener("visibilitychange", apply);
    return () => document.removeEventListener("visibilitychange", apply);
  }, [active, setFrameloop]);
  return null;
}

function ReadySignal() {
  const setReady = useStage((s) => s.setReady);
  const frames = useRef(0);
  useFrame(() => {
    frames.current++;
    if (frames.current === 3) setReady(true);
  });
  return null;
}

function Lights({ reducedMotion }: { reducedMotion: boolean }) {
  const group = useRef<THREE.Group>(null);
  useFrame((state) => {
    // slowly shifting reflections
    if (group.current && !reducedMotion) group.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.12) * 0.5;
  });
  return (
    <Environment resolution={256} frames={reducedMotion ? 1 : Infinity}>
      <group ref={group}>
        <Lightformer form="rect" intensity={3.2} position={[-4, 5, 4]} scale={[6, 3, 1]} color="#fff6ea" />
        <Lightformer form="circle" intensity={2.2} position={[5, 1, 3]} scale={2.2} color="#ffd9c8" />
        <Lightformer form="rect" intensity={1.6} position={[0, -4, 3]} scale={[10, 2, 1]} color="#ffc61a" />
        <Lightformer form="ring" intensity={1.4} position={[3, 4, -4]} scale={3} color="#1ec6c6" />
        <Lightformer form="rect" intensity={0.45} position={[-5, 0, -3]} scale={[3, 8, 1]} color="#ff2f9e" />
      </group>
    </Environment>
  );
}

export type SceneProps = {
  active: boolean;
  reducedMotion: boolean;
  poster?: boolean;
  onNavigate: (id: CherryId) => void;
};

export default function Scene({ active, reducedMotion, poster = false, onNavigate }: SceneProps) {
  // client-only component (dynamic, ssr: false), so window is safe in initialisers
  const [aspect, setAspect] = useState(() => window.innerWidth / window.innerHeight);
  const [quality] = useState(() => {
    if (typeof navigator === "undefined") return 1;
    const mobile = /Mobi|Android/i.test(navigator.userAgent);
    const cores = navigator.hardwareConcurrency || 4;
    return mobile || cores <= 4 ? 0.6 : 1;
  });
  const layout = useMemo(() => computeLayout(aspect), [aspect]);

  const [dpr, setDpr] = useState(() => {
    const max = Math.min(2, window.devicePixelRatio || 1);
    return poster ? 2 : Math.min(max, quality < 1 ? 1.5 : max);
  });

  useEffect(() => {
    const onResize = () => setAspect(window.innerWidth / window.innerHeight);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  return (
    <Canvas
      dpr={dpr}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance", preserveDrawingBuffer: poster, toneMapping: THREE.NeutralToneMapping, toneMappingExposure: 1.18 }}
      camera={{ fov: FOV, near: 0.1, far: 60, position: [0, 0.4, 14] }}
      shadows={false}
      aria-hidden
      style={{ touchAction: "pan-y" }}
    >
      <FrameGate active={active} />
      <PerformanceMonitor
        onDecline={() => setDpr(1)}
        onIncline={() => setDpr(Math.min(2, window.devicePixelRatio || 1))}
        flipflops={3}
        onFallback={() => setDpr(1)}
      />
      <Suspense fallback={null}>
        <Lights reducedMotion={reducedMotion || poster} />
        <ambientLight intensity={0.35} />
        <directionalLight position={[-3, 5, 6]} intensity={1.1} color="#fff4e6" />
        <Rig layout={layout} reducedMotion={reducedMotion || poster} quality={quality} onNavigate={onNavigate} />
        <ContactShadows
          position={[0, layout.content.cy - layout.content.h / 2 - 0.05, 0]}
          opacity={0.38}
          scale={12}
          blur={2.6}
          far={4.5}
          resolution={quality < 1 ? 256 : 512}
          frames={reducedMotion || poster ? 1 : Infinity}
          color="#171512"
        />
        <ReadySignal />
      </Suspense>
    </Canvas>
  );
}
