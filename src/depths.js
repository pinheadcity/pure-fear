// The story around the descent: the last breath, the coffin, the Judgment, and the depths where something hunts you.
// Gameplay pieces shared by the depths: a grid maze, a navigation grid over open ground, hiding among the dead,
// and demons that hunt by sight and sound (hunter.js) with the AI-made bodies (demons.js).
import * as THREE from 'three';
import { Hunter, Nav, los } from './hunter.js';
import { DemonActor, damnedCrowd, watchingCrowd, variant, skin, lowPoly, has as hasDemon } from './demons.js';
import { surf, prop } from './assets.js';
import { voice } from './cast.js';
import { hellSky, terrain, rocks, plume, fire, particles, worms, chain, rnd, fbm2, ridged, wind, fireRoar, gnash, rumble } from './hell.js';
import { textCanvas, canvasTex } from './textures.js';
import { uvBox } from './engine.js';
import { hasBody, bakeBody } from './bodies.js';
import { sinFall } from './sins.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const pick = a => a[(Math.random() * a.length) | 0];
export const verse = (c, id) => voice(c.g, id, null, 1.0);
const still = c => { c.g.player.enabled = false; };
const free = c => { c.g.player.enabled = true; };
const cycle = g => g.save.d.cycle || 0;
const gy = (c, x, z) => c.g.player.ground ? c.g.player.ground(x, z) : 0; // terrain height (0 on flat floors)

// ------------------------------------------------------------------ shared gameplay
// a demon that hunts you. senses: sight (metres), hearing (how far your noise carries to it).
export function hunterDemon(c, id, nav, { walk = 1.0, run = 3.0, sight = 10, fov = 120, hearing = 14, crawl = false, x = 0, z = 0, scale, voice: vc } = {}) {
  const a = new DemonActor(c, id, { crawl, scale, dark: 0.5 });
  const h = new Hunter(c.g, { actor: a, nav, walk, run, sight, fov, hearing, name: id.toUpperCase(), voice: vc || ['c_troll1', 'c_troll2', 'c_weird1', 'c_weird3'] });
  h.hideSpots = c.hides; h.place(x, z, 0); c.g.hunters.push(h);
  a.h.look = () => (h.state === 'chase' || h.state === 'investigate') ? c.head() : null;
  c.onUpdate(() => { h.pos.y = gy(c, h.pos.x, h.pos.z); });
  return h;
}
// navigation nodes on a grid over open ground; links only where nothing blocks the way
export function gridNav(c, x0, x1, z0, z1, step = 6, keep = () => true) {
  const nodes = [], idx = new Map();
  for (let x = x0; x <= x1; x += step) for (let z = z0; z <= z1; z += step) if (keep(x, z) && !c.e.colliders.blocked(x, z, 0.4)) { idx.set(x + ',' + z, nodes.length); nodes.push([x, z]); }
  const edges = [];
  for (const [k, i] of idx) { const [x, z] = nodes[i];
    for (const [dx, dz] of [[step, 0], [0, step], [step, step], [step, -step]]) { const j = idx.get((x + dx) + ',' + (z + dz)); if (j !== undefined && los(c.e.colliders, x, z, x + dx, z + dz)) edges.push([i, j]); } }
  return new Nav(nodes, edges);
}
// A maze (recursive backtracker, then some walls knocked out so there are loops to run around).
// Returns { nav, cell(i, j) -> world centre, open: dead ends, exit }
export function maze(c, { w = 9, h = 9, size = 2.4, x0 = 0, z0 = 0, wallH = 2.4, thick = 0.5, mat, ceil = null, loops = 0.12, solid = null } = {}) {
  const N = 1, E = 2, S = 4, W = 8, grid = Array.from({ length: w * h }, () => 15), seen = new Set(), st = [[0, 0]]; seen.add(0);
  while (st.length) {
    const [i, j] = st[st.length - 1];
    const nb = [[i, j - 1, N, S], [i + 1, j, E, W], [i, j + 1, S, N], [i - 1, j, W, E]].filter(([a, b]) => a >= 0 && b >= 0 && a < w && b < h && !seen.has(b * w + a));
    if (!nb.length) { st.pop(); continue; }
    const [a, b, d1, d2] = pick(nb); grid[j * w + i] &= ~d1; grid[b * w + a] &= ~d2; seen.add(b * w + a); st.push([a, b]);
  }
  for (let k = 0; k < w * h * loops; k++) { const i = 1 + (Math.random() * (w - 2) | 0), j = 1 + (Math.random() * (h - 2) | 0); if (Math.random() < 0.5) { grid[j * w + i] &= ~E; grid[j * w + i + 1] &= ~W; } else { grid[j * w + i] &= ~S; grid[(j + 1) * w + i] &= ~N; } }
  const cell = (i, j) => V(x0 + (i + 0.5) * size, 0, z0 + (j + 0.5) * size);
  const wall = (x, z, wx, wz) => solid ? solid(x, z, wx, wz) : c.box(x, 0, z, wx, wallH, wz, mat, { collide: true });
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const g = grid[j * w + i], cx = x0 + i * size, cz = z0 + j * size;
    if (g & N) wall(cx + size / 2, cz, size + thick, thick);
    if (g & W) wall(cx, cz + size / 2, thick, size + thick);
    if (i === w - 1 && g & E) wall(cx + size, cz + size / 2, thick, size + thick);
    if (j === h - 1 && g & S) wall(cx + size / 2, cz + size, size + thick, thick);
  }
  if (ceil) c.box(x0 + w * size / 2, wallH, z0 + h * size / 2, w * size + 1, 0.3, h * size + 1, ceil);
  const nodes = [], edges = [];
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const p = cell(i, j); nodes.push([p.x, p.z]); const g = grid[j * w + i]; if (!(g & E) && i < w - 1) edges.push([j * w + i, j * w + i + 1]); if (!(g & S) && j < h - 1) edges.push([j * w + i, (j + 1) * w + i]); }
  const dead = []; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const g = grid[j * w + i]; if ([N, E, S, W].filter(d => g & d).length === 3) dead.push([i, j]); }
  return { nav: new Nav(nodes, edges), cell, dead, grid, w, h, size };
}
// Hide among the dead: a heap of bodies you can crawl under. The hunter that saw you go in will pull them apart.
export function corpseHide(c, id, x, z, yaw = 0) {
  const y0 = gy(c, x, z), grp = new THREE.Group(); grp.position.set(x, y0, z); grp.rotation.y = yaw; c.add(grp);
  const bodies = [];
  if (hasBody('flayed')) for (let k = 0; k < 4; k++) { // a heap of real bodies, limp, one on another
    const sub = new THREE.Group(), ids = ['flayed', 'mottled', 'zombie', 'crawler'].filter(hasBody);
    for (const { geo, mat } of bakeBody(ids[k % ids.length], k % 2 ? 'idle' : 'walk', 0.3 + k * 0.17, 40 + k)) { const m = mat.clone(); if (mat.onBeforeCompile) m.onBeforeCompile = mat.onBeforeCompile; if (m.color) m.color.multiplyScalar(0.7); sub.add(new THREE.Mesh(geo, m)); }
    sub.rotation.set(-Math.PI / 2 + rnd(-0.25, 0.25), rnd(-0.5, 0.5) + k * 1.4, 0, 'YXZ'); sub.position.set(rnd(-0.5, 0.5), 0.15 + k * 0.22, rnd(-0.5, 0.5) - 0.6); grp.add(sub); bodies.push(sub);
  } else if (hasDemon('damned')) for (let k = 0; k < 4; k++) {
    const V2 = variant('damned', 900 + id.length * 13 + k * 5.3 + x, { dropL: 0.7, dropR: 0.75, hunch: 0.2 }), m = new THREE.Mesh(lowPoly(V2.geo, 0.035), skin(V2.mat, { dark: 0.45, wet: 0.6 }));
    m.rotation.set(-Math.PI / 2 + rnd(-0.25, 0.25), rnd(-0.5, 0.5) + k * 1.4, 0, 'YXZ'); m.position.set(rnd(-0.5, 0.5), 0.15 + k * 0.22, rnd(-0.5, 0.5) - 0.6); grp.add(m); bodies.push(m);
  }
  const fwd = V(-Math.sin(yaw), 0, -Math.cos(yaw)), col = c.e.colliders.add(x - 0.6, z - 0.6, x + 0.6, z + 0.6, 'low');
  const spot = { id, pos: V(x, 0, z), front: V(x, 0, z).addScaledVector(fwd, 1.1), yaw, col, open: false, enabled: true, bodies };
  spot.setOpen = o => { spot.open = o; if (o) { c.sfx(['meat2', 'meat5', 'wet4', 'squish3'], x, y0 + 0.5, z, { vol: 0.9 }); bodies.forEach((b, k) => { b.rotation.z += rnd(-0.6, 0.6); b.position.y += 0.05 * k; }); } };
  spot.it = c.interact(grp, 'hide among the dead', () => c.g.enterHide(spot), { range: 2 });
  c.hides.push(spot); return spot;
}
// your light: it is all there is, and it is dying. drain: battery per second (100 = full)
export function lantern(c, drain = 0.25) { const g = c.g; g.flashAllowed = true; g.player.flashOn = true; g.player.battery = 100; g.player.batteryDrain = drain; }

// a heart monitor screen, drawn live: bpm 0 = flatline
function monitor(c, x, y, z, ry) {
  const { c: cv, g } = textCanvas(256, 128), tex = canvasTex(cv);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.21), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.3, 0.2), new THREE.MeshStandardMaterial({ color: 0x2a2c2a, roughness: 0.6 }));
  const grp = new THREE.Group(); grp.add(box); scr.position.z = 0.101; grp.add(scr); grp.position.set(x, y, z); grp.rotation.y = ry; c.add(grp);
  const glow = new THREE.PointLight(0x40ff80, 0.12, 2.5, 2); glow.position.set(0, 0, 0.3); grp.add(glow);
  const st = { bpm: 72, x: 0, beat: 0, flat: false, off: false, glow, ys: new Float32Array(256).fill(64) };
  c.onUpdate(dt => {
    if (st.off) { if (!st.blank) { st.blank = true; g.fillStyle = '#000'; g.fillRect(0, 0, 256, 128); tex.needsUpdate = true; } return; }
    const per = st.bpm > 0 ? 60 / st.bpm : 1e9; st.beat += dt; let y = 64;
    if (st.beat > per) { st.beat = 0; if (!st.flat) c.g.audio.monitorBeep?.(); }
    const ph = st.beat / Math.min(per, 2); if (!st.flat && ph < 0.12) y = 64 - Math.sin(ph / 0.12 * Math.PI) * (ph < 0.06 ? 50 : -18);
    for (let k = 0; k < 3; k++) { st.ys[st.x] = y; st.x = (st.x + 1) % 256; }
    g.fillStyle = '#020604'; g.fillRect(0, 0, 256, 128); g.strokeStyle = st.flat ? '#ff4030' : '#40ff80'; g.lineWidth = 2; g.beginPath();
    for (let i = 0; i < 256; i++) { const k = (st.x + i) % 256; i ? g.lineTo(i, st.ys[k]) : g.moveTo(i, st.ys[k]); } g.stroke();
    g.fillStyle = st.flat ? '#ff4030' : '#40ff80'; g.font = 'bold 22px monospace'; g.fillText(st.flat ? '---' : String(Math.round(st.bpm)), 200, 26); tex.needsUpdate = true;
    glow.color.set(st.flat ? 0xff2a18 : 0x40ff80);
  });
  return st;
}

// ================================================================== PROLOGUE: THE LAST BREATH
// A real room: an old iron bed you are propped up in, a sheet over your legs, a drip, a heart monitor on the
// nightstand, a lamp on a chain, a wheelchair in the corner. Then the coffin: planks a hand's width from your face.
const BED = { x: 0, z: -0.55, len: 2.0 };          // bed centre; the head end is toward -z, you look toward +z
const EYE = { z: BED.z - BED.len / 2 + 0.42 };     // where your eyes are, over the pillow
function place(c, name, x, y, z, ry = 0, s = 1) { const o = prop(name, s); o.position.set(x, y, z); o.rotation.y = ry; c.add(o); o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); return o; }
// highest point of an object straight down from (x, z): the top of the springs, the shelf, etc.
function topAt(o, x, z) { o.updateMatrixWorld(true); const rc = new THREE.Raycaster(V(x, 5, z), V(0, -1, 0)); const h = rc.intersectObject(o, true)[0]; return h ? h.point.y : 0; }
// a sheet over a body: two legs and a chest under cloth, the edges falling over the sides of the mattress
function sheet(c, x, y, z0, z1, w, m) {
  const L = z1 - z0, geo = new THREE.PlaneGeometry(w + 0.5, L, 40, 60); geo.rotateX(-Math.PI / 2); const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const px = p.getX(i), pz = p.getZ(i), t = (pz + L / 2) / L; // t: 0 at the chest end, 1 at the feet
    const leg = (dx) => Math.exp(-((px - dx) ** 2) / 0.012) * (0.11 - t * 0.03);
    let h = Math.max(leg(-0.12), leg(0.12)) + (t < 0.35 ? 0.1 * Math.exp(-(px ** 2) / 0.06) * (1 - t / 0.35) : 0) + 0.04;
    const over = Math.max(0, Math.abs(px) - w / 2); if (over > 0) h = 0.04 - over * 1.3; // hangs over the edge
    if (t > 0.97) h -= (t - 0.97) * 8;
    h += 0.008 * Math.sin(px * 40 + pz * 9) + 0.006 * Math.sin(pz * 31); // creases
    p.setXYZ(i, px, h, pz); }
  geo.computeVertexNormals(); const me = new THREE.Mesh(geo, m); me.position.set(x, y, (z0 + z1) / 2); me.castShadow = me.receiveShadow = true; c.add(me); return me;
}
// fingernail scratches and old blood on the inside of the lid: someone was in here before you
function scratchTex() {
  const { c: cv, g } = textCanvas(512, 512); g.clearRect(0, 0, 512, 512);
  for (let k = 0; k < 7; k++) { const x0 = 120 + Math.random() * 270, y0 = 150 + Math.random() * 160, a = rnd(-0.4, 0.4) + Math.PI / 2, len = rnd(60, 180);
    for (let f = 0; f < 4; f++) { g.strokeStyle = `rgba(${120 + Math.random() * 30},${88 + Math.random() * 20},62,${0.12 + Math.random() * 0.16})`; g.lineWidth = rnd(0.6, 1.3); g.beginPath();
      const ox = Math.cos(a + Math.PI / 2) * f * 9, oy = Math.sin(a + Math.PI / 2) * f * 9; g.moveTo(x0 + ox, y0 + oy);
      for (let s = 1; s <= 8; s++) g.lineTo(x0 + ox + Math.cos(a) * len * s / 8 + rnd(-2, 2), y0 + oy + Math.sin(a) * len * s / 8 + rnd(-2, 2)); g.stroke();
      g.fillStyle = `rgba(45,8,4,${0.15 + Math.random() * 0.25})`; g.beginPath(); g.ellipse(x0 + ox + Math.cos(a) * len, y0 + oy + Math.sin(a) * len, 1.5, 3, a, 0, 7); g.fill(); } }
  for (let k = 0; k < 30; k++) { g.fillStyle = `rgba(50,6,3,${Math.random() * 0.5})`; g.beginPath(); g.arc(Math.random() * 512, Math.random() * 512, rnd(1, 4), 0, 7); g.fill(); }
  return canvasTex(cv);
}

const prologue = {
  title: 'THE LAST BREATH', sub: null, caught: 'GONE',
  dread: { off: true },
  build(c) {
    c.e.setAtmosphere({ fog: 0x07090a, density: 0.035, hemi: 0.16, hemiSky: 0x9aa8a4, hemiGround: 0x1a1c18 });
    c.e.scene.environmentIntensity = 0.12;
    const tile = surf('dirty_tiles', { size: 0.9, rough: 0.4 }), wall = surf('peeling_painted_wall', { size: 2.2, color: 0xa8b8ac }), ceil = surf('worn_cracked_plaster', { size: 2, color: 0x9a9a92 });
    const W = 2.6, D0 = -3, D1 = 3, H = 2.8;
    c.floor(-W, D0, W, D1, tile); c.ceil(-W, D0, W, D1, ceil, H);
    c.wallX(-W, W, D0, { m: wall, h: H }); c.wallX(-W, W, D1, { m: wall, h: H, gaps: [{ at: 1.5, w: 1.0, h: 2.1 }] }); c.wallZ(D0, D1, -W, { m: wall, h: H }); c.wallZ(D0, D1, W, { m: wall, h: H });
    // the corridor through the door: dark, one light far down it
    c.floor(1.0, D1, 2.0, D1 + 9, tile); c.ceil(1.0, D1, 2.0, D1 + 9, ceil, H); c.wallZ(D1, D1 + 9, 1.0, { m: wall, h: H }); c.wallZ(D1, D1 + 9, 2.0, { m: wall, h: H }); c.wallX(1.0, 2.0, D1 + 9, { m: wall, h: H });
    const far = c.e.points[1]; far.position.set(1.5, 2.4, D1 + 7.5); far.color.set(0xb8d0c0); far.intensity = 1.6; far.distance = 6; far.decay = 2;
    c.windowPane(-W + 0.11, 1.5, -0.9, Math.PI / 2, 1.0, 1.1);
    // the bed
    const bed = place(c, 'old_bed_frame', BED.x, 0, BED.z, 0); c.flags.bed = bed;
    const spring = topAt(bed, BED.x, BED.z) || 0.45, mt = spring + 0.16; c.flags.mt = mt;
    const linen = new THREE.MeshStandardMaterial({ color: 0x9ea6a2, roughness: 0.95 });
    const cloth = new THREE.MeshStandardMaterial({ color: 0xa9b1ab, roughness: 1, side: THREE.DoubleSide });
    // mattress: flat under your legs, the head end raised so you sit propped up
    c.mesh(new THREE.BoxGeometry(0.86, 0.16, BED.len * 0.62), linen, BED.x, spring + 0.08, BED.z + BED.len * 0.19);
    const back = c.mesh(new THREE.BoxGeometry(0.86, 0.16, BED.len * 0.4), linen, BED.x, 0, 0); back.rotation.x = 0.62; back.position.set(BED.x, spring + 0.08 + 0.2, BED.z - BED.len * 0.31);
    const pillow = c.mesh(new THREE.SphereGeometry(0.5, 24, 12), new THREE.MeshStandardMaterial({ color: 0xb0b4ae, roughness: 1 }), BED.x, 0, 0); pillow.scale.set(0.55, 0.13, 0.3); pillow.rotation.x = 0.62; pillow.position.set(BED.x, mt + 0.42, EYE.z - 0.22);
    sheet(c, BED.x, mt, EYE.z + 0.15, BED.z + BED.len / 2 + 0.05, 0.86, cloth);
    // the drip on its stand, the line running down to where your arm is
    const steel = new THREE.MeshStandardMaterial({ color: 0x8a8e8a, metalness: 0.85, roughness: 0.35 });
    const ivx = BED.x - 0.72, ivz = EYE.z - 0.25;
    c.mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.95, 8), steel, ivx, 0.98, ivz);
    for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2, leg = c.mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.34, 6), steel, ivx + Math.cos(a) * 0.15, 0.04, ivz + Math.sin(a) * 0.15); leg.rotation.set(Math.sin(a) * 1.35, 0, -Math.cos(a) * 1.35); }
    c.mesh(new THREE.TorusGeometry(0.06, 0.006, 6, 16), steel, ivx, 1.92, ivz);
    const bag = c.mesh(new THREE.SphereGeometry(0.1, 16, 12), new THREE.MeshPhysicalMaterial({ color: 0xd8e4e0, transmission: 0.6, roughness: 0.15, transparent: true, opacity: 0.55 }), ivx, 1.72, ivz); bag.scale.set(0.9, 1.4, 0.35);
    const tubeC = new THREE.CatmullRomCurve3([V(ivx, 1.55, ivz), V(ivx + 0.1, 1.1, ivz + 0.05), V(BED.x - 0.4, mt + 0.2, ivz + 0.55), V(BED.x - 0.22, mt + 0.1, ivz + 0.75)]);
    c.mesh(new THREE.TubeGeometry(tubeC, 30, 0.0025, 5), new THREE.MeshStandardMaterial({ color: 0xd8dcd4, roughness: 0.3, transparent: true, opacity: 0.7 }));
    // nightstand with the monitor; the medical box on the rack; the wheelchair in the corner, facing you
    place(c, 'painted_wooden_nightstand', BED.x + 0.78, 0, EYE.z + 0.05, -Math.PI / 2);
    c.flags.mon = monitor(c, BED.x + 0.78, 0.62 + 0.15, EYE.z + 0.05, -Math.PI / 2 - 0.5);
    place(c, 'worn_metal_rack', -W + 0.32, 0, 1.6, Math.PI / 2);
    place(c, 'medical_box', -W + 0.32, 1.9, 1.5, Math.PI / 2 + 0.3);
    c.flags.chair = place(c, 'wheelchair_01', 1.7, 0, 2.0, Math.atan2(BED.x - 1.7, EYE.z - 2.0));
    place(c, 'wall_clock', -1.1, 2.15, D1 - 0.11, Math.PI);
    // the only light: a bare bulb in an iron shade on a chain over the bed
    const lamp = place(c, 'hanging_industrial_lamp', BED.x, H, BED.z + 1.5, 0, 0.7), bulb = lamp;
    const L = c.e.points[0]; L.position.set(BED.x, H - 0.98, BED.z + 1.5); L.color.set(0xf0e2c4); L.intensity = 3.4; L.distance = 7.5; L.decay = 1.8; L.castShadow = false;
    c.flags.L = L; c.flags.bulb = bulb; c.flags.lamp = lamp;
    c.flush();
  },
  stages: [
    { spawn: [BED.x, EYE.z, Math.PI], obj: '', async run(c) {
      const g = c.g, a = g.audio, mon = c.flags.mon, L = c.flags.L, n = cycle(g), e = g.engine, far = c.e.points[1];
      g.flashAllowed = false; still(c); e.setFade(1); e.fade = 1; a.setReverb(0.15);
      // propped up in the bed: put your eyes just over the pillow, whatever your real height or whether you sit or stand
      g.player.holdY = true; const eyeY = c.flags.mt + 0.62;
      const settle = () => { e.rig.updateMatrixWorld(true); const hy = e.headPos(new THREE.Vector3()).y; e.rig.position.y += eyeY - hy; };
      settle(); await c.sleep(0.6); settle(); await c.sleep(0.9); settle();
      e.setFade(0, undefined, 0.35); // a slow fade up, like waking
      const ramp = (set, from, to, sec) => { const t0 = c.timeT; return c.until(() => { const k = Math.min(1, (c.timeT - t0) / sec); set(from + (to - from) * k * k * (3 - 2 * k)); return k >= 1; }); };
      // the ward at night: a cough down the hall, a voice too far away to make out, your breathing
      let bt = 0; const breathe = c.onUpdate(dt => { bt -= dt; if (bt <= 0) { bt = 60 / Math.max(10, mon.bpm) * 3.2; a.breath(c.head().add(V(0, -0.1, 0.1)), 0.16, 1); } });
      c.sfx('c_cough1', 1.5, 1.4, 9, { vol: 0.25 }); g.after(6, () => a.distantVoice(V(1.5, 1.5, 9), 0.1));
      await c.sleep(9);
      // while you are not looking, the wheelchair turns to face you and comes closer
      const ch = c.flags.chair; c.whenUnseen(ch.position, () => { ch.position.set(1.05, 0, 1.15); ch.rotation.y = Math.atan2(BED.x - 1.05, EYE.z - 1.15); c.sfx('creak1', 1.05, 0.5, 1.15, { vol: 0.22, rate: 0.7 }); }, 1.2);
      await c.sleep(8);
      // the light at the end of the corridor goes out. Then footsteps, slow, coming up the corridor.
      c.sfx('thud3', 1.5, 2.4, 10.5, { vol: 0.25, rate: 1.6 }); await ramp(v => far.intensity = v, 1.6, 0, 1.2);
      await c.sleep(2.5);
      const fig = hasDemon('watcher') ? new DemonActor(c, 'watcher', { dark: 0.45, fps: 6, scale: 0.5 }) : hasDemon('damned') ? new DemonActor(c, 'damned', { dark: 0.4, fps: 6 }) : null;
      if (fig) { fig.place(1.5, n ? 3.4 : 10, Math.PI); fig.play('idle', 0, 1); fig.h.look = () => c.head(); }
      // your heart knows before you do
      const beatUp = ramp(v => mon.bpm = v, 72, 118, 9);
      if (!n) for (let k = 0; k < 9; k++) { const z = 10 - k * 0.75; if (fig) { fig.place(1.5, z, Math.PI); fig.play('walk', 0.2, 0.5); } c.sfx(['step1', 'step3', 'step5'], 1.5, 0.1, z, { vol: 0.35 + k * 0.05, rate: 0.75, ref: 2 }); await c.sleep(1.05); }
      await beatUp;
      // it stands in the doorway, lit by your lamp, and looks at you
      if (fig) { fig.place(1.5, 3.4, Math.PI); fig.play('idle', 0.3, 1); }
      await c.sleep(4);
      // it walks to the foot of the bed while the lamp dies, stops, then comes round to your side
      const lampMats = []; c.flags.lamp.traverse(o => { if (o.isMesh && o.material.emissive) { o.material = o.material.clone(); lampMats.push([o.material, o.material.emissiveIntensity]); } });
      const lampGlow = k => { for (const [m, i0] of lampMats) m.emissiveIntensity = i0 * k; };
      const dim = ramp(v => { L.intensity = v; lampGlow(v / 3.4); }, 3.4, 0.35, 14);
      if (fig) { const st = c.onUpdate(dt => { if (fig.state === 'walk') { /* footfalls */ st.t = (st.t || 0) - dt; if (st.t <= 0) { st.t = 0.95; c.sfx(['step2', 'step4', 'step6'], fig.pos.x, 0.1, fig.pos.z, { vol: 0.5, rate: 0.7, ref: 2 }); } } });
        await c.walk(fig, [[1.4, 2.4], [0.4, 1.35], [0.0, 1.15]], 0.45); fig.play('idle', 0.3, 1); fig.faceTo(c.head().x, c.head().z); await c.sleep(3);
        await c.walk(fig, [[-0.85, 0.6], [-0.9, EYE.z + 0.75]], 0.4); fig.play('idle', 0.3, 1); fig.faceTo(c.head().x, c.head().z); st.dead = true;
        // it bends down over you, slowly, until its face is in front of yours
        fig.root.rotation.order = 'YXZ'; ramp(v => fig.root.rotation.x = v, 0, 0.5, 7); }
      await dim;
      // beside you now. Your heart gives out.
      await ramp(v => mon.bpm = v, 118, 18, 6);
      mon.flat = true; mon.bpm = 0; breathe.dead = true; a.flatline(true);
      L.intensity = 0; lampGlow(0); mon.glow.intensity = 0.9; // only the red of the monitor now, on its face
      await c.sleep(5);
      a.flatline(false); mon.off = true; mon.glow.intensity = 0; a.silence(4); e.setFade(1, 0x000000, 0.8);
      await c.sleep(4);
      // you fall: through the seven deadly sins, all the way down, until the ground
      await sinFall(c);
      // in the black, before you see anything: earth landing on wood
      c.sfx('thud5', undefined, undefined, undefined, { vol: 0.5, rate: 0.55 }); await c.sleep(2.2); c.sfx('thud2', undefined, undefined, undefined, { vol: 0.6, rate: 0.5 }); await c.sleep(2);

      // ---------- the coffin: planks a hand's width from your face, whichever way you look
      e.clearWorld(); c.updaters.length = 0; c.hides.length = 0; c.inter.length = 0;
      const h = c.head(), f = e.headDir(new THREE.Vector3()); f.y = 0; f.normalize();
      const plank = surf('wood_planks_dirt', { size: 0.9, color: 0x8a7c70 }), grp = new THREE.Group(); grp.position.copy(h); grp.rotation.y = Math.atan2(-f.x, -f.z); c.add(grp);
      // wood UVs sized to each board (real-world scale) and shifted so no two boards share the same grain
      const board = (w, hh, d) => { const geo = uvBox(new THREE.BoxGeometry(w, hh, d), w, hh, d, 0.9), uv = geo.attributes.uv, ox = Math.random(), oy = Math.random(); for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) + ox, uv.getY(i) + oy); return geo; };
      const panel = (x, y, z, w, hh, d) => { const m = new THREE.Mesh(board(w, hh, d), plank); m.position.set(x, y, z); grp.add(m); return m; };
      panel(-0.31, -0.6, 0.02, 0.04, 1.6, 0.7); panel(0.31, -0.6, 0.02, 0.04, 1.6, 0.7); panel(0, -0.6, 0.34, 0.66, 1.6, 0.04); panel(0, 0.24, 0.02, 0.66, 0.04, 0.7);
      const lid = new THREE.Group(); lid.position.set(0, -0.6, -0.27); grp.add(lid);
      const crack = new THREE.MeshBasicMaterial({ color: 0x7a5530 });
      for (let k = 0; k < 4; k++) { const pl = new THREE.Mesh(board(0.155, 1.6, 0.035), plank); pl.position.x = -0.24 + k * 0.16; pl.rotation.z = rnd(-0.004, 0.004); lid.add(pl);
        if (k < 3) { const gap = new THREE.Mesh(new THREE.PlaneGeometry(0.0025, 1.6), crack); gap.position.set(-0.16 + k * 0.16, 0, 0.03); lid.add(gap); } }
      for (let k = 0; k < 8; k++) { const nail = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.006, 6), new THREE.MeshStandardMaterial({ color: 0x3a2a20, metalness: 0.7, roughness: 0.6 })); nail.rotation.x = Math.PI / 2; nail.position.set(-0.24 + (k % 4) * 0.16, (k < 4 ? 0.7 : 0.25), 0.02); lid.add(nail); }
      // daylight leaking between the planks: enough to see the grain. Each spadeful of earth takes some of it.
      const glow = c.e.points[0]; glow.position.copy(h).addScaledVector(f, 0.1).add(V(0, 0.1, 0)); glow.color.set(0xe0bc94); glow.intensity = 0.9; glow.distance = 1.4; glow.decay = 2;
      c.e.setAtmosphere({ fog: 0, density: 0.3, hemi: 0.09, hemiSky: 0xa08060, hemiGround: 0x100804 });
      // soil sifting through the gaps between the planks when earth lands on the lid
      const NS = 260, sp = new Float32Array(NS * 3), sv = new Float32Array(NS), sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
      for (let i = 0; i < NS; i++) sp[i * 3 + 1] = -9;
      const soil = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0x2a2018, size: 0.004, sizeAttenuation: true })); soil.frustumCulled = false; lid.add(soil); let si = 0;
      const trickle = (k = 1) => { for (let j = 0; j < 40 * k; j++) { const i = si++ % NS, gx = [-0.16, 0, 0.16][j % 3]; sp[i * 3] = gx + rnd(-0.004, 0.004); sp[i * 3 + 1] = rnd(0.45, 0.85); sp[i * 3 + 2] = 0.03 + rnd(0, 0.01); sv[i] = rnd(-0.05, 0); } };
      c.onUpdate(dt => { for (let i = 0; i < NS; i++) { if (sp[i * 3 + 1] < -1) continue; sv[i] -= 3.5 * dt; sp[i * 3 + 1] += sv[i] * dt; sp[i * 3 + 2] += dt * 0.08; } sg.attributes.position.needsUpdate = true; });
      g.hud.setDepth(0.2); e.setFade(0, undefined, 0.5); a.setReverb(0.02);
      // your breathing, close and getting faster
      let pt = 1, pace = 3.2; c.onUpdate(dt => { pt -= dt; pace = Math.max(1.0, pace - dt * 0.035); if (pt <= 0) { pt = pace; a.breath(c.head().add(V(0, -0.05, 0)), 0.22 + (3.2 - pace) * 0.08, 1); } });
      // pushing does nothing but you can try: any trigger, E / click, or a shove of the hands
      const inp = g.input, hp = new THREE.Vector3(), prev = {}; let cool = 0;
      c.onUpdate(dt => { cool -= dt; let hit = inp.pressed('use') || inp.pressed('useL');
        if (e.xr) for (const s of ['left', 'right']) { const hd = inp.hands[s]; if (!hd) continue; hd.grip.getWorldPosition(hp); const d = hp.sub(c.head()).dot(f), v = prev[s] === undefined ? 0 : (d - prev[s]) / Math.max(dt, 1e-3); prev[s] = d; if (d > 0.2 && v > 0.7) hit = true; }
        if (hit && cool <= 0) { cool = 0.6; lid.position.z = -0.285; g.after(0.12, () => lid.position.z = -0.27); c.sfx('thud4', h.x + f.x * 0.3, h.y, h.z + f.z * 0.3, { vol: 0.75, rate: 0.85 }); a.clicks(V(h.x + f.x * 0.2, h.y + 0.15, h.z + f.z * 0.2), 8, 0.18); } });
      await c.sleep(3);
      a.distantVoice(V(h.x, h.y + 1.8, h.z), 0.07); // voices above, muffled, saying words you can't make out
      for (let k = 0; k < 9; k++) {
        c.sfx(['thud2', 'thud5', 'thud7'], h.x + f.x * 0.5, h.y + 0.2, h.z + f.z * 0.5, { vol: 0.75 - k * 0.04, rate: 0.55 });
        a.clicks(V(h.x + f.x * 0.25, h.y + 0.12, h.z + f.z * 0.25), 6, 0.12); trickle(1);
        const gi = glow.intensity; ramp(v => { glow.intensity = v; crack.color.setRGB(0.48 * v / 1.1, 0.33 * v / 1.1, 0.19 * v / 1.1); }, gi, Math.max(0.16, gi * 0.8), 0.6);
        if (k === 3) verse(c, 'v_lowest');
        if (k === 5) a.distantVoice(V(h.x, h.y + 2, h.z), 0.05);
        await c.sleep(rnd(2.0, 2.8));
      }
      // then nothing above at all. Only your breathing, and then someone else's, beside you, in here.
      await c.sleep(4);
      a.ear('breath', -1, 0.45); await c.sleep(3);
      if (n > 0) { a.ear('inhale', -1, 0.5); await c.sleep(2.2); a.ear('growl', -1, 0.4); await c.sleep(1.5); }
      // the wood underneath you gives way
      c.sfx('thud1', h.x, h.y - 1, h.z, { vol: 0.9, rate: 0.4 }); c.sfx('rip1', h.x, h.y - 1, h.z, { vol: 0.45, offset: 3, dur: 2 });
      glow.intensity = 0; e.setFade(1, 0x000000, 6);
      let fall = 0; c.onUpdate(dt => { fall += dt; e.rig.position.y -= fall * 3 * dt; });
      await c.sleep(2.5); g.hud.setDepth(1.1);
    } },
  ],
};

// ================================================================== THE JUDGMENT
const judgment = {
  title: 'THE JUDGMENT', sub: null, caught: 'JUDGED',
  dread: { off: true },
  build(c) {
    hellSky(c, { top: '#000000', mid: '#050505', bottom: '#0a0a0c', fog: 0x020203, density: 0.018, hemi: 0.25, hemiSky: 0xc8d0e0, hemiGround: 0x000000 });
    // black glass underfoot, reaching to a white light that is too bright to look at
    const glass = new THREE.MeshStandardMaterial({ color: 0x060608, roughness: 0.55, metalness: 0.1 });
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), glass); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; c.add(fl);
    { const { c: cv, g } = textCanvas(128, 128), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.12, 'rgba(255,250,235,0.9)'); gr.addColorStop(0.4, 'rgba(255,240,210,0.18)'); gr.addColorStop(1, 'rgba(255,240,210,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
      const th = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex(cv), color: 0xb0aaa0, fog: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); th.position.set(0, 16, -150); th.scale.setScalar(70); c.add(th); }
    c.e.sun.intensity = 0.9; c.e.sun.color.set(0xe8f0ff); c.e.sun.position.set(0, 40, -140);
    // the books: open, huge, on stone, pages turning by themselves
    const { c: cv, g } = textCanvas(512, 512); g.fillStyle = '#d8cfb8'; g.fillRect(0, 0, 512, 512); g.fillStyle = '#2a2018';
    for (let y = 30; y < 490; y += 15) for (let x = 24; x < 490;) { const w = 8 + Math.random() * 40; g.fillRect(x, y, w, 3); x += w + 6; }
    const page = new THREE.MeshStandardMaterial({ map: canvasTex(cv), roughness: 0.9, side: THREE.DoubleSide });
    c.flags.pages = [];
    for (const [bx, bz] of [[-5, -18], [5, -18], [0, -26]]) {
      c.box(bx, 0, bz, 2.4, 1.1, 1.4, surf('dark_rock', { size: 2 }));
      for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.4), page); p.rotation.x = -Math.PI / 2 + 0.25; p.position.set(bx + s * 0.56, 1.16, bz); c.add(p); }
      const piv = new THREE.Group(); piv.position.set(bx, 1.18, bz); c.add(piv); const p = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.4), page); p.position.x = 0.55; p.rotation.x = -Math.PI / 2; piv.add(p); c.flags.pages.push(piv);
    }
    // the dead, small and great, in rows on both sides, facing the throne
    const rows = []; for (let z = 10; z > -120; z -= 2.2) for (const s of [-1, 1]) for (let k = 0; k < 4; k++) rows.push([s * (4 + k * 1.8 + rnd(-0.3, 0.3)), 0, z + rnd(-0.4, 0.4), Math.PI + rnd(-0.15, 0.15), rnd(0.85, 1.05)]);
    c.flags.crowd = watchingCrowd(c, rows, { dark: 0.35, onGround: false, seed: 77 });
    particles(c, { n: 300, area: 30, rise: false, color: 0x9090a0, size: 0.03, speed: 0.15, additive: true });
    c.flush();
  },
  stages: [
    { spawn: [0, 16, 0], obj: '', async run(c) {
      const g = c.g; g.flashAllowed = false; g.audio.ambience(null); g.audio.setReverb(0.6); g.audio.setRumble(0.5); wind(c, 0.08);
      c.onUpdate(dt => { for (const [i, p] of c.flags.pages.entries()) p.rotation.z = Math.sin(c.timeT * 0.3 + i) > 0.6 ? Math.min(Math.PI, p.rotation.z + dt * 2) : Math.max(0, p.rotation.z - dt * 2); });
      await c.sleep(2.5);
      await verse(c, 'v_books');
      c.objective('Walk to the books.');
      // halfway there, every one of them turns to look at you, all at once, and then away again
      await c.until(() => c.head().z < -6); c.flags.crowd?.turnTo(c.head()); g.audio.chorus(6, 0.1, 2); g.audio.ear('whisper', -1, 0.4);
      await c.sleep(2.2); c.flags.crowd?.turnTo(null);
      await c.until(() => c.head().z < -13);
      still(c); g.audio.silence(2); await c.sleep(2.5);
      // your name is read. every one of them turns to look at you.
      c.say('Your name is read aloud.', 4); g.audio.chorus(10, 0.12, 4);
      c.flags.crowd?.turnTo(c.head()); await c.sleep(4);
      await verse(c, 'v_never');
      await c.sleep(1);
      // the floor is gone
      rumble(c, 0, -5, -30, 1); g.engine.setFade(1, 0x000000);
      g.player.holdY = true; let f = 0; c.onUpdate(dt => { f += dt; g.engine.rig.position.y -= f * 4 * dt; });
      await c.sleep(3);
    } },
  ],
};

// ================================================================== SHEOL: THE GRAVE
// crawling tunnels in the earth; something crawls in them with you. "the worm is spread under thee"
const sheol = {
  title: 'SHEOL', sub: 'The grave. You are under the ground with all of them.', caught: 'BURIED',
  dread: { intensity: 0.65, rumble: 0.7, figures: ['damned'], calm: [14, 28], strikes: ['approach', 'earGrowl', 'chorus', 'inhale', 'silenceDrop', 'micEcho'] },
  build(c) {
    c.e.setAtmosphere({ fog: 0x020101, density: 0.12, hemi: 0.3, hemiSky: 0x806048, hemiGround: 0x000000 });
    const earth = surf('dirt_floor', { size: 1.6, color: 0x7a6a5a }), wallM = surf('rock_wall_08', { size: 2, color: 0x6a5a4a });
    const S = 2.6, W = 9, H = 11, x0 = -W * S / 2, z0 = -H * S;
    c.floor(x0 - 1, z0 - 1, x0 + W * S + 1, 1, earth);
    const M = maze(c, { w: W, h: H, size: S, x0, z0, wallH: 2.05, thick: 0.6, mat: wallM, ceil: earth, loops: 0.15 });
    c.flags.M = M;
    // the dead in the walls: in niches at the dead ends, and bones underfoot
    const lie = [], wormPts = [];
    for (const [i, j] of M.dead) { const p = M.cell(i, j); lie.push([p.x + rnd(-0.4, 0.4), 0.1, p.z + rnd(-0.4, 0.4), rnd(0, 6.28), 1, rnd(-0.2, 0.2)]); for (let k = 0; k < 6; k++) wormPts.push([p.x + rnd(-0.6, 0.6), rnd(0.05, 0.3), p.z + rnd(-0.6, 0.6)]); }
    damnedCrowd(c, lie, { lie: true, dark: 0.4, onGround: false, seed: 11 });
    for (let k = 0; k < 120; k++) { const i = Math.random() * W | 0, j = Math.random() * H | 0, p = M.cell(i, j); wormPts.push([p.x + rnd(-1, 1), rnd(1.6, 2.0), p.z + rnd(-1, 1)]); }
    worms(c, wormPts, { n: 1400, spread: 0.35 });
    // hiding: crawl in among the dead at a few dead ends
    M.dead.slice(0, 7).forEach(([i, j], k) => { const p = M.cell(i, j); corpseHide(c, 'sheol' + k, p.x, p.z, rnd(0, 6.28)); });
    // the way out: a crack of red light in the floor at the far end
    const ex = M.cell(W - 1, 0); c.flags.exit = ex;
    const gl = c.e.points[1]; gl.position.set(ex.x, 0.3, ex.z); gl.color.set(0xff3010); gl.intensity = 30; gl.distance = 7; gl.decay = 1.5;
    plume(c, ex.x, 0, ex.z, { fire: true, n: 14, h: 0.6, w: 0.6, size: 0.5, speed: 0.6, alpha: 0.5 });
    c.flush();
  },
  stages: [
    { spawn: [0, -1.3, 0], obj: '', async run(c) {
      const g = c.g, M = c.flags.M, n = cycle(g); lantern(c, 0.35 + n * 0.1); g.audio.ambience('amb1', 0.06); g.audio.setReverb(0.05);
      const sp = M.cell(Math.floor(M.w / 2), M.h - 1); g.player.teleportTo(sp.x, sp.z, 0);
      // something crawls in the tunnels with you. it hears better than it sees.
      const far = M.cell(1, 1);
      const worm = hunterDemon(c, 'damned', M.nav, { crawl: true, walk: 0.9, run: 3.1 + n * 0.3, sight: 6, fov: 140, hearing: 11, x: far.x, z: far.z, voice: ['c_snore', 'c_breath', 'c_weird1', 'c_spit1'] });
      worm.enabled = false;
      let dt0 = 3; c.onUpdate(dt => { dt0 -= dt; if (dt0 <= 0) { dt0 = rnd(4, 9); const h = c.head(); g.audio.clicks(V(h.x + rnd(-3, 3), 2.1, h.z + rnd(-3, 3)), 4, 0.15); } }); // earth trickling
      await c.sleep(2.5);
      await verse(c, 'v_worms');
      c.objective('Find the red light. Keep your light on, and keep quiet.');
      g.after(12, () => { worm.enabled = true; g.audio.growl(V(far.x, 0.5, far.z), 0.3, 2); });
      await c.until(() => c.near(c.flags.exit.x, c.flags.exit.z, 1.3));
      worm.enabled = false; still(c); c.sfx('rip1', c.flags.exit.x, 0, c.flags.exit.z, { vol: 0.5, offset: 5, dur: 2 }); rumble(c, c.flags.exit.x, -3, c.flags.exit.z, 0.8);
      g.engine.setFade(1); g.player.holdY = true; let f = 0; c.onUpdate(dt => { f += dt; g.engine.rig.position.y -= f * 3 * dt; });
      await c.sleep(2.5);
    } },
  ],
};

// ================================================================== THE TOMBS: LEGION
// a city of tombs on a mountainside. The man among the tombs hunts you by sound; Legion follows you, slowly, always.
const tombs = {
  title: 'THE TOMBS', sub: 'And always, night and day, he was in the tombs.', caught: 'WE ARE MANY',
  dread: { intensity: 0.6, rumble: 0.75, figures: ['damned', 'watcher'], calm: [16, 32] },
  build(c) {
    hellSky(c, { top: '#000000', mid: '#0a0604', bottom: '#1e0c06', fog: 0x060302, density: 0.035, hemi: 1.0, hemiSky: 0x8a4a34, hemiGround: 0x0a0505 });
    c.e.sun.intensity = 0.8; c.e.sun.color.set(0xff4a1c); c.e.sun.position.set(0, 30, -90); // the fire on the mountain
    const stone = surf('cliff_side', { size: 2.5, color: 0x8a7e76 }), dark = surf('dark_rock', { size: 2, color: 0x6a605a });
    const H = (x, z) => 0.6 * fbm2(x / 12, z / 12) + 0.2 * fbm2(x / 3, z / 3);
    terrain(c, H, { x0: -60, x1: 60, z0: -80, z1: 30, seg: 1.5, tex: 'aerial_rocks_02', size: 6, color: 0x6a5e58 });
    // the tombs: a maze of stone houses for the dead, some open
    const S = 6, W = 9, HH = 10, x0 = -W * S / 2, z0 = -HH * S + 10;
    const M = maze(c, { w: W, h: HH, size: S, x0, z0, thick: 1.6, loops: 0.25, solid: (x, z, wx, wz) => {
      const long = wx > wz, n = Math.max(1, Math.round((long ? wx : wz) / 2.6));
      for (let k = 0; k < n; k++) { const t = (k + 0.5) / n - 0.5, px = long ? x + t * wx : x, pz = long ? z : z + t * wz, ht = rnd(1.9, 3.2);
        c.box(px, H(px, pz) - 0.2, pz, long ? wx / n - 0.25 : wx * 0.9, ht, long ? wz * 0.9 : wz / n - 0.25, Math.random() < 0.5 ? stone : dark, { collide: true });
        if (Math.random() < 0.35) c.box(px, H(px, pz) + ht - 0.2, pz, long ? wx / n + 0.1 : 1.9, 0.25, long ? 1.9 : wz / n + 0.1, stone); }
    } });
    c.flags.M = M;
    // the open tombs to hide in, and the dead left out on the stones
    const open = []; for (let k = 0; k < 10; k++) { const i = Math.random() * W | 0, j = Math.random() * HH | 0, p = M.cell(i, j); open.push(p); corpseHide(c, 'tomb' + k, p.x + rnd(-1.5, 1.5), p.z + rnd(-1.5, 1.5), rnd(0, 6.28)); }
    const lie = []; for (let k = 0; k < 40; k++) { const i = Math.random() * W | 0, j = Math.random() * HH | 0, p = M.cell(i, j); lie.push([p.x + rnd(-2, 2), 0.1, p.z + rnd(-2, 2), rnd(0, 6.28), 1, rnd(-0.3, 0.3)]); }
    damnedCrowd(c, lie, { lie: true, dark: 0.45, seed: 23 });
    // chains on the ground, plucked asunder
    for (let k = 0; k < 14; k++) { const i = Math.random() * W | 0, j = Math.random() * HH | 0, p = M.cell(i, j), a = rnd(0, 6.28); chain(c, V(p.x, H(p.x, p.z) + 0.05, p.z), V(p.x + Math.cos(a) * 1.6, H(p.x, p.z) + 0.05, p.z + Math.sin(a) * 1.6), { link: 0.12, thick: 0.02 }); }
    // the way on: fire at the top of the mountain
    const ex = M.cell(Math.floor(W / 2), 0); c.flags.exit = ex; fire(c, ex.x, ex.z - 2, 1.6);
    const gl = c.e.points[1]; gl.position.set(ex.x, H(ex.x, ex.z) + 2, ex.z - 2); gl.color.set(0xff5010); gl.intensity = 60; gl.distance = 22; gl.decay = 1.3;
    plume(c, ex.x, 0, ex.z - 4, { n: 40, h: 60, w: 6, size: 14, speed: 2, color: 0x2a1410, color2: 0x0a0604, alpha: 0.45 });
    particles(c, { n: 300, area: 30, rise: false, color: 0x5a5048, size: 0.04, speed: 0.2, additive: false });
    c.flush();
  },
  stages: [
    { spawn: [0, 0, 0], obj: '', async run(c) {
      const g = c.g, M = c.flags.M, n = cycle(g); lantern(c, 0.2 + n * 0.08); g.audio.ambience('amb1', 0.08); wind(c, 0.15);
      const sp = M.cell(Math.floor(M.w / 2), M.h - 1); g.player.teleportTo(sp.x, sp.z, 0);
      // the man among the tombs: nearly blind, hears everything, crying and cutting himself with stones
      const a = M.cell(0, 2), b = M.cell(M.w - 1, 4);
      const gad = hunterDemon(c, hasDemon('gadarene') ? 'gadarene' : 'damned', M.nav, { walk: 1.2, run: 3.6 + n * 0.3, sight: 4, fov: 90, hearing: 20, x: a.x, z: a.z, voice: ['c_hurt2', 'c_hurt3', 'c_hurt5', 'c_scream1', 'c_weird3'] });
      // Legion: slow, sees far, and never stops coming
      const leg = hunterDemon(c, hasDemon('legion') ? 'legion' : 'damned', M.nav, { walk: 0.55, run: 1.05 + n * 0.15, sight: 26, fov: 200, hearing: 8, x: b.x, z: b.z, scale: hasDemon('legion') ? 0.9 : 1.6, voice: ['moan1', 'moan2', 'moan3', 'moan4', 'moan5'] });
      gad.enabled = leg.enabled = false;
      // stones on stone, close and then far: he is cutting himself
      let st = 4; c.onUpdate(dt => { st -= dt; if (st <= 0 && gad.enabled) { st = rnd(3, 7); c.sfx(['thud1', 'thud3', 'c_hurt4'], gad.pos.x, 1, gad.pos.z, { vol: 0.6, rate: rnd(1.1, 1.5), ref: 2 }); } });
      // Legion speaks with every mouth when it is close
      let lt = 3, named = false; c.onUpdate(dt => { lt -= dt; const h = c.head(), d = Math.hypot(h.x - leg.pos.x, h.z - leg.pos.z);
        if (lt <= 0 && d < 25 && leg.enabled) { lt = rnd(2, 4); for (let k = 0; k < 3; k++) c.sfx(pick(['moan1', 'moan2', 'moan3', 'moan4', 'moan5', 'c_hurt3']), leg.pos.x, 2, leg.pos.z, { vol: 0.4, ref: 3, rate: 0.5 + k * 0.17, rough: 40 + k * 25 }); }
        if (!named && d < 8 && leg.enabled) { named = true; [1, 0.92, 0.85, 0.78].forEach((r, k) => g.after(k * 0.06, () => g.audio.play('vo_l_legion', V(leg.pos.x, 2, leg.pos.z), { vol: 1, ref: 3, rate: r, jitter: 0, rough: 30 + k * 30 }))); g.hud.sub('LEGION:  My name is Legion: for we are many.', 6, '#c04030'); }
      });
      await c.sleep(2.5);
      await verse(c, 'v_tombs');
      c.objective('Climb to the fire at the top. He hunts by sound: move slowly. Hide among the dead.');
      gad.enabled = true; g.after(20, () => { leg.enabled = true; leg.goTo(c.head().x, c.head().z); leg.set('investigate'); });
      await c.until(() => c.near(c.flags.exit.x, c.flags.exit.z, 3));
      gad.enabled = leg.enabled = false; still(c);
      await verse(c, 'v_chains');
      g.engine.setFade(1); await c.sleep(2);
    } },
  ],
};

export const STORY = { prologue, judgment, sheol, tombs };
