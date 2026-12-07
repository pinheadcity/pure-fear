// Renderer, scene graph, player rig, static world builder (merged geometry) and collision.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';

function flashCookie() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, '#fff'); gr.addColorStop(0.18, '#fff6e8'); gr.addColorStop(0.3, '#b8ae9c'); gr.addColorStop(0.42, '#d8ccb4'); gr.addColorStop(0.55, '#6a6258'); gr.addColorStop(0.8, '#2a2622'); gr.addColorStop(1, '#000');
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 25; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * 0.07})`; g.beginPath(); g.arc(128 + (Math.random() - 0.5) * 160, 128 + (Math.random() - 0.5) * 160, 3 + Math.random() * 14, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function makeBeam() {
  const geo = new THREE.ConeGeometry(1.6, 7, 24, 1, true); geo.translate(0, -3.5, 0); geo.rotateX(-Math.PI / 2);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { u: { value: 0 } },
    vertexShader: 'varying float vz; varying vec3 vn; varying vec3 vv; void main(){ vz = position.z / 7.0; vec4 mv = modelViewMatrix * vec4(position,1.0); vv = normalize(-mv.xyz); vn = normalize(normalMatrix*normal); gl_Position = projectionMatrix*mv; }',
    fragmentShader: 'uniform float u; varying float vz; varying vec3 vn; varying vec3 vv; void main(){ float edge = pow(abs(dot(vn, vv)), 2.0); float a = u * 0.05 * (1.0 - vz) * (1.0 - vz) * edge; gl_FragColor = vec4(vec3(1.0,0.95,0.85)*a, a); }' });
  const me = new THREE.Mesh(geo, m); me.frustumCulled = false; me.renderOrder = 10; return me;
}
function makeDust() {
  const N = 700, pos = new Float32Array(N * 3); for (let i = 0; i < N * 3; i++) pos[i] = (Math.random() - 0.5) * 8;
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { fp: { value: new THREE.Vector3() }, fd: { value: new THREE.Vector3(0, 0, -1) }, u: { value: 0 }, t: { value: 0 } },
    vertexShader: 'uniform vec3 fp; uniform vec3 fd; uniform float u; uniform float t; varying float a; void main(){ vec3 p = position; p.y += sin(t*0.2 + position.x*3.0)*0.05; vec4 w = modelMatrix*vec4(p,1.0); vec3 d = w.xyz - fp; float l = length(d); float c = dot(d/l, fd); a = u * smoothstep(0.86, 0.97, c) * clamp(1.0 - l/7.0, 0.0, 1.0); vec4 mv = viewMatrix*w; gl_PointSize = 1.0 + 9.0/(-mv.z); a *= smoothstep(0.5, 1.2, -mv.z); gl_Position = projectionMatrix*mv; }',
    fragmentShader: 'varying float a; void main(){ vec2 q = gl_PointCoord-0.5; float r = 1.0 - smoothstep(0.2,0.5,length(q)); gl_FragColor = vec4(vec3(1.0,0.95,0.85)*a*r*0.7, a*r); }' });
  const p = new THREE.Points(geo, m); p.frustumCulled = false; return p;
}
import { mat } from './textures.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

// film look for desktop: soft bloom on fire only, then (after tone mapping) a grade that pushes shadows cold and
// fire warm, a heavy vignette, fine moving grain, and a slight lens split at the edges that grows with dread
function makePost(r, scene, cam) {
  const pr = r.getPixelRatio(), rt = new THREE.WebGLRenderTarget(innerWidth * pr, innerHeight * pr, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(r, rt); // multisampled, so the post path keeps its antialiasing
  composer.addPass(new RenderPass(scene, cam));
  const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.55, 0.6, 0.85); composer.addPass(bloom);
  composer.addPass(new OutputPass());
  const grade = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, uT: { value: 0 }, uDread: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform float uT, uDread; varying vec2 vUv;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main(){
        vec2 d = vUv - 0.5; float r2 = dot(d, d);
        float ca = (0.0015 + uDread * 0.004) * r2 * 4.0;
        vec3 c = vec3(texture2D(tDiffuse, vUv + d * ca).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv - d * ca).b);
        float l = dot(c, vec3(0.299, 0.587, 0.114));
        c = mix(c, vec3(l), 0.18);                                        // a little drained
        c *= mix(vec3(0.82, 0.9, 1.0), vec3(1.08, 0.97, 0.88), smoothstep(0.02, 0.35, l)); // cold shadows, warm light
        c *= 1.0 - smoothstep(0.12, 0.62, r2 * (1.0 + uDread * 0.6)) * 0.85; // vignette, closing in with dread
        c += (h(vUv * 917.0 + fract(uT * 7.13)) - 0.5) * 0.035;            // grain
        gl_FragColor = vec4(max(c, 0.0), 1.0); }`,
  });
  composer.addPass(grade);
  return { composer, bloom, grade, setSize: (w, h) => composer.setSize(w, h) };
}

export class Engine {
  constructor() {
    // antialias on: thin limbs, chains and rock edges shimmered without it (the "flicker" and "blocky" look)
    const r = this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    r.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    r.setSize(innerWidth, innerHeight);
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.35;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    r.xr.enabled = true;
    r.xr.setReferenceSpaceType('local-floor');
    if (r.xr.setFoveation) r.xr.setFoveation(1);
    document.body.appendChild(r.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x000000);
    this.scene.fog = new THREE.FogExp2(0x000000, 0.09);
    this.camera = new THREE.PerspectiveCamera(75, innerWidth / innerHeight, 0.12, 220);
    this.camera.rotation.order = 'YXZ';
    this.rig = new THREE.Group();
    this.rig.add(this.camera);
    this.scene.add(this.rig);
    this.world = new THREE.Group();
    this.scene.add(this.world);

    // Fixed light set (never changes count -> no shader recompiles)
    this.hemi = new THREE.HemisphereLight(0x8890a0, 0x201810, 0.25);
    this.scene.add(this.hemi);
    this.flash = new THREE.SpotLight(0xfff2dd, 30, 18, 0.5, 0.45, 1.6);
    this.flashTarget = new THREE.Object3D();
    this.flash.target = this.flashTarget;
    this.scene.add(this.flash, this.flashTarget);
    // the flashlight casts real shadows and has a lens pattern (hot centre, rings, dirt)
    this.flash.castShadow = true; this.flash.shadow.mapSize.set(1024, 1024); this.flash.shadow.bias = -0.0004; this.flash.shadow.normalBias = 0.03;
    this.flash.shadow.camera.near = 0.15; this.flash.shadow.camera.far = 20; this.flash.map = flashCookie();
    // environment reflections (Poly Haven HDRI), very low at night
    new RGBELoader().load('assets/env/workshop_1k.hdr', t => { const pm = new THREE.PMREMGenerator(r); this.scene.environment = pm.fromEquirectangular(t).texture; t.dispose(); pm.dispose(); });
    this.scene.environmentIntensity = 0.06;
    // haze in the beam + dust that only shows where the light is
    this.beam = makeBeam(); this.scene.add(this.beam); this.dust = makeDust(); this.scene.add(this.dust);
    this.sun = new THREE.DirectionalLight(0xfff1d8, 0); this.sun.position.set(30, 40, 20); this.scene.add(this.sun);
    this.points = [0, 1].map(() => { const p = new THREE.PointLight(0xffffff, 0, 10, 1.8); this.scene.add(p); return p; });

    // Fade sphere around the head
    this.fadeMesh = new THREE.Mesh(new THREE.SphereGeometry(0.25, 12, 8),
      new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0, side: THREE.BackSide, depthTest: false, fog: false }));
    this.fadeMesh.renderOrder = 10000;
    this.camera.add(this.fadeMesh);
    this.fade = 0; this.fadeTarget = 0; this.fadeColor = new THREE.Color(0);

    this.post = makePost(r, this.scene, this.camera);
    addEventListener('resize', () => {
      if (r.xr.isPresenting) return;
      this.camera.aspect = innerWidth / innerHeight; this.camera.updateProjectionMatrix();
      r.setSize(innerWidth, innerHeight); this.post.setSize(innerWidth, innerHeight);
    });
    this.colliders = new Colliders();
    this._v = new THREE.Vector3();
  }
  get xr() { return this.renderer.xr.isPresenting; }
  // desktop: the film pass (bloom on fire, grain, vignette, a cold-shadow grade). VR: straight to the headset
  // (post passes do not run per eye, and grain in a headset reads as noise on the lenses).
  render(t = 0) {
    this._perf(t);
    if (this.xr || !this.post) return this.renderer.render(this.scene, this.camera);
    this.post.grade.uniforms.uT.value = t; this.post.grade.uniforms.uDread.value = this.dread || 0; this.post.composer.render();
  }
  // Headset smoothness. Below the headset's refresh rate the picture judders and edges flicker, so in VR:
  // no shadow maps (the flashlight shadow redraws the whole scene a second time every frame), and if it still
  // drops under 66 fps for a few seconds, shorten the view distance and drop the beam haze. A small frame-rate
  // readout sits low in your view (Options can hide it later).
  _perf(t) {
    const p = this.perfS || (this.perfS = { n: 0, t0: t, fps: 72, low: 0, level: 0, xr: false });
    const r = this.renderer;
    if (this.xr !== p.xr) { p.xr = this.xr; r.shadowMap.enabled = !p.xr; this.flash.castShadow = !p.xr; this.scene.traverse(o => { if (o.material) [].concat(o.material).forEach(m => m.needsUpdate = true); }); this._fpsTag(p.xr); }
    p.n++; const dt = t - p.t0; if (dt < 1) return;
    p.fps = p.n / dt; p.n = 0; p.t0 = t;
    if (this.fpsTex) { const g = this.fpsTex.image.getContext('2d'); g.clearRect(0, 0, 128, 32); g.fillStyle = p.fps < 66 ? '#ff5040' : '#60ff90'; g.font = 'bold 22px monospace'; g.fillText(Math.round(p.fps) + ' fps', 4, 24); this.fpsTex.needsUpdate = true; }
    if (!p.xr) return;
    p.low = p.fps < 66 ? p.low + 1 : 0;
    if (p.low >= 3 && p.level < 2) { p.level++; p.low = 0;
      if (p.level === 1) { this.dust.visible = false; this.beam.material.uniforms.u.value = 0; this.noBeam = true; this.camera.far = 70; this.camera.updateProjectionMatrix(); }
      if (p.level === 2) { this.camera.far = 40; this.camera.updateProjectionMatrix(); this.scene.fog.density = Math.max(this.scene.fog.density, 0.06); } }
  }
  _fpsTag(on) {
    if (!this.fpsTag) { const c = document.createElement('canvas'); c.width = 128; c.height = 32; this.fpsTex = new THREE.CanvasTexture(c);
      this.fpsTag = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 0.02), new THREE.MeshBasicMaterial({ map: this.fpsTex, transparent: true, depthTest: false, fog: false, toneMapped: false }));
      this.fpsTag.position.set(-0.07, -0.09, -0.3); this.fpsTag.renderOrder = 10001; this.camera.add(this.fpsTag); }
    this.fpsTag.visible = on;
  }
  headPos(out = new THREE.Vector3()) { return this.camera.getWorldPosition(out); }
  headDir(out = new THREE.Vector3()) { return this.camera.getWorldDirection(out); }
  headYaw() { const d = this.headDir(this._v); return Math.atan2(-d.x, -d.z); }
  setFade(target, color, speed = 2.5) { this.fadeTarget = target; this.fadeSpeed = speed; if (color !== undefined && color !== null) this.fadeMesh.material.color.set(color); }
  updateFade(dt) {
    const k = Math.min(1, dt * (this.fadeSpeed || 2.5));
    this.fade += (this.fadeTarget - this.fade) * k;
    if (Math.abs(this.fade - this.fadeTarget) < 0.003) this.fade = this.fadeTarget;
    this.fadeMesh.material.opacity = this.fade;
    this.fadeMesh.visible = this.fade > 0.002;
  }
  clearWorld() {
    const disposeList = [];
    this.world.traverse(o => { if (o.geometry && !o.userData.shared) disposeList.push(o.geometry); });
    disposeList.forEach(g => g.dispose());
    this.world.clear();
    this.colliders.clear();
    this.points.forEach(p => p.intensity = 0);
  }
  setAtmosphere({ fog = 0x000000, density = 0.09, bg, hemi = 0.25, hemiSky = 0x8890a0, hemiGround = 0x201810, sun = 0 }) {
    this.sun.intensity = sun; this.scene.environmentIntensity = sun > 0 ? 0.9 : 0.06;
    this.scene.fog.color.set(fog); this.scene.fog.density = density;
    this.scene.background.set(bg ?? fog);
    this.hemi.intensity = hemi; this.hemi.color.set(hemiSky); this.hemi.groundColor.set(hemiGround);
  }
}

// --- Collision: axis aligned boxes on the XZ plane ---
export class Colliders {
  constructor() { this.list = []; }
  clear() { this.list.length = 0; }
  add(x0, z0, x1, z1, tag) { const b = { x0: Math.min(x0, x1), z0: Math.min(z0, z1), x1: Math.max(x0, x1), z1: Math.max(z0, z1), on: true, tag }; this.list.push(b); return b; }
  remove(b) { const i = this.list.indexOf(b); if (i >= 0) this.list.splice(i, 1); }
  // push a circle (x,z,r) out of all boxes, returns corrected {x,z}
  resolve(x, z, r = 0.22) {
    for (let it = 0; it < 3; it++) {
      let moved = false;
      for (const b of this.list) {
        if (!b.on) continue;
        const cx = Math.max(b.x0, Math.min(x, b.x1)), cz = Math.max(b.z0, Math.min(z, b.z1));
        let dx = x - cx, dz = z - cz; const d2 = dx * dx + dz * dz;
        if (d2 < r * r) {
          if (d2 > 1e-8) { const d = Math.sqrt(d2), p = (r - d) / d; x += dx * p; z += dz * p; }
          else { // centre inside box: push out on the shortest axis
            const l = x - b.x0, rr = b.x1 - x, t = z - b.z0, bb = b.z1 - z, m = Math.min(l, rr, t, bb);
            if (m === l) x = b.x0 - r; else if (m === rr) x = b.x1 + r; else if (m === t) z = b.z0 - r; else z = b.z1 + r;
          }
          moved = true;
        }
      }
      if (!moved) break;
    }
    return { x, z };
  }
  blocked(x, z, r = 0.15) { for (const b of this.list) if (b.on && x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r) return true; return false; }
}

// --- Builder: accumulate static geometry per material, then merge into one mesh per material ---
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(), _p = new THREE.Vector3();
export function uvBox(geo, w, h, d, s) {
  const uv = geo.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) {
    const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0] / s, uv.getY(i) * dims[f][1] / s);
  }
  return geo;
}
export class Builder {
  constructor(engine) { this.engine = engine; this.buckets = new Map(); }
  _push(material, geo) { if (!this.buckets.has(material)) this.buckets.set(material, []); this.buckets.get(material).push(geo); }
  // centre x,z; y is the BOTTOM of the box
  box(x, y, z, w, h, d, material, o = {}) {
    const g = uvBox(new THREE.BoxGeometry(w, h, d), w, h, d, material.userData.uvScale || 2);
    _e.set(o.rx || 0, o.ry || 0, o.rz || 0); _q.setFromEuler(_e); _p.set(x, y + h / 2, z); _s.set(1, 1, 1);
    g.applyMatrix4(_m.compose(_p, _q, _s));
    this._push(material, g);
    if (o.collide) {
      if (o.ry) { const c = Math.abs(Math.cos(o.ry)), s = Math.abs(Math.sin(o.ry)); const hw = (w * c + d * s) / 2, hd = (w * s + d * c) / 2; this.engine.colliders.add(x - hw, z - hd, x + hw, z + hd); }
      else this.engine.colliders.add(x - w / 2, z - d / 2, x + w / 2, z + d / 2, o.low ? 'low' : undefined);
    }
    return g;
  }
  geo(g, material, x = 0, y = 0, z = 0, ry = 0, sc = 1) {
    _e.set(0, ry, 0); _q.setFromEuler(_e); _p.set(x, y, z); _s.set(sc, sc, sc);
    const gg = g.index ? g.clone() : g.clone();
    gg.applyMatrix4(_m.compose(_p, _q, _s)); this._push(material, gg); return gg;
  }
  // flat horizontal slab (floor/ceiling)
  slab(x0, z0, x1, z1, y, material, t = 0.05) { return this.box((x0 + x1) / 2, y - (y > 0.5 ? 0 : t), (z0 + z1) / 2, Math.abs(x1 - x0), t, Math.abs(z1 - z0), material); }
  flush(parent = this.engine.world) {
    const out = [];
    for (const [material, list] of this.buckets) {
      const norm = list.map(g => { if (!g.index) return g; return g; });
      const merged = mergeGeometries(norm, false);
      list.forEach(g => g.dispose());
      if (!merged) continue;
      merged.computeBoundingSphere();
      const mesh = new THREE.Mesh(merged, material);
      mesh.matrixAutoUpdate = false; mesh.updateMatrix(); mesh.castShadow = true; mesh.receiveShadow = true;
      parent.add(mesh); out.push(mesh);
    }
    this.buckets.clear();
    return out;
  }
}

// Wall helpers using gaps.  gaps: [{at, w}] positions along the wall axis.
export function wallSegments(a0, a1, gaps = []) {
  const segs = []; let cur = a0;
  const gs = gaps.map(g => typeof g === 'number' ? { at: g, w: 1.2 } : { w: 1.2, ...g }).sort((a, b) => a.at - b.at);
  for (const g of gs) { const s = g.at - g.w / 2, e = g.at + g.w / 2; if (s > cur) segs.push([cur, s, g]); cur = Math.max(cur, e); }
  if (a1 > cur) segs.push([cur, a1, null]);
  return { segs, gaps: gs };
}

export { THREE, mat };
