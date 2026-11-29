// HELL: terrain, sky, lava, embers, rain of fire, crowds of the damned, ice.
import * as THREE from 'three';
import { surf, gltf, character } from './assets.js';
import { textCanvas, canvasTex } from './textures.js';

const _o = new THREE.Object3D(), _v = new THREE.Vector3(), _bb = new THREE.Box3();

function heightOf(name) { const g = gltf(name); if (!g) return 1; g.scene.updateMatrixWorld(true); _bb.setFromObject(g.scene); return Math.max(0.001, _bb.max.y - _bb.min.y); }
export function place(c, name, x, z, ry, h, { y = 0, col = 'auto' } = {}) { return c.prop(name, x, y, z, ry, h / heightOf(name), col); }

// ---------------------------------------------------------------- sky + air
export function hellSky(c, { top = '#120204', mid = '#5a0c06', bottom = '#c03a10', fog = 0x2a0804, density = 0.02, hemi = 0.5 } = {}) {
  c.e.setAtmosphere({ fog, density, hemi, hemiSky: 0xff6a30, hemiGround: 0x200404, sun: 0.6 });
  c.e.sun.color.set(0xff5020); c.e.sun.position.set(0, 30, -60);
  const { c: cv, g } = textCanvas(16, 512); const gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, top); gr.addColorStop(0.4, mid); gr.addColorStop(0.5, bottom); gr.addColorStop(1, '#100202');
  g.fillStyle = gr; g.fillRect(0, 0, 16, 512);
  const s = new THREE.Mesh(new THREE.SphereGeometry(180, 24, 12), new THREE.MeshBasicMaterial({ map: canvasTex(cv), side: THREE.BackSide, fog: false, depthWrite: false, toneMapped: false }));
  s.renderOrder = -10; c.add(s); c.onUpdate(() => s.position.copy(c.head()));
}

// ---------------------------------------------------------------- lava (animated, self-lit)
let lavaTex = null;
function lavaTexture() {
  if (lavaTex) return lavaTex;
  const S = 256, { c: cv, g } = textCanvas(S, S), im = g.createImageData(S, S);
  const R = new Float32Array(64 * 64).map(() => Math.random());
  const vn = (x, y, p) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), at = (i, j) => R[((j % p + p) % p) * 64 + ((i % p + p) % p)];
    return (at(xi, yi) * (1 - u) + at(xi + 1, yi) * u) * (1 - v) + (at(xi, yi + 1) * (1 - u) + at(xi + 1, yi + 1) * u) * v; };
  const fbm = (x, y) => { let a = 0, w = 0.5, f = 1; for (let o = 0; o < 5; o++) { const p = 8 * f; a += w * vn(x * p, y * p, p); w *= 0.5; f *= 2; } return a; };
  const ramp = [[0, [8, 2, 1]], [0.42, [30, 6, 3]], [0.5, [120, 14, 2]], [0.58, [230, 70, 8]], [0.7, [255, 170, 40]], [1, [255, 240, 160]]];
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const w = fbm(x / S + 0.3, y / S), v = Math.min(1, Math.max(0, 1 - Math.abs(fbm(x / S + w * 0.4, y / S + w * 0.4) - 0.5) * 3.2));
    let k = 1; while (k < ramp.length - 1 && ramp[k][0] < v) k++; const [a0, c0] = ramp[k - 1], [a1, c1] = ramp[k], t = Math.min(1, Math.max(0, (v - a0) / (a1 - a0)));
    const i = (y * S + x) * 4; for (let ch = 0; ch < 3; ch++) im.data[i + ch] = c0[ch] + (c1[ch] - c0[ch]) * t; im.data[i + 3] = 255;
  }
  g.putImageData(im, 0, 0); lavaTex = canvasTex(cv); lavaTex.wrapS = lavaTex.wrapT = THREE.RepeatWrapping; return lavaTex;
}
export const lavaMap = () => lavaTexture();
export function lava(c, x, z, w, d, { y = 0, speed = 0.01, rep = 8 } = {}) {
  const t = lavaTexture().clone(); t.needsUpdate = true; t.repeat.set(rep * w / d > rep ? rep : rep, rep * d / w);
  const m = new THREE.MeshBasicMaterial({ map: t, color: 0xffffff, toneMapped: false });
  const me = c.mesh(new THREE.PlaneGeometry(w, d, 1, 1).rotateX(-Math.PI / 2), m, x, y, z);
  c.onUpdate(dt => { t.offset.y += speed * dt * 3; t.offset.x = Math.sin(c.timeT * 0.2) * 0.02; });
  return me;
}

// ---------------------------------------------------------------- embers rising / fire falling
export function particles(c, { n = 600, area = 24, rise = true, color = 0xff7a20, size = 0.12, speed = 1.4 } = {}) {
  const pos = new Float32Array(n * 3), vel = new Float32Array(n);
  for (let i = 0; i < n; i++) { pos[i * 3] = (Math.random() - 0.5) * area; pos[i * 3 + 1] = Math.random() * 14; pos[i * 3 + 2] = (Math.random() - 0.5) * area; vel[i] = (0.4 + Math.random()) * speed; }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const { c: cv, g } = textCanvas(32, 32); const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,240,200,1)'); gr.addColorStop(0.3, 'rgba(255,140,40,0.9)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 32, 32);
  const m = new THREE.PointsMaterial({ map: canvasTex(cv), color, size, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true, toneMapped: false });
  const p = new THREE.Points(geo, m); p.frustumCulled = false; c.add(p);
  c.onUpdate(dt => {
    const h = c.head(); p.position.set(h.x, 0, h.z); const a = geo.attributes.position.array;
    for (let i = 0; i < n; i++) { const k = i * 3; if (rise) { a[k + 1] += vel[i] * dt; a[k] += Math.sin(c.timeT + i) * dt * 0.3; if (a[k + 1] > 14) a[k + 1] = 0; } else { a[k + 1] -= vel[i] * dt * 4; if (a[k + 1] < 0) { a[k + 1] = 14 + Math.random() * 6; a[k] = (Math.random() - 0.5) * area; a[k + 2] = (Math.random() - 0.5) * area; } } }
    geo.attributes.position.needsUpdate = true;
  });
  return p;
}

// ---------------------------------------------------------------- the damned (baked human poses, instanced)
const bakeCache = {};
export function bakePose(clip = 'sad_pose', t = 0.5) {
  const key = clip + t; if (bakeCache[key]) return bakeCache[key];
  const ch = character('XbotLow'); const a = ch.actions[clip] || ch.actions.idle; a.play(); ch.mixer.update(t); ch.root.updateMatrixWorld(true);
  const pos = [], idx = []; let off = 0; const v = new THREE.Vector3();
  ch.root.traverse(o => { if (!o.isSkinnedMesh) return; const src = o.geometry, p = src.attributes.position; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); o.applyBoneTransform(i, v); v.applyMatrix4(o.matrixWorld); pos.push(v.x, v.y, v.z); } for (const i of src.index.array) idx.push(i + off); off += p.count; });
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  geo.computeBoundingBox(); geo.translate(0, -geo.boundingBox.min.y, 0);
  return bakeCache[key] = geo;
}
const fleshMats = {};
const NOISE = `
float h3(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float vn(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
float fbm(vec3 p){ return 0.5 * vn(p) + 0.25 * vn(p * 2.03) + 0.125 * vn(p * 4.01) + 0.0625 * vn(p * 8.05); }`;
// kind 'burnt': charred skin split by glowing cracks. 'frozen': grey-blue skin under frost.
export function flesh(kind = 'burnt') {
  if (fleshMats[kind]) return fleshMats[kind];
  const m = fleshMats[kind] = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: kind === 'burnt' ? 0.75 : 0.35 });
  m.onBeforeCompile = sh => {
    sh.uniforms.uT = { value: 0 }; m.userData.sh = sh;
    sh.vertexShader = 'uniform float uT;\nvarying vec3 vP;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vP = position;
      float ph = float(gl_InstanceID) * 1.7;
      ${kind === 'burnt' ? `transformed.x += sin(uT * 1.3 + position.y * 3.0 + ph) * 0.03 * position.y;
      transformed.z += cos(uT * 1.1 + position.y * 2.0 + ph) * 0.02 * position.y;` : ''}`);
    sh.fragmentShader = 'uniform float uT;\nvarying vec3 vP;\n' + NOISE + '\n' + sh.fragmentShader
      .replace('#include <color_fragment>', kind === 'burnt' ? `#include <color_fragment>
        float n = fbm(vP * 7.0), big = fbm(vP * 2.0 + 3.0);
        float crack = 1.0 - smoothstep(0.0, 0.035, abs(n - 0.5));
        diffuseColor.rgb = mix(vec3(0.035, 0.022, 0.018), vec3(0.32, 0.14, 0.10), smoothstep(0.35, 0.75, big)) * (0.6 + 0.8 * fbm(vP * 25.0));` : `#include <color_fragment>
        float big = fbm(vP * 3.0), fr = fbm(vP * 30.0);
        diffuseColor.rgb = mix(vec3(0.22, 0.25, 0.30), vec3(0.55, 0.50, 0.52), big) + vec3(0.3, 0.35, 0.4) * smoothstep(0.6, 0.8, fr);`)
      .replace('#include <emissivemap_fragment>', kind === 'burnt' ? `#include <emissivemap_fragment>
        totalEmissiveRadiance += vec3(1.0, 0.28, 0.04) * crack * (0.55 + 0.45 * sin(uT * 1.7 + vP.y * 5.0 + big * 9.0)) * 1.6;` : '#include <emissivemap_fragment>');
  };
  return m;
}
export function tickFlesh(c) { c.onUpdate(() => { for (const m of Object.values(fleshMats)) if (m.userData.sh) m.userData.sh.uniforms.uT.value = c.timeT; }); }
// a crowd: list of [x, y, z, yaw, scale]
export function crowd(c, list, clip = 'sad_pose', t = 0.5, kind = 'burnt') {
  const im = new THREE.InstancedMesh(bakePose(clip, t), flesh(kind), list.length);
  list.forEach(([x, y, z, r, s = 1], i) => { _o.position.set(x, y, z); _o.rotation.set(0, r, 0); _o.scale.setScalar(s); _o.updateMatrix(); im.setMatrixAt(i, _o.matrix); });
  im.castShadow = false; im.userData.shared = true; im.frustumCulled = false; c.add(im); return im;
}

// ---------------------------------------------------------------- cliffs, ground, carved inscription
export function canyon(c, x0, x1, z0, z1, h = 24) {
  const rock = surf('rock_wall_08', { size: 6, color: 0x7a5a50 }), ground = surf('burned_ground_01', { size: 5, color: 0x9a7a70 });
  c.floor(x0, z1, x1, z0, ground);
  for (let z = z1; z < z0; z += 6) { for (const [sx, x] of [[-1, x0], [1, x1]]) { const w = 3 + Math.random() * 4, hh = h * (0.7 + Math.random() * 0.5); c.box(x + sx * w / 2, 0, z + 3, w, hh, 6.4, rock, { collide: true }); } }
}
export function carved(c, x, y, z, ry, lines, w = 12, h = 3) {
  const px = 1024, ph = Math.round(px * h / w), { c: cv, g } = textCanvas(px, ph);
  g.fillStyle = '#1a0c08'; g.fillRect(0, 0, px, ph);
  for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(${60 + Math.random() * 40},${30 + Math.random() * 20},20,${Math.random() * 0.4})`; g.fillRect(Math.random() * px, Math.random() * ph, 3, 3); }
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ff5a18'; g.shadowColor = '#ff2000'; g.shadowBlur = 20;
  lines.forEach((l, i) => { g.font = `bold ${Math.round(ph / (lines.length + 1.2))}px Georgia, serif`; g.fillText(l, px / 2, ph * (i + 0.6) / (lines.length + 0.2)); });
  return c.mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: canvasTex(cv), toneMapped: false }), x, y, z, ry);
}
// an iron cage hanging from a chain, with someone in it
export function cage(c, x, y, z, s = 1) {
  const m = surf('rusty_metal_02', { size: 0.5, metal: 0.3, rough: 0.8, color: 0x3a2a22 }), grp = new THREE.Group(); grp.position.set(x, y, z);
  for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2, bar = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 2.2 * s), m); bar.position.set(Math.cos(a) * 0.6 * s, 0, Math.sin(a) * 0.6 * s); grp.add(bar); }
  for (const yy of [-1.1, 1.1]) { const ring = new THREE.Mesh(new THREE.TorusGeometry(0.6 * s, 0.03, 4, 20), m); ring.rotation.x = Math.PI / 2; ring.position.y = yy * s; grp.add(ring); }
  const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 30), m); chain.position.y = 16 * s; grp.add(chain);
  const body = new THREE.Mesh(bakePose('sad_pose', 0.5), flesh()); body.position.y = -1.08 * s; body.scale.setScalar(s * 0.95); grp.add(body);
  c.add(grp); let t = Math.random() * 6; c.onUpdate(dt => { t += dt; grp.rotation.z = Math.sin(t * 0.5) * 0.04; grp.rotation.y += dt * 0.05; });
  return grp;
}
export function wind(c, vol = 0.25) {
  const a = c.g.audio; if (!a.ctx) return; const ctx = a.ctx, n = ctx.createBufferSource(); n.buffer = a.noiseBuf; n.loop = true;
  const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 500; f.Q.value = 0.6; const g = ctx.createGain(); g.gain.value = vol;
  const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 0.08; lg.gain.value = 300; lfo.connect(lg); lg.connect(f.frequency); lfo.start();
  n.connect(f); f.connect(g); g.connect(a.master); n.start();
  const orig = c.dispose.bind(c); c.dispose = () => { try { n.stop(); lfo.stop(); } catch (e) { } orig(); };
}
export function roar(c, x, y, z, vol = 0.7) { c.sfx(['d_roar1', 'd_roar2', 'd_roar3', 'd_monster1', 'd_monster4'], x, y, z, { vol, ref: 6, rate: 0.7 + Math.random() * 0.2 }); }
