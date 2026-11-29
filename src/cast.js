// The cast: realistic Sketchfab characters, animated either by their own clips or by
// Mixamo clips (from the Xbot rig) retargeted live onto their skeletons. They speak voiced lines.
import * as THREE from 'three';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { gltf, sound } from './assets.js';
import { Retargeter, canon } from './retarget.js';
import { layer } from './hell.js';
import { LINES } from './lines.js';

// height in metres; own: name map to the model's own clips (otherwise Mixamo clips are retargeted)
export const CAST = {
  mama: { file: 'mama', h: 1.7 }, doll: { file: 'doll', h: 1.63, own: { idle: 'Take 001' } }, dale: { file: 'dale', h: 1.8 }, victim: { file: 'victim', h: 1.62 },
};

const _v = new THREE.Vector3(), _ax = new THREE.Vector3(), _q = new THREE.Quaternion(), _w = new THREE.Quaternion(), _pq = new THREE.Quaternion();

export class Actor {
  constructor(game, id, { scene } = {}) {
    const def = CAST[id]; this.g = game; this.id = id; this.def = def;
    const src = gltf(def.file);
    this.model = SkeletonUtils.clone(src.scene);
    this.model.traverse(o => { if (o.isMesh) { o.frustumCulled = false; o.castShadow = true; o.userData.shared = true; if (o.material) { o.material.envMapIntensity = 0.6; layer(o.material); } if (/hair/i.test((o.material && o.material.name) || '') || /hair/i.test(o.name)) o.visible = false; } });
    // scale to a real height, feet on the floor, centred
    this.model.updateMatrixWorld(true);
    let bb = new THREE.Box3().setFromObject(this.model); const h = bb.max.y - bb.min.y || 1;
    this.model.scale.multiplyScalar(def.h / h); this.model.updateMatrixWorld(true);
    bb = new THREE.Box3().setFromObject(this.model); const c = bb.getCenter(new THREE.Vector3());
    this.model.position.x -= c.x; this.model.position.z -= c.z; this.model.position.y -= bb.min.y;
    this.root = new THREE.Group(); this.root.add(this.model); (scene || game.engine.world).add(this.root);
    this.height = def.h;
    // animation: own clips
    this.mixer = new THREE.AnimationMixer(this.model); this.acts = {};
    if (def.own) for (const [k, n] of Object.entries(def.own)) { const clip = src.animations.find(a => a.name === n); if (clip) this.acts[k] = this.mixer.clipAction(clip); }
    // animation: Mixamo clips retargeted from a hidden Xbot rig
    if (!def.only) {
      const xb = gltf('Xbot'); this.src = SkeletonUtils.clone(xb.scene); this.src.visible = false;
      this.src.traverse(o => { if (o.isMesh) o.visible = false; });
      this.root.add(this.src); this.root.updateMatrixWorld(true);
      this.rt = new Retargeter(this.model, this.src);
      this.smixer = new THREE.AnimationMixer(this.src);
      for (const clip of xb.animations) if (!this.acts[clip.name]) this.acts[clip.name] = { clip, src: true };
      this.src.position.set(0, 0, 0);
    }
    this.cur = null; this.yaw = 0; this.play('idle');
  }
  get pos() { return this.root.position; }
  get head() { return _v.set(this.root.position.x, this.root.position.y + this.height * 0.93, this.root.position.z).clone(); }
  place(x, z, yaw = 0, y = 0) { this.root.position.set(x, y, z); this.face(yaw); }
  face(yaw) { this.yaw = yaw; this.root.rotation.y = yaw + Math.PI; }
  faceTo(x, z) { this.face(Math.atan2(-(x - this.root.position.x), -(z - this.root.position.z))); }
  play(name, fade = 0.35, ts = 1, once = false) {
    let a = this.acts[name] || this.acts.idle; if (!a) return;
    if (a.src) { a = this.acts[name] = this.smixer.clipAction(a.clip); a._src = true; }
    a.timeScale = ts;
    if (once) { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; }
    if (this.cur === a && !once) return;
    a.reset().fadeIn(fade).play(); if (this.cur && this.cur !== a) this.cur.fadeOut(fade); this.cur = a;
  }
  update(dt) {
    this.mixer.update(dt);
    if (this.rt && this.cur && this.cur._src) { this.smixer.update(dt); this.src.updateMatrixWorld(true); this.rt.apply(); }
    if (this.df) this._deform(dt);
  }
  // Wrongness: the neck drawn out long, the head hanging at an angle no living neck allows, and jerking.
  deform({ stretch = 2.4, roll = 1.25, twitch = 1 } = {}) {
    const find = k => { let b = null; this.model.traverse(o => { if (!b && o.isBone && canon(o.name) === k) b = o; }); return b; };
    const head = find('Head'); if (!head) return this;
    this.df = { head, p0: head.position.clone(), stretch, roll, twitch, t: 0, j: new THREE.Quaternion(), jt: new THREE.Quaternion() };
    return this;
  }
  _deform(dt) {
    const d = this.df, h = d.head; d.t -= dt;
    if (d.t <= 0 && d.twitch) { d.t = 0.12 + Math.random() * (Math.random() < 0.3 ? 0.2 : 1.8); _ax.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize(); d.jt.setFromAxisAngle(_ax, (Math.random() - 0.5) * 0.7 * d.twitch); }
    d.j.slerp(d.jt, Math.min(1, dt * 25)); // snaps, not drifts
    h.position.copy(d.p0).multiplyScalar(d.stretch);
    const ry = this.root.rotation.y; _ax.set(Math.sin(ry), 0, Math.cos(ry)); _q.setFromAxisAngle(_ax, d.roll);
    h.getWorldQuaternion(_w); _w.premultiply(d.j).premultiply(_q); h.parent.getWorldQuaternion(_pq); h.quaternion.copy(_pq.invert().multiply(_w)); h.updateMatrixWorld(true);
  }
  set visible(v) { this.root.visible = v; } get visible() { return this.root.visible; }
  // speak a voiced line: spatial audio at the head + a caption. Resolves when the line ends.
  say(id, { vol = 1.2 } = {}) {
    const L = LINES[id]; const buf = sound('vo_' + id); const dur = buf ? buf.duration : Math.max(2, (L?.text.length || 20) * 0.06);
    if (L) this.g.hud.sub(`${L.who}:  ${L.text}`, dur + 0.5, L.color);
    if (buf) this.g.audio.play('vo_' + id, this.head, { vol, ref: 2.2, jitter: 0 });
    return new Promise(res => this.g.after(dur + 0.25, res));
  }
}

// a voice from nowhere in particular (a PA speaker, a shout across the field)
export function voice(game, id, pos, vol = 1.2) {
  const L = LINES[id], buf = sound('vo_' + id), dur = buf ? buf.duration : 3;
  if (L) game.hud.sub(`${L.who}:  ${L.text}`, dur + 0.5, L.color);
  if (buf) game.audio.play('vo_' + id, pos || null, { vol, ref: 3, jitter: 0 });
  return new Promise(res => game.after(dur + 0.25, res));
}

// Freeze a cast member in a pose and keep only the mesh: realistic, textured static bodies that can be
// instanced by the dozen (the crowds of the damned). Returns [{ geo, mat }] with feet at y = 0, facing +z.
const bakeCache = {};
const ROLL = { mama: 1.3, dale: -1.15, doll: 0.95, victim: -1.4 };
export function bakeActor(game, id, clip = 'sad_pose', t = 0.5, roll) {
  const key = id + clip + t + (roll ?? ''); if (bakeCache[key]) return bakeCache[key];
  const a = new Actor(game, id, { scene: new THREE.Scene() }); a.root.rotation.y = 0;
  a.deform({ stretch: 1.6 + Math.abs(roll ?? 1) * 0.6, roll: roll ?? ROLL[id] ?? 1.2, twitch: 0 });
  a.play(clip, 0); a.update(0.001); a.update(t); a.root.updateMatrixWorld(true);
  const parts = [], v = new THREE.Vector3(); let minY = 1e9;
  a.model.traverse(o => {
    if (!o.isSkinnedMesh || !o.visible) return; const g = o.geometry, p = g.attributes.position, pos = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); o.applyBoneTransform(i, v); v.applyMatrix4(o.matrixWorld); pos[i * 3] = v.x; pos[i * 3 + 1] = v.y; pos[i * 3 + 2] = v.z; if (v.y < minY) minY = v.y; }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    if (g.attributes.uv) geo.setAttribute('uv', g.attributes.uv); if (g.index) geo.setIndex(g.index);
    parts.push({ geo, mat: o.material });
  });
  for (const pt of parts) { pt.geo.translate(0, -minY, 0); pt.geo.computeVertexNormals(); }
  a.root.removeFromParent();
  return bakeCache[key] = parts;
}
