// PURE FEAR — hell as Scripture describes it. Four places, each named by a verse.
import * as THREE from 'three';
import { Actor, voice } from './cast.js';
import { SOULS } from './lines.js';
import { DemonActor, watchingCrowd, has as hasDemon } from './demons.js';
import { STORY, hunterDemon, gridNav, corpseHide, lantern } from './depths.js';
import { legion, nephilim, locusts, crowdReal, realMat, rnd, fbm2, ridged, smooth, hellSky, terrain, rocks, pitWall, plume, fire, particles, lava, crowd, tickFlesh, chain, worms, swarm, wind, fireRoar, buzz, gnash, rumble } from './hell.js';
import { textCanvas, canvasTex } from './textures.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const pick = a => a[(Math.random() * a.length) | 0];

// ------------------------------------------------------------------ shared
// the old cast is replaced by the AI-made demons when they are present; 'gadarene' asks for the man among the tombs
function actor(c, id, x, z, yaw, anim = 'idle', dy = 0) {
  const a = hasDemon('damned') ? new DemonActor(c, id === 'gadarene' && hasDemon('gadarene') ? 'gadarene' : 'damned') : new Actor(c.g, id === 'gadarene' ? 'dale' : id); a.place(x, z, yaw, (c.ground ? c.ground(x, z) : 0) + dy); a.play(anim); c.onUpdate(dt => a.update(dt)); return a; }
const verse = (c, id) => voice(c.g, id, null, 1.0);
// souls that speak when you come close. pts: [x, z]
function murmurs(c, pts, r = 3) {
  const left = [...SOULS].sort(() => Math.random() - 0.5), done = new Set(); let quiet = 0;
  c.onUpdate(dt => {
    quiet -= dt; if (quiet > 0) return;
    for (let i = 0; i < pts.length; i++) { if (done.has(i)) continue; const [x, z] = pts[i];
      if (c.near(x, z, r)) { done.add(i); quiet = 7; voice(c.g, left.length ? left.shift() : pick(SOULS), V(x, (c.ground ? c.ground(x, z) : 0) + 1, z), 0.85); return; } }
  });
}
// weeping and moaning in the dark around you, never loud
function lament(c, every = 4, far = [8, 25]) {
  let t = 2; c.onUpdate(dt => { t -= dt; if (t > 0) return; t = every * rnd(0.6, 1.6); const h = c.head(), a = rnd(0, 6.28), d = rnd(far[0], far[1]);
    c.sfx(pick(['moan1', 'moan2', 'moan3', 'moan4', 'moan5', 'c_hurt2', 'c_hurt3', 'c_hurt4', 'c_hurt5', 'c_cough2']), h.x + Math.cos(a) * d, h.y - 1, h.z + Math.sin(a) * d, { vol: rnd(0.2, 0.45), ref: 4, rate: rnd(0.7, 1.0) }); });
}
function glow(c, i, x, y, z, color = 0xff5a18, intensity = 6, dist = 14, flicker = true) {
  intensity *= 10; const p = c.e.points[i]; p.position.set(x, y, z); p.color.set(color); p.intensity = intensity; p.distance = dist; p.decay = 1.2;
  // fire breathes slowly; it does not strobe
  if (flicker) c.onUpdate(() => { const t = c.timeT; p.intensity = intensity * (0.9 + 0.06 * Math.sin(t * 1.7) + 0.04 * Math.sin(t * 2.9 + 1.3)); });
  return p;
}
// a far, soft light that ignores fog (the horizon glow, the light across the gulf)
function farLight(c, x, y, z, color, size) {
  const { c: cv, g } = textCanvas(64, 64); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex(cv), color, fog: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  s.position.set(x, y, z); s.scale.setScalar(size); c.add(s); return s;
}
// scatter helper: n points in a region that pass keep()
function scatter(n, x0, x1, z0, z1, keep = () => true) { const out = []; let k = 0; while (out.length < n && k++ < n * 20) { const x = rnd(x0, x1), z = rnd(z0, z1); if (keep(x, z)) out.push([x, z]); } return out; }
function still(c) { c.g.player.enabled = false; }
// give a live cast member the look of the damned
function taint(a, kind) { if (a instanceof DemonActor) return a; a.root.updateMatrixWorld(true); a.model.traverse(o => { if (o.isMesh && o.material) o.material = realMat(o.material, kind, o.matrixWorld.getMaxScaleOnAxis()); }); return a; }
const _f = new THREE.Vector3(), _d = new THREE.Vector3();
// is this point inside the player's view?
function seen(c, p, cone = 0.5) { const h = c.head(); c.e.headDir(_f); _f.y = 0; _f.normalize(); _d.set(p.x - h.x, 0, p.z - h.z); const l = _d.length(); return l < 0.6 || _f.dot(_d) / l > cone; }
// One of the dead follows you. Every time you look away it is closer. When you finally turn and it is
// right behind you, it stares; look away again and it is gone, far back, starting over.
function stalker(c, id, kind, { far = 18, near = 1.4, shrink = 0.7, wait = 1.4 } = {}) {
  const g = c.g, a = taint(actor(c, 'gadarene', 0, 400, 0, 'sad_pose'), kind).deform({ roll: id === 'mama' ? 1.35 : -1.2 }); a.visible = false;
  let d = far, t = 0, met = false, quiet = 3, on = false;
  const put = () => { const h = c.head(); c.e.headDir(_f); _f.y = 0; _f.normalize(); const ang = Math.atan2(-_f.x, -_f.z) + rnd(-0.7, 0.7);
    const x = h.x + Math.sin(ang) * d, z = h.z + Math.cos(ang) * d; a.place(x, z, 0, c.ground ? c.ground(x, z) : 0); a.faceTo(h.x, h.z); a.play('sad_pose', 0); a.visible = true; };
  c.onUpdate(dt => {
    if (!on || g.dying) return; const h = c.head(), dist = Math.hypot(a.pos.x - h.x, a.pos.z - h.z);
    if (a.visible && seen(c, a.pos, 0.15)) {
      t = 0; a.faceTo(h.x, h.z);
      if (dist < near * 1.6 && !met) { met = true; a.play('idle', 0.2); c.sfx('sting1', a.head.x, a.head.y, a.head.z, { vol: 0.3 }); g.audio.breath(a.head, 0.5, 2); }
      return;
    }
    t += dt; quiet -= dt;
    if (a.visible && dist < 4 && quiet <= 0) { quiet = rnd(4, 8); Math.random() < 0.5 ? g.audio.whisper(a.head, 2, 0.35) : g.audio.breath(a.head, 0.35, 2); }
    if (t > wait || dist > far * 1.6) { t = 0; d = met ? far : Math.max(near, d * shrink); met = false; put(); }
  });
  return { actor: a, start() { on = true; put(); }, stop() { on = false; a.visible = false; } };
}
// It only moves while you are not looking at it.
function crawler(c, a, { speed = 1.5, onCatch }) {
  let on = false, lock = 0;
  c.onUpdate(dt => {
    if (!on || c.g.dying) return; lock -= dt; const h = c.head(), dx = h.x - a.pos.x, dz = h.z - a.pos.z, dist = Math.hypot(dx, dz);
    if (seen(c, a.pos, 0.2) || lock > 0) { a.play('idle', 0.15, 0.0001); a.faceTo(h.x, h.z); return; }
    const mv = Math.min(dist, speed * dt); a.pos.x += dx / dist * mv; a.pos.z += dz / dist * mv; a.pos.y = c.ground(a.pos.x, a.pos.z); a.faceTo(h.x, h.z); a.play('walk', 0.2, 1.2);
    if (dist < 1.1) { lock = 4; onCatch && onCatch(); }
  });
  return { start() { on = true; }, get on() { return on; } };
}

// ================================================================== 1. OUTER DARKNESS
const H1 = (x, z) => 4.5 * fbm2(x / 55, z / 55) + 1.6 * fbm2(x / 14 + 9, z / 14) + 0.25 * fbm2(x / 3, z / 3) - 0.8 * smooth(14, 2, Math.abs(x - 5 * Math.sin(z / 30)));
const dark = {
  title: 'OUTER DARKNESS', sub: 'You do not remember dying. Nobody does.', caught: 'FALLEN',
  // the unknown: slow to start, mostly sound, things at the edge of the light
  dread: { intensity: 0.45, rumble: 0.45, figures: ['gadarene', 'damned'], calm: [20, 40] },
  build(c) {
    hellSky(c, { top: '#000000', mid: '#020101', bottom: '#160402', fog: 0x030101, density: 0.04, hemi: 0.9, hemiSky: 0x7a3828, hemiGround: 0x060303 });
    tickFlesh(c);
    c.e.sun.intensity = 0.7; c.e.sun.color.set(0xff3a14); c.e.sun.position.set(0, 14, -120); // the far fire: a dim red key light
    terrain(c, H1, { x0: -90, x1: 90, z0: -150, z1: 50, tex: 'moon_dusted_02', size: 7, color: 0x5a4e4a });
    const path = (x, z) => Math.abs(x - 5 * Math.sin(z / 30)) > 2.5;
    rocks(c, [...scatter(70, -60, 60, -140, 40, path).map(([x, z]) => [x, z, rnd(0.3, 1.8)]), ...scatter(14, -70, 70, -140, 30, (x) => Math.abs(x) > 14).map(([x, z]) => [x, z, rnd(3, 8), undefined, 0.3])]);
    // the shades: standing, kneeling, lying in the dust as far as you can see, mostly facing the glow
    const stand = scatter(220, -45, 45, -130, 40, path).map(([x, z]) => [x, 0, z, Math.atan2(x, z + 150) + rnd(-0.5, 0.5), rnd(0.92, 1.05)]);
    const close = stand.filter(([x, , z]) => Math.abs(x - 5 * Math.sin(z / 30)) < 9).slice(0, 28);
    crowdReal(c, close, { kind: 'shade' });
    crowdReal(c, scatter(10, -9, 9, -110, 30, path).map(([x, z]) => [x, 0, z, rnd(0, 6.28), 1]), { kind: 'shade', clip: 'idle', t: 0.3, ids: ['dale', 'doll'] });
    crowd(c, stand.filter(s => !close.includes(s)), 'sad_pose', 0.5, 'shade');
    crowd(c, scatter(90, -40, 40, -130, 40, path).map(([x, z]) => [x, 0.12, z, rnd(0, 6.28), rnd(0.95, 1.05), rnd(-0.1, 0.1)]), 'idle', 0.3, 'shade', { lie: true });
    c.flags.near = stand.filter(([x, , z]) => Math.abs(x - 5 * Math.sin(z / 30)) < 7).map(([x, , z]) => [x, z]);
    // a ring of the dead close to the path that will turn their faces to you
    c.flags.watch = watchingCrowd(c, scatter(36, -14, 14, -100, 20, (x, z) => { const d = Math.abs(x - 5 * Math.sin(z / 30)); return d > 3 && d < 12; }).map(([x, z]) => [x, 0, z, Math.atan2(x, z + 150) + rnd(-0.4, 0.4), rnd(0.92, 1.05)]), { dark: 0.45, seed: 5 });
    // heaps of the dead to hide in, one every few dozen metres along the way
    for (let k = 0; k < 9; k++) { const z = 30 - k * 17 + rnd(-3, 3), x = 5 * Math.sin(z / 30) + (k % 2 ? 1 : -1) * rnd(3.5, 6); corpseHide(c, 'dark' + k, x, z, rnd(0, 6.28)); }
    // the only light: something burning far off, under its own smoke
    farLight(c, 0, 6, -175, 0xff3808, 90); farLight(c, 0, 2, -175, 0xffa040, 30);
    plume(c, 0, -4, -170, { n: 50, h: 70, w: 12, size: 26, speed: 2, color: 0x2a0804, color2: 0x050101, alpha: 0.55 });
    particles(c, { n: 400, area: 30, rise: false, color: 0x3a3430, size: 0.05, speed: 0.25, additive: false });
  },
  stages: [
    { spawn: [0, 40, 0], obj: '', async run(c) {
      const g = c.g; g.flashAllowed = false; g.audio.ambience('amb1', 0.1); g.audio.setDread(0.3); wind(c, 0.12); lament(c, 3.5);
      // weeping, and teeth grinding, close by in the dark
      let gt = 3; c.onUpdate(dt => { gt -= dt; if (gt > 0) return; gt = rnd(1.5, 4); const h = c.head(), a = rnd(0, 6.28), d = rnd(2, 7); gnash(c, h.x + Math.cos(a) * d, h.y - 0.4, h.z + Math.sin(a) * d, rnd(0.1, 0.22)); });
      murmurs(c, c.flags.near.filter((_, i) => i % 3 === 0), 2.6);
      const n = g.save.d.cycle || 0;
      // a lamp that is dying, and the only thing that lets you see where you are going
      lantern(c, 0.55 + n * 0.12);
      // the man from the tombs is out here too. He is nearly blind; he hunts by sound.
      const nav = gridNav(c, -24, 24, -126, 44, 6, (x, z) => Math.abs(x - 5 * Math.sin(z / 30)) < 22);
      const hx = 5 * Math.sin(-40 / 30) + 16;
      const him = hunterDemon(c, 'gadarene', nav, { walk: 1.0, run: 2.9 + n * 0.25, sight: 6, fov: 110, hearing: 22, x: hx, z: -40, voice: ['c_hurt2', 'c_hurt3', 'c_hurt5', 'c_weird3', 'c_troll2'] });
      him.enabled = false;
      // the watchers: when he is near, every face in the dark turns to where you are
      c.onUpdate(() => { const cr = c.flags.watch; if (!cr) return; cr.turnTo(him.enabled && him.state === 'chase' ? c.head() : null); });
      // keep him close: every so often he is sent toward a noise near you
      let push = 40; c.onUpdate(dt => { if (!him.enabled || g.hidden) return; push -= dt; if (push > 0 || him.state === 'chase') return; push = rnd(25, 40); const h = c.head(); him.lastHeard.set(h.x + rnd(-9, 9), 0, h.z + rnd(-9, 9)); him.set('investigate'); him.goTo(him.lastHeard.x, him.lastHeard.z); g.audio.growl(V(him.pos.x, 1.4, him.pos.z), 0.25, 1.8); });
      await c.sleep(3);
      await verse(c, 'v_job');
      c.objective('Walk toward the fire.');
      await c.until(() => c.head().z < 10);
      // a scream, far off to the side: something knows you are here
      c.sfx('c_scream1', hx, 2, -30, { vol: 0.7, ref: 6 }); him.enabled = true;
      await verse(c, 'v_dark');
      c.objective('He hunts by sound. Walk slowly (crouch), hide among the dead, and save your light.');
      await c.until(() => c.head().z < -118);
      him.enabled = false; still(c); g.engine.setFade(1);
      await c.sleep(2);
    } },
  ],
};

// ================================================================== 2. THE BOTTOMLESS PIT
const PX = 0, PZ = -40, PR = 20;
const H2 = (x, z) => { const r = Math.hypot(x - PX, z - PZ), base = 3 * fbm2(x / 30, z / 30) + 1.2 * ridged(x / 9, z / 9) - 1.5 * smooth(70, 25, r);
  return base * smooth(PR + 1, PR + 9, r) + -1.5 * (1 - smooth(PR + 1, PR + 9, r)); };
const pit = {
  title: 'THE BOTTOMLESS PIT', sub: 'And the sun and the air were darkened by reason of the smoke of the pit.', caught: 'THE PIT HAS NO BOTTOM',
  // heights and the swarm: the deepest rumble, the Watchers at the edge of sight
  dread: { intensity: 0.55, rumble: 0.9, figures: ['watcher', 'damned'], calm: [16, 35] },
  build(c) {
    hellSky(c, { top: '#020100', mid: '#120604', bottom: '#2a0c06', fog: 0x0a0402, density: 0.03, hemi: 0.85, hemiSky: 0xa04a28, hemiGround: 0x0a0404 });
    tickFlesh(c);
    c.e.sun.intensity = 0.9; c.e.sun.color.set(0xff4a1a); c.e.sun.position.set(0, 25, -90);
    terrain(c, H2, { x0: -90, x1: 90, z0: -120, z1: 60, seg: 1.5, tex: 'dark_rock', size: 5, color: 0xb0a49e, rim: { x: PX, z: PZ, r: PR }, hole: (x, z) => Math.hypot(x - PX, z - PZ) < PR - 1.6 });
    pitWall(c, PX, PZ, PR, PR * 0.75, -1.3, 200, { color: 0x9a8a84 });
    // rim stones and the rock field
    const rim = []; for (let i = 0; i < 46; i++) { const a = i / 46 * 6.28 + rnd(-0.05, 0.05), r = PR + rnd(0.6, 3); rim.push([PX + Math.cos(a) * r, PZ + Math.sin(a) * r, rnd(0.5, 1.6)]); }
    rocks(c, rim, { collide: false });
    rocks(c, [...scatter(60, -70, 70, -110, 55, (x, z) => Math.hypot(x - PX, z - PZ) > PR + 5 && Math.abs(x) > 3).map(([x, z]) => [x, z, rnd(0.4, 2.2)]),
      ...scatter(12, -80, 80, -110, 50, (x, z) => Math.hypot(x - PX, z - PZ) > PR + 20 && Math.abs(x) > 15).map(([x, z]) => [x, z, rnd(4, 9), undefined, 0.3])], { color: 0x6a5c58 });
    // the smoke of a great furnace, lit from far below
    farLight(c, PX, -70, PZ, 0xff2a04, 55);
    plume(c, PX, -60, PZ, { n: 90, h: 150, w: 12, size: 30, speed: 3.5, color: 0x3a1206, color2: 0x070302, alpha: 0.6, spread: 0.8 });
    plume(c, PX, -20, PZ, { fire: true, n: 40, h: 25, w: 10, size: 5, speed: 3, alpha: 0.25 });
    particles(c, { n: 400, area: 30 });
    // bound in everlasting chains under darkness (Jude 1:6): the giants on the walls
    for (let i = 0; i < 7; i++) {
      const a = i / 7 * 6.28 + 0.4, r = PR * (0.97 - i % 3 * 0.02), y = -8 - (i % 3) * 7 - rnd(0, 3), s = 2.6;
      const x = PX + Math.cos(a) * (r - 0.8), z = PZ + Math.sin(a) * (r - 0.8);
      crowd(c, [[x, y, z, Math.atan2(PX - x, PZ - z), s, -0.25]], i % 2 ? 'sad_pose' : 'idle', 0.4, 'burnt', { onGround: false });
      for (const k of [-1, 1]) { const aa = a + k * 0.12; chain(c, V(x + Math.cos(aa + Math.PI / 2) * k * 1.2, y + s * 1.3, z + Math.sin(aa + Math.PI / 2) * k * 1.2), V(PX + Math.cos(aa) * (PR + 1.5), -1.2, PZ + Math.sin(aa) * (PR + 1.5)), { link: 0.3, thick: 0.05 }); }
    }
    // the ones who crawled to the edge
    const edge = [];
    for (let i = 0; i < 40; i++) { const a = rnd(0, 6.28), r = PR + rnd(2, 12); if (Math.abs(Math.cos(a)) < 0.25 && Math.sin(a) > 0) continue; edge.push([PX + Math.cos(a) * r, 0, PZ + Math.sin(a) * r, Math.atan2(-Math.cos(a), -Math.sin(a)), rnd(0.92, 1.05)]); }
    crowdReal(c, edge.slice(0, 24), { kind: 'burnt' }); crowd(c, edge.slice(24), 'sad_pose', 0.5, 'burnt'); c.flags.edge = edge.map(([x, , z]) => [x, z]);
    c.swarm = swarm(c, PX, -12, PZ, { n: 2200, r: 30, h: 26 });
    c.legion = legion(c, 6.5, 14);
    c.locusts = locusts(c, PX, 4, PZ, 6);
  },
  stages: [
    { spawn: [0, 50, 0], obj: '', async run(c) {
      const g = c.g; g.flashAllowed = false; g.audio.ambience('amb1', 0.12); g.audio.setDread(0.45); wind(c, 0.2); fireRoar(c, 0.12); lament(c, 3, [6, 30]);
      const bz = buzz(c, 0); glow(c, 0, PX, -12, PZ, 0xff3a0a, 40, 70);
      g.player.floorCheck = (x, z) => Math.hypot(x - PX, z - PZ) > PR - 0.4;
      let rt = 8; c.onUpdate(dt => { rt -= dt; if (rt <= 0) { rt = rnd(10, 20); rumble(c, PX, -30, PZ, 0.5); } });
      murmurs(c, c.flags.edge.filter((_, i) => i % 4 === 0), 2.4);
      // Legion: the many voices, and the name
      const L = c.legion; let lt = 2, named = false;
      c.onUpdate(dt => { lt -= dt; const h = c.head(), d = Math.hypot(h.x - L.pos.x, h.z - L.pos.z);
        if (lt <= 0 && d < 30) { lt = rnd(1.5, 3.5); for (let k = 0; k < 3; k++) c.sfx(pick(['moan1', 'moan2', 'moan3', 'moan4', 'moan5', 'c_hurt3', 'c_hurt5']), L.pos.x, 1.6, L.pos.z, { vol: 0.35, ref: 3, rate: 0.55 + k * 0.15 }); }
        if (!named && d < 9) { named = true; const p = L.head(); [1, 0.93, 0.86].forEach((r, k) => g.after(k * 0.07, () => g.audio.play('vo_l_legion', p, { vol: 1.1, ref: 3, rate: r, jitter: 0 }))); g.hud.sub('LEGION:  My name is Legion: for we are many.', 6, '#c04030'); }
      });
      await c.sleep(3);
      c.objective('Go to the edge of the pit.');
      await c.until(() => c.head().z < 34);
      await verse(c, 'v_pit');
      await c.until(() => Math.hypot(c.head().x - PX, c.head().z - PZ) < PR + 6);
      // something comes up out of the smoke
      still(c); rumble(c, PX, -20, PZ, 0.8);
      let lk = 0; c.onUpdate(dt => { lk = Math.min(1, lk + dt * 0.15); c.locusts.set(lk); c.locusts.close(Math.max(0, lk - 0.5) * 1.6); });
      for (let k = 0; k <= 60; k++) { c.swarm.set(k / 60); if (bz) bz.gain.value = 0.3 * k / 60; await c.sleep(0.08); }
      // they come up over the edge and around you
      const sw = c.swarm.mesh.position, from = sw.clone(); let u = 0;
      c.onUpdate(dt => { u = Math.min(1, u + dt * 0.25); const h = c.head(); sw.lerpVectors(from, h, u); sw.y -= 2 * (1 - u); c.swarm.mesh.material.uniforms.R.value = 30 - 27.5 * u; if (bz) bz.gain.value = 0.3 + 0.2 * u; });
      await verse(c, 'v_seek');
      await c.sleep(2);
      // and the ground gives way
      rumble(c, PX, -5, PZ, 0.9); g.engine.setFade(1);
      g.player.holdY = true; let fall = 0; c.onUpdate(dt => { fall += dt; g.engine.rig.position.y -= fall * 2 * dt; });
      await c.sleep(3); if (bz) bz.gain.value = 0;
    } },
  ],
};

// ================================================================== 3. GEHENNA
const MEANDER = z => 6 * Math.sin(z / 40);
const GZ0 = -102, GZ1 = -118;
const H3 = (x, z) => {
  const dx = Math.abs(x - MEANDER(z)), walls = 18 * smooth(6, 36, dx) + 5 * ridged(x / 12, z / 12) * smooth(10, 30, dx);
  let h = walls + 1.2 * fbm2(x / 8, z / 8) + 0.25 * fbm2(x / 2, z / 2) + z * 0.02;
  const gulf = smooth(GZ0 + 2, GZ0 - 2, z) * (1 - smooth(GZ1 + 2, GZ1 - 2, z)); h -= 70 * gulf;
  return h;
};
const gehenna = {
  title: 'GEHENNA', sub: 'The valley where the fires were never put out.', caught: 'FALLEN',
  // being hunted: more of it, closer
  dread: { intensity: 0.7, rumble: 0.65, figures: ['gadarene', 'damned', 'damned'], calm: [14, 30] },
  build(c) {
    hellSky(c, { top: '#070201', mid: '#2a0804', bottom: '#5a1606', fog: 0x1a0604, density: 0.028, hemi: 0.5, hemiSky: 0xff6a30, hemiGround: 0x140404 });
    tickFlesh(c);
    terrain(c, H3, { x0: -70, x1: 70, z0: -150, z1: 50, seg: 1.5, tex: 'mud_cracked_dry_03', size: 4, color: 0x7a5a50 });
    const floor = (x, z) => Math.abs(x - MEANDER(z)) < 9 && z > GZ0 + 2;
    rocks(c, [...scatter(90, -50, 50, -140, 45, (x, z) => Math.abs(x - MEANDER(z)) > 8).map(([x, z]) => [x, z, rnd(0.8, 4)]),
      ...scatter(30, -12, 12, GZ0 + 4, 40, (x, z) => floor(x, z) && Math.abs(x - MEANDER(z)) > 3).map(([x, z]) => [x, z, rnd(0.2, 0.7)])], { color: 0x9a8078 });
    // the heaps of the dead, and the worm in them
    const heaps = [], wormPts = [], tops = [], tops2 = [], H = c.ground;
    for (const [hx, hz] of scatter(16, -10, 10, GZ0 + 8, 36, (x, z) => floor(x, z) && Math.abs(x - MEANDER(z)) > 2.6)) {
      const n = 10 + (Math.random() * 14 | 0);
      for (let i = 0; i < n; i++) { const r = rnd(0, 1.6), a = rnd(0, 6.28), x = hx + Math.cos(a) * r, z = hz + Math.sin(a) * r, y = (1.6 - r) * rnd(0.3, 0.6) + 0.1; heaps.push([x, y, z, rnd(0, 6.28), rnd(0.9, 1.05), rnd(-0.3, 0.3)]); wormPts.push([x, H(x, z) + y, z]); }
      tops.push([hx + rnd(-0.4, 0.4), 0.75, hz + rnd(-0.4, 0.4), rnd(0, 6.28), 1, rnd(-0.2, 0.2)]); tops2.push([hx + rnd(-0.8, 0.8), 0.55, hz + rnd(-0.8, 0.8), rnd(0, 6.28), 1, rnd(-0.2, 0.2)]);
      wormPts.push(...Array.from({ length: 8 }, () => [hx + rnd(-0.5, 0.5), H(hx, hz) + 0.85, hz + rnd(-0.5, 0.5)]));
      c.e.colliders.add(hx - 1.4, hz - 1.4, hx + 1.4, hz + 1.4, 'low');
    }
    crowdReal(c, tops, { kind: 'burnt', clip: 'idle', t: 0.3, lie: true, ids: ['dale', 'doll'] });
    crowdReal(c, tops2, { kind: 'raw', clip: 'idle', t: 0.3, lie: true, ids: ['mama', 'doll'] });
    crowd(c, heaps.filter((_, i) => i % 2), 'idle', 0.3, 'burnt', { lie: true });
    crowd(c, heaps.filter((_, i) => !(i % 2)), 'sad_pose', 0.5, 'raw', { lie: true });
    worms(c, wormPts, { n: 1800, spread: 0.5 });
    c.flags.wake = [tops[0][0] + 1.2, tops[0][2]];
    c.flags.heaps = heaps.filter((_, i) => i % 6 === 0).map(([x, , z]) => [x, z]);
    // fire that is not quenched
    for (const [x, z] of scatter(12, -10, 10, GZ0 + 6, 40, floor)) fire(c, x, z, rnd(0.8, 1.6));
    for (const [x, z] of scatter(8, -40, 40, -100, 40, (x, z) => Math.abs(x - MEANDER(z)) > 14)) fire(c, x, z, rnd(2, 3.5));
    for (const z of [20, -20, -60, -95]) plume(c, MEANDER(z) + rnd(-8, 8), 2, z, { n: 40, h: 60, w: 6, size: 16, speed: 2, color: 0x2a1410, color2: 0x0a0604, alpha: 0.45 });
    particles(c, { n: 500, area: 30 });
    // across the great gulf, afar off: light
    farLight(c, 0, 30, -205, 0xffe0a0, 70); farLight(c, 0, 26, -205, 0xffffff, 18);
  },
  stages: [
    { spawn: [0, 40, 0], obj: '', async run(c) {
      const g = c.g; g.flashAllowed = false; g.audio.ambience('amb1', 0.12); g.audio.setDread(0.5); fireRoar(c, 0.18); lament(c, 2.5);
      g.player.floorCheck = (x, z) => c.ground(x, z) > -25;
      let ft = 1; c.onUpdate(dt => { ft -= dt; if (ft <= 0) { ft = 5; const h = c.head(); const near = c.flags.heaps.find(([x, z]) => Math.hypot(x - h.x, z - h.z) < 8); if (near) g.audio.flies(V(near[0], c.ground(near[0], near[1]) + 0.6, near[1]), 0.12); } });
      murmurs(c, c.flags.heaps, 2.6);
      const v = actor(c, 'doll', MEANDER(-24) + 3, -24, -Math.PI / 2, 'idle'), m = actor(c, 'mama', MEANDER(-58) - 3.2, -58, Math.PI / 2, 'sad_pose');
      taint(m, 'raw');
      // one of the burnt gets up off a heap and comes after you
      const top = c.flags.wake, cr = taint(actor(c, 'dale', top[0], top[1], 0, 'sad_pose'), 'burnt').deform({ roll: -1.45, stretch: 2.8 });
      const crawl = crawler(c, cr, { onCatch: () => {
        const h = c.head(); g.player.enabled = false; cr.faceTo(h.x, h.z); c.sfx('c_scream2', cr.head.x, cr.head.y, cr.head.z, { vol: 0.7, ref: 0.6 }); voice(g, 's_take', cr.head, 1.3);
        g.engine.setFade(0.75, 0x300000);
        g.after(2.2, () => { g.engine.setFade(0); g.player.enabled = true; c.e.headDir(_f); const x = h.x - _f.x * 16, z = h.z - _f.z * 16; cr.place(x, z, 0, c.ground(x, z)); });
      } });
      c.until(() => c.head().z < top[1] - 4).then(() => { c.sfx('wet3', top[0], 1, top[1], { vol: 0.6 }); c.sfx('c_hurt4', top[0], 1, top[1], { vol: 0.5 }); crawl.start(); });
      fire(c, MEANDER(-24) + 4.2, -24.5, 0.8, { smoke: false });
      murmurs(c, [[v.pos.x, v.pos.z], [m.pos.x, m.pos.z]], 3.5);
      // the rich man, at the very edge, in the flame, looking across
      const rx = MEANDER(GZ0 + 3.5), rz = GZ0 + 3.5, rich = actor(c, 'dale', rx, rz, 0, 'sad_pose'); rich.face(0);
      fire(c, rx, rz + 0.2, 1.3, { smoke: true }); glow(c, 1, rx, c.ground(rx, rz) + 1.5, rz + 0.5, 0xff6a20, 6, 10);
      await c.sleep(3);
      await verse(c, 'v_worm');
      c.objective('Follow the valley down.');
      await c.until(() => c.head().z < GZ0 + 16);
      still(c);
      rich.play('agree', 0.4);
      await rich.say('r_rich', { vol: 1.4 });
      rich.play('sad_pose', 1);
      await c.sleep(1.5);
      await verse(c, 'v_gulf');
      await c.sleep(3);
      g.engine.setFade(1); await c.sleep(2);
    } },
  ],
};

// ================================================================== 4. THE LAKE OF FIRE
const LY = -1.6;
const H4 = (x, z) => 7 * smooth(-40, 45, z) - 3.2 + 1.4 * fbm2(x / 10, z / 10) + 0.3 * fbm2(x / 2.5, z / 2.5) + 1.5 * ridged(x / 20, z / 20) * smooth(-10, 30, Math.abs(x));
const lake = {
  title: 'THE LAKE OF FIRE', sub: 'Burning with brimstone. This is the second death.', caught: 'FALLEN',
  // the end: everything, often
  dread: { intensity: 0.85, rumble: 0.8, figures: ['damned', 'watcher', 'gadarene'], calm: [12, 26] },
  build(c) {
    hellSky(c, { top: '#000000', mid: '#1a0603', bottom: '#8a3208', fog: 0x2a1406, density: 0.022, hemi: 0.55, hemiSky: 0xffa040, hemiGround: 0x1a0a02 });
    tickFlesh(c);
    terrain(c, H4, { x0: -110, x1: 110, z0: -45, z1: 50, seg: 2, tex: 'mud_cracked_dry_03', size: 5, color: 0x9a8448 });
    rocks(c, scatter(70, -80, 80, -30, 45, (x, z) => Math.abs(x) > 4 && c.ground(x, z) > LY).map(([x, z]) => [x, z, rnd(0.5, 3)]), { color: 0xa89470 });
    lava(c, 0, -120, 320, 240, { y: LY, rep: 22, seg: 80, speed: 0.004, swell: 0.5 });
    // the multitude in the lake
    const sunk = scatter(520, -100, 100, -140, -20, (x, z) => c.ground(x, z) < LY - 0.4 || z < -44).map(([x, z]) => [x, LY - rnd(0.6, 1.4), z, rnd(0, 6.28), rnd(0.9, 1.05)]);
    const nearShore = scatter(26, -26, 26, -46, -24, (x, z) => c.ground(x, z) < LY - 0.8).map(([x, z]) => [x, LY - rnd(0.5, 1.0), z, Math.atan2(-x, 40 - z) + rnd(-0.4, 0.4), 1]);
    crowdReal(c, nearShore, { kind: 'burnt', onGround: false });
    crowd(c, sunk.filter((_, i) => i % 2), 'sad_pose', 0.5, 'burnt', { onGround: false });
    crowd(c, sunk.filter((_, i) => !(i % 2)), 'idle', 0.3, 'burnt', { onGround: false });
    // brimstone: blue sulphur flames on the shore, fire walking on the lake, smoke going up for ever
    for (const [x, z] of scatter(18, -40, 40, -20, 20, (x) => Math.abs(x) > 3)) { const y = c.ground(x, z); plume(c, x, y, z, { fire: true, n: 18, h: 0.9, w: 0.4, size: 0.6, speed: 0.8, alpha: 0.6, spread: 0.2 }).material.uniforms.c1.value.set(0x7090ff); }
    for (const [x, z] of scatter(14, -90, 90, -150, -30)) plume(c, x, LY, z, { fire: true, n: 30, h: rnd(6, 14), w: 2.5, size: 4, speed: 3, alpha: 0.5, spread: 0.4 });
    for (const [x, z] of [[-60, -110], [-15, -150], [30, -125], [70, -160], [5, -80]]) plume(c, x, LY, z, { n: 70, h: 160, w: 16, size: 34, speed: 3, color: 0x3a1a0a, color2: 0x060302, alpha: 0.55, spread: 0.7 });
    particles(c, { n: 700, area: 34 });
    particles(c, { n: 300, area: 30, rise: false, color: 0xd8c060, size: 0.04, speed: 0.3 });
  },
  stages: [
    { spawn: [0, 40, 0], obj: '', async run(c) {
      const g = c.g; g.flashAllowed = false; g.audio.ambience('amb1', 0.1); g.audio.setDread(0.4); fireRoar(c, 0.3); wind(c, 0.1); lament(c, 1.6, [15, 45]);
      glow(c, 0, 0, 2, -30, 0xff6a18, 30, 60);
      let st = 4; c.onUpdate(dt => { st -= dt; if (st <= 0) { st = rnd(3, 7); const h = c.head(); c.sfx(pick(['c_scream1', 'c_scream2', 'scream1']), h.x + rnd(-40, 40), 0, h.z - rnd(40, 90), { vol: rnd(0.15, 0.3), ref: 10, rate: rnd(0.7, 0.95) }); } });
      await c.sleep(3);
      await verse(c, 'v_book');
      c.objective('Go down to the shore.');
      // they see you coming, and they wade out of the fire toward you
      const waders = [['mama', -5, -34], ['dale', 2, -30], ['dale', 7, -38], ['doll', -1, -42]].map(([id, x, z]) => { const a = taint(actor(c, id, x, z, 0, 'walk', 0), 'burnt').deform({ roll: (Math.random() < 0.5 ? -1 : 1) * (0.9 + Math.random() * 0.5) }); a.pos.y = LY - 1.2; return a; });
      let grabbed = false;
      c.onUpdate(dt => {
        if (c.head().z > 18 || grabbed) return; const h = c.head();
        for (const a of waders) { const dx = h.x - a.pos.x, dz = h.z - a.pos.z, l = Math.hypot(dx, dz); if (l < 1.0) { grabbed = true; c.flags.grab = a; break; }
          const sp = 0.55 * dt; a.pos.x += dx / l * sp; a.pos.z += dz / l * sp; a.pos.y = Math.max(LY - 1.2, Math.min(c.ground(a.pos.x, a.pos.z), a.pos.y + dt * 0.25)); if (c.ground(a.pos.x, a.pos.z) < LY) a.pos.y = Math.min(a.pos.y, LY - 0.9); a.faceTo(h.x, h.z); a.play('walk', 0.3, 0.7); }
      });
      await c.until(() => c.head().z < 8 || grabbed);
      await verse(c, 'v_smoke');
      await c.until(() => grabbed || c.head().z < -14 || c.ground(c.head().x, c.head().z) < LY + 0.6);
      grabbed = true; if (c.flags.grab) { const a = c.flags.grab; voice(g, 's_take', a.head, 1.4); a.play('idle', 0.1); }
      // cast in
      still(c); g.player.holdY = true; g.audio.setDread(0.8); c.sfx('sting2', undefined, 0, 0, { vol: 0.3 });
      c.onUpdate(dt => { const r = g.engine.rig; r.position.z -= dt * 0.6; r.position.y -= dt * 0.25; });
      await c.sleep(2.5); g.engine.setFade(1, 0x200400); await c.sleep(2); g.audio.setDread(0); g.engine.setFade(1, 0x000000);
      await c.sleep(1.5);
      await verse(c, 'v_end');
      c.flags.ending = 'forever';
      await c.sleep(2);
    } },
  ],
};

// the story order: death, judgment, then down through the depths
export const NIGHTS = [STORY.prologue, STORY.judgment, dark, STORY.sheol, pit, STORY.tombs, gehenna, lake];
export const ENDINGS = {
  forever: () => ({ title: 'PURE FEAR', text: 'Day and night, for ever and ever.\n\nScripture: King James Version.\nVoices: ElevenLabs. Characters: Sketchfab artists. Textures: Poly Haven. (See CREDITS.md.)' }),
};
