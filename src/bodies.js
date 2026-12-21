// Real bodies: rigged, animated models (Sketchfab, CC BY; see CREDITS.md), in place of the old reshaped statues.
// Bodies on a Mixamo skeleton share one library of clips (a zombie walk, a shamble, a crawl, and the Xbot set),
// retargeted live; the others play their own clips. Crowds are baked from these bodies in many different poses.
import * as THREE from 'three';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { gltf } from './assets.js';
import { Retargeter, canon } from './retarget.js';

// h: height in metres. mix: on a Mixamo skeleton (can take any library clip). own: state -> [clip name, time scale]
// skin: replace the model's material with dead flesh (for untextured models)
export const BODY = {
  flayed: { h: 1.8, mix: true },
  mottled: { h: 1.78, mix: true },
  zombie: { h: 1.76, mix: true, skin: 0x8a786c },
  crawler: { h: 1.7, mix: true, crawl: true },
  demon: { h: 2.1, own: { idle: ['await x 2', 1], walk: ['WALKING', 1], run: ['WALKING', 2.1], attack: ['atack', 1], die: ['dying', 1] } },
  runner: { h: 1.6, own: { idle: ['Armature_Armature', 0.12], walk: ['Armature_Armature', 0.45], run: ['Armature_Armature', 1] } },
  pask: { h: 1.3, own: { idle: ['Crawl.Forward', 0.3], walk: ['Walk.Forward', 1], run: ['Run.Forward', 1] } },
  spike: { h: 2.3, own: { idle: ['Armature|Idle|baselayer', 1] } },
  nurse: { h: 2.0, own: {} },
};
export const BODY_IDS = Object.keys(BODY);
// the shared clip library for Mixamo bodies: name -> [body file, clip name]
const LIB = { shamble: ['flayed', 'mixamo.com'], zwalk: ['zombie', 'ANIMATION ZOMBIE'], crawl: ['crawler', 'Animation'] };
// what each state looks like on a Mixamo body: [clip, time scale]; crawlers crawl at every speed
const MIXSTATE = {
  idle: [['shamble', 1], ['sad_pose', 1], ['shamble', 0.6], ['shamble', 0.8]],
  walk: [['zwalk', 1], ['zwalk', 0.8], ['sneak_pose', 1]],
  run: [['zwalk', 2.3], ['run', 1.15]],
  agree: [['agree', 1]],
};
const CRAWL = { idle: ['crawl', 0.15], walk: ['crawl', 1], run: ['crawl', 2.2] };
export const hasBody = id => !!gltf('b:' + id);

function findClip(file, name) { const g = gltf(file === 'Xbot' ? 'Xbot' : 'b:' + file); return g?.animations.find(a => a.name === name || a.name.endsWith('|' + name)); }
function libClip(k) { if (LIB[k]) { const [f, n] = LIB[k]; return { file: f, clip: findClip(f, n) }; } return { file: 'Xbot', clip: findClip('Xbot', k) }; }

// dead flesh for models that came without a texture: pale, grey-blue, mottled, dark in the creases
const skinCache = new Map();
function fleshSkin(color, unit) {
  const key = color + '|' + unit.toFixed(4); if (skinCache.has(key)) return skinCache.get(key);
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0 });
  m.onBeforeCompile = sh => {
    sh.uniforms.uUnit = { value: unit };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOP = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vOP; uniform float uUnit;
      float h3(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
        return mix(mix(mix(h3(i), h3(i+vec3(1,0,0)), f.x), mix(h3(i+vec3(0,1,0)), h3(i+vec3(1,1,0)), f.x), f.y),
                   mix(mix(h3(i+vec3(0,0,1)), h3(i+vec3(1,0,1)), f.x), mix(h3(i+vec3(0,1,1)), h3(i+vec3(1,1,1)), f.x), f.y), f.z); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 P = vOP * uUnit;
        float blot = n3(P * 9.0) * 0.55 + n3(P * 31.0) * 0.3 + n3(P * 120.0) * 0.15;
        diffuseColor.rgb *= mix(vec3(1.0), vec3(0.55, 0.5, 0.58), smoothstep(0.42, 0.8, blot) * 0.75);     // bruising, lividity
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.28, 0.06, 0.05), smoothstep(0.72, 0.86, n3(P * 14.0 + 3.0)) * 0.7); // raw places
        diffuseColor.rgb *= 0.9 + 0.15 * n3(P * 60.0);`);
  };
  m.userData.flesh = color; skinCache.set(key, m); return m;
}

// a sound-agnostic animated body: { root, model, height, play(state, fade, ts), update(dt), head bone, look }
export class Body {
  constructor(id, seed = Math.random() * 1000) {
    const def = BODY[id], src = gltf('b:' + id); this.id = id; this.def = def;
    const R = mulberry(seed);
    this.model = SkeletonUtils.clone(src.scene);
    this.model.updateMatrixWorld(true);
    let bb = new THREE.Box3().setFromObject(this.model, true); const h0 = bb.max.y - bb.min.y || 1;
    const H = def.h * (0.94 + R() * 0.12), k = H / h0; this.model.scale.multiplyScalar(k); this.model.updateMatrixWorld(true);
    bb = new THREE.Box3().setFromObject(this.model, true); const c = bb.getCenter(new THREE.Vector3());
    this.model.position.x -= c.x; this.model.position.z -= c.z; this.model.position.y -= bb.min.y;
    // every one a little different: skin tone, how dark, how wet
    const raw = new THREE.Box3(); this.model.traverse(o => { if (o.isMesh) { o.geometry.computeBoundingBox(); raw.union(o.geometry.boundingBox); } }); const rs = raw.getSize(new THREE.Vector3()), unit = Math.round(H / Math.max(rs.x, rs.y, rs.z) * 1e4) / 1e4;
    const tint = new THREE.Color().setHSL(0.02 + R() * 0.06, 0.1 + R() * 0.2, 0.55 + R() * 0.25);
    this.model.traverse(o => {
      if (!o.isMesh) return; o.frustumCulled = false; o.castShadow = true; o.userData.shared = true;
      if (!o.geometry.attributes.normal) o.geometry.computeVertexNormals();
      if (def.skin) o.material = fleshSkin(def.skin, unit);
      else if (o.material) { const m = o.material.clone(); if (m.color) m.color.multiply(tint).multiplyScalar(1.25); m.roughness = Math.max(m.roughness ?? 1, 0.62 + R() * 0.3); m.metalness = Math.min(m.metalness ?? 0, 0.1); m.envMapIntensity = 0.5; if (m.transparent && m.opacity > 0.9) { m.transparent = false; m.alphaTest = 0.5; } o.material = m; }
    });
    this.root = new THREE.Group(); this.root.add(this.model); this.height = H;
    this.mixer = new THREE.AnimationMixer(this.model); this.cur = null; this.srcs = {}; this.R = R;
    this.headBone = null; this.model.traverse(o => { if (!this.headBone && o.isBone && (canon(o.name) === 'Head' || /head/i.test(o.name) && !/end|top|front/i.test(o.name))) this.headBone = o; });
    this.look = null; this.state = null; this.frozen = false;
    // each Mixamo body keeps its own way of standing, walking and running
    if (def.mix) this.styles = Object.fromEntries(Object.entries(MIXSTATE).map(([s, L]) => [s, L[(R() * L.length) | 0]]));
    this.play('idle', 0);
  }
  // a hidden copy of a clip's own skeleton, driven by that clip, read back onto this body
  _src(file) {
    if (this.srcs[file]) return this.srcs[file];
    const g = gltf(file === 'Xbot' ? 'Xbot' : 'b:' + file), s = SkeletonUtils.clone(g.scene);
    s.traverse(o => { if (o.isMesh) o.visible = false; }); s.visible = false; this.root.add(s); this.root.updateMatrixWorld(true);
    return this.srcs[file] = { s, mixer: new THREE.AnimationMixer(s), rt: new Retargeter(this.model, s) };
  }
  play(state, fade = 0.35, ts = 1) {
    if (state === this.state && this.cur) { this.cur.timeScale = this._ts * ts; return; }
    this.state = state; let a = null, base = 1;
    if (this.def.mix) {
      const [k, t] = this.def.crawl ? (CRAWL[state] || CRAWL.idle) : (this.styles[state] || this.styles.idle); base = t;
      const { file, clip } = libClip(k); if (!clip) return;
      if (file === this.id) { a = this.mixer.clipAction(clip); this.via = null; }
      else { const S = this._src(file); a = S.mixer.clipAction(clip); this.via = S; }
    } else {
      const o = this.def.own[state] || this.def.own.idle; if (!o) return; base = o[1];
      const clip = findClip(this.id, o[0]); if (!clip) return; a = this.mixer.clipAction(clip); this.via = null;
    }
    this._ts = base; a.timeScale = base * ts; a.enabled = true;
    if (this.cur && this.cur !== a) { this.cur.fadeOut(fade); a.reset().fadeIn(fade).play(); } else a.reset().play();
    if (!this.cur) a.time = Math.random() * a.getClip().duration;
    this.cur = a;
  }
  update(dt) {
    if (this.frozen) return;
    if (this.via) { this.via.mixer.update(dt); this.via.s.updateMatrixWorld(true); this.via.rt.apply(); }
    else this.mixer.update(dt);
    // the head keeps turning toward what it is looking at, further than a neck should
    const t = this.look && this.look(), hb = this.headBone;
    if (t && hb) {
      this.root.updateMatrixWorld(true); hb.getWorldPosition(_p);
      const yawTo = Math.atan2(t.x - _p.x, t.z - _p.z), fwd = this.root.rotation.y + Math.PI; let d = yawTo - fwd; d = Math.atan2(Math.sin(d), Math.cos(d));
      d = Math.max(-2.2, Math.min(2.2, d)) * 0.9;
      hb.getWorldQuaternion(_w); _q.setFromAxisAngle(_up, d); _w.premultiply(_q); hb.parent.getWorldQuaternion(_pq); hb.quaternion.copy(_pq.invert().multiply(_w));
    }
  }
}
const _p = new THREE.Vector3(), _w = new THREE.Quaternion(), _q = new THREE.Quaternion(), _pq = new THREE.Quaternion(), _up = new THREE.Vector3(0, 1, 0);
function mulberry(a) { a = Math.floor(a * 9973) >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// ---------------------------------------------------------------- crowds
// A body frozen in one pose, as plain meshes (one part per material), feet at y = 0, facing +z.
const bakeCache = new Map();
export function bakeBody(id, state, frac, seed = 1) {
  const key = id + '|' + state + '|' + frac + '|' + seed; if (bakeCache.has(key)) return bakeCache.get(key);
  const b = new Body(id, seed); b.play(state, 0);
  const a = b.cur; if (a) { const d = a.getClip().duration; a.time = d * frac; if (b.via) { b.via.mixer.setTime(0); a.time = d * frac; b.via.mixer.update(0); b.via.s.updateMatrixWorld(true); b.via.rt.apply(); } else b.mixer.update(0); }
  b.root.updateMatrixWorld(true);
  const parts = new Map(), v = new THREE.Vector3();
  b.model.traverse(o => {
    if (!o.isMesh || !o.visible) return; const g = o.geometry, p = g.attributes.position, uv = g.attributes.uv;
    let P = parts.get(o.material); if (!P) parts.set(o.material, P = { pos: [], uv: [], idx: [], off: 0 });
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); if (o.isSkinnedMesh) o.applyBoneTransform(i, v); v.applyMatrix4(o.matrixWorld); P.pos.push(v.x, v.y, v.z); P.uv.push(uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0); }
    if (g.index) for (let i = 0; i < g.index.count; i++) P.idx.push(g.index.getX(i) + P.off); else for (let i = 0; i < p.count; i++) P.idx.push(i + P.off);
    P.off += p.count;
  });
  let minY = Infinity; for (const P of parts.values()) for (let i = 1; i < P.pos.length; i += 3) minY = Math.min(minY, P.pos[i]);
  const out = [];
  for (const [mat, P] of parts) {
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P.pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(P.uv, 2)); geo.setIndex(P.idx);
    geo.translate(0, -minY, 0); geo.computeVertexNormals(); geo.computeBoundingBox();
    const m = mat.userData.flesh !== undefined ? fleshSkin(mat.userData.flesh, 1) : mat.clone(); m.userData.shared = true;
    out.push({ geo, mat: m });
  }
  bakeCache.set(key, out); return out;
}
// the poses a crowd is made of: [body, state, fraction of the clip]
export function crowdPoses(lie) {
  const L = [];
  if (lie) { for (const f of [0.1, 0.35, 0.6, 0.85]) L.push(['crawler', 'walk', f]); for (const id of ['flayed', 'mottled', 'zombie']) if (hasBody(id)) L.push([id, 'idle', 0.3]); }
  else for (const id of ['flayed', 'mottled', 'zombie']) if (hasBody(id)) for (const [s, f] of [['idle', 0.2], ['idle', 0.65], ['walk', 0.25], ['walk', 0.7]]) L.push([id, s, f]);
  return L.filter(p => hasBody(p[0]));
}
