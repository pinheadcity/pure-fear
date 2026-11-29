// PURE FEAR — a descent through hell, in five circles.
import * as THREE from 'three';
import { Hunter, Nav } from './hunter.js';
import { Actor, voice } from './cast.js';
import { surf, gltf } from './assets.js';
import { SOULS } from './lines.js';
import { place, hellSky, lava, lavaMap, particles, bakePose, flesh, tickFlesh, crowd, canyon, carved, cage, wind, roar } from './hell.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const pick = a => a[(Math.random() * a.length) | 0];
const rnd = (a, b) => a + Math.random() * (b - a);
const _o = new THREE.Object3D();

// ------------------------------------------------------------------ shared
function actor(c, id, x, z, yaw, anim = 'idle', y = 0) { const a = new Actor(c.g, id); a.place(x, z, yaw, y); a.play(anim); (c.cast = c.cast || {})[id + Object.keys(c.cast).length] = a; c.onUpdate(dt => a.update(dt)); return a; }
// the guide is a voice at your shoulder; you never see who it belongs to
const guide = (c, id) => voice(c.g, id, null, 1.0);
// souls that speak when you come close. pts: [x, y, z]
function murmurs(c, pts, r = 3.2) {
  const left = [...SOULS].sort(() => Math.random() - 0.5); const done = new Set(); let quiet = 0;
  c.onUpdate(dt => {
    quiet -= dt; if (quiet > 0) return;
    for (let i = 0; i < pts.length; i++) {
      if (done.has(i)) continue; const [x, y, z] = pts[i];
      if (c.near(x, z, r)) { done.add(i); quiet = 6; const id = left.length ? left.shift() : pick(SOULS); voice(c.g, id, V(x, y + 1, z), 0.9); return; }
    }
  });
}
// moans and weeping from the dark, all around, never loud
function lament(c, every = 4) {
  let t = 2; c.onUpdate(dt => { t -= dt; if (t > 0) return; t = every * rnd(0.6, 1.6); const h = c.head(), a = rnd(0, 6.28), d = rnd(8, 25);
    c.sfx(pick(['moan1', 'moan2', 'moan3', 'moan4', 'moan5', 'c_hurt2', 'c_hurt3', 'c_hurt4', 'c_hurt5', 'c_cough2']), h.x + Math.cos(a) * d, rnd(0, 2), h.z + Math.sin(a) * d, { vol: rnd(0.25, 0.5), ref: 4, rate: rnd(0.7, 1.0) }); });
}
// low, slow trembling of the whole world, and distant things roaring
function quake(c, every = 25) { let t = every * 0.5; c.onUpdate(dt => { t -= dt; if (t <= 0) { t = every * rnd(0.7, 1.4); const h = c.head(); roar(c, h.x + rnd(-60, 60), 10, h.z - rnd(30, 80), 0.45); } }); }
function skullField(c, n, x0, x1, z0, z1, avoid = () => false) {
  for (let i = 0; i < n; i++) { const x = rnd(x0, x1), z = rnd(z0, z1); if (avoid(x, z)) continue; tint(place(c, 'skulls', x, z, rnd(0, 6.28), rnd(0.5, 1.6), { col: false }), 0x7a6050); }
}
// a lit glow on the faces from below (lava / fire); the engine has two point lights
function glow(c, i, x, y, z, color = 0xff5a18, intensity = 6, dist = 14, flicker = true) {
  const p = c.e.points[i]; p.position.set(x, y, z); p.color.set(color); p.intensity = intensity; p.distance = dist;
  if (flicker) c.onUpdate(() => { p.intensity = intensity * (0.85 + 0.15 * Math.sin(c.timeT * 7.3) * Math.sin(c.timeT * 3.1)); });
  return p;
}
// tint every material of a model (models come in shared; clone the materials first)
const tintCache = new Map();
function tint(o, color, emissive = 0x000000) { o.traverse(m => { if (!m.isMesh || !m.material) return; const k = m.material.uuid + color + emissive; if (!tintCache.has(k)) { const t = m.material.clone(); t.color?.multiply(new THREE.Color(color)); if (t.emissive) t.emissive.set(emissive); tintCache.set(k, t); } m.material = tintCache.get(k); }); return o; }
function grid(x0, x1, z0, z1, s) {
  const N = [], E = [], w = Math.round((x1 - x0) / s) + 1, h = Math.round((z1 - z0) / s) + 1;
  for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) N.push([x0 + i * s, z0 + j * s]);
  for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) { const k = i * h + j; if (j < h - 1) E.push([k, k + 1]); if (i < w - 1) E.push([k, k + h]); }
  return new Nav(N, E);
}
function herder(c, x, z, opts = {}) {
  const a = new Actor(c.g, opts.id || 'demon');
  const h = new Hunter(c.g, { actor: a, nav: c.nav, walk: 0.8, run: 2.1, sight: 11, hearing: 8, fov: 100, voice: ['d_weird2', 'd_weird4', 'd_monster6'], ...opts });
  h.place(x, z, rnd(0, 6.28)); h.hideSpots = []; c.g.hunters.push(h); return h;
}
function warnOnSight(c) { let last = -99; c.g.onSpotted = () => { if (c.timeT - last > 25) { last = c.timeT; guide(c, 'g_seen'); } }; }
function ending(c) { c.g.player.enabled = false; c.g.hunters.forEach(h => h.enabled = false); }

// ================================================================== 1. THE GATE
const gate = {
  title: 'THE GATE', sub: 'You do not remember dying. Nobody does.', caught: 'TAKEN',
  build(c) {
    hellSky(c, { density: 0.022 }); tickFlesh(c);
    canyon(c, -9, 9, 14, -76, 26);
    // the kneeling dead line both walls of the canyon
    const kneel = [], pts = [];
    for (let z = 6; z > -40; z -= 1.3) for (const s of [-1, 1]) if (Math.random() < 0.8) { const x = s * rnd(4.6, 6.8); kneel.push([x, 0, z, s > 0 ? Math.PI / 2 + rnd(-0.6, 0.6) : -Math.PI / 2 + rnd(-0.6, 0.6), rnd(0.9, 1.05)]); }
    crowd(c, kneel, 'sad_pose', 0.5);
    for (let i = 0; i < kneel.length; i += 7) pts.push(kneel[i]);
    c.flags.pts = pts;
    skullField(c, 24, -7, 7, 8, -52, (x) => Math.abs(x) < 2.2);
    for (const [x, z] of [[-5.5, -8], [5.8, -20], [-6, -31], [6.2, -42]]) cage(c, x, rnd(4, 7), z, 1);
    // the mouth of hell: a skull the height of a cathedral
    const sk = place(c, 'bigskull', 0, -70, 0, 34, { col: false }); tint(sk, 0x6a5048);
    c.e.colliders.add(-14, -80, -2.4, -60); c.e.colliders.add(2.4, -80, 14, -60);
    // lintel stone with the inscription
    const rock = surf('rock_wall_08', { size: 4, color: 0x5a4038 });
    c.box(-4.2, 0, -50, 1.4, 7, 1.4, rock, { collide: true }); c.box(4.2, 0, -50, 1.4, 7, 1.4, rock, { collide: true }); c.box(0, 7, -50, 10, 1.6, 1.6, rock);
    carved(c, 0, 7.8, -49.18, 0, ['THROUGH ME THE WAY INTO THE SUFFERING CITY', 'THROUGH ME THE WAY INTO ETERNAL PAIN', 'ABANDON EVERY HOPE, YOU WHO ENTER'], 9.6, 1.5);
    // the thinker sits above it all, forever deciding nothing
    c.box(7.2, 0, -56, 2.6, 12, 2.6, rock, { collide: true });
    place(c, 'thinker', 7.2, -56, 0.4, 2.6, { y: 12, col: false });
    lava(c, 0, -70, 30, 14, { y: 0.02, speed: 0.02, rep: 3 });
    particles(c, { n: 500, area: 30 });
    glow(c, 0, 0, 3, -62, 0xff4010, 14, 30);
  },
  stages: [
    { spawn: [0, 8, 0], obj: '', async run(c) {
      const g = c.g; g.flashAllowed = false; g.audio.ambience('amb1', 0.16); g.audio.setDread(0.35); wind(c, 0.18); lament(c, 5); quake(c, 30);
      murmurs(c, c.flags.pts);
      // two of them are close enough to see their faces
      const a = actor(c, 'victim', -3.4, -12, Math.PI / 2, 'sad_pose'); const b = actor(c, 'dale', 3.6, -26, -Math.PI / 2, 'sad_pose');
      c.onUpdate(() => { if (c.near(-3.4, -12, 4)) a.faceTo(c.head().x, c.head().z); if (c.near(3.6, -26, 4)) b.faceTo(c.head().x, c.head().z); });
      await c.sleep(4);
      await guide(c, 'g_gate');
      c.objective('Walk down to the gate.');
      await c.reach(0, -45, 4);
      g.player.speed = 0.9; g.audio.setDread(0.7);
      roar(c, 0, 12, -66, 0.6); await c.sleep(1.5);
      await voice(g, 'i_way', V(0, 10, -64), 1.6);
      await voice(g, 'i_hope', V(0, 10, -64), 1.8);
      c.objective('Walk through.');
      await c.reach(0, -60, 3);
      c.sfx('d_howl', 0, 8, -66, { vol: 0.6, ref: 6 });
    } },
  ],
};

// ================================================================== 2. THE RIVER
const river = {
  title: 'THE RIVER', sub: 'The ferryman takes everyone across. Nobody pays him.', caught: 'TAKEN',
  build(c) {
    hellSky(c, { density: 0.03, fog: 0x300a04, mid: '#3a0804', bottom: '#a02808' }); tickFlesh(c);
    lava(c, 0, -60, 120, 220, { speed: 0.008, rep: 14 });
    // the drowning: hundreds of them up to the chest in fire, arms out
    const sunk = []; for (let i = 0; i < 260; i++) { const x = rnd(-30, 30), z = rnd(10, -150); if (Math.abs(x) < 3) continue; sunk.push([x, -rnd(0.7, 1.2), z, rnd(0, 6.28), rnd(0.9, 1.1)]); }
    crowd(c, sunk, 'idle', 0.3);
    const lean = []; for (let i = 0; i < 120; i++) { const x = rnd(-30, 30), z = rnd(10, -150); if (Math.abs(x) < 4) continue; lean.push([x, -rnd(0.4, 0.9), z, rnd(0, 6.28), 1]); }
    crowd(c, lean, 'sad_pose', 0.5);
    // the far shore
    const rock = surf('rock_wall_08', { size: 6, color: 0x5a3a30 });
    for (let x = -60; x < 60; x += 8) c.box(x, 0, -156 - rnd(0, 6), 8, rnd(6, 22), 8, rock);
    place(c, 'tower', -14, -150, 0.3, 26, { col: false }); place(c, 'tower', 18, -146, -0.6, 20, { col: false });
    // the boat
    c.boat = new THREE.Group(); c.add(c.boat);
    const b = place(c, 'boat', 0, 0, 0, 1.3, { col: false }); b.removeFromParent(); c.boat.add(b); b.position.x = 0; b.position.z = 0;
    c.boat.position.set(0, 0, 0);
    particles(c, { n: 400, area: 30 });
  },
  stages: [
    { spawn: [0, 0.4, 0], obj: '', async run(c) {
      const g = c.g, boat = c.boat; g.player.enabled = false; g.flashAllowed = false; g.audio.ambience('amb1', 0.14); g.audio.setDread(0.45); lament(c, 3); quake(c, 22);
      const ferry = new Actor(g, 'ferryman'); boat.add(ferry.root); ferry.place(0, 2.2, 0, 0.25); ferry.play('idle'); c.onUpdate(dt => ferry.update(dt));
      const light = glow(c, 0, 0, 0.6, 0, 0xff4a10, 5, 9);
      // the boat carries you; your head stays in the seat
      let z = 0, speed = 0; const seat = () => { boat.position.z = z; boat.rotation.z = Math.sin(c.timeT * 0.7) * 0.02; boat.rotation.x = Math.sin(c.timeT * 0.5) * 0.012; const h = c.head(); c.e.rig.position.x += 0 - h.x; c.e.rig.position.z += z + 0.4 - h.z; light.position.set(0, 0.6, z - 1.5); };
      c.onUpdate(dt => { z -= speed * dt; c.flags.z = z; seat(); });
      // the souls who reach for the boat
      const reach = [['mama', -2.6, -22], ['doll', 2.4, -48], ['victim', -2.2, -78], ['dale', 2.5, -104]].map(([id, x, zz]) => { const a = actor(c, id, x, zz, x < 0 ? -Math.PI / 2 : Math.PI / 2, 'sad_pose', -0.95); return { a, x, z: zz, done: false }; });
      let lines = [...SOULS].sort(() => Math.random() - 0.5), lurch = 0;
      c.onUpdate(dt => {
        for (const r of reach) {
          const d = z - r.z; if (!r.done && d < 9) { r.done = true; r.a.faceTo(c.head().x, c.head().z); r.a.play('walk', 0.4, 0.6); r.a.say(lines.shift() || pick(SOULS)); }
          if (r.done && d < 1.5 && d > -2) { r.a.faceTo(c.head().x, c.head().z); if (!r.grab) { r.grab = true; lurch = 0.6; c.sfx(pick(['thud2', 'thud5']), 0, 0.5, z, { vol: 0.6 }); c.sfx('c_scream2', r.x, 1, r.z, { vol: 0.6 }); ferry.play('headShake', 0.2); } }
          if (r.grab && d < -2) { r.a.pos.y -= dt * 0.35; r.a.play('sad_pose', 0.8); }
        }
        if (lurch > 0) { lurch -= dt; c.e.rig.position.y = Math.sin(lurch * 40) * 0.03 * lurch; } else if (!g.settings.seated) c.e.rig.position.y = 0;
      });
      await c.sleep(3);
      await guide(c, 'g_river');
      c.until(() => z < -12).then(() => guide(c, 'g_reach'));
      speed = 0; await c.sleep(1); for (let k = 0; k < 40; k++) { speed = Math.min(1.6, speed + 0.04); await c.sleep(0.05); }
      await c.until(() => z < -140); for (let k = 0; k < 30; k++) { speed = Math.max(0.1, speed - 0.05); await c.sleep(0.05); }
      await c.sleep(2); ferry.play('agree');
      await c.sleep(2.5);
    } },
  ],
};

// ================================================================== 3. THE PLAIN
const LINE_X = -4;
const plain = {
  title: 'THE PLAIN', sub: 'A line of the dead, walking. It has no front and no end.', caught: 'THE HERDER TOOK YOU',
  build(c) {
    hellSky(c, { density: 0.028, mid: '#4a0a06', bottom: '#b03010' }); tickFlesh(c);
    const ground = surf('burned_ground_01', { size: 5, color: 0x8a6a60 }); c.floor(-60, -110, 60, 70, ground);
    particles(c, { n: 700, area: 40, rise: false, size: 0.1, speed: 1.2 });
    particles(c, { n: 300, area: 30 });
    // the line: hundreds walking, out to the horizon in both directions
    const clip = gltf('XbotLow').animations.find(a => a.name === 'walk'), D = clip ? clip.duration : 1;
    const poses = [0, 0.25, 0.5, 0.75].map(f => new THREE.InstancedMesh(bakePose('walk', f * D), flesh(), 200));
    poses.forEach(im => { im.frustumCulled = false; im.userData.shared = true; c.add(im); });
    const souls = []; for (let i = 0; i < 200; i++) souls.push({ z: 70 - i * 0.9 - rnd(0, 0.3), x: LINE_X + rnd(-0.7, 0.7), ph: rnd(0, 4), s: rnd(0.92, 1.06) });
    c.onUpdate(dt => {
      const cnt = [0, 0, 0, 0];
      for (const s of souls) {
        s.z -= 0.55 * dt; if (s.z < -110) s.z += 180;
        const k = Math.floor(c.timeT * 2.2 + s.ph) % 4, im = poses[k];
        _o.position.set(s.x, 0, s.z); _o.rotation.set(0, 0, 0); _o.scale.setScalar(s.s); _o.updateMatrix(); im.setMatrixAt(cnt[k]++, _o.matrix);
      }
      poses.forEach((im, k) => { im.count = cnt[k]; im.instanceMatrix.needsUpdate = true; });
    });
    c.flags.souls = souls;
    // spires, skulls, cages, the hung
    for (const [x, z, h] of [[12, 30, 24], [-22, 10, 30], [16, -20, 20], [-20, -46, 26], [10, -70, 34], [30, -6, 18]]) place(c, 'tower', x, z, rnd(0, 6.28), h);
    skullField(c, 40, -30, 30, 60, -80, x => Math.abs(x - LINE_X) < 2.5);
    for (const [x, z] of [[4, 40], [-12, 22], [6, -4], [-12, -30], [8, -52]]) cage(c, x, rnd(5, 8), z, 1);
    // the walls of Dis on the horizon
    const g = place(c, 'gate', LINE_X, -96, 0, 22, { col: false }); tint(g, 0x2a1a1a, 0x1a0200);
    c.nav = grid(-24, 24, -84, 60, 6);
  },
  stages: [
    { spawn: [LINE_X, 58, 0], obj: '', async run(c) {
      const g = c.g; g.flashAllowed = false; g.audio.ambience('amb1', 0.14); g.audio.setDread(0.5); wind(c, 0.2); lament(c, 3); quake(c, 26); warnOnSight(c);
      const hs = [herder(c, 8, 30), herder(c, -14, -6), herder(c, 6, -40), herder(c, -10, -66)];
      // inside the line, walking at its pace, you are one of them; the herders do not look twice
      c.onUpdate(() => { const h = c.head(), inLine = Math.abs(h.x - LINE_X) < 1.4 && g.player.moveSpeed < 1.3; for (const hn of hs) hn.sight = inLine ? 1.2 : 11; });
      murmurs(c, c.flags.souls.slice(0, 40).filter((_, i) => i % 6 === 0).map(s => [s.x, 0, s.z]), 2.0);
      await c.sleep(3);
      await guide(c, 'g_plain');
      c.objective('Walk with the line to the walls of Dis. Do not run. Do not step out of it.');
      await c.reach(LINE_X, -82, 5);
    } },
  ],
};

// ================================================================== 4. DIS
const dis = {
  title: 'DIS', sub: 'The burning city. Its graves are open.', caught: 'THE BUTCHER TOOK YOU',
  build(c) {
    hellSky(c, { density: 0.035, top: '#0a0102', mid: '#3a0604', bottom: '#801a06', fog: 0x200404 }); tickFlesh(c);
    canyon(c, -16, 16, 20, -70, 18);
    const g = place(c, 'gate', 0, 16, Math.PI, 16, { col: false }); tint(g, 0x2a1a1a, 0x120100);
    // rows of open tombs, each burning, each occupied
    const stone = surf('rock_wall_08', { size: 2, color: 0x4a3a34 }), fire = new THREE.MeshBasicMaterial({ map: lavaMap(), color: 0xffffff, toneMapped: false });
    const lying = [], pts = [];
    for (let z = 6; z > -54; z -= 5) for (const x of [-11, -6, 6, 11]) {
      if (Math.random() < 0.15) continue; const ry = rnd(-0.15, 0.15);
      c.box(x - 0.58, 0, z, 0.14, 0.8, 2.4, stone); c.box(x + 0.58, 0, z, 0.14, 0.8, 2.4, stone); c.box(x, 0, z - 1.13, 1.3, 0.8, 0.14, stone); c.box(x, 0, z + 1.13, 1.3, 0.8, 0.14, stone);
      c.e.colliders.add(x - 0.65, z - 1.2, x + 0.65, z + 1.2, 'low');
      c.mesh(new THREE.PlaneGeometry(1.0, 2.1).rotateX(-Math.PI / 2), fire, x, 0.25, z);
      lying.push([x, 0.3, z, ry]); pts.push([x, 0.5, z]);
      const lid = c.mesh(new THREE.BoxGeometry(1.3, 0.15, 2.4), stone, x + 1.3 * Math.sign(x), 0.4, z + 0.4, 0.3); lid.rotation.z = Math.sign(x) * 0.5;
    }
    const im = new THREE.InstancedMesh(bakePose('sad_pose', 0.5), flesh(), lying.length);
    lying.forEach(([x, y, z, ry], i) => { _o.position.set(x, y + 0.15, z + 0.9); _o.rotation.set(-Math.PI / 2, ry, 0); _o.scale.setScalar(0.95); _o.updateMatrix(); im.setMatrixAt(i, _o.matrix); });
    im.frustumCulled = false; im.userData.shared = true; c.add(im);
    c.flags.pts = pts;
    particles(c, { n: 600, area: 30 });
    for (const [x, z] of [[-14, -10], [14, -24], [-14, -40], [0, -48]]) cage(c, x, rnd(5, 8), z, 1);
    // the way down: a pit at the far end, blue cold breathing out of it
    c.mesh(new THREE.CircleGeometry(3, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x000000 }), 0, 0.03, -64);
    c.nav = grid(-14, 14, -58, 10, 4);
  },
  stages: [
    { spawn: [0, 12, 0], obj: '', async run(c) {
      const g = c.g; g.flashAllowed = false; g.audio.ambience('amb1', 0.18); g.audio.setDread(0.6); lament(c, 2.2); quake(c, 28); warnOnSight(c);
      glow(c, 0, -8, 2, -20, 0xff5010, 8, 18); glow(c, 1, 8, 2, -40, 0xff5010, 8, 18);
      murmurs(c, c.flags.pts, 2.6);
      // the butcher works on someone who will not stay dead
      const bt = new Actor(g, 'torturer'); let t = 0;
      const h = new Hunter(g, { actor: bt, nav: c.nav, walk: 0.9, run: 2.2, sight: 10, hearing: 9, fov: 110, voice: ['c_grunt3', 'c_troll2'] });
      h.place(-1.2, -26, -Math.PI / 2); h.hideSpots = []; g.hunters.push(h);
      h.work = { x: -1.2, z: -26, yaw: -Math.PI / 2, anim: 'slice', tick(dt) { t -= dt; if (t <= 0) { t = 1.1 + Math.random(); g.audio.play(pick(['wet1', 'wet4', 'meat3', 'meat6', 'thud3']), V(-2.2, 1, -26), { vol: 0.7, ref: 2.5 }); } } };
      h.set('work');
      const sp = g.onSpotted; g.onSpotted = hn => { if (hn === h) { bt.play('scream', 0.1, 1, true); g.after(1.4, () => h.state === 'chase' && bt.play('run')); } sp && sp(hn); };
      const v = actor(c, 'victim', -2.4, -26, Math.PI / 2, 'sad_pose');
      v.root.rotation.z = 0.0; let vt = 4; c.onUpdate(dt => { vt -= dt; if (vt <= 0) { vt = rnd(5, 9); c.sfx(pick(['c_scream1', 'c_hurt4', 'c_hurt5']), -2.4, 1, -26, { vol: 0.55, ref: 3 }); } });
      await c.sleep(3);
      await guide(c, 'g_dis');
      c.objective('Cross the city. There is a way down at the far end.');
      await c.reach(0, -64, 2.6);
    } },
  ],
};

// ================================================================== 5. THE ICE
const ice = {
  title: 'THE ICE', sub: 'The bottom of everything.', caught: 'TAKEN',
  build(c) {
    hellSky(c, { top: '#000004', mid: '#0a1020', bottom: '#2a3448', fog: 0x0a1018, density: 0.04, hemi: 0.35 });
    c.e.setAtmosphere({ fog: 0x0a1018, density: 0.04, hemi: 0.35, hemiSky: 0x8090c0, hemiGround: 0x101420, sun: 0.4 }); c.e.sun.color.set(0x90a8ff);
    tickFlesh(c);
    // the frozen: lying just under the surface, faces up, as far as you can see
    c.mesh(new THREE.PlaneGeometry(160, 160).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x05080c, roughness: 1 }), 0, -1.6, -30);
    const under = []; for (let i = 0; i < 320; i++) under.push([rnd(-30, 30), -0.9, rnd(12, -75), rnd(0, 6.28)]);
    const im = new THREE.InstancedMesh(bakePose('sad_pose', 0.5), flesh('frozen'), under.length);
    under.forEach(([x, y, z, r], i) => { _o.position.set(x, y, z); _o.rotation.set(-Math.PI / 2 + rnd(-0.3, 0.3), 0, r); _o.scale.setScalar(rnd(0.9, 1.05)); _o.updateMatrix(); im.setMatrixAt(i, _o.matrix); });
    im.frustumCulled = false; im.userData.shared = true; c.add(im);
    const iceM = new THREE.MeshStandardMaterial({ color: 0x8fb0d0, roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.72, envMapIntensity: 1.5, depthWrite: false });
    c.mesh(new THREE.PlaneGeometry(160, 160).rotateX(-Math.PI / 2), iceM, 0, 0, -30);
    // some are frozen standing, only their heads above the ice
    const necks = []; for (let i = 0; i < 40; i++) { const x = rnd(-14, 14), z = rnd(8, -50); if (Math.abs(x) < 1.6) continue; necks.push([x, -1.5, z, rnd(0, 6.28)]); }
    crowd(c, necks, 'idle', 0.3, 'frozen'); c.flags.pts = necks.filter((_, i) => i % 3 === 0);
    // snow, not fire
    particles(c, { n: 900, area: 30, rise: false, color: 0xd0e0ff, size: 0.05, speed: 0.15 });
    // the one at the very bottom, frozen to the waist, still chewing
    c.flags.giant = true;
  },
  stages: [
    { spawn: [0, 8, 0], obj: '', async run(c) {
      const g = c.g; g.flashAllowed = false; g.audio.ambience(null); g.audio.setDread(0.25); wind(c, 0.45);
      const d = new Actor(g, 'demon'); d.height = 26; d.model.scale.multiplyScalar(26 / 2.4); d.place(0, -70, 0, -13); d.play('idle', 0.3, 0.25); c.onUpdate(dt => d.update(dt));
      d.model.traverse(o => { if (o.isMesh && o.material) { o.material = o.material.clone(); o.material.color.multiply(new THREE.Color(0x8898b0)); } });
      glow(c, 0, 0, 14, -66, 0x6080ff, 6, 40, false);
      let chew = 3; c.onUpdate(dt => { chew -= dt; if (chew <= 0) { chew = rnd(3, 6); c.sfx(pick(['c_eat1', 'c_eat2', 'c_eat3', 'meat2', 'squish4']), 0, 12, -74, { vol: 0.5, ref: 12, rate: 0.55 }); } });
      murmurs(c, c.flags.pts.map(([x, y, z]) => [x, 0, z]), 2.2);
      await c.sleep(4);
      await guide(c, 'g_ice');
      c.objective('Walk to the bottom.');
      await c.reach(0, -44, 5);
      ending(c); g.audio.setDread(0.1);
      c.sfx('d_roar3', 0, 14, -74, { vol: 0.5, ref: 12, rate: 0.5 });
      await c.sleep(3);
      d.faceTo(c.head().x, c.head().z);
      await c.sleep(2);
      await guide(c, 'g_end');
      c.flags.ending = 'again';
      await c.sleep(1);
    } },
  ],
};

export const NIGHTS = [gate, river, plain, dis, ice];
export const ENDINGS = {
  again: () => ({ title: 'PURE FEAR', text: 'You wake. You forget.\n\nTomorrow you will walk down again.\nEveryone does.\n\nVoices: ElevenLabs. Models: Sketchfab artists and Poly Haven (see CREDITS.md).' }),
};
