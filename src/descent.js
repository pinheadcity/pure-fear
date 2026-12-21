// THE DESCENT: after the Lake of Fire it does not end. You keep going down, one depth at a time, for ever.
// Each depth is generated from its number (the same depth is always the same place): one of eight places out of
// Scripture, two to four trials laid along the way down, and things that hunt you, a little worse every depth.
// Built to be frightening more than hard: what hunts you is slower than you when you run, there is always somewhere
// to hide, and being caught only sends you back to the start of the trial you were on.
import * as THREE from 'three';
import { DemonActor, damnedCrowd, watchingCrowd, has as hasDemon } from './demons.js';
import { hunterDemon, gridNav, corpseHide, lantern } from './depths.js';
import { voice } from './cast.js';
import { SOULS } from './lines.js';
import { hellSky, terrain, rocks, plume, fire, particles, worms, chain, lava, tickFlesh, fbm2, ridged, smooth, wind, fireRoar, gnash, rumble } from './hell.js';
import { textCanvas, canvasTex } from './textures.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
// a seeded random, so a depth is the same place every time you come back to it (after being caught, or later)
function seeded(seed) { let s = (Math.abs(Math.floor(seed)) % 2147483646) + 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
function withSeed(seed, fn) { const r = Math.random; Math.random = seeded(seed); try { return fn(); } finally { Math.random = r; } }
const rr = (R, a, b) => a + R() * (b - a);
const pick = a => a[(Math.random() * a.length) | 0];
const ROMAN = n => { const t = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]; let s = ''; for (const [v, r] of t) while (n >= v) { s += r; n -= v; } return s; };

// Scripture shown as the depth begins (King James Version). Captions only: there is no voice for these.
const VERSES = [
  ['PSALM 88:6', 'Thou hast laid me in the lowest pit, in darkness, in the deeps.'],
  ['DANIEL 12:2', 'And many of them that sleep in the dust of the earth shall awake, some to shame and everlasting contempt.'],
  ['MATTHEW 13:42', 'And shall cast them into a furnace of fire: there shall be wailing and gnashing of teeth.'],
  ['JEREMIAH 7:32', 'It shall no more be called Tophet, but the valley of slaughter.'],
  ['2 PETER 2:4', 'And cast them down to hell, and delivered them into chains of darkness.'],
  ['REVELATION 20:13', 'And the sea gave up the dead which were in it; and death and hell delivered up the dead which were in them.'],
  ['ISAIAH 14:15', 'Yet thou shalt be brought down to hell, to the sides of the pit.'],
  ['ISAIAH 66:24', 'For their worm shall not die, neither shall their fire be quenched.'],
  ['JOB 26:6', 'Hell is naked before him, and destruction hath no covering.'],
  ['PROVERBS 27:20', 'Hell and destruction are never full.'],
  ['PSALM 116:3', 'The sorrows of death compassed me, and the pains of hell gat hold upon me.'],
  ['ISAIAH 5:14', 'Therefore hell hath enlarged herself, and opened her mouth without measure.'],
  ['JONAH 2:6', 'The earth with her bars was about me for ever.'],
  ['LAMENTATIONS 3:6', 'He hath set me in dark places, as they that be dead of old.'],
];

// ---------------------------------------------------------------- the eight places
// sky / fog / light, the ground, and what lies about on it. H(x, z, d): d = distance from the middle of the way.
const PLACES = [
  { name: 'SHEOL', sub: 'The dust. Everyone who ever died is lying in it.', verse: 1,
    sky: { top: '#000000', mid: '#040303', bottom: '#120a08', fog: 0x050403, density: 0.055, hemi: 0.55, hemiSky: 0x6a5a50, hemiGround: 0x040303 },
    tex: 'moon_dusted_02', color: 0x6a625e, rock: 0x6a6060, sun: [0xb0a090, 0.25],
    H: (x, z, d) => 2.2 * fbm2(x / 30, z / 30) + 0.3 * fbm2(x / 4, z / 4) + 9 * smooth(10, 26, d),
    dust: [0x6a6460, false], fires: 0, lying: 70, standing: 20, worms: 0 },
  { name: 'THE ASH PLAIN', sub: 'Grey to the edge of sight, and falling still.', verse: 8,
    sky: { top: '#020101', mid: '#0e0806', bottom: '#2a120a', fog: 0x0c0806, density: 0.04, hemi: 0.75, hemiSky: 0x8a5a44, hemiGround: 0x060404 },
    tex: 'burned_ground_01', color: 0x8a7a72, rock: 0x7a6e68, sun: [0xff5a24, 0.5],
    H: (x, z, d) => 1.4 * fbm2(x / 22, z / 22) + 0.2 * fbm2(x / 3, z / 3) + 12 * smooth(12, 30, d) * (0.6 + ridged(x / 14, z / 14) * 0.6),
    dust: [0x9a908a, false], fires: 4, lying: 50, standing: 40, worms: 0 },
  { name: 'THE FURNACE', sub: 'The walls are hot to the touch. Something is stoking it.', verse: 2,
    sky: { top: '#0a0200', mid: '#3a0c02', bottom: '#7a2006', fog: 0x2a0a02, density: 0.03, hemi: 0.6, hemiSky: 0xff6a20, hemiGround: 0x1a0402 },
    tex: 'mud_cracked_dry_03', color: 0x7a4a3a, rock: 0x5a3a30, sun: [0xff4010, 0.9],
    H: (x, z, d) => 1.0 * fbm2(x / 12, z / 12) + 16 * smooth(8, 22, d) + 4 * ridged(x / 10, z / 10) * smooth(10, 24, d),
    dust: [0xff7a20, true], fires: 12, lying: 30, standing: 10, worms: 0, lava: true },
  { name: 'TOPHET', sub: 'The valley of slaughter. They are still here.', verse: 3,
    sky: { top: '#000000', mid: '#160404', bottom: '#3a0a06', fog: 0x120404, density: 0.035, hemi: 0.55, hemiSky: 0xa03a24, hemiGround: 0x080202 },
    tex: 'mud_cracked_dry_03', color: 0x6a4a44, rock: 0x6a4e48, sun: [0xff3a14, 0.6],
    H: (x, z, d) => 0.8 * fbm2(x / 10, z / 10) + 22 * smooth(7, 28, d) + 6 * ridged(x / 12, z / 12) * smooth(9, 26, d) + z * 0.015,
    dust: [0x5a4840, false], fires: 6, lying: 110, standing: 10, worms: 900, heaps: true },
  { name: 'THE CHAINS OF DARKNESS', sub: 'Bound, and waiting. Not all of them are bound.', verse: 4,
    sky: { top: '#000000', mid: '#020203', bottom: '#08080c', fog: 0x020203, density: 0.07, hemi: 0.4, hemiSky: 0x5a6070, hemiGround: 0x000000 },
    tex: 'dark_rock', color: 0x5a5a60, rock: 0x4a4a50, sun: [0x8090b0, 0.12],
    H: (x, z, d) => 1.5 * fbm2(x / 16, z / 16) + 0.3 * ridged(x / 3, z / 3) + 14 * smooth(9, 24, d),
    dust: [0x4a4a50, false], fires: 0, lying: 30, standing: 0, worms: 0, chains: true },
  { name: 'THE SEA OF THE DEAD', sub: 'The sea gave up the dead which were in it. Not all of them.', verse: 5,
    sky: { top: '#000000', mid: '#04060a', bottom: '#0a1014', fog: 0x05080a, density: 0.045, hemi: 0.6, hemiSky: 0x4a6070, hemiGround: 0x020304 },
    tex: 'muddy_tracks', color: 0x4a4a48, rock: 0x4a4a4a, sun: [0x90a8c0, 0.2],
    H: (x, z, d) => 0.5 * fbm2(x / 14, z / 14) + 0.1 * fbm2(x / 2, z / 2) - 1.2 * smooth(8, 16, d) + 10 * smooth(22, 32, d),
    dust: [0x607080, false], fires: 0, lying: 90, standing: 30, worms: 0, sea: true },
  { name: 'THE SIDES OF THE PIT', sub: 'A ledge along the wall of the pit. It goes down.', verse: 6,
    sky: { top: '#000000', mid: '#0c0402', bottom: '#2a0a04', fog: 0x0a0302, density: 0.03, hemi: 0.6, hemiSky: 0xa04a28, hemiGround: 0x0a0404 },
    tex: 'cliff_side', color: 0x7a6a64, rock: 0x6a5a54, sun: [0xff3a10, 0.6],
    H: (x, z, d) => 1.2 * fbm2(x / 10, z / 10) + 20 * smooth(5, 18, x) - 30 * smooth(-6, -18, x) - z * 0.08,
    dust: [0xff6a20, true], fires: 3, lying: 30, standing: 30, worms: 0, edge: true },
  { name: 'THE WORM THAT DIETH NOT', sub: 'The ground moves. It is not the ground.', verse: 7,
    sky: { top: '#000000', mid: '#0a0604', bottom: '#1e100a', fog: 0x080504, density: 0.05, hemi: 0.55, hemiSky: 0x7a5a44, hemiGround: 0x040302 },
    tex: 'dirt_floor', color: 0x6a5446, rock: 0x5a4a40, sun: [0xc07040, 0.25],
    H: (x, z, d) => 1.6 * fbm2(x / 12, z / 12) + 0.4 * fbm2(x / 3, z / 3) + 11 * smooth(9, 24, d),
    dust: [0x6a5a4a, false], fires: 2, lying: 80, standing: 0, worms: 2600, heaps: true },
];

// ---------------------------------------------------------------- the layout of one depth
const Z0 = 105, Z1 = -110, HALF = 13; // the way runs from z = Z0 down to z = Z1; it is about 2 * HALF wide
const TRIALS = ['cairns', 'voice', 'pass', 'vigil'];
function layout(n) {
  return withSeed(n * 7919 + 13, () => {
    const R = Math.random, place = PLACES[(n - 1 + Math.floor(n / 8)) % PLACES.length];
    const amp = rr(R, 4, 10), per = rr(R, 26, 44), ph = rr(R, 0, 6.28), mid = z => amp * Math.sin(z / per + ph);
    // more trials deeper down: 2 at first, 3 from depth 3, 4 from depth 8. Never the same one twice in a row.
    const nt = n < 3 ? 2 : n < 8 ? 3 : 4, list = []; let bag = [];
    while (list.length < nt) { if (!bag.length) bag = [...TRIALS].sort(() => R() - 0.5); const t = bag.pop(); if (t !== list[list.length - 1]) list.push(t); }
    const span = (Z0 - 15 - (Z1 + 18)) / nt;
    const trials = list.map((kind, i) => { const z0 = Z0 - 15 - i * span, z1 = z0 - span; return { kind, z0, z1, zs: z0 + 3, seed: R() * 1e6 }; });
    return { n, place, mid, trials, verse: VERSES[(n * 5 + place.verse) % VERSES.length], seed: R() * 1e6 };
  });
}

// how hard this depth pushes. Kept so that it frightens more than it punishes.
function threat(n, cyc = 0) {
  const k = Math.min(1, (n - 1) / 20);
  return {
    hunters: Math.min(3, 1 + Math.floor((n + 1) / 4)),        // 1 at first, 3 at most
    walk: 0.95 + k * 0.3, run: Math.min(3.3, 2.6 + k * 0.6 + cyc * 0.1), // always slower than you sprinting (4.4)
    sight: 7 + k * 4, hearing: 12 + k * 8,
    drain: 0.28 + k * 0.25,                                   // how fast your light dies (battery 100 = full)
    dread: Math.min(0.95, 0.55 + k * 0.4),
  };
}

// ---------------------------------------------------------------- pieces
function cairnMesh(c, x, z) {
  const y = c.ground(x, z), g = new THREE.Group(); g.position.set(x, y, z); c.add(g);
  const stone = new THREE.MeshStandardMaterial({ color: 0x4a4440, roughness: 1 });
  for (let k = 0; k < 9; k++) { const a = k / 9 * 6.28, r = 0.55 + Math.random() * 0.1, s = new THREE.Mesh(new THREE.DodecahedronGeometry(rr(Math.random, 0.14, 0.24), 0), stone); s.position.set(Math.cos(a) * r, 0.08, Math.sin(a) * r); s.rotation.set(Math.random() * 3, Math.random() * 3, 0); g.add(s); }
  const coal = new THREE.MeshStandardMaterial({ color: 0x1a1210, roughness: 1, emissive: 0xff3a10, emissiveIntensity: 0 });
  for (let k = 0; k < 6; k++) { const s = new THREE.Mesh(new THREE.DodecahedronGeometry(0.09, 0), coal); s.position.set(rr(Math.random, -0.25, 0.25), 0.06, rr(Math.random, -0.25, 0.25)); g.add(s); }
  // a dead hand reaching out of the stones: you are not the first to try to light it
  c.e.colliders.add(x - 0.6, z - 0.6, x + 0.6, z + 0.6, 'low');
  return { g, coal };
}
// a shaft of faint red light far off, that does not care about fog: where you are meant to go
function beacon(c, x, z, color = 0xff3010, h = 26) {
  const { c: cv, g } = textCanvas(32, 256); const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.7, 'rgba(255,255,255,0.35)'); gr.addColorStop(1, 'rgba(255,255,255,0.9)'); g.fillStyle = gr; g.fillRect(0, 0, 32, 256);
  const m = new THREE.MeshBasicMaterial({ map: canvasTex(cv), color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false, side: THREE.DoubleSide, opacity: 0.5 });
  const grp = new THREE.Group(); for (let k = 0; k < 2; k++) { const p = new THREE.Mesh(new THREE.PlaneGeometry(1.4, h), m); p.rotation.y = k * Math.PI / 2; p.position.y = h / 2; grp.add(p); }
  grp.position.set(x, c.ground(x, z) - 0.5, z); c.add(grp); return grp;
}
// a body standing very still somewhere you will see it, that is not there when you look again
function stillOne(c, id = 'damned') {
  if (!hasDemon(id)) return null;
  const a = new DemonActor(c, id, { dark: 0.45, fps: 5 }); a.visible = false; a.h.look = () => c.head(); return a;
}
const _f = new THREE.Vector3(), _d = new THREE.Vector3();
function inView(c, p, cone = 0.6) { const h = c.head(); c.e.headDir(_f); _f.y = 0; _f.normalize(); _d.set(p.x - h.x, 0, p.z - h.z); const l = _d.length(); return l > 0.1 && _f.dot(_d) / l > cone; }

// ---------------------------------------------------------------- trials
// Each: build(c, L, t) once when the depth is made (seeded), run(c, L, t, ctl) when you reach it, skip(c, t) when you
// come back past it after being caught.
const TRIAL = {
  // Give fire to the dead cairns. Each one you light lets the light back into your lamp; each one is also seen.
  cairns: {
    obj: n => `Light the ${n} cairns. Your lamp lights them; each one you light fills your lamp again.`,
    build(c, L, t) {
      const R = seeded(t.seed), k = 3, pts = [];
      for (let i = 0; i < k; i++) { const z = t.z0 - (i + 0.6) * (t.z0 - t.z1) / (k + 0.2), side = i % 2 ? 1 : -1, x = L.mid(z) + side * rr(R, 4, HALF - 3); pts.push([x, z]); }
      t.cairns = pts.map(([x, z]) => ({ x, z, lit: false, ...cairnMesh(c, x, z) }));
    },
    async run(c, L, t, ctl) {
      const g = c.g;
      for (const cr of t.cairns) {
        cr.it = c.interact(cr.g, 'give it fire', () => {
          if (cr.lit) return;
          if (!(g.player.battery > 3)) { c.say('Your lamp is out. There is nothing to give it.', 3); return; }
          cr.lit = true; c.removeInteract(cr.it); cr.coal.emissiveIntensity = 2.2; fire(c, cr.x, cr.z, 0.8, { smoke: true });
          g.player.battery = 100; g.player.flashOn = true;
          c.sfx('rip1', cr.x, c.ground(cr.x, cr.z) + 0.3, cr.z, { vol: 0.25, offset: 1, dur: 1.2, rate: 1.4 });
          const left = t.cairns.filter(x => !x.lit).length; c.objective(left ? `${left} more cairn${left > 1 ? 's' : ''} to light.` : 'All of them burn.');
          // fire carries: whatever hunts here comes to see who lit it
          ctl.drawTo(cr.x, cr.z, 0.8);
          // and one of the dead sits up beside the fire you just lit, facing you
          if (ctl.still && Math.random() < 0.6) g.after(rr(Math.random, 3, 6), () => ctl.showStill(cr.x + rr(Math.random, -2, 2), cr.z + rr(Math.random, -2, 2), 6));
        }, { range: 2.4 });
      }
      await c.until(() => t.cairns.every(x => x.lit));
    },
  },
  // Somewhere off the way, someone is crying out. Find them.
  voice: {
    obj: () => 'Someone is crying out. Find them.',
    build(c, L, t) {
      const R = seeded(t.seed), z = rr(R, t.z1 + 6, t.z1 + (t.z0 - t.z1) * 0.45), side = R() < 0.5 ? -1 : 1, x = L.mid(z) + side * rr(R, HALF - 5, HALF - 2);
      t.who = { x, z }; rocks(c, [[x - side * 1.6, z + 1.2, rr(R, 1.4, 2.2)], [x - side * 0.8, z - 1.8, rr(R, 1, 1.6)]]);
    },
    async run(c, L, t, ctl) {
      const g = c.g, { x, z } = t.who, y = c.ground(x, z);
      const soul = hasDemon('damned') ? new DemonActor(c, 'damned', { dark: 0.5, fps: 6 }) : null;
      if (soul) { soul.place(x, z, 0, y - 0.15); soul.play('idle'); soul.faceTo(L.mid(z), z); }
      // the cry: real screams and weeping, from where they are, every few seconds
      let ct = 0.5, found = false;
      const u = c.onUpdate(dt => { ct -= dt; if (ct > 0 || found) return; ct = rr(Math.random, 5, 9);
        c.sfx(pick(['c_scream1', 'c_hurt4', 'c_hurt5', 'moan2', 'c_scream2', 'c_hurt3']), x, y + 1, z, { vol: 0.85, ref: 8, rate: rr(Math.random, 0.85, 1.05) });
        if (Math.random() < 0.4) voice(g, pick(SOULS), V(x, y + 1.2, z), 0.9); });
      await c.until(() => c.near(x, z, 2.2));
      found = true; u.dead = true;
      // they stop crying the moment you get there. They were not crying for help.
      g.audio.silence(1.6); await c.sleep(1.6);
      if (soul) { soul.faceTo(c.head().x, c.head().z); soul.play('run'); }
      c.sfx('c_scream2', x, y + 1.4, z, { vol: 1, ref: 0.8 }); c.sfx('sting2', undefined, 0, 0, { vol: 0.45 }); g.engine.setFade(0.6, 0x300000, 8);
      if (soul) { const h = c.head(), d = V(h.x - x, 0, h.z - z).normalize(); soul.place(h.x - d.x * 0.5, h.z - d.z * 0.5, 0, c.ground(h.x, h.z) - 0.1); soul.faceTo(h.x, h.z); }
      ctl.director?.push(1);
      await c.sleep(0.9); g.engine.setFade(0, undefined, 1.5);
      if (soul) soul.visible = false;
      ctl.drawTo(x, z, 1); // the scream carried
      c.say('There was no one there. There never is.', 4);
      await c.sleep(1);
    },
  },
  // A ridge of rock across the way; its one gap is choked with the dead. Drag them out, one by one. It is loud.
  pass: {
    obj: () => 'The way is choked with the dead. Drag them aside. It is loud: listen between each one.',
    build(c, L, t) {
      const R = seeded(t.seed), z = t.z1 + 4, m = L.mid(z), gapX = m + rr(R, -3, 3);
      // the ridge: rocks shoulder to shoulder, wall to wall, with one gap
      const list = []; for (let x = m - HALF - 6; x <= m + HALF + 6; x += 1.7) if (Math.abs(x - gapX) > 1.9) list.push([x, z + rr(R, -0.4, 0.4), rr(R, 1.5, 2.4), undefined, 0.1]);
      rocks(c, list, { color: L.place.rock });
      for (let x = m - HALF - 6; x <= m + HALF + 6; x += 1.7) if (Math.abs(x - gapX) > 1.9) c.e.colliders.add(x - 1.0, z - 1.2, x + 1.0, z + 1.2);
      t.gap = { x: gapX, z }; t.block = c.e.colliders.add(gapX - 1.2, z - 1.0, gapX + 1.2, z + 1.0);
      const heap = []; for (let k = 0; k < 8; k++) heap.push([gapX + rr(R, -0.7, 0.7), 0.15 + k * 0.18, z + rr(R, -0.5, 0.5), rr(R, 0, 6.28), 1, rr(R, -0.3, 0.3)]);
      const parts = []; damnedCrowd(c, heap, { lie: true, dark: 0.4, onGround: true, seed: 300 + t.seed % 50, pool: heap.length, low: true, collect: parts }); t.heap = parts.map(p => p.im);
    },
    skip(c, t) { t.block.on = false; for (const m of t.heap || []) m.visible = false; },
    async run(c, L, t, ctl) {
      const g = c.g, { x, z } = t.gap, N = 4, body = t.heap || [];
      const anchor = c.mesh(new THREE.BoxGeometry(2.2, 1.6, 1.6), new THREE.MeshBasicMaterial({ visible: false }), x, c.ground(x, z) + 0.8, z + 0.2);
      let pulled = 0, busy = false;
      const it = c.interact(anchor, 'drag one out', async () => {
        if (busy) return; busy = true; g.player.enabled = false;
        // it takes a while, and it makes a noise you cannot help
        for (let k = 0; k < 3; k++) { c.sfx(pick(['meat2', 'meat5', 'wet4', 'squish3', 'wet1']), x, c.ground(x, z) + 0.5, z, { vol: 0.8 }); g.player.noise = 1; await c.sleep(0.7); }
        for (const m of body.slice(pulled * 2, pulled * 2 + 2)) { m.position.x += (pulled % 2 ? 1 : -1) * rr(Math.random, 1.6, 2.4); m.position.z += rr(Math.random, 0.6, 1.4); }
        pulled++; g.player.enabled = true; busy = false;
        ctl.drawTo(x, z, 0.45);
        if (pulled === 2) g.after(1.2, () => { g.audio.ear('inhale', undefined, 0.4); }); // something was waiting in the heap
        c.objective(pulled < N ? `${N - pulled} more.` : 'The way is open.');
      }, { range: 2.6 });
      await c.until(() => pulled >= N);
      c.removeInteract(it); t.block.on = false;
    },
  },
  // An altar fire. Stay in its light until it burns down. They come in closer as it gutters.
  vigil: {
    obj: () => 'Stay in the light of the fire until it burns out. Do not leave the light.',
    build(c, L, t) {
      const z = (t.z0 + t.z1) / 2, x = L.mid(z); t.fire = { x, z };
      const ring = []; for (let k = 0; k < 10; k++) { const a = k / 10 * 6.28; ring.push([x + Math.cos(a) * 1.6, z + Math.sin(a) * 1.6, 0.35, undefined, 0.2]); }
      rocks(c, ring, { collide: false, color: 0x3a3230 });
    },
    async run(c, L, t, ctl) {
      const g = c.g, { x, z } = t.fire, y = c.ground(x, z);
      // you can see where it is from far off: a column of orange light over the altar stones
      const bc = beacon(c, x, z, 0xff8a30, 18);
      await c.until(() => c.near(x, z, 7)); bc.visible = false;
      fire(c, x, z, 1.1, { smoke: true });
      const p = c.e.points[1]; p.position.set(x, y + 1.6, z); p.color.set(0xff7a30); p.distance = 14; p.decay = 1.4;
      const total = 45 + Math.min(45, L.n * 2); let left = total, out = 0;
      ctl.hold(true); // what hunts you waits at the edge of the light, for now
      // the ring of them: standing at the edge of the light, closer every time you look away
      const ring = []; if (hasDemon('damned') || hasDemon('watcher')) for (let k = 0; k < 6; k++) { const a = new DemonActor(c, k % 2 && hasDemon('watcher') ? 'watcher' : 'damned', { dark: 0.4, fps: 5 }); a.h.look = () => c.head(); a.ang = k / 6 * 6.28 + 0.3; a.r = 13; ring.push(a); }
      c.objective(TRIAL.vigil.obj());
      const u = c.onUpdate(dt => {
        const h = c.head(), inside = Math.hypot(h.x - x, h.z - z) < 5.5, k = left / total;
        p.intensity = 30 * (0.25 + 0.75 * k) * (0.9 + 0.08 * Math.sin(c.timeT * 1.9) + 0.05 * Math.sin(c.timeT * 3.1));
        if (inside) { left -= dt; out = 0; g.player.battery = Math.min(100, g.player.battery + dt * 6); }
        else { out += dt; if (out > 2.5 && Math.random() < dt * 0.6) g.audio.ear('whisper', undefined, 0.35); }
        const edge = 5.5 + 8 * k; // the light shrinks; they stand where it ends
        for (const a of ring) {
          if (!inView(c, a.pos, 0.5)) { a.r += ((edge + 0.6) - a.r) * Math.min(1, dt * 0.8); a.ang += dt * 0.05; }
          const ax = x + Math.cos(a.ang) * a.r, az = z + Math.sin(a.ang) * a.r; a.place(ax, az, 0, c.ground(ax, az)); a.faceTo(h.x, h.z); a.play('idle', 0, inView(c, a.pos, 0.5) ? 0.0001 : 1);
        }
        if (Math.random() < dt * 0.15) gnash(c, x + rr(Math.random, -edge, edge), y, z + rr(Math.random, -edge, edge), 0.2);
        if (out > 12) { out = 0; c.say('Back into the light.', 3); g.audio.ear('growl', undefined, 0.35); }
      });
      // halfway, and near the end, one of them speaks right behind you
      let said1 = false, said2 = false;
      await c.until(() => { if (!said1 && left < total * 0.55) { said1 = true; g.audio.ear('inhale', undefined, 0.4); } if (!said2 && left < total * 0.15) { said2 = true; voice(g, pick(SOULS), null, 0.6); } return left <= 0; });
      // it goes out. All at once they are not there. Then the hunter comes.
      u.dead = true; p.intensity = 0; for (const a of ring) a.visible = false;
      g.audio.silence(2.5); c.say('The fire is out.', 3); await c.sleep(2.5);
      ctl.hold(false); ctl.drawTo(x, z, 1);
    },
  },
};

// ---------------------------------------------------------------- one depth, as a level
export function makeDepth(n) {
  const L = layout(n);
  const title = `DEPTH ${ROMAN(n)}.  ${L.place.name}`;
  const stages = L.trials.map((t, i) => ({
    spawn: [L.mid(t.zs), t.zs, 0], obj: '',
    skip: c => TRIAL[t.kind].skip?.(c, t),
    async run(c) { await runTrial(c, L, t, i); },
  }));
  stages.push({ obj: '', async run(c) { await runExit(c, L); } });
  return {
    title, depth: n, sub: L.place.sub, caught: pick(['TAKEN', 'FOUND', 'NOT YET', 'AGAIN']),
    dread: { intensity: threat(n).dread, rumble: 0.7, figures: ['damned', 'watcher', 'gadarene'], calm: [12, 26] },
    build(c) { withSeed(L.seed, () => build(c, L)); },
    stages,
  };
}

function build(c, L) {
  const P = L.place, n = L.n, mid = L.mid;
  // dark, but never so dark you cannot see what is standing in it: the light comes from the sky's glow, low and red
  hellSky(c, { ...P.sky, hemi: P.sky.hemi * 2.6, density: P.sky.density * 0.7 }); tickFlesh(c);
  c.e.sun.intensity = P.sun[1] * 2.2 + 0.3; c.e.sun.color.set(P.sun[0]); c.e.sun.position.set(0, 25, -120);
  const H = (x, z) => P.H(x, z, Math.abs(x - mid(z))) + 6 * smooth(Z1 + 6, Z1 - 6, z) + 6 * smooth(Z0 - 6, Z0 + 6, z);
  // every trial can reshape the ground around it (none do yet); the exit is a hole
  const ex = { x: mid(Z1 + 10), z: Z1 + 10 }; L.exit = ex;
  const Hx = (x, z) => H(x, z) - 3 * (1 - smooth(1.6, 3.2, Math.hypot(x - ex.x, z - ex.z)));
  terrain(c, Hx, { x0: -60, x1: 60, z0: Z1 - 20, z1: Z0 + 20, seg: 1.5, tex: P.tex, size: 5, color: new THREE.Color(P.color).multiplyScalar(1.5).getHex(), hole: (x, z) => Math.hypot(x - ex.x, z - ex.z) < 1.4 });
  // you cannot leave the way: the sides rise into rock you cannot climb
  c.g.player.floorCheck = (x, z) => Math.abs(x - mid(z)) < HALF + 1.5 && z < Z0 + 4 && z > Z1 - 2 && Math.hypot(x - ex.x, z - ex.z) > 1.3;
  const inWay = (x, z, m = 2.5) => Math.abs(x - mid(z)) < HALF - m;
  const R = Math.random, scat = (k, keep) => { const o = []; let t = 0; while (o.length < k && t++ < k * 30) { const z = rr(R, Z1 + 4, Z0 - 4), x = mid(z) + rr(R, -HALF - 10, HALF + 10); if (keep(x, z)) o.push([x, z]); } return o; };
  const clearOf = (x, z, r = 3.5) => !L.trials.some(t => (t.cairns || []).some(q => Math.hypot(q.x - x, q.z - z) < r)) && Math.hypot(x - ex.x, z - ex.z) > 5;
  // trials first, so the scatter can keep clear of them
  for (const t of L.trials) TRIAL[t.kind].build(c, L, t);
  // rock: boulders at the edges of the way, a few in it to hide behind; cliffs beyond
  rocks(c, [
    ...scat(50, (x, z) => { const d = Math.abs(x - mid(z)); return d > HALF - 3 && d < HALF + 4; }).map(([x, z]) => [x, z, rr(R, 1.2, 3.2)]),
    ...scat(26, (x, z) => inWay(x, z, 3) && Math.abs(x - mid(z)) > 2.5 && clearOf(x, z)).map(([x, z]) => [x, z, rr(R, 0.9, 1.8)]),
    ...scat(30, (x, z) => Math.abs(x - mid(z)) > HALF + 4).map(([x, z]) => [x, z, rr(R, 3, 7), undefined, 0.3]),
  ], { color: P.rock });
  // the dead: lying in the way, standing and watching from the sides
  if (hasDemon('damned') && P.lying) damnedCrowd(c, scat(Math.round(P.lying * 0.6), (x, z) => inWay(x, z, 1) && clearOf(x, z, 2.5)).map(([x, z]) => [x, 0.08, z, rr(R, 0, 6.28), rr(R, 0.9, 1.05), rr(R, -0.3, 0.3)]), { lie: true, dark: 0.45, seed: n * 3 + 1 });
  if (hasDemon('damned') && P.standing) c.flags.watch = watchingCrowd(c, scat(Math.round(P.standing * 0.6), (x, z) => { const d = Math.abs(x - mid(z)); return d > HALF - 4 && d < HALF + 2 && clearOf(x, z); }).map(([x, z]) => [x, 0, z, Math.atan2(mid(z) - x, 0) + rr(R, -0.5, 0.5), rr(R, 0.92, 1.05)]), { dark: 0.45, seed: n * 5 + 2 });
  // places to hide among the dead: one every 20 metres or so, alternating sides
  for (let z = Z0 - 12, k = 0; z > Z1 + 14; z -= rr(R, 16, 24), k++) { const x = mid(z) + (k % 2 ? 1 : -1) * rr(R, 4, HALF - 4); if (clearOf(x, z, 4)) corpseHide(c, `d${n}_${k}`, x, z, rr(R, 0, 6.28)); }
  // what each place has
  if (P.fires) for (const [x, z] of scat(P.fires, (x, z) => Math.abs(x - mid(z)) > HALF - 4 && Math.abs(x - mid(z)) < HALF + 6 && clearOf(x, z))) fire(c, x, z, rr(R, 1, 2.2));
  if (P.worms) { const pts = scat(80, (x, z) => inWay(x, z, 0)).map(([x, z]) => [x, c.ground(x, z) + 0.05, z]); worms(c, pts, { n: P.worms, spread: 0.9 }); }
  if (P.chains) for (const [x, z] of scat(14, (x, z) => { const d = Math.abs(x - mid(z)); return d > HALF - 2 && d < HALF + 3; })) { const s = Math.sign(x - mid(z)) || 1; chain(c, V(x, c.ground(x, z) + rr(R, 3, 6), z), V(x - s * rr(R, 2, 5), c.ground(x - s * 3, z) + 0.05, z + rr(R, -2, 2)), { link: 0.2, thick: 0.035 }); }
  if (P.lava) lava(c, mid(0) + HALF + 30, 0, 40, 260, { y: -0.5, rep: 12, seg: 40 });
  if (P.sea) lava(c, 0, 0, 300, 300, { y: -1.0, rep: 30, seg: 40, color: 0x203040, speed: 0.002, swell: 0.3 });
  particles(c, { n: 400, area: 28, rise: P.dust[1], color: P.dust[0], size: P.dust[1] ? 0.06 : 0.04, speed: P.dust[1] ? 1.2 : 0.25, additive: P.dust[1] });
  // smoke going up from far off, and the way down marked by a red shaft of light
  for (let k = 0; k < 3; k++) { const z = rr(R, Z1, Z0), x = mid(z) + (R() < 0.5 ? -1 : 1) * rr(R, HALF + 15, HALF + 40); plume(c, x, c.ground(x, z), z, { n: 40, h: 60, w: 8, size: 18, speed: 2, color: 0x1a1210, color2: 0x050403, alpha: 0.45 }); }
  c.flags.beacon = beacon(c, ex.x, ex.z); c.flags.beacon.visible = false;
  // the way is marked: embers still smouldering on the ground down the middle of it, so you can always find it again
  { const pts = []; for (let z = Z0 - 2; z > Z1 + 2; z -= 4.5) for (const s of [-1, 1]) { const x = mid(z) + s * rr(R, 0.6, 1.6); pts.push([x, z + rr(R, -1, 1)]); }
    const em = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.07, 0), new THREE.MeshBasicMaterial({ color: 0xff5a18, fog: false, toneMapped: false }), pts.length), o = new THREE.Object3D();
    pts.forEach(([x, z], i) => { o.position.set(x, c.ground(x, z) + 0.04, z); o.scale.setScalar(rr(R, 0.6, 1.4)); o.updateMatrix(); em.setMatrixAt(i, o.matrix); });
    em.frustumCulled = false; c.add(em);
    c.onUpdate(() => { em.material.color.setHSL(0.04, 1, 0.42 + 0.1 * Math.sin(c.timeT * 1.7)); }); }
  c.flags.nav = gridNav(c, -HALF - 12, HALF + 12, Z1 - 4, Z0 + 4, 4, (x, z) => Math.abs(x - mid(z)) < HALF - 0.5);
  c.flags.L = L;
}

// the controller shared by the trials of one depth: the hunters, and the things that show themselves
function control(c, L) {
  if (c.flags.ctl) return c.flags.ctl;
  const g = c.g, n = L.n, th = threat(n, g.save.d.cycle || 0), nav = c.flags.nav, mid = L.mid;
  const ids = ['damned', 'gadarene', 'watcher'].filter(hasDemon); if (!ids.length) ids.push('damned');
  const hunters = [];
  for (let k = 0; k < th.hunters; k++) {
    const id = ids[(n + k) % ids.length], crawl = id === 'damned' && (n + k) % 3 === 0, z = rr(Math.random, Z1 + 10, Z0 - 40), x = mid(z) + rr(Math.random, -6, 6);
    const h = hunterDemon(c, id, nav, { walk: th.walk, run: th.run * (crawl ? 1.05 : 1), sight: th.sight, fov: 120, hearing: th.hearing, crawl, x, z, voice: ['c_troll1', 'c_troll2', 'c_weird1', 'c_weird3', 'c_breath'] });
    h.enabled = false; hunters.push(h);
  }
  let held = false;
  const still = stillOne(c, pick(ids));
  const ctl = c.flags.ctl = {
    hunters, still, director: c.director,
    on() { if (held) return; for (const h of hunters) h.enabled = true; },
    hold(v) { held = v; for (const h of hunters) { h.enabled = !v; if (v) { const z = c.head().z - 30, x = mid(z); h.place(x, z, 0); h.set('idle'); } } },
    // send the nearest one toward a noise
    drawTo(x, z, p = 1) { if (held) return; const hs = hunters.filter(h => h.enabled && h.state !== 'chase').sort((a, b) => a.pos.distanceTo(V(x, 0, z)) - b.pos.distanceTo(V(x, 0, z))); const h = hs[0]; if (!h || Math.random() > p) return; h.lastHeard.set(x + rr(Math.random, -3, 3), 0, z + rr(Math.random, -3, 3)); h.set('investigate'); h.goTo(h.lastHeard.x, h.lastHeard.z); g.audio.growl(V(h.pos.x, 1.4, h.pos.z), 0.3, 1.8); },
    // one of the dead stands where you will see it. Look at it and it holds; look away and it is gone.
    showStill(x, z, life = 8) { const a = still; if (!a || a.visible) return; a.place(x, z, 0, c.ground(x, z)); a.faceTo(c.head().x, c.head().z); a.play('idle', 0, 0.0001); a.visible = true; let t = 0, seen = 0;
      const u = c.onUpdate(dt => { t += dt; if (inView(c, a.pos, 0.8)) seen += dt; else if (seen > 0.3) { a.visible = false; u.dead = true; g.audio.ear('breath', undefined, 0.25); } if (t > life) { a.visible = false; u.dead = true; } }); },
  };
  // they stay within reach of you, but not on top of you: a hunter left far behind is moved up the way, out of sight
  let keep = 10; c.onUpdate(dt => { keep -= dt; if (keep > 0) return; keep = 12;
    const h0 = c.head(); for (const h of hunters) { if (!h.enabled || h.state === 'chase') continue; if (Math.abs(h.pos.z - h0.z) > 55) { const z = h0.z - rr(Math.random, 25, 40) * (Math.random() < 0.75 ? 1 : -1), x = mid(z) + rr(Math.random, -8, 8); if (!inView(c, V(x, 0, z), 0.3)) { h.place(x, z, 0); h.set('idle'); } } } });
  // every so often the nearest one is told roughly where you are, so the hunt never goes slack
  let push = 35; c.onUpdate(dt => { if (held || g.hidden) return; push -= dt; if (push > 0) return; push = rr(Math.random, 30, 50) * (1.2 - th.dread * 0.4); const h0 = c.head(); ctl.drawTo(h0.x + rr(Math.random, -10, 10), h0.z + rr(Math.random, -10, 10), 0.8); });
  // near misses: when one is chasing you and you get away, it screams where it lost you (relief, then more fear)
  c.onUpdate(() => { for (const h of hunters) { if (h._was === 'chase' && h.state !== 'chase' && h.state !== 'grab') { c.sfx('c_scream1', h.pos.x, 1.6, h.pos.z, { vol: 0.7, ref: 4, rate: 0.8 }); } h._was = h.state; } });
  return ctl;
}

async function runTrial(c, L, t, i) {
  const g = c.g, n = L.n, th = threat(n, g.save.d.cycle || 0);
  if (!g.flashAllowed) lantern(c, th.drain);
  if (!c.flags.amb) { c.flags.amb = true; ambience(c, L); }
  const ctl = control(c, L); ctl.director = c.director;
  if (i === 0) {
    await c.sleep(2.5);
    c.say(`${L.verse[0]}:  ${L.verse[1]}`, 7); await c.sleep(4);
  } else await c.sleep(1.2);
  c.objective(TRIAL[t.kind].obj(t.cairns?.length || 3));
  // the hunt starts a little after you arrive (more slowly at the first depths)
  g.after(i === 0 ? Math.max(8, 25 - n * 2) : 4, () => c.alive && ctl.on());
  // the trials are laid from the top of the way down; the next one is always ahead
  await TRIAL[t.kind].run(c, L, t, ctl);
  g.audio.play('sting1', null, { vol: 0.12, rate: 0.7 });
}

async function runExit(c, L) {
  const g = c.g, ex = L.exit, ctl = control(c, L);
  if (!g.flashAllowed) lantern(c, threat(L.n).drain);
  if (!c.flags.amb) { c.flags.amb = true; ambience(c, L); }
  g.after(4, () => c.alive && ctl.on());
  c.flags.beacon.visible = true;
  const p = c.e.points[0]; p.position.set(ex.x, c.ground(ex.x, ex.z) - 3, ex.z); p.color.set(0xff2a08); p.intensity = 60; p.distance = 12; p.decay = 1.4;
  plume(c, ex.x, c.ground(ex.x, ex.z) - 4, ex.z, { fire: true, n: 30, h: 4, w: 1, size: 1.2, speed: 1.4, alpha: 0.45 });
  c.objective('Find the way down. Follow the red light.');
  // the last stretch: they all know where you are going
  g.after(20, () => { if (c.alive) for (const h of ctl.hunters) if (h.enabled && h.state !== 'chase') { h.lastHeard.set(ex.x, 0, ex.z + 6); h.set('investigate'); h.goTo(ex.x, ex.z + 6); } });
  await c.until(() => c.near(ex.x, ex.z, 2.2));
  for (const h of ctl.hunters) h.enabled = false; g.player.enabled = false;
  c.sfx('rip1', ex.x, 0, ex.z, { vol: 0.5, offset: 5, dur: 2 }); rumble(c, ex.x, -3, ex.z, 0.8);
  g.engine.setFade(1, 0x000000, 1.2); g.player.holdY = true; let f = 0; c.onUpdate(dt => { f += dt; g.engine.rig.position.y -= f * 3 * dt; });
  await c.sleep(2.5);
}

function ambience(c, L) {
  const g = c.g, P = L.place;
  g.audio.ambience('amb1', 0.08); wind(c, P.sea ? 0.18 : 0.1); if (P.fires > 5 || P.lava) fireRoar(c, 0.15);
  // the lost, far off in every direction; teeth, close
  let t = 3; c.onUpdate(dt => { t -= dt; if (t > 0) return; t = rr(Math.random, 3, 8); const h = c.head(), a = rr(Math.random, 0, 6.28), d = rr(Math.random, 10, 30);
    c.sfx(pick(['moan1', 'moan2', 'moan3', 'moan4', 'moan5', 'c_hurt2', 'c_hurt3', 'c_cough2']), h.x + Math.cos(a) * d, h.y - 1, h.z + Math.sin(a) * d, { vol: rr(Math.random, 0.15, 0.35), ref: 4, rate: rr(Math.random, 0.7, 1.0) }); });
  let gt = 6; c.onUpdate(dt => { gt -= dt; if (gt > 0) return; gt = rr(Math.random, 4, 10); const h = c.head(), a = rr(Math.random, 0, 6.28), d = rr(Math.random, 2, 6); gnash(c, h.x + Math.cos(a) * d, h.y - 0.4, h.z + Math.sin(a) * d, rr(Math.random, 0.08, 0.18)); });
  // the watchers along the sides turn their faces to you when something is hunting you
  c.onUpdate(() => { const cr = c.flags.watch; if (!cr) return; const ctl = c.flags.ctl; cr.turnTo(ctl && ctl.hunters.some(h => h.state === 'chase') ? c.head() : null); });
  // sometimes one of the dead lying in the way is standing when you look back
  let st = rr(Math.random, 30, 60); c.onUpdate(dt => { st -= dt; if (st > 0) return; st = rr(Math.random, 40, 80); const ctl = c.flags.ctl; if (!ctl) return; const h = c.head(); c.e.headDir(_f); _f.y = 0; _f.normalize();
    const side = Math.random() < 0.5 ? -1 : 1, ang = Math.atan2(_f.x, _f.z) + Math.PI + side * rr(Math.random, 0.2, 0.6), d = rr(Math.random, 6, 12); ctl.showStill(h.x + Math.sin(ang) * d, h.z + Math.cos(ang) * d, 20); });
}
