// The demon builder. A handful of AI-made base bodies (assets/chars/*.glb) are reshaped per figure from a seed:
// limb and neck lengths, a hunch, arms that hang, reach or bend wrong, a head lolled to one side, wasting,
// and skin tint. Hero demons also move without a skeleton: head and arms are driven in the vertex shader,
// updated at a lower rate than the world (frame skipping), freezing and then snapping.
import * as THREE from 'three';
import { gltf, sound } from './assets.js';
import { LINES } from './lines.js';
import { Body, hasBody, bakeBody, crowdPoses } from './bodies.js';

export const DEMONS = ['damned', 'gadarene', 'watcher', 'locust', 'legion'];
// target height in metres; humanoid models were generated in an A-pose (arms out at 45 degrees)
const SPEC = {
  damned: { h: 1.8, human: true },
  gadarene: { h: 1.85, human: true },
  watcher: { h: 3.6, human: true },
  locust: { h: 1.6, human: false, yaw: -Math.PI / 2 }, // generated facing +x
  legion: { h: 3.0, human: false },
};
export const has = id => !!gltf(id);

// seeded random numbers, so a figure looks the same every time it is built from the same seed
export function rng(seed) { let s = (Math.abs(Math.floor(seed * 9973)) % 2147483646) + 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// one merged geometry per model, in metres, feet at y = 0, centred, facing +z
const baseCache = {};
function base(id) {
  if (baseCache[id]) return baseCache[id];
  const g = gltf(id); if (!g) return null;
  g.scene.updateMatrixWorld(true);
  const parts = [];
  g.scene.traverse(o => { if (o.isMesh) parts.push(o); });
  // most of these models are a single mesh; keep the first material and merge positions/uvs
  const pos = [], uv = [], idx = []; let off = 0;
  for (const o of parts) {
    const gg = o.geometry, p = gg.attributes.position, t = gg.attributes.uv, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); pos.push(v.x, v.y, v.z); uv.push(t ? t.getX(i) : 0, t ? t.getY(i) : 0); }
    if (gg.index) for (let i = 0; i < gg.index.count; i++) idx.push(gg.index.getX(i) + off); else for (let i = 0; i < p.count; i++) idx.push(i + off);
    off += p.count;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx);
  if (SPEC[id].yaw) geo.rotateY(SPEC[id].yaw);
  geo.computeBoundingBox(); const bb = geo.boundingBox, s = SPEC[id].h / (bb.max.y - bb.min.y);
  geo.translate(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2); geo.scale(s, s, s);
  return baseCache[id] = { geo, mat: parts[0].material, h: SPEC[id].h };
}

// Reshape a copy of the base body. Returns { geo, mat, h, neck, shoulders } (pivots for the shader motion).
const variantCache = {};
export function variant(id, seed, o = {}) {
  const key = id + '|' + seed + '|' + JSON.stringify(o); if (variantCache[key]) return variantCache[key];
  const b = base(id); if (!b) return null;
  const R = rng(seed + 0.123), r = (a, c) => a + R() * (c - a), H = b.h;
  const geo = b.geo.clone(), p = geo.attributes.position, n = p.count;
  const w = new Float32Array(n * 3); // head, left arm, right arm weights for the shader
  let neckY = 0.84 * H, shY = 0.8 * H;
  if (SPEC[id].human) {
    const P = {
      leg: o.leg ?? r(0.95, 1.22), torso: o.torso ?? r(0.95, 1.15), neck: o.neck ?? r(0, 0.11) * H,
      armL: o.armL ?? r(1.0, 1.35), armR: o.armR ?? r(1.0, 1.35),
      // how far each arm drops from the A-pose (positive = hang down) and reaches forward
      dropL: o.dropL ?? r(-0.2, 0.75), dropR: o.dropR ?? r(-0.2, 0.75), fwdL: o.fwdL ?? r(-0.3, 0.9), fwdR: o.fwdR ?? r(-0.3, 0.9),
      hunch: o.hunch ?? r(-0.05, 0.55), lean: o.lean ?? r(-0.12, 0.12),
      tilt: o.tilt ?? (R() < 0.5 ? -1 : 1) * r(0.05, 0.75), nod: o.nod ?? r(-0.25, 0.45), turn: o.turn ?? r(-0.4, 0.4),
      waste: o.waste ?? r(0.78, 1.05), lump: o.lump ?? r(0, 0.03),
    };
    const hip = 0.5 * H, sh = 0.8 * H, shX = 0.12 * H;
    const v = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler(), piv = new THREE.Vector3();
    for (let i = 0; i < n; i++) {
      v.fromBufferAttribute(p, i); const y0 = v.y, ax = Math.abs(v.x), side = v.x < 0 ? -1 : 1;
      // arms: outside the shoulders and above the hips
      const wa = ss(0.1 * H, 0.17 * H, ax) * ss(0.42 * H, 0.5 * H, y0) * (1 - ss(0.9 * H, 0.95 * H, y0));
      if (wa > 0) {
        const L = side < 0 ? P.armL : P.armR, drop = side < 0 ? P.dropL : P.dropR, fwd = side < 0 ? P.fwdL : P.fwdR;
        piv.set(side * shX, sh, 0); v.sub(piv).multiplyScalar(1 + (L - 1) * wa);
        q.setFromEuler(e.set(-fwd * wa, 0, side * drop * wa)); v.applyQuaternion(q).add(piv);
        w[i * 3 + (side < 0 ? 1 : 2)] = wa;
      }
      // head
      const wh = ss(0.84 * H, 0.885 * H, y0) * (1 - ss(0.13 * H, 0.17 * H, ax));
      if (wh > 0) { piv.set(0, 0.86 * H, 0); v.sub(piv); q.setFromEuler(e.set(P.nod * wh, P.turn * wh, P.tilt * wh)); v.applyQuaternion(q).add(piv); w[i * 3] = wh; }
      // wasting and lumps: squeeze the body in, unevenly
      const k = P.waste + P.lump * Math.sin(y0 * 23 + seed) * Math.sin(v.x * 17 + v.z * 13);
      v.x *= y0 > 0.12 * H ? k + (1 - k) * wa : 1; v.z *= k;
      // proportions: legs, torso, neck
      let y = v.y;
      if (y0 < hip) y = y * P.leg; else if (y0 < sh) y = hip * P.leg + (y - hip) * P.torso; else y = hip * P.leg + (sh - hip) * P.torso + (y - sh);
      y += P.neck * ss(0.8 * H, 0.86 * H, y0);
      v.y = y;
      // hunch forward from the hips, and lean
      const wb = ss(hip, 0.75 * H, y0);
      if (wb > 0) { piv.set(0, hip * P.leg, 0); v.sub(piv); q.setFromEuler(e.set(P.hunch * wb, 0, P.lean * wb)); v.applyQuaternion(q).add(piv); }
      p.setXYZ(i, v.x, v.y, v.z);
    }
    neckY = hip * P.leg + (sh - hip) * P.torso + 0.06 * H + P.neck; shY = hip * P.leg + (sh - hip) * P.torso;
  } else {
    const sx = o.sx ?? r(0.85, 1.2), sy = o.sy ?? r(0.85, 1.2), sz = o.sz ?? r(0.85, 1.25), tw = o.twist ?? r(-0.3, 0.3);
    for (let i = 0; i < n; i++) { let x = p.getX(i) * sx, y = p.getY(i) * sy, z = p.getZ(i) * sz; const a = tw * y / H, c = Math.cos(a), s = Math.sin(a); p.setXYZ(i, x * c - z * s, y, x * s + z * c); }
  }
  geo.setAttribute('aW', new THREE.BufferAttribute(w, 3));
  geo.computeVertexNormals(); geo.computeBoundingBox();
  // feet back on the ground
  const minY = geo.boundingBox.min.y; geo.translate(0, -minY, 0);
  return variantCache[key] = { geo, mat: b.mat, h: geo.boundingBox.max.y, neck: neckY - minY, shoulders: shY - minY, shX: 0.12 * H };
}

// Skin: keep the model's own texture, darken it, vary it per figure, and add slow wet movement.
// Hero demons get their own material so the head and arms can move independently.
const NOISE = `float h3(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float vn(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }`;
export function skin(src, { tint = [1, 1, 1], dark = 0.7, glow = 0.25, wet = 0.5, live = false } = {}) {
  const m = src.clone(); m.envMapIntensity = 0.3; m.metalness = 0; m.roughness = 1 - wet * 0.15;
  if (m.specularIntensity !== undefined) m.specularIntensity = 0.35;
  if (m.emissive) m.emissiveIntensity = (m.emissiveIntensity ?? 1) * glow;
  m.color = new THREE.Color(tint[0] * dark, tint[1] * dark, tint[2] * dark);
  m.transparent = false; m.side = THREE.FrontSide;
  const U = m.userData.u = { uT: { value: 0 }, uHead: { value: new THREE.Vector3() }, uArmL: { value: new THREE.Vector3() }, uArmR: { value: new THREE.Vector3() },
    uNeck: { value: new THREE.Vector3() }, uShL: { value: new THREE.Vector3() }, uShR: { value: new THREE.Vector3() } };
  m.customProgramCacheKey = () => 'demon' + (live ? 'L' : '');
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = `uniform float uT; uniform vec3 uHead, uArmL, uArmR, uNeck, uShL, uShR; attribute vec3 aW; varying vec3 vP;
mat3 rotX(float a){ float c = cos(a), s = sin(a); return mat3(1,0,0, 0,c,s, 0,-s,c); }
mat3 rotY(float a){ float c = cos(a), s = sin(a); return mat3(c,0,-s, 0,1,0, s,0,c); }
mat3 rotZ(float a){ float c = cos(a), s = sin(a); return mat3(c,s,0, -s,c,0, 0,0,1); }
vec3 turnAt(vec3 p, vec3 piv, vec3 a, float w){ return piv + rotY(a.y * w) * rotX(a.x * w) * rotZ(a.z * w) * (p - piv); }
` + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
  vP = position;
  ${live ? `transformed = turnAt(transformed, uShL, uArmL, aW.y); transformed = turnAt(transformed, uShR, uArmR, aW.z); transformed = turnAt(transformed, uNeck, uHead, aW.x);` : `
  #ifdef USE_INSTANCING
    // the crowd is never quite still: each one rocks, slowly, at its own pace (weeping), heads hanging lower on the swing
    float fid = instanceMatrix[3].x * 1.7 + instanceMatrix[3].z * 3.1; float sp = 0.45 + fract(fid * 0.37) * 0.5;
    float sw = sin(uT * sp + fid) * (0.5 + 0.5 * sin(uT * 0.13 + fid * 2.0));
    transformed.z += sw * 0.045 * position.y; transformed.y -= max(0.0, sw) * 0.02 * position.y * aW.x * 4.0;
  #endif`}`);
    sh.fragmentShader = 'uniform float uT; varying vec3 vP;\n' + NOISE + '\n' + sh.fragmentShader.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
  float wetN = vn(vP * 9.0 + vec3(0.0, -uT * 0.15, 0.0)); roughnessFactor = clamp(roughnessFactor - smoothstep(0.6, 0.85, wetN) * ${(wet * 0.6).toFixed(2)}, 0.35, 1.0);`)
      .replace('#include <map_fragment>', `#include <map_fragment>
  diffuseColor.rgb *= 0.75 + 0.45 * vn(vP * 4.0);`);
  };
  return m;
}

// A single demon in the world. kind: one of DEMONS. Returns a handle with .root and motion controls.
export function demon(c, id, seed = Math.random() * 1000, o = {}) {
  const V = variant(id, seed, o.shape || {}); if (!V) return null;
  const R = rng(seed + 7), mat = skin(V.mat, { tint: o.tint || [0.85 + R() * 0.3, 0.8 + R() * 0.2, 0.8 + R() * 0.2], dark: o.dark ?? 0.55 + R() * 0.3, glow: o.glow ?? 0.2, wet: o.wet ?? 0.4 + R() * 0.4, live: true });
  const mesh = new THREE.Mesh(V.geo, mat); mesh.castShadow = true; mesh.frustumCulled = false; mesh.userData.shared = true;
  const root = new THREE.Group(); root.add(mesh); if (o.scale) root.scale.setScalar(o.scale); c.add(root);
  const U = mat.userData.u; U.uNeck.value.set(0, V.neck, 0); U.uShL.value.set(-V.shX, V.shoulders, 0); U.uShR.value.set(V.shX, V.shoulders, 0);
  // motion: a target pose that changes in jerks; the displayed pose catches up at a stuttering rate
  const fps = o.fps ?? 6 + R() * 6, want = { head: new THREE.Vector3(), l: new THREE.Vector3(), r: new THREE.Vector3() };
  let acc = 0, next = 0, frozen = false;
  const h = {
    root, mesh, V, seed,
    look: null, // set to a () => Vector3 to make the head turn toward it
    freeze(v = true) { frozen = v; },
    set head(v) { want.head.copy(v); },
  };
  c.onUpdate(dt => {
    U.uT.value = c.timeT; if (frozen) return;
    next -= dt; if (next <= 0) {
      next = 0.4 + R() * (R() < 0.15 ? 0.1 : 3); const big = R() < 0.25;
      want.head.set((R() - 0.4) * (big ? 1.4 : 0.4), (R() - 0.5) * (big ? 2.2 : 0.6), (R() - 0.5) * (big ? 1.6 : 0.3));
      want.l.set((R() - 0.5) * 0.8, 0, (R() - 0.5) * 0.6); want.r.set((R() - 0.5) * 0.8, 0, (R() - 0.5) * 0.6);
    }
    const t = h.look && h.look();
    if (t) { // the head keeps turning toward you, past where a neck should stop
      const p = root.position; const a = Math.atan2(t.x - p.x, t.z - p.z) - root.rotation.y;
      want.head.y = Math.atan2(Math.sin(a), Math.cos(a)) * 1.15;
    }
    acc += dt; if (acc < 1 / fps) return; const k = Math.min(1, acc * (R() < 0.1 ? 30 : 5)); acc = 0;
    U.uHead.value.lerp(want.head, k); U.uArmL.value.lerp(want.l, k); U.uArmR.value.lerp(want.r, k);
  });
  return h;
}

// A drop-in for the old animated cast (cast.js Actor): same calls (place, face, faceTo, play, say, head, pos,
// visible, update, deform), but the body is a demon. 'walk' is a lurching, uneven gait; a tiny time scale freezes it.
let actorSeed = 0;
// which real bodies stand in for each kind of demon
const RIGS = { damned: ['flayed', 'mottled', 'zombie', 'flayed'], gadarene: ['demon', 'runner'], watcher: ['spike'] };
export class DemonActor {
  constructor(c, id = 'damned', o = {}) {
    this.c = c; this.g = c.g; this.id = id;
    // a real rigged body where there is one for this kind of demon
    const pool = (o.crawl ? ['crawler'] : RIGS[id] || []).filter(hasBody), seed = o.seed ?? 200 + ++actorSeed * 17.9;
    if (pool.length && !o.legacy) {
      const B = this.body = new Body(pool[Math.floor(Math.abs(Math.sin(seed * 12.9898)) * 43758.5453 % 1 * pool.length)], seed);
      this.root = B.root; this.model = B.model; c.add(this.root);
      const self = this; this.h = { root: B.root, mesh: B.model, V: { h: B.height }, get look() { return B.look; }, set look(f) { B.look = f; }, freeze(v = true) { B.frozen = v; } };
      this.height = B.height; this.state = 'idle'; this.ts = 1; this.yaw = 0; this.crawl = !!o.crawl; if (this.crawl) this.height = 0.7;
      c.onUpdate(dt => { if (self.root.visible) B.update(dt * self.ts); });
      return;
    }
    this.h = demon(c, id, seed, o); this.root = this.h.root; this.model = this.h.mesh;
    this.height = this.h.V.h * (o.scale || 1); this.state = 'idle'; this.ts = 1; this.ph = Math.random() * 6; this.yaw = 0; this.crawl = !!o.crawl;
    if (this.crawl) this.height = 0.7;
    c.onUpdate(dt => this._tick(dt));
  }
  get pos() { return this.root.position; }
  get head() { return new THREE.Vector3(this.root.position.x, this.root.position.y + this.height * 0.93, this.root.position.z); }
  place(x, z, yaw = 0, y = 0) { this.root.position.set(x, y, z); this.face(yaw); }
  face(yaw) { this.yaw = yaw; this.root.rotation.y = yaw + Math.PI; }
  faceTo(x, z) { this.face(Math.atan2(-(x - this.root.position.x), -(z - this.root.position.z))); }
  play(name, fade, ts = 1) { this.state = name; this.ts = ts; if (this.body) { this.body.play(name, fade ?? 0.3, 1); return; } this.h.freeze(ts < 0.01); }
  update() { }
  deform() { return this; }
  set visible(v) { this.root.visible = v; } get visible() { return this.root.visible; }
  say(id, { vol = 1.2 } = {}) { // a voiced line at the head, with a caption; resolves when it ends
    const L = LINES[id], buf = sound('vo_' + id), dur = buf ? buf.duration : Math.max(2, (L?.text.length || 20) * 0.06);
    if (L) this.g.hud.sub(`${L.who}:  ${L.text}`, dur + 0.5, L.color);
    if (buf) this.g.audio.play('vo_' + id, this.head, { vol, ref: 2.2, jitter: 0 });
    return new Promise(res => this.g.after(dur + 0.25, res));
  }
  _tick(dt) {
    if (this.body) return;
    const m = this.model, t = (this.c.timeT + this.ph) * this.ts;
    if (this.ts < 0.01) return;
    if (this.crawl) { // on all fours, belly almost on the ground; moving, it scuttles in uneven bursts
      const mv = this.state === 'walk' || this.state === 'run', sp = this.state === 'run' ? 11 : 6, s = Math.sin(t * sp);
      // tipped forward onto its face (head toward +z), pulled back so it crawls around its own centre
      m.rotation.x = 1.32 + (mv ? s * 0.06 : 0); m.position.y = 0.32 + (mv ? Math.abs(s) * 0.07 : Math.sin(t * 0.8) * 0.01); m.position.z = -0.9;
      m.rotation.z = mv ? Math.sin(t * sp * 0.5) * 0.14 : 0; return;
    }
    if (this.state === 'run') { // a sprint that is all wrong: bent double, jerking side to side
      const s = Math.sin(t * 10); m.position.y = Math.abs(s) * 0.09; m.rotation.x = 0.42 + Math.abs(s) * 0.08; m.rotation.z = s * 0.16;
    } else if (this.state === 'walk') { // a limp: one step lands hard, the other drags
      const s = Math.sin(t * 5.5); m.position.y = Math.abs(s) * 0.06 - (s > 0 ? 0.03 : 0); m.rotation.z = s * 0.09; m.rotation.x = 0.12 + Math.abs(Math.cos(t * 5.5)) * 0.05;
    } else if (this.state === 'agree') { m.rotation.x = Math.sin(t * 3) * 0.08; m.position.y = 0; m.rotation.z = 0; }
    else { m.position.y = 0; m.rotation.z = Math.sin(t * 0.7) * 0.02; m.rotation.x = Math.sin(t * 0.4) * 0.03; }
  }
}

// A light copy of a body for crowds (VR can't draw hundreds of 50k-face figures): vertices snapped to a grid of
// `cell` metres and merged, then collapsed triangles dropped. Keeps the shape and the texture; loses fine detail.
const lowCache = new WeakMap();
export function lowPoly(geo, cell = 0.035) {
  if (lowCache.has(geo)) return lowCache.get(geo);
  const p = geo.attributes.position, uv = geo.attributes.uv, w = geo.attributes.aW, ix = geo.index.array;
  const map = new Map(), remap = new Int32Array(p.count), pos = [], uvs = [], ws = [];
  for (let i = 0; i < p.count; i++) {
    const k = Math.round(p.getX(i) / cell) + ',' + Math.round(p.getY(i) / cell) + ',' + Math.round(p.getZ(i) / cell);
    let j = map.get(k);
    if (j === undefined) { j = pos.length / 3; map.set(k, j); pos.push(p.getX(i), p.getY(i), p.getZ(i)); uvs.push(uv.getX(i), uv.getY(i)); ws.push(w ? w.getX(i) : 0, w ? w.getY(i) : 0, w ? w.getZ(i) : 0); }
    remap[i] = j;
  }
  const idx = [], seen = new Set();
  for (let t = 0; t < ix.length; t += 3) {
    const a = remap[ix[t]], b = remap[ix[t + 1]], c = remap[ix[t + 2]]; if (a === b || b === c || a === c) continue;
    const key = [a, b, c].sort((x, y) => x - y).join(','); if (seen.has(key)) continue; seen.add(key); idx.push(a, b, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setAttribute('aW', new THREE.Float32BufferAttribute(ws, 3));
  g.setIndex(idx); g.computeVertexNormals(); g.computeBoundingBox();
  lowCache.set(geo, g); return g;
}

// a crowd that can all turn to look at you at once: returns { turnTo(x, z, k), reset() }
export function watchingCrowd(c, list, o = {}) {
  const parts = []; const ok = damnedCrowd(c, list, { ...o, collect: parts }); if (!ok) return null;
  let k = 0, target = null, last = null;
  c.onUpdate(dt => {
    const want = target ? 1 : 0; if (!last || Math.abs(k - want) < 0.001) return; k += (want - k) * Math.min(1, dt * (target ? 2.5 : 0.6));
    for (const { im, items } of parts) {
      items.forEach((it, i) => {
        const a = Math.atan2(last.x - it.x, last.z - it.z); let d = a - it.r; d = Math.atan2(Math.sin(d), Math.cos(d)); const yaw = it.r + d * k;
        _o.position.set(it.x, it.y, it.z); _o.rotation.set(it.tilt, yaw, 0); _o.scale.copy(it.s); _o.updateMatrix(); im.setMatrixAt(i, _o.matrix);
      });
      im.instanceMatrix.needsUpdate = true;
    }
  });
  return { turnTo(p) { target = p ? { x: p.x, z: p.z } : null; if (target) last = target; }, get k() { return k; } };
}

// Many of the damned at once, none alike: each figure gets its own reshaped body when the count is small;
// big crowds share a pool of distinct bodies, with every instance scaled and turned differently.
// list: [x, y, z, yaw, scale, tilt]
const _o = new THREE.Object3D();
// crowd postures: arms hanging or clutching, bent, heads down or lolled (no one stands in the A-pose they were made in)
function crowdShape(R) {
  const k = R();
  if (k < 0.35) return { dropL: 0.75 + R() * 0.15, dropR: 0.7 + R() * 0.2, fwdL: R() * 0.3, fwdR: R() * 0.3, hunch: 0.25 + R() * 0.35, nod: 0.3 + R() * 0.4 };     // hanging, head down
  if (k < 0.6) return { dropL: 0.55 + R() * 0.2, dropR: 0.55 + R() * 0.2, fwdL: 1.1 + R() * 0.4, fwdR: 1.1 + R() * 0.4, hunch: 0.5 + R() * 0.3, nod: 0.5 };         // hands over the face
  if (k < 0.8) return { dropL: 0.8, dropR: -0.1 + R() * 0.3, fwdL: 0.1, fwdR: 1.3 + R() * 0.5, hunch: 0.1 + R() * 0.2, tilt: (R() - 0.5) * 1.4 };                 // one arm reaching out
  return { dropL: 0.82, dropR: 0.82, fwdL: 0, fwdR: 0, hunch: -0.05, nod: -0.2 - R() * 0.3, tilt: (R() - 0.5) * 0.4 };                                              // stiff, face up, mouth open
}
export function damnedCrowd(c, list, { id = 'damned', pool = 10, onGround = true, lie = false, dark = 0.6, seed = 1, scale = 1, low = list.length > 2, collect = null } = {}) {
  const poses = id === 'damned' ? crowdPoses(lie) : [];
  if (poses.length) return bodyCrowd(c, list, poses, { pool, onGround, lie, dark, seed, scale, low, collect });
  if (!has(id)) return false;
  const P = Math.min(pool, list.length), groups = Array.from({ length: P }, () => []);
  list.forEach((it, i) => groups[i % P].push(it));
  groups.forEach((L, gi) => {
    if (!L.length) return; const s = seed * 31 + gi * 7.7 + list.length, R = rng(s), V = variant(id, s, id === 'damned' ? crowdShape(rng(s + 3)) : {});
    const mat = skin(V.mat, { tint: [0.8 + R() * 0.35, 0.75 + R() * 0.25, 0.75 + R() * 0.2], dark: dark * (0.7 + R() * 0.5), wet: 0.3 + R() * 0.5 });
    const im = new THREE.InstancedMesh(low ? lowPoly(V.geo, 0.045 * V.h / 1.8) : V.geo, mat, L.length);
    const items = [];
    L.forEach(([x, y, z, r, sc0 = 1, tilt = 0], i) => {
      const sc = sc0 * scale;
      const G = c.g.player.ground, gy = onGround && G ? G(x, z) : 0; _o.position.set(x, gy + y, z);
      _o.rotation.set(lie ? -Math.PI / 2 + tilt : tilt, r, 0, lie ? 'YXZ' : 'XYZ');
      const fat = 0.85 + Math.random() * 0.3; _o.scale.set(sc * fat, sc * (0.9 + Math.random() * 0.2), sc * fat); _o.updateMatrix(); im.setMatrixAt(i, _o.matrix);
      items.push({ x, y: gy + y, z, r, tilt, s: _o.scale.clone() });
    });
    if (collect) collect.push({ im, items });
    im.userData.shared = true; im.frustumCulled = false; im.receiveShadow = true; c.add(im);
    c.onUpdate(() => { mat.userData.u.uT.value = c.timeT; });
  });
  return true;
}

// A crowd of real bodies, each group in a different pose of a different body (never the same figure twice in a row).
// Far-off crowds use a coarse copy of each pose so hundreds can stand at once.
function bodyCrowd(c, list, poses, { pool, onGround, lie, dark, seed, scale, low, collect }) {
  const R = rng(seed * 7.1 + list.length), order = poses.map((p, i) => [R(), p]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  const P = Math.min(Math.max(pool, Math.min(order.length, 12)), list.length), groups = Array.from({ length: P }, () => []);
  list.forEach((it, i) => groups[i % P].push(it));
  const G = c.g.player.ground;
  groups.forEach((L, gi) => {
    if (!L.length) return; const [bid, st, fr] = order[gi % order.length], prone = bid === 'crawler';
    const parts = bakeBody(bid, st, fr, 1 + (gi / order.length | 0) * 3.7);
    const shade = (0.55 + R() * 0.45) * Math.min(1.2, dark / 0.5 + 0.2);
    const items = [];
    L.forEach(([x, y, z, r, sc0 = 1, tilt = 0]) => {
      const sc = sc0 * scale, gy = onGround && G ? G(x, z) : 0; _o.position.set(x, gy + y, z);
      _o.rotation.set(lie && !prone ? -Math.PI / 2 + tilt : tilt, r, 0, lie ? 'YXZ' : 'XYZ');
      const fat = 0.9 + Math.random() * 0.2; _o.scale.set(sc * fat, sc * (0.92 + Math.random() * 0.16), sc * fat); _o.updateMatrix();
      items.push({ x, y: gy + y, z, r, tilt, s: _o.scale.clone(), m: _o.matrix.clone() });
    });
    for (const { geo, mat } of parts) {
      const m = mat.clone(); if (mat.onBeforeCompile) m.onBeforeCompile = mat.onBeforeCompile; if (m.color) m.color.multiplyScalar(shade);
      const im = new THREE.InstancedMesh(low ? lowPoly(geo, 0.03) : geo, m, L.length);
      items.forEach((it, i) => im.setMatrixAt(i, it.m));
      im.userData.shared = true; im.frustumCulled = false; im.receiveShadow = true; c.add(im);
      if (collect) collect.push({ im, items });
    }
  });
  return true;
}
