// HELL: sculpted terrain, rock, smoke and fire, the damned, chains, worms, locusts.
// Everything is shaped by noise; nothing is a box.
import * as THREE from 'three';
import { surf, gltf, character } from './assets.js';
import { textCanvas, canvasTex } from './textures.js';
import { bakeActor } from './cast.js';
import { damnedCrowd, demon, has as hasDemon, variant, skin } from './demons.js';

const _o = new THREE.Object3D();
export const rnd = (a, b) => a + Math.random() * (b - a);

// ---------------------------------------------------------------- noise (deterministic)
const P = new Uint8Array(512); { const p = [...Array(256).keys()]; let s = 1337; for (let i = 255; i > 0; i--) { s = (s * 16807) % 2147483647; const j = s % (i + 1); [p[i], p[j]] = [p[j], p[i]]; } for (let i = 0; i < 512; i++) P[i] = p[i & 255]; }
const hsh = (x, y) => P[(P[x & 255] + (y & 255)) & 511] / 255;
export function noise2(x, y) { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  return (hsh(xi, yi) * (1 - u) + hsh(xi + 1, yi) * u) * (1 - v) + (hsh(xi, yi + 1) * (1 - u) + hsh(xi + 1, yi + 1) * u) * v; }
export function fbm2(x, y, o = 5) { let a = 0, w = 0.5, f = 1; for (let i = 0; i < o; i++) { a += w * noise2(x * f + i * 7.1, y * f - i * 3.3); w *= 0.5; f *= 2.03; } return a; }
export const ridged = (x, y) => { let a = 0, w = 0.5, f = 1; for (let i = 0; i < 4; i++) { a += w * (1 - Math.abs(noise2(x * f, y * f) * 2 - 1)); w *= 0.5; f *= 2.1; } return a; };
export const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// ---------------------------------------------------------------- sky + air
export function hellSky(c, { top = '#050102', mid = '#1a0503', bottom = '#4a1006', fog = 0x0c0302, density = 0.03, hemi = 0.2, hemiSky = 0xff6a30, hemiGround = 0x100202, sun = 0 } = {}) {
  c.e.setAtmosphere({ fog, density, hemi, hemiSky, hemiGround, sun });
  const { c: cv, g } = textCanvas(16, 512); const gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, top); gr.addColorStop(0.42, mid); gr.addColorStop(0.5, bottom); gr.addColorStop(1, '#000000');
  g.fillStyle = gr; g.fillRect(0, 0, 16, 512);
  const s = new THREE.Mesh(new THREE.SphereGeometry(180, 24, 12), new THREE.MeshBasicMaterial({ map: canvasTex(cv), side: THREE.BackSide, fog: false, depthWrite: false, toneMapped: false }));
  s.renderOrder = -10; c.add(s); c.onUpdate(() => s.position.copy(c.head()));
}

// ---------------------------------------------------------------- terrain
// h(x, z) -> height. Becomes the floor the player walks on. hole(x, z) cuts triangles away.
export function terrain(c, h, { x0 = -120, x1 = 120, z0 = -120, z1 = 120, seg = 2, tex = 'burned_ground_01', size = 6, color = 0xffffff, hole = null, rim = null } = {}) {
  const nx = Math.ceil((x1 - x0) / seg), nz = Math.ceil((z1 - z0) / seg);
  const pos = new Float32Array((nx + 1) * (nz + 1) * 3), uv = new Float32Array((nx + 1) * (nz + 1) * 2), idx = [];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    let x = x0 + i * seg, z = z0 + j * seg; const k = j * (nx + 1) + i;
    // rim: vertices inside a circle are pulled onto it, so the edge of a hole is a clean curve, not a sawtooth
    if (rim) { const dx = x - rim.x, dz = z - rim.z, r = Math.hypot(dx, dz); if (r < rim.r) { const f = rim.r / Math.max(r, 1e-3); x = rim.x + dx * f; z = rim.z + dz * f; } }
    const y = h(x, z);
    pos.set([x, y, z], k * 3); uv.set([x / size, (z - y * 0.6) / size], k * 2);
  }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const a = j * (nx + 1) + i, b = a + 1, cc = a + nx + 1, d = cc + 1;
    if (hole) { const mx = x0 + (i + 0.5) * seg, mz = z0 + (j + 0.5) * seg; if (hole(mx, mz)) continue; }
    idx.push(a, cc, b, b, cc, d);
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
  const m = surf(tex, { size, color, rough: 1 }); const me = new THREE.Mesh(geo, m); me.receiveShadow = true; c.add(me);
  c.g.player.ground = h; c.ground = h;
  return h;
}

// ---------------------------------------------------------------- rock (noise-displaced, instanced)
const rockGeos = [];
function rockGeo(k) {
  if (rockGeos[k]) return rockGeos[k];
  const g = new THREE.IcosahedronGeometry(1, 4); const p = g.attributes.position, v = new THREE.Vector3(), uv = new Float32Array(p.count * 2);
  const ox = k * 17.3, sx = 0.8 + (k % 3) * 0.3, sy = 0.55 + (k % 2) * 0.35;
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); const n = fbm2(v.x * 1.6 + ox, v.z * 1.6 + v.y * 1.3, 4), r = ridged(v.x * 3 + v.y + ox, v.z * 3 - v.y);
    let d = 0.72 + n * 0.55 + r * 0.12; if (v.y < -0.2) d *= 0.85 + 0.15 * (v.y + 1);
    v.multiplyScalar(d); v.x *= sx; v.y *= sy; v.y = Math.max(v.y, -0.25);
    p.setXYZ(i, v.x, v.y, v.z); uv[i * 2] = (v.x + v.z) * 0.5; uv[i * 2 + 1] = v.y * 0.5;
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.computeVertexNormals(); return rockGeos[k] = g;
}
// list: [x, z, scale, yaw?, sink?] -> sits on the ground
export function rocks(c, list, { tex = 'cliff_side', color = 0xb8a8a0, collide = true } = {}) {
  const m = surf(tex, { size: 3, color, rough: 1 }), by = [[], [], [], [], [], []];
  list.forEach((r, i) => by[i % 6].push(r));
  by.forEach((L, k) => {
    if (!L.length) return; const im = new THREE.InstancedMesh(rockGeo(k), m, L.length);
    L.forEach(([x, z, s, ry = Math.random() * 6.28, sink = 0.15], i) => {
      const y = (c.ground ? c.ground(x, z) : 0) - sink * s; _o.position.set(x, y, z); _o.rotation.set(rnd(-0.15, 0.15), ry, rnd(-0.15, 0.15)); _o.scale.set(s, s * rnd(0.7, 1.3), s * rnd(0.8, 1.2)); _o.updateMatrix(); im.setMatrixAt(i, _o.matrix);
      if (collide && s > 0.5) c.e.colliders.add(x - s * 0.7, z - s * 0.7, x + s * 0.7, z + s * 0.7, s < 1 ? 'low' : undefined);
    });
    im.castShadow = true; im.receiveShadow = true; im.userData.shared = true; c.add(im);
  });
}
// a rough wall of rock around a pit, facing inward
export function pitWall(c, x, z, r0, r1, top, depth, { tex = 'cliff_side', color = 0x6a5a54, seg = 72, rows = 40 } = {}) {
  const geo = new THREE.CylinderGeometry(r0, r1, depth, seg, rows, true); const p = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const px = p.getX(i), py = p.getY(i), pz = p.getZ(i), a = Math.atan2(pz, px);
    const d = 1 + (fbm2(Math.cos(a) * 3 + 9, Math.sin(a) * 3 + py * 0.06) - 0.5) * 0.22 + (ridged(Math.cos(a) * 8, Math.sin(a) * 8 + py * 0.15) - 0.5) * 0.08;
    p.setXYZ(i, px * d, py, pz * d); uv.setXY(i, (a + Math.PI) * r0 / 6, py / 6);
  }
  geo.computeVertexNormals();
  const m = surf(tex, { size: 6, color, rough: 1 }).clone(); m.side = THREE.BackSide;
  const me = new THREE.Mesh(geo, m); me.position.set(x, top - depth / 2, z); me.receiveShadow = true; c.add(me); return me;
}

// ---------------------------------------------------------------- smoke + fire (GPU particles)
let puffTex = null;
function puff() {
  if (puffTex) return puffTex; const S = 64, { c: cv, g } = textCanvas(S, S), im = g.createImageData(S, S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const dx = x / S - 0.5, dy = y / S - 0.5, r = Math.hypot(dx, dy) * 2, n = fbm2(x / 9, y / 9, 4); const a = Math.max(0, 1 - r) ** 1.5 * (0.45 + n * 0.9); const k = (y * S + x) * 4; im.data[k] = im.data[k + 1] = im.data[k + 2] = 255; im.data[k + 3] = Math.min(255, a * 255); }
  g.putImageData(im, 0, 0); puffTex = canvasTex(cv); return puffTex;
}
// a rising column. fire: additive, yellow->red. smoke: dark, normal blend.
// Billboards: camera-facing quads built per eye in view space (WebXR-safe, unlike gl_PointSize sprites,
// which pop out at the edge of the view and clamp in size on the Quest).
const QUAD = (() => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; })();
function billboards(c, n, mat) {
  const g = new THREE.InstancedBufferGeometry(); g.index = QUAD.index; g.setAttribute('position', QUAD.attributes.position);
  const seed = new Float32Array(n * 3); for (let i = 0; i < n; i++) seed.set([Math.random(), Math.random() * 6.28, Math.random()], i * 3);
  g.setAttribute('seed', new THREE.InstancedBufferAttribute(seed, 3)); g.instanceCount = n;
  const me = new THREE.Mesh(g, mat); me.frustumCulled = false; c.add(me); c.onUpdate(() => { mat.uniforms.uT.value = c.timeT; }); return me;
}
const BB = `vec4 mv = viewMatrix * modelMatrix * vec4(p, 1.0); float ca = cos(seed.y * 3.0 + uT * 0.2 * (seed.z - 0.5)), sa = sin(seed.y * 3.0 + uT * 0.2 * (seed.z - 0.5));
  mv.xy += mat2(ca, -sa, sa, ca) * position.xy * sz; gl_Position = projectionMatrix * mv; vUv = position.xy + 0.5;`;
// a rising column. fire: additive, yellow->red. smoke: dark, normal blend. size in metres.
export function plume(c, x, y, z, { n = 60, h = 12, w = 2, size = 3, speed = 1.5, fire = false, color = 0x1a1210, color2, alpha = 0.5, spread = 1 } = {}) {
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: fire ? THREE.AdditiveBlending : THREE.NormalBlending,
    uniforms: { uT: { value: 0 }, map: { value: puff() }, c1: { value: new THREE.Color(fire ? 0xffd070 : color) }, c2: { value: new THREE.Color(color2 ?? (fire ? 0xa01800 : color)) }, H: { value: h }, W: { value: w }, S: { value: size * 1.2 }, SP: { value: speed }, A: { value: alpha }, SPR: { value: spread } },
    vertexShader: `attribute vec3 seed; uniform float uT, H, W, S, SP, SPR; varying float vL, vA; varying vec2 vUv;
      void main(){ float life = fract(uT * SP / H + seed.x); vL = life; vA = seed.z;
        float r = W * (0.25 + life * SPR) * (0.4 + seed.z); vec3 p = vec3(cos(seed.y + life * 2.0) * r, life * H, sin(seed.y + life * 2.0) * r);
        p.x += sin(uT * 0.3 + seed.y) * life * W * 0.6; float sz = S * (0.5 + life * 1.5);
        ${BB} }`,
    fragmentShader: `uniform sampler2D map; uniform vec3 c1, c2; uniform float A; varying float vL, vA; varying vec2 vUv;
      void main(){ vec4 t = texture2D(map, vUv); float a = t.a * A * smoothstep(0.0, 0.12, vL) * (1.0 - smoothstep(0.55, 1.0, vL));
        if (a < 0.004) discard; gl_FragColor = vec4(mix(c1, c2, smoothstep(0.0, 0.6, vL)) * (0.7 + 0.3 * vA), a); }` });
  const me = billboards(c, n, m); me.position.set(x, y, z); me.renderOrder = fire ? 6 : 5; return me;
}
// a fire on the ground: flames + smoke
export function fire(c, x, z, s = 1, { smoke = true, y } = {}) {
  const gy = y ?? (c.ground ? c.ground(x, z) : 0);
  plume(c, x, gy, z, { fire: true, n: Math.round(60 * s), h: 2.2 * s, w: 0.38 * s, size: 0.45 * s, speed: 2.2, alpha: 0.55, spread: 0.15 });
  plume(c, x, gy, z, { fire: true, n: Math.round(14 * s), h: 0.8 * s, w: 0.5 * s, size: 0.9 * s, speed: 1.2, alpha: 0.35, spread: 0.4 });
  if (smoke) plume(c, x, gy + 1.2 * s, z, { n: 24, h: 9 * s, w: 1 * s, size: 2.4 * s, speed: 1.0, color: 0x1a1210, alpha: 0.35 });
}

// ---------------------------------------------------------------- embers rising / ash falling (around the head)
export function particles(c, { n = 600, area = 24, rise = true, color = 0xff7a20, size = 0.12, speed = 1.4, additive = true } = {}) {
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    uniforms: { uT: { value: 0 }, uC: { value: new THREE.Vector3() }, AR: { value: area }, SP: { value: speed * (rise ? 1 : -1) }, sz0: { value: size }, col: { value: new THREE.Color(color) } },
    vertexShader: `attribute vec3 seed; uniform float uT, AR, SP, sz0; uniform vec3 uC; varying vec2 vUv; varying float vF;
      void main(){ float sp = SP * (0.4 + seed.z);
        float y = fract(seed.z * 7.13 + uT * sp / 14.0) * 14.0;
        vec3 w = vec3(seed.x * AR, 0.0, fract(seed.y / 6.28 + seed.z * 3.1) * AR) + vec3(sin(uT * 0.5 + seed.y) * 0.4, 0.0, 0.0);
        vec3 p = vec3(uC.x + (fract((w.x - uC.x) / AR) - 0.5) * AR, uC.y - 4.0 + y, uC.z + (fract((w.z - uC.z) / AR) - 0.5) * AR);
        vF = smoothstep(0.0, 1.5, y) * (1.0 - smoothstep(12.0, 14.0, y)); float sz = sz0;
        ${BB} }`,
    fragmentShader: `uniform vec3 col; varying vec2 vUv; varying float vF; void main(){ float d = length(vUv - 0.5) * 2.0; float a = (1.0 - smoothstep(0.0, 1.0, d)) * vF; if (a < 0.01) discard; gl_FragColor = vec4(col * (1.0 + 2.0 * (1.0 - d)), a); }` });
  const me = billboards(c, n, m); c.onUpdate(() => m.uniforms.uC.value.copy(c.head())); return me;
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
export function lava(c, x, z, w, d, { y = 0, speed = 0.01, rep = 8, color = 0xffffff, seg = 1, swell = 0.6 } = {}) {
  const t = lavaTexture().clone(); t.needsUpdate = true; t.repeat.set(rep, rep * d / w);
  const m = new THREE.MeshBasicMaterial({ map: t, color, toneMapped: false });
  const geo = new THREE.PlaneGeometry(w, d, seg, seg).rotateX(-Math.PI / 2);
  if (seg > 1) { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, (fbm2(p.getX(i) * 0.08, p.getZ(i) * 0.08, 3) - 0.5) * swell); }
  const me = c.mesh(geo, m, x, y, z);
  c.onUpdate(dt => { t.offset.y += speed * dt * 3; t.offset.x = Math.sin(c.timeT * 0.2) * 0.02; });
  return me;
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
export const clipLen = name => gltf('XbotLow')?.animations.find(a => a.name === name)?.duration || 1;
const fleshMats = {};
// ---- every figure its own body: seeded from where it stands, so no two are alike
const HS = 'float hs(float n){ return fract(sin(n) * 43758.5453); }\n';
const VARIETY = `
  #ifdef USE_INSTANCING
    float fid = dot(instanceMatrix[3].xyz, vec3(12.9898, 78.233, 37.719));
  #else
    float fid = dot(modelMatrix[3].xyz, vec3(12.9898, 78.233, 37.719));
  #endif
  vI = fid;
  if (uV > 0.5) {
    float r1 = hs(fid * 1.13 + 0.1), r2 = hs(fid * 2.71 + 1.3), r3 = hs(fid * 3.17 + 2.9), r4 = hs(fid * 5.03 + 4.1), r5 = hs(fid * 7.39 + 5.7);
    float y = vP.y; vec3 q = transformed;
    float body = smoothstep(0.5, 1.0, y) * (1.0 - smoothstep(1.35, 1.65, y));
    q.xz *= mix(1.0, mix(0.55, 1.3, r1 * r1), body);                       // starved .. swollen
    float bend = smoothstep(0.8, 1.9, y) * mix(-0.45, 1.0, r2);              // arched back .. folded double
    q.z += bend * (y - 0.8); q.y -= abs(bend) * (y - 0.8) * 0.4;
    float tw = step(0.5, r4) * mix(-1.4, 1.4, r3) * smoothstep(0.7, 1.6, y);   // wrung like a rag
    float cs = cos(tw), sn = sin(tw); q.xz = mat2(cs, -sn, sn, cs) * q.xz;
    q.y *= mix(0.88, 1.32, r5);                                             // stunted .. towering
    transformed = q;
  }`;
const HOLES = `
  if (uV > 0.5) {
    float hn = fbm(vP * 2.4 + vec3(fract(vI * 0.013) * 50.0));
    float holes = step(0.45, hs(vI * 9.1));
    if (holes > 0.5 && hn > 0.66) discard;                                  // burned right through
    crack = max(crack, holes * smoothstep(0.58, 0.66, hn));
    diffuseColor.rgb *= mix(vec3(0.7, 0.66, 0.64), vec3(1.25, 1.05, 0.95), hs(vI * 4.3));
  }`;
const NOISE = `
float h3(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float vn(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
float fbm(vec3 p){ return 0.5 * vn(p) + 0.25 * vn(p * 2.03) + 0.125 * vn(p * 4.01) + 0.0625 * vn(p * 8.05); }`;
// 'burnt': charred skin split by glowing cracks. 'shade': nearly black, dust-grey. 'raw': flayed, wet.
export function flesh(kind = 'burnt') {
  if (fleshMats[kind]) return fleshMats[kind];
  const m = fleshMats[kind] = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: kind === 'raw' ? 0.45 : 0.95, envMapIntensity: 0.25, side: THREE.DoubleSide });
  const col = {
    burnt: `float n = fbm(vP * 7.0), big = fbm(vP * 2.0 + 3.0); float crack = 1.0 - smoothstep(0.0, 0.03, abs(n - 0.5));
      diffuseColor.rgb = mix(vec3(0.012, 0.009, 0.008), vec3(0.09, 0.04, 0.03), smoothstep(0.4, 0.8, big)) * (0.5 + fbm(vP * 25.0));`,
    shade: `float big = fbm(vP * 3.0); float crack = 0.0; diffuseColor.rgb = mix(vec3(0.02, 0.018, 0.017), vec3(0.07, 0.065, 0.06), big) * (0.6 + 0.8 * fbm(vP * 30.0));`,
    raw: `float big = fbm(vP * 4.0), crack = 0.0; diffuseColor.rgb = mix(vec3(0.16, 0.02, 0.015), vec3(0.32, 0.12, 0.09), big) * (0.6 + 0.7 * fbm(vP * 22.0));`,
  }[kind];
  m.customProgramCacheKey = () => 'flesh-' + kind;
  m.onBeforeCompile = sh => {
    sh.uniforms.uT = { value: 0 }; sh.uniforms.uV = { value: 1 }; m.userData.sh = sh;
    sh.vertexShader = 'uniform float uT, uV;\nvarying vec3 vP; varying float vI;\n' + HS + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vP = position; ${VARIETY}
      float ph = fid;
      transformed.x += sin(uT * 1.3 + position.y * 3.0 + ph) * ${kind === 'shade' ? '0.012' : '0.03'} * position.y;
      transformed.z += cos(uT * 1.1 + position.y * 2.0 + ph) * 0.02 * position.y;`);
    sh.fragmentShader = 'uniform float uT, uV;\nvarying vec3 vP; varying float vI;\n' + HS + NOISE + '\n' + sh.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>\n${col}\n${HOLES}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += vec3(1.0, 0.25, 0.03) * crack * (0.75 + 0.25 * sin(uT * 0.4 + big * 6.0)) * 1.6;`);
  };
  return m;
}
export function tickFlesh(c) { c.onUpdate(() => { for (const m of Object.values(fleshMats)) if (m.userData.sh) m.userData.sh.uniforms.uT.value = c.timeT; }); }
// a crowd: list of [x, y, z, yaw, scale, tilt]; y is relative to the ground
export function crowd(c, list, clip = 'sad_pose', t = 0.5, kind = 'burnt', { onGround = true, lie = false } = {}) {
  // the AI-made damned replace the old robot figures; giants (scale 2+) are Watchers
  const giant = list.length && (list[0][4] || 1) >= 2, dark = { shade: 0.3, burnt: 0.6, raw: 0.85, corpse: 0.55 }[kind] ?? 0.6;
  const seed = list.length * 1.3 + (list[0] ? list[0][0] * 0.7 + list[0][2] * 0.3 : 0) + (lie ? 50 : 0);
  if (giant && hasDemon('watcher') && damnedCrowd(c, list, { id: 'watcher', onGround, lie, dark: dark * 0.8, seed, scale: 0.5, low: true })) return null;
  if (damnedCrowd(c, list, { onGround, lie, dark, seed })) return null;
  const im = new THREE.InstancedMesh(bakePose(clip, t), flesh(kind), list.length);
  list.forEach(([x, y, z, r, s = 1, tilt = 0], i) => {
    const gy = onGround && c.ground ? c.ground(x, z) : 0;
    _o.position.set(x, gy + y, z); _o.rotation.set(lie ? -Math.PI / 2 + tilt : tilt, r, 0, lie ? 'YXZ' : 'XYZ'); _o.scale.setScalar(s); _o.updateMatrix(); im.setMatrixAt(i, _o.matrix);
  });
  im.castShadow = false; im.receiveShadow = true; im.userData.shared = true; im.frustumCulled = false; c.add(im); return im;
}

// ---------------------------------------------------------------- chains
let linkGeo = null;
export function chain(c, a, b, { link = 0.11, thick = 0.018 } = {}) {
  linkGeo = linkGeo || new THREE.TorusGeometry(link * 0.42, thick, 4, 10).scale(1, 1.5, 1);
  const d = new THREE.Vector3().subVectors(b, a), L = d.length(), n = Math.max(2, Math.floor(L / (link * 0.85)));
  const im = new THREE.InstancedMesh(linkGeo, surf('rusty_metal_02', { size: 0.5, metal: 0.5, rough: 0.7, color: 0x4a3a32 }), n);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()), sag = L * 0.06;
  for (let i = 0; i < n; i++) { const t = i / (n - 1); _o.position.lerpVectors(a, b, t); _o.position.y -= Math.sin(t * Math.PI) * sag; _o.quaternion.copy(q); _o.rotateY(i % 2 ? Math.PI / 2 : 0); _o.scale.setScalar(1); _o.updateMatrix(); im.setMatrixAt(i, _o.matrix); }
  im.userData.shared = true; im.frustumCulled = false; c.add(im); return im;
}

// ---------------------------------------------------------------- worms (the worm that dieth not)
export function worms(c, pts, { n = 400, spread = 0.6 } = {}) {
  const geo = new THREE.CapsuleGeometry(0.008, 0.06, 2, 5).rotateZ(Math.PI / 2);
  const m = new THREE.MeshStandardMaterial({ color: 0x8a7a68, roughness: 0.4 });
  m.onBeforeCompile = sh => { sh.uniforms.uT = { value: 0 }; m.userData.sh = sh;
    sh.vertexShader = 'uniform float uT;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      float ph = float(gl_InstanceID) * 2.3; transformed.z += sin(position.x * 70.0 + uT * 6.0 + ph) * 0.008; transformed.y += cos(position.x * 50.0 + uT * 5.0 + ph) * 0.004;`); };
  const im = new THREE.InstancedMesh(geo, m, n);
  for (let i = 0; i < n; i++) { const [x, y, z] = pts[i % pts.length]; _o.position.set(x + rnd(-spread, spread), y + rnd(0, 0.35), z + rnd(-spread, spread)); _o.rotation.set(rnd(0, 6.28), rnd(0, 6.28), rnd(0, 6.28)); _o.scale.setScalar(rnd(0.45, 0.8)); _o.updateMatrix(); im.setMatrixAt(i, _o.matrix); }
  im.userData.shared = true; im.frustumCulled = false; c.add(im); c.onUpdate(() => { if (m.userData.sh) m.userData.sh.uniforms.uT.value = c.timeT; });
  return im;
}

// ---------------------------------------------------------------- locusts (a swarm out of the pit)
export function swarm(c, x, y, z, { n = 900, r = 14, h = 20 } = {}) {
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: { value: 0 }, R: { value: r }, H: { value: h }, K: { value: 0 } },
    vertexShader: `attribute vec3 seed; uniform float uT, R, H, K; varying vec2 vUv; varying float vA;
      void main(){ float t = uT * (0.6 + seed.z) + seed.y; float rr = R * (0.15 + seed.x) * K;
        vec3 p = vec3(cos(t) * rr + sin(t * 3.1 + seed.y) * 1.2, (seed.x - 0.3) * H * K + sin(t * 2.0) * 1.5 - (1.0 - K) * 25.0, sin(t * 1.3) * rr + cos(t * 2.7) * 1.2);
        vA = seed.z; float sz = 0.14 + 0.08 * seed.z; float fl = abs(sin(uT * 60.0 + seed.y * 10.0));
        vec4 mv = viewMatrix * modelMatrix * vec4(p, 1.0); mv.xy += vec2(position.x * (1.0 + fl * 1.5), position.y * 0.5) * sz; gl_Position = projectionMatrix * mv; vUv = position.xy + 0.5; }`,
    fragmentShader: `varying vec2 vUv; varying float vA; void main(){ vec2 d = vUv - 0.5; if (dot(d, d) > 0.25) discard; gl_FragColor = vec4(vec3(0.22 + vA * 0.12, 0.1, 0.05), 1.0); }` });
  const me = billboards(c, n, m); me.position.set(x, y, z); me.visible = false;
  return { mesh: me, set(k) { m.uniforms.K.value = k; me.visible = k > 0.001; }, get k() { return m.uniforms.K.value; } };
}

// ---------------------------------------------------------------- sound beds
function noiseLoop(c, { type = 'bandpass', f = 500, q = 0.6, vol = 0.25, lfo = 0.08, depth = 300 } = {}) {
  const a = c.g.audio; if (!a.ctx) return null; const ctx = a.ctx, n = ctx.createBufferSource(); n.buffer = a.noiseBuf; n.loop = true;
  const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const g = ctx.createGain(); g.gain.value = vol;
  const o = ctx.createOscillator(), lg = ctx.createGain(); o.frequency.value = lfo; lg.gain.value = depth; o.connect(lg); lg.connect(fl.frequency); o.start();
  n.connect(fl); fl.connect(g); g.connect(a.master); n.start();
  const orig = c.dispose.bind(c); c.dispose = () => { try { n.stop(); o.stop(); } catch (e) { } orig(); };
  return g;
}
export const wind = (c, vol = 0.25) => noiseLoop(c, { vol });
export const fireRoar = (c, vol = 0.2) => noiseLoop(c, { type: 'lowpass', f: 260, q: 0.3, vol, lfo: 0.3, depth: 120 });
export const buzz = (c, vol = 0) => noiseLoop(c, { type: 'bandpass', f: 420, q: 6, vol, lfo: 23, depth: 90 });
// teeth grinding in the dark: short dry gritty bursts
export function gnash(c, x, y, z, vol = 0.25) {
  c.sfx(['c_eat1', 'c_eat2', 'c_eat3', 'c_eat4', 'squish2', 'squish5'], x, y, z, { vol: vol * 1.6, ref: 1.2, rate: 0.55 + Math.random() * 0.15, dur: 0.9 });
}
export function rumble(c, x, y, z, vol = 0.5) { c.sfx(['d_roar1', 'd_roar2', 'd_roar3', 'd_monster1', 'd_monster4'], x, y, z, { vol, ref: 8, rate: 0.35 + Math.random() * 0.1 }); }

// ---------------------------------------------------------------- the damned, up close: real scanned people, frozen and instanced
export function layer(m) { if (m.transparent) { m.transparent = false; m.alphaTest = 0.5; m.depthWrite = true; } if (/hair|top|bottom|cloth|shirt|pant|eye|lash|brow/i.test(m.name || '')) { m.polygonOffset = true; m.polygonOffsetFactor = -1; m.polygonOffsetUnits = -4; } }
const realMats = new Map();
// sc: metres per model unit (live skinned models are often in centimetres), so the burn pattern is always the same real size
export function realMat(src, kind, sc = 1) {
  const key = src.uuid + kind + sc.toFixed(4); if (realMats.has(key)) return realMats.get(key);
  const m = src.clone(); m.envMapIntensity = 0.2; m.roughness = 0.9; m.metalness = 0;
  layer(m); if (sc === 1) m.side = THREE.DoubleSide;
  const col = {
    shade: 'float l = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)); diffuseColor.rgb = vec3(l) * vec3(0.55, 0.5, 0.47) * (0.7 + 0.6 * fbm(vP * 12.0)); float crack = 0.0, big = 0.0;',
    corpse: 'float l = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)); float big = fbm(vP * 2.5), crack = 0.0; float vein = (1.0 - smoothstep(0.0, 0.009, abs(fbm(vP * 9.0) - 0.5))) * 0.8 + (1.0 - smoothstep(0.0, 0.006, abs(fbm(vP * 23.0 + 4.0) - 0.5))) * 0.4; diffuseColor.rgb = (vec3(0.30, 0.33, 0.29) + l * vec3(0.25, 0.22, 0.2)) * (0.65 + 0.5 * fbm(vP * 20.0)) * (1.0 - vein * 0.6) * mix(0.6, 1.0, big);',
    burnt: 'float n = fbm(vP * 6.0), big = fbm(vP * 2.0 + 3.0); float crack = (1.0 - smoothstep(0.0, 0.025, abs(n - 0.5))) * smoothstep(0.45, 0.7, big); diffuseColor.rgb *= mix(vec3(0.06, 0.045, 0.04), vec3(0.55, 0.42, 0.38), smoothstep(0.35, 0.75, fbm(vP * 3.0 + 7.0)));',
    raw: 'float big = fbm(vP * 3.0), crack = 0.0; diffuseColor.rgb *= mix(vec3(0.5, 0.12, 0.1), vec3(0.9, 0.55, 0.5), big);',
  }[kind];
  m.customProgramCacheKey = () => 'real-' + kind + (sc === 1 ? '-v' : '');
  m.onBeforeCompile = sh => {
    sh.uniforms.uT = { value: 0 }; sh.uniforms.uS = { value: sc }; sh.uniforms.uV = { value: sc === 1 ? 1 : 0 }; m.userData.sh = sh;
    sh.vertexShader = 'uniform float uT, uS, uV;\nvarying vec3 vP; varying float vI;\n' + HS + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vP = position * uS; ${VARIETY}
      float ph = fid;
      transformed.x += sin(uT * 1.1 + vP.y * 2.5 + ph) * 0.012 * vP.y / uS;`);
    sh.fragmentShader = 'uniform float uT, uV;\nvarying vec3 vP; varying float vI;\n' + HS + NOISE + '\n' + sh.fragmentShader
      .replace('#include <map_fragment>', `#include <map_fragment>\n${col}\n${HOLES}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += vec3(1.0, 0.25, 0.03) * crack * (0.75 + 0.25 * sin(uT * 0.4 + big * 6.0)) * 1.2;`);
  };
  realMats.set(key, m); fleshMats['real' + realMats.size] = m; return m;
}
// list: [x, y, z, yaw, scale, tilt]. ids cycle through the cast. lie: on their backs.
export const POSES = [['sad_pose', 0.5], ['idle', 0.3], ['idle', 1.4], ['sneak_pose', 0.5], ['agree', 0.7], ['headShake', 0.5], ['walk', 0.15], ['walk', 0.55]];
export function crowdReal(c, list, { ids = ['mama', 'dale', 'doll'], clip, t = 0.5, poses = clip ? [[clip, t]] : POSES, kind = 'burnt', onGround = true, lie = false } = {}) {
  if (damnedCrowd(c, list, { onGround, lie, dark: { shade: 0.3, burnt: 0.6, raw: 0.85, corpse: 0.55 }[kind] ?? 0.6, seed: list.length + (list[0] ? list[0][0] + list[0][2] : 0) })) return;
  const groups = new Map();
  list.forEach((it, i) => { const id = ids[i % ids.length], pi = Math.floor(i / ids.length + i * 0.37) % poses.length, key = id + '|' + pi; if (!groups.has(key)) groups.set(key, { id, pose: poses[pi], pi, L: [] }); groups.get(key).L.push(it); });
  for (const { id, pose, pi, L } of groups.values()) {
    const roll = (pi % 2 ? -1 : 1) * [0.35, 1.5, 0.9, 1.25, 0.6, 1.1, 1.4, 0.8][pi % 8];
    for (const { geo, mat } of bakeActor(c.g, id, pose[0], pose[1], roll)) {
      const im = new THREE.InstancedMesh(geo, realMat(mat, kind), L.length);
      L.forEach(([x, y, z, r, s = 1, tilt = 0], i) => { const gy = onGround && c.ground ? c.ground(x, z) : 0; _o.position.set(x, gy + y, z); _o.rotation.set(lie ? -Math.PI / 2 + tilt : tilt, r, 0, lie ? 'YXZ' : 'XYZ'); _o.scale.setScalar(s); _o.updateMatrix(); im.setMatrixAt(i, _o.matrix); });
      im.userData.shared = true; im.frustumCulled = false; im.receiveShadow = true; c.add(im);
    }
  }
}

// ================================================================ DEMONS (original; drawn from Scripture)
let bodySeed = 0;
function bodyMesh(c, id, clip, t, roll, kind) {
  const g = new THREE.Group();
  if (hasDemon('damned')) { // a reshaped damned body, different every time
    const V = variant('damned', ++bodySeed * 3.7 + (roll || 0)), mat = skin(V.mat, { dark: { shade: 0.3, burnt: 0.6, raw: 0.85, corpse: 0.5 }[kind] ?? 0.6, wet: 0.6 });
    const m = new THREE.Mesh(V.geo, mat); m.userData.shared = true; m.frustumCulled = false; g.add(m); c.onUpdate(() => { mat.userData.u.uT.value = c.timeT; }); return g;
  } for (const { geo, mat } of bakeActor(c.g, id, clip, t, roll)) { const m = new THREE.Mesh(geo, realMat(mat, kind)); m.userData.shared = true; m.frustumCulled = false; g.add(m); } return g; }

// LEGION — "My name is Legion: for we are many" (Mark 5:9). The damned fused into one body that turns to face you.
export function legion(c, x, z, { kind = 'corpse', scale = 1.35 } = {}) {
  const root = new THREE.Group(), gy = c.ground ? c.ground(x, z) : 0; root.position.set(x, gy, z); c.add(root); c.e.colliders.add(x - 1.3, z - 1.3, x + 1.3, z + 1.3);
  if (hasDemon('legion')) { // the AI-made mass of bodies: it breathes, shudders, and turns to keep facing you
    const L = demon(c, 'legion', 7.7, { dark: 0.55, wet: 0.8, scale: scale * 0.85 }); root.add(L.root);
    let yaw = 0; const tmp = new THREE.Vector3();
    c.onUpdate(dt => {
      const h = c.head(); const want = Math.atan2(h.x - root.position.x, h.z - root.position.z); let d = want - yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); yaw += d * Math.min(1, dt * 0.6); root.rotation.y = yaw;
      const b = 1 + Math.sin(c.timeT * 1.3) * 0.03; L.mesh.scale.set(b, 2 - b, b); L.mesh.rotation.z = Math.sin(c.timeT * 9) > 0.96 ? 0.05 : 0;
    });
    return { root, get pos() { return root.position; }, head: () => tmp.set(root.position.x, root.position.y + 2.6 * scale, root.position.z) };
  }
  const core = bodyMesh(c, 'dale', 'idle', 0.3, 0.4, kind); core.scale.set(1.25 * scale, 1.1 * scale, 1.25 * scale); root.add(core);
  const limbs = [];
  const spec = [['mama', 'sad_pose', 0.5, 1.2], ['doll', 'agree', 0.7, -1.4], ['dale', 'sneak_pose', 0.5, 0.9], ['mama', 'headShake', 0.5, -1.1], ['doll', 'idle', 1.4, 1.5], ['dale', 'walk', 0.55, -0.7], ['mama', 'idle', 0.3, 0.6], ['dale', 'agree', 0.7, 1.3], ['doll', 'sneak_pose', 0.5, -0.9], ['mama', 'walk', 0.15, 0.8]];
  spec.forEach(([id, clip, t, roll], i) => {
    const pivot = new THREE.Group(); pivot.position.set(0, (1.0 + (i % 3) * 0.18) * scale, 0); root.add(pivot);
    const b = bodyMesh(c, id, clip, t, roll, kind); b.rotation.z = Math.PI; b.position.y = 0.35 * scale; b.scale.setScalar(scale * (0.8 + (i % 4) * 0.07)); pivot.add(b);
    const a = i / spec.length * Math.PI * 2; pivot.position.y = (0.9 + (i % 4) * 0.28) * scale; pivot.rotation.set(-(1.9 + (i % 3) * 0.35), a, 0, 'YXZ');
    limbs.push({ pivot, base: pivot.rotation.clone(), ph: i * 1.7, sp: 0.6 + (i % 3) * 0.35 });
  });
  let yaw = 0; const tmp = new THREE.Vector3();
  c.onUpdate(dt => {
    const h = c.head(); const want = Math.atan2(h.x - root.position.x, h.z - root.position.z); let d = want - yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); yaw += d * Math.min(1, dt * 0.6); root.rotation.y = yaw;
    for (const l of limbs) { const w = Math.sin(c.timeT * l.sp + l.ph), j = Math.sin(c.timeT * 9 + l.ph) > 0.97 ? 0.15 : 0; l.pivot.rotation.x = l.base.x + w * 0.22 + j; l.pivot.rotation.z = l.base.z + Math.cos(c.timeT * l.sp * 0.8 + l.ph) * 0.18; }
    core.rotation.y = Math.sin(c.timeT * 0.5) * 0.25;
  });
  return { root, get pos() { return root.position; }, head: () => tmp.set(root.position.x, root.position.y + 1.8 * scale, root.position.z) };
}

// THE NEPHILIM — "There were giants in the earth in those days" (Genesis 6:4). Starved giants that stand
// at the edge of sight, facing you. Never where you last saw them.
export function nephilim(c, { n = 2, near = 26, far = [38, 60], kind = 'corpse' } = {}) {
  const gs = [];
  for (let i = 0; i < n; i++) {
    // the Watchers (Jude 6): each its own body; stretched damned stand in until watcher.glb exists
    const W = hasDemon('watcher') ? demon(c, 'watcher', 50 + i * 13.3, { shape: { dropL: 0.6 + i * 0.1, dropR: 0.7, fwdL: 0, fwdR: 0 }, dark: 0.45, fps: 4 })
      : hasDemon('damned') ? demon(c, 'damned', 50 + i * 13.3, { scale: 2, shape: { leg: 1.3, torso: 1.2, neck: 0.25, armL: 1.5, armR: 1.45, dropL: 0.7, dropR: 0.75, fwdL: 0, fwdR: 0 }, dark: 0.4, fps: 4 }) : null;
    let b; if (W) { b = W.root; W.look = () => c.head(); } else { b = bodyMesh(c, i % 2 ? 'mama' : 'dale', i % 2 ? 'sad_pose' : 'idle', i % 2 ? 0.5 : 0.3, i % 2 ? 1.45 : -1.3, kind); b.scale.set(0.95, 2.7, 0.95); c.add(b); }
    b.visible = false; gs.push({ b, t: 99, seen: 0 });
  }
  const f = new THREE.Vector3(), d = new THREE.Vector3();
  const put = g => { const h = c.head(); c.e.headDir(f); f.y = 0; f.normalize(); const a = Math.atan2(f.x, f.z) + (Math.random() - 0.5) * 1.9, r = far[0] + Math.random() * (far[1] - far[0]);
    const x = h.x + Math.sin(a) * r, z = h.z + Math.cos(a) * r; g.b.position.set(x, (c.ground ? c.ground(x, z) : 0) - 0.3, z); g.b.visible = true; g.t = 0; };
  let on = false;
  c.onUpdate(dt => {
    if (!on) return; const h = c.head(); c.e.headDir(f); f.y = 0; f.normalize();
    for (const g of gs) {
      const p = g.b.position; d.set(p.x - h.x, 0, p.z - h.z); const l = d.length(), vis = g.b.visible && f.dot(d) / l > 0.2;
      g.b.rotation.y = Math.atan2(h.x - p.x, h.z - p.z);
      if (vis) g.t = 0; else g.t += dt;
      if (!g.b.visible ? g.t > 3 : (l < near && !vis) || g.t > 9) put(g);
      if (vis && l < near) { g.b.visible = false; g.t = 0; } // look straight at one up close and it is not there
    }
  });
  return { start() { on = true; gs.forEach(put); } };
}

// THE LOCUSTS OF THE ABYSS (Revelation 9:7-10): "their faces were as the faces of men... on their heads were as it
// were crowns like gold... they had wings... and they had tails like unto scorpions, and there were stings in their tails."
let wingTex = null;
function wing() {
  if (wingTex) return wingTex; const { c: cv, g } = textCanvas(256, 128);
  const gr = g.createLinearGradient(0, 64, 256, 64); gr.addColorStop(0, 'rgba(60,40,30,0.85)'); gr.addColorStop(1, 'rgba(90,60,40,0.35)'); g.fillStyle = gr;
  g.beginPath(); g.moveTo(0, 54); g.bezierCurveTo(70, 0, 200, 10, 256, 40); g.bezierCurveTo(200, 90, 90, 128, 0, 74); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(25,15,10,0.9)'; g.lineWidth = 2; for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(0, 64); g.quadraticCurveTo(80 + i * 10, 20 + i * 9, 250, 20 + i * 9); g.stroke(); }
  for (let i = 0; i < 40; i++) { g.beginPath(); const x = 30 + Math.random() * 200; g.moveTo(x, 20 + Math.random() * 30); g.lineTo(x + 10, 60 + Math.random() * 40); g.stroke(); }
  return wingTex = canvasTex(cv);
}
let locustSeed = 0;
export function locustDemon(c) {
  if (hasDemon('locust')) { // the AI-made locust, each one reshaped, with a shudder of the body in flight
    const L = demon(c, 'locust', 90 + ++locustSeed * 11.3, { dark: 0.5, glow: 0.3 }), ph = Math.random() * 6;
    c.onUpdate(() => { const t = c.timeT + ph; L.mesh.rotation.z = Math.sin(t * 31) * 0.04; L.mesh.position.y = Math.sin(t * 2.3) * 0.15; L.mesh.rotation.x = Math.sin(t * 1.7) * 0.12; });
    return L.root;
  }
  const root = new THREE.Group(); c.add(root);
  const body = bodyMesh(c, 'dale', 'sneak_pose', 0.5, -0.6, 'burnt'); body.rotation.x = Math.PI / 2; body.position.set(0, 0.35, -0.9); root.add(body);
  const wm = new THREE.MeshStandardMaterial({ map: wing(), transparent: true, side: THREE.DoubleSide, depthWrite: false, roughness: 0.6, emissive: 0x200800 });
  const wings = [-1, 1].map(sd => { const p = new THREE.Group(); p.position.set(sd * 0.15, 0.55, 0.25); const w = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.9), wm); w.rotation.x = -Math.PI / 2; w.position.x = sd * 0.95; if (sd < 0) w.scale.x = -1; p.add(w); root.add(p); return p; });
  const crown = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.025, 6, 12), new THREE.MeshStandardMaterial({ color: 0xc8a040, metalness: 1, roughness: 0.3, emissive: 0x302000 }));
  crown.position.set(0, 0.45, 0.95); crown.rotation.x = 0.3; root.add(crown);
  // the scorpion tail: segments curling up over the back
  const tm = new THREE.MeshStandardMaterial({ color: 0x1a0c08, roughness: 0.4, metalness: 0.2 }); let parent = root; const segs = [];
  for (let i = 0; i < 9; i++) { const s = 0.16 - i * 0.012, seg = new THREE.Mesh(new THREE.SphereGeometry(s, 8, 6).scale(1, 1, 1.6), tm); const pv = new THREE.Group(); pv.position.set(0, i ? 0 : 0.35, i ? -s * 2.6 : -0.95); pv.add(seg); parent.add(pv); segs.push(pv); parent = pv; }
  const sting = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.35, 8), tm); sting.rotation.x = -Math.PI / 2; sting.position.z = -0.2; parent.add(sting);
  const ph = Math.random() * 6;
  c.onUpdate(() => { const t = c.timeT + ph, fl = Math.sin(t * 38) * 0.8; wings[0].rotation.z = fl; wings[1].rotation.z = -fl; segs.forEach((s, i) => { s.rotation.x = 0.33 + Math.sin(t * 2 + i * 0.5) * 0.08; }); });
  return root;
}
// a flight of them, circling a point, then closing in on you
export function locusts(c, x, y, z, n = 5) {
  const L = Array.from({ length: n }, (_, i) => ({ g: locustDemon(c), a: i / n * Math.PI * 2, r: 12 + Math.random() * 8, h: Math.random() * 6, sp: 0.35 + Math.random() * 0.25 }));
  const ctr = new THREE.Vector3(x, y, z), from = new THREE.Vector3(), prev = new THREE.Vector3(); let k = 0, close = 0;
  L.forEach(l => l.g.visible = false);
  c.onUpdate(dt => {
    if (k <= 0) return; const h = c.head();
    for (const l of L) {
      l.a += dt * l.sp * (1 + close); const r = l.r * (1 - close * 0.75), cx = ctr.x + (h.x - ctr.x) * close, cz = ctr.z + (h.z - ctr.z) * close;
      prev.copy(l.g.position); l.g.position.set(cx + Math.cos(l.a) * r, ctr.y - 30 * (1 - k) + l.h * (1 - close * 0.6) + (h.y - ctr.y) * close + Math.sin(c.timeT * 2 + l.a) * 0.8, cz + Math.sin(l.a) * r);
      from.subVectors(l.g.position, prev); if (from.lengthSq() > 1e-6) l.g.rotation.y = Math.atan2(from.x, from.z); l.g.visible = true;
    }
  });
  return { set(v) { k = v; }, close(v) { close = v; } };
}
