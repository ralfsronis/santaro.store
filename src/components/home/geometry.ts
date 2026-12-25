import * as THREE from "three";

/**
 * Cherry body: a sphere reshaped into a cherry — slightly wider than tall, a soft dimple
 * where the stem enters, and a gentle point at the bottom. Equirectangular UVs are kept
 * so the Earth texture maps correctly.
 */
export function createCherryGeometry(widthSegments = 128, heightSegments = 96) {
  const geo = new THREE.SphereGeometry(1, widthSegments, heightSegments);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const theta = Math.acos(THREE.MathUtils.clamp(v.y, -1, 1)); // 0 at top
    // dimple at the top
    const dimple = 0.2 * Math.exp(-(theta * theta) / 0.05);
    // shoulders: cherries are fuller at the top half
    const shoulder = 0.04 * Math.sin(theta) * Math.max(0, Math.cos(theta));
    // subtle bottom point
    const bottom = 0.035 * Math.exp(-((Math.PI - theta) ** 2) / 0.06);
    const r = 1 - dimple + shoulder + bottom;
    v.multiplyScalar(r);
    v.x *= 1.04;
    v.z *= 1.02;
    v.y *= 0.94;
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

/** Tapered, curved horn built from a curve (TubeGeometry has constant radius, so this is custom). */
export function createHornGeometry(curve: THREE.Curve<THREE.Vector3>, baseRadius = 0.16, segments = 24, radial = 16) {
  const frames = curve.computeFrenetFrames(segments, false);
  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];
  const p = new THREE.Vector3();
  const n = new THREE.Vector3();
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    curve.getPointAt(t, p);
    const radius = baseRadius * Math.pow(1 - t, 0.85) + 0.004;
    for (let j = 0; j <= radial; j++) {
      const a = (j / radial) * Math.PI * 2;
      const sin = Math.sin(a);
      const cos = -Math.cos(a);
      n.x = cos * frames.normals[i].x + sin * frames.binormals[i].x;
      n.y = cos * frames.normals[i].y + sin * frames.binormals[i].y;
      n.z = cos * frames.normals[i].z + sin * frames.binormals[i].z;
      n.normalize();
      positions.push(p.x + radius * n.x, p.y + radius * n.y, p.z + radius * n.z);
      normals.push(n.x, n.y, n.z);
    }
  }
  for (let i = 0; i < segments; i++) {
    for (let j = 0; j < radial; j++) {
      const a = i * (radial + 1) + j;
      const b = (i + 1) * (radial + 1) + j;
      indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Stem: a tube that thins slightly towards the cherry. */
export function createStemGeometry(curve: THREE.Curve<THREE.Vector3>) {
  const geo = new THREE.TubeGeometry(curve, 48, 0.055, 10, false);
  // taper: thicker at the branch end (t=1), thinner at the cherry (t=0)
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const centre = new THREE.Vector3();
  const v = new THREE.Vector3();
  const rings = 49;
  const perRing = pos.count / rings;
  for (let r = 0; r < rings; r++) {
    const t = r / (rings - 1);
    curve.getPointAt(t, centre);
    const s = 0.7 + 0.45 * t;
    for (let k = 0; k < perRing; k++) {
      const i = r * perRing + k;
      v.fromBufferAttribute(pos, i).sub(centre).multiplyScalar(s).add(centre);
      pos.setXYZ(i, v.x, v.y, v.z);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

/** Leaf: an outline shape with a serrated edge, bent along its length and folded along the midrib. */
export function createLeafGeometry() {
  const shape = new THREE.Shape();
  const L = 1.9;
  const Wd = 0.62;
  const pts: THREE.Vector2[] = [];
  const steps = 40;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const w = Math.sin(Math.PI * Math.pow(t, 0.8)) * Wd * (1 - 0.15 * t);
    const serr = i % 2 === 0 ? 1 : 0.93;
    pts.push(new THREE.Vector2(t * L, w * serr));
  }
  for (let i = steps; i >= 0; i--) {
    const t = i / steps;
    const w = Math.sin(Math.PI * Math.pow(t, 0.8)) * Wd * (1 - 0.15 * t);
    const serr = i % 2 === 0 ? 1 : 0.93;
    pts.push(new THREE.Vector2(t * L, -w * serr));
  }
  shape.setFromPoints(pts);
  const geo = new THREE.ShapeGeometry(shape, 24);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const t = x / L;
    const fold = Math.abs(y) * 0.35; // V-fold along the midrib
    const bend = Math.sin(t * Math.PI * 0.9) * 0.28; // arch along the length
    pos.setZ(i, fold + bend);
  }
  geo.computeVertexNormals();
  // UV-ish attribute for the midrib shader: distance from centre line
  return geo;
}

/** A flattened, rounded wedge used for the angry brows and the mouth, extruded with a bevel. */
export function createExtruded(points: [number, number][], depth = 0.06, bevel = 0.025) {
  const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 3,
    curveSegments: 12,
  });
  geo.center();
  geo.computeVertexNormals();
  return geo;
}
