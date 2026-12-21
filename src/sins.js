// THE FALL. Your heart stops in the hospital bed and the floor goes out from under you. You fall through the seven
// deadly sins, one after another, each a place the fall passes straight through, until the ground comes up to meet
// you. Then the coffin.
// For comfort in a headset you never move: the world rushes up past you, and you look wherever you like.
import * as THREE from 'three';
import { DemonActor, damnedCrowd, watchingCrowd, has as hasDemon } from './demons.js';
import { surf } from './assets.js';
import { rocks, particles, wind, fireRoar, rumble, rnd } from './hell.js';
import { voice } from './cast.js';
import { SOULS } from './lines.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const pick = a => a[(Math.random() * a.length) | 0];

// each sin: what it is called, its verse (King James Version, shown, not spoken), the colour of its air, its light
const SINS = [
  { name: 'PRIDE', who: 'PROVERBS 16:18', text: 'Pride goeth before destruction, and an haughty spirit before a fall.', fog: 0x0a0808, light: 0xd8c8a8, hemi: 1.30 },
  { name: 'GREED', who: '1 TIMOTHY 6:10', text: 'For the love of money is the root of all evil.', fog: 0x0e0a02, light: 0xffc040, hemi: 1.17 },
  { name: 'LUST', who: 'JAMES 1:15', text: 'Then when lust hath conceived, it bringeth forth sin: and sin, when it is finished, bringeth forth death.', fog: 0x10030a, light: 0xc03050, hemi: 1.30 },
  { name: 'ENVY', who: 'PROVERBS 14:30', text: 'Envy the rottenness of the bones.', fog: 0x040806, light: 0x70a080, hemi: 1.17 },
  { name: 'GLUTTONY', who: 'PHILIPPIANS 3:19', text: 'Whose end is destruction, whose God is their belly.', fog: 0x0a0704, light: 0x8a7050, hemi: 1.04 },
  { name: 'WRATH', who: 'PROVERBS 27:4', text: 'Wrath is cruel, and anger is outrageous.', fog: 0x1a0302, light: 0xff2a10, hemi: 1.43 },
  { name: 'SLOTH', who: 'PROVERBS 19:15', text: 'Slothfulness casteth into a deep sleep.', fog: 0x0c0c0c, light: 0x9a9a9a, hemi: 0.91 },
];
const GAP = 62, FIRST = 40, SPEED = 6.5; // metres between the sins, the drop before the first, metres a second

// a context whose builders put things into a group (so the whole fall can be moved as one), on flat ground
function into(c, grp) { const s = Object.create(c); s.add = o => { grp.add(o); return o; }; s.ground = () => 0; return s; }

export async function sinFall(c) {
  c.e.clearWorld(); c.updaters.length = 0; c.hides.length = 0; c.inter.length = 0;
  const g = c.g, e = c.e, a = g.audio, h0 = c.head();
  // the world falls up past you: everything below hangs in this group, which rises as you "fall"
  const fall = new THREE.Group(); c.add(fall); const F = into(c, fall);
  const at = (k) => h0.y - FIRST - k * GAP; // the height (in the group) of sin k's middle
  const actors = []; // { a: DemonActor, x, y, z } placed in the group
  const actor = (id, x, y, z, o = {}) => { if (!hasDemon(id)) return null; const d = new DemonActor(F, id, { dark: 0.45, fps: 6, ...o }); d.root.removeFromParent(); fall.add(d.root); d.place(x, z, 0, y); d.h.look = () => c.head(); actors.push(d); return d; };
  const ring = (r, n, y0, y1) => Array.from({ length: n }, (_, i) => { const t = i / n * Math.PI * 2 + rnd(-0.2, 0.2), rr = r * rnd(0.85, 1.15); return [h0.x + Math.cos(t) * rr, rnd(y0, y1), h0.z + Math.sin(t) * rr, Math.atan2(h0.x - (h0.x + Math.cos(t)), h0.z - (h0.z + Math.sin(t)))]; });

  // ---- the shaft: rock all round you, close enough to feel how fast you are falling
  const rockM = surf('cliff_side', { size: 3, color: 0x5a4c46 }).clone(); rockM.side = THREE.BackSide;
  const shaftH = FIRST + GAP * 7 + 60, shaft = new THREE.Mesh(new THREE.CylinderGeometry(9, 9, shaftH, 40, 60, true), rockM);
  { const p = shaft.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = Math.hypot(x, z), k = 1 + 0.18 * Math.sin(y * 0.7 + Math.atan2(z, x) * 5) + 0.12 * Math.sin(y * 2.3 - Math.atan2(z, x) * 9); p.setXYZ(i, x / r * 9 * k, y, z / r * 9 * k); } shaft.geometry.computeVertexNormals(); }
  shaft.position.set(h0.x, h0.y + 20 - shaftH / 2, h0.z); fall.add(shaft);

  // ---- 1. PRIDE: a tower of the proud, standing on each other's shoulders, every face turned up. As you pass,
  //         they all look down at you.
  { const y = at(0), tower = [], tx = h0.x + 3.6, tz = h0.z - 2.2;
    for (let k = 0; k < 14; k++) for (let j = 0; j < 3; j++) tower.push([tx + rnd(-0.5, 0.5) + (j - 1) * 0.6, y - 12 + k * 1.75, tz + rnd(-0.4, 0.4), rnd(-0.4, 0.4) + Math.PI * 0.7, 1, -0.35]);
    const tw2 = []; for (let k = 0; k < 10; k++) for (let j = 0; j < 2; j++) tw2.push([h0.x - 4 + j * 0.6, y - 8 + k * 1.75, h0.z + 3, -0.4 + Math.PI * 1.7, 1, -0.35]);
    SINS[0].crowd = watchingCrowd(F, [...tower, ...tw2], { dark: 0.4, onGround: false, seed: 71 });
    for (const [dx, dz, dy] of [[2.6, -1.4, 1.2], [-2.8, 2.0, -0.6], [0.4, 3.2, 2.4]]) actor('damned', h0.x + dx, y + dy, h0.z + dz); }

  // ---- 2. GREED: a rain of coins and teeth; hands reaching out of the rock, clutching at them, then at you
  { const y = at(1), N = 700, coin = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.035, 0.035, 0.006, 10), new THREE.MeshStandardMaterial({ color: 0xc8a040, metalness: 1, roughness: 0.3, envMapIntensity: 2 }), N),
      tooth = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.008, 0.018, 2, 6), new THREE.MeshStandardMaterial({ color: 0xd8ccb0, roughness: 0.5 }), 220), o = new THREE.Object3D();
    const drift = []; for (let i = 0; i < N + 220; i++) drift.push([h0.x + rnd(-6, 6), y + rnd(-22, 22), h0.z + rnd(-6, 6), rnd(0, 6), rnd(1, 4)]);
    const put = (t) => { drift.forEach(([x, yy, z, r, sp], i) => { o.position.set(x, yy + ((t * sp) % 44) - 0, z); o.rotation.set(r + t * sp, r * 2 + t, 0); o.updateMatrix(); (i < N ? coin : tooth).setMatrixAt(i < N ? i : i - N, o.matrix); }); coin.instanceMatrix.needsUpdate = tooth.instanceMatrix.needsUpdate = true; };
    put(0); coin.frustumCulled = tooth.frustumCulled = false; fall.add(coin, tooth); SINS[1].tick = t => put(t);
    // the hands come out of the shaft wall, reaching in, fingers clawing
    const kit = g.input?.kit, hands = [];
    if (kit?.ready) for (let k = 0; k < 18; k++) { const h = kit.make(k % 2 ? 'left' : 'right'); if (!h) break; const t = rnd(0, 6.28), r = rnd(6.2, 8), yy = y + rnd(-14, 14);
      h.root.position.set(h0.x + Math.cos(t) * r, yy, h0.z + Math.sin(t) * r); h.root.lookAt(h0.x, yy + rnd(-2, 2), h0.z); h.root.rotateX(-Math.PI / 2); h.root.scale.setScalar(rnd(1.4, 2.0));
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.045, 0.9, 8), new THREE.MeshStandardMaterial({ color: 0x4a3c36, roughness: 0.8 })); arm.position.set(0.04, 0.5, 0.01); h.root.add(arm);
      fall.add(h.root); hands.push(h); h.ph = rnd(0, 6); }
    SINS[1].hands = hands; }

  // ---- 3. LUST: a slow whirlwind of the lost, tangled together, reaching for each other and never touching
  { const y = at(2), wh = [];
    for (let k = 0; k < 9; k++) { const d = actor('damned', h0.x, y, h0.z, { scale: rnd(0.95, 1.05) }); if (d) { d.ang = k / 9 * 6.28; d.r = rnd(2.4, 5.5); d.dy = rnd(-9, 9); d.sp = rnd(0.5, 0.9) * (k % 2 ? 1 : -1); d.tilt = rnd(-1.2, 1.2); d.h.look = null; wh.push(d); } }
    SINS[2].whirl = wh; SINS[2].y = y; }

  // ---- 4. ENVY: the walls are faces: rows of them, hands over their eyes, weeping, whispering what they wanted
  { const y = at(3), wall = [];
    for (let row = 0; row < 9; row++) for (let k = 0; k < 16; k++) { const t = k / 16 * 6.28 + row * 0.2, r = 7.2; wall.push([h0.x + Math.cos(t) * r, y - 14 + row * 3.2, h0.z + Math.sin(t) * r, Math.atan2(-Math.cos(t), -Math.sin(t)), rnd(0.95, 1.05), 0]); }
    damnedCrowd(F, wall, { dark: 0.5, onGround: false, seed: 404, pool: 8 }); }

  // ---- 5. GLUTTONY: black sleet and mud; swollen bodies sinking in it, mouths open. You fall through the mud.
  { const y = at(4), mud = new THREE.Mesh(new THREE.CircleGeometry(9.5, 40).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x1c140c, roughness: 0.35, metalness: 0.1 }));
    mud.position.set(h0.x, y, h0.z); fall.add(mud); SINS[4].mud = mud;
    const sunk = []; for (let k = 0; k < 26; k++) { const t = rnd(0, 6.28), r = rnd(1.8, 8); sunk.push([h0.x + Math.cos(t) * r, y - rnd(0.4, 0.9), h0.z + Math.sin(t) * r, rnd(0, 6.28), rnd(1.15, 1.4), rnd(-0.4, 0.4)]); }
    damnedCrowd(F, sunk, { dark: 0.5, onGround: false, seed: 505, pool: 6 }); }

  // ---- 6. WRATH: a red haze of them tearing at each other. One breaks off and comes for you as you pass.
  { const y = at(5), brawl = [];
    for (let k = 0; k < 40; k++) { const t = rnd(0, 6.28), r = rnd(3.5, 8); brawl.push([h0.x + Math.cos(t) * r, y + rnd(-12, 12), h0.z + Math.sin(t) * r, rnd(0, 6.28), 1, rnd(-0.6, 0.6)]); }
    damnedCrowd(F, brawl, { dark: 0.5, onGround: false, seed: 606, pool: 8 });
    const fighters = []; for (let k = 0; k < 6; k++) { const t = k / 6 * 6.28, d = actor(k % 3 ? 'damned' : hasDemon('gadarene') ? 'gadarene' : 'damned', h0.x + Math.cos(t) * 4, y + rnd(-3, 3), h0.z + Math.sin(t) * 4); if (d) { d.play('run'); fighters.push(d); } }
    SINS[5].lunger = actor(hasDemon('gadarene') ? 'gadarene' : 'damned', h0.x, y, h0.z - 0.6); if (SINS[5].lunger) SINS[5].lunger.visible = false;
    SINS[5].fighters = fighters; }

  // ---- 7. SLOTH: grey and silent. They lie on ledges in the rock and turn their heads to watch you go by.
  { const y = at(6), ledgeM = surf('dark_rock', { size: 2, color: 0x5a5a5a }), lie = [];
    for (let k = 0; k < 7; k++) { const t = k / 7 * 6.28 + 0.4, yy = y - 8 + k * 2.6, lx = h0.x + Math.cos(t) * 6.6, lz = h0.z + Math.sin(t) * 6.6;
      const ledge = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.5, 1.8), ledgeM); ledge.position.set(lx, yy - 0.25, lz); ledge.rotation.y = -t; fall.add(ledge);
      lie.push([lx, yy + 0.12, lz, -t + Math.PI / 2, 1, 0]); }
    SINS[6].crowd = watchingCrowd(F, lie, { dark: 0.45, onGround: false, seed: 707, lie: true }); }

  // ---- the ground at the bottom: rock and bones, and you hit it
  const floorY = at(6) - GAP * 0.8;
  { const B = Object.create(F); B.ground = () => floorY; rocks(B, Array.from({ length: 30 }, () => { const t = rnd(0, 6.28), r = rnd(1.5, 8); return [h0.x + Math.cos(t) * r, h0.z + Math.sin(t) * r, rnd(0.4, 1.4)]; }), { collide: false, color: 0x4a3e38 }); }
  const floor = new THREE.Mesh(new THREE.CircleGeometry(9.5, 32).rotateX(-Math.PI / 2), surf('burned_ground_01', { size: 3, color: 0x4a3e38 })); floor.position.set(h0.x, floorY, h0.z); fall.add(floor);

  // ---- air: ash streaming up past you
  particles(c, { n: 500, area: 14, rise: true, color: 0x8a7a70, size: 0.03, speed: 9, additive: false });
  const L0 = e.points[0], L1 = e.points[1];
  const rush = wind(c, 0), lowRush = fireRoar(c, 0);

  // ---- the fall itself
  let Y = 0, v = 0, target = SPEED, cur = -1, T = 0;
  e.setAtmosphere({ fog: 0x050404, density: 0.03, hemi: 0.8, hemiSky: 0x8a7a70, hemiGround: 0x050404 });
  const fogC = new THREE.Color(0x050404), fogT = new THREE.Color();
  c.onUpdate(dt => {
    T += dt; v += (target - v) * Math.min(1, dt * 0.8); Y += v * dt; fall.position.y = Y;
    rockM.map && (rockM.map.offset.y = -Y / 3); // the grain of the rock streams past
    if (rush) rush.gain.value = Math.min(0.55, v * 0.07); if (lowRush) lowRush.gain.value = Math.min(0.3, v * 0.04);
    // which sin are we in: the one whose middle is nearest your eyes
    const near = Math.round((Y - FIRST) / GAP), s = SINS[Math.max(0, Math.min(6, near))];
    fogT.set(s.fog); fogC.lerp(fogT, Math.min(1, dt * 0.8)); e.scene.fog.color.copy(fogC); e.scene.background.copy(fogC);
    e.hemi.intensity += (s.hemi - e.hemi.intensity) * Math.min(1, dt); e.hemi.color.set(s.light);
    // the sin's light hangs just below you, so you see each one coming up out of the dark
    const ny = at(Math.max(0, Math.min(6, near))) + Y; L0.position.set(h0.x, Math.max(ny, h0.y - 14), h0.z); L0.color.set(s.light); L0.intensity = 140; L0.distance = 34; L0.decay = 1.3;
    L1.position.set(h0.x, h0.y + 1, h0.z); L1.color.set(s.light); L1.intensity = 6; L1.distance = 9; L1.decay = 2;
    // each sin's motion
    SINS[1].tick?.(T);
    for (const h of SINS[1].hands || []) { const k2 = 0.5 + 0.5 * Math.sin(T * 2.2 + h.ph); g.input.kit.pose(h, k2, k2 * 0.8, 0.3); }
    for (const d of SINS[2].whirl || []) { d.ang += dt * d.sp; const x = h0.x + Math.cos(d.ang) * d.r, z = h0.z + Math.sin(d.ang) * d.r; d.place(x, z, d.ang + Math.PI / 2, SINS[2].y + d.dy + Math.sin(T + d.ang) * 1.5); d.root.rotation.z = d.tilt + Math.sin(T * 0.7 + d.ang) * 0.4; }
    for (const d of SINS[5].fighters || []) { d.root.rotation.z = Math.sin(T * 9 + d.pos.x) * 0.25; }
    if (SINS[0].crowd) SINS[0].crowd.turnTo(near === 0 ? c.head() : null);
    if (SINS[6].crowd) SINS[6].crowd.turnTo(near >= 6 ? c.head() : null);
  });

  // ---- what happens as each one comes past
  const reach = k => c.until(() => Y >= FIRST + k * GAP - 14);   // its top edge reaches your eyes
  const middle = k => c.until(() => Y >= FIRST + k * GAP);
  const name = k => { const s = SINS[k]; g.hud.msg(s.name, 3.5, 'warn'); g.after(1.2, () => g.hud.sub(`${s.who}:  ${s.text}`, 6, '#d8c8a8')); };

  // the floor goes: a lurch, and down
  c.sfx('thud1', h0.x, h0.y - 1, h0.z, { vol: 0.9, rate: 0.45 }); rumble(c, h0.x, h0.y - 6, h0.z, 0.7);
  e.setFade(0, undefined, 2.5);
  await reach(0); name(0);
  await middle(0); a.chorus(8, 0.2, 3); // every face in the tower, looking down, breathing out at once
  await reach(1); name(1);
  for (let k = 0; k < 14; k++) g.after(k * 0.35, () => c.sfx('creak1', h0.x + rnd(-3, 3), h0.y + rnd(-2, 2), h0.z + rnd(-3, 3), { vol: 0.12, rate: rnd(2.5, 3.5) }));
  a.clicks(V(h0.x + 1, h0.y, h0.z), 12, 0.35); a.clicks(V(h0.x - 1, h0.y - 1, h0.z + 1), 10, 0.3);
  await middle(1); a.ear('whisper', 1, 0.4); a.clicks(V(h0.x, h0.y + 0.5, h0.z - 0.5), 8, 0.4);
  await reach(2); name(2);
  a.chorus(10, 0.16, 6); await middle(2); voice(g, pick(SOULS), V(h0.x + 2, h0.y, h0.z), 0.6);
  await reach(3); name(3);
  a.chorus(14, 0.2, 7); for (let k = 0; k < 6; k++) g.after(k * 0.9, () => c.sfx(pick(['c_hurt2', 'c_hurt3', 'moan2', 'moan4']), h0.x + rnd(-7, 7), h0.y + rnd(-3, 3), h0.z + rnd(-7, 7), { vol: 0.3, rate: rnd(0.9, 1.1) }));
  await middle(3); a.ear('whisper', -1, 0.45);
  await reach(4); name(4);
  // black sleet hissing past; then through the mud, into the dark for a moment, and out the other side
  await c.until(() => Y >= FIRST + 4 * GAP - 1.2);
  c.sfx(['wet1', 'wet4', 'squish3'], h0.x, h0.y, h0.z, { vol: 1, rate: 0.6 }); e.setFade(1, 0x0c0804, 12); a.silence(1.2);
  await c.sleep(0.9); c.sfx(['wet6', 'meat4'], h0.x, h0.y, h0.z, { vol: 0.8, rate: 0.7 }); e.setFade(0, undefined, 2.2);
  await reach(5); name(5);
  for (let k = 0; k < 10; k++) g.after(k * 0.6, () => c.sfx(pick(['c_scream1', 'c_scream2', 'c_grunt4', 'c_grunt5', 'meat2', 'thud4']), h0.x + rnd(-6, 6), h0.y + rnd(-3, 3), h0.z + rnd(-6, 6), { vol: rnd(0.3, 0.6), rate: rnd(0.8, 1.1) }));
  // one breaks off and comes for you: right in front of your face, screaming, as you fall past it
  await c.until(() => Y >= FIRST + 5 * GAP - 0.4);
  { const L = SINS[5].lunger, f = e.headDir(new THREE.Vector3()); f.y = 0; if (f.lengthSq() < 1e-4) f.set(0, 0, -1); f.normalize();
    if (L) { L.place(h0.x + f.x * 0.55, h0.z + f.z * 0.55, 0, h0.y - Y - L.height * 0.93); L.faceTo(h0.x, h0.z); L.play('run'); L.visible = true; }
    c.sfx('c_scream2', h0.x + f.x * 0.5, h0.y, h0.z + f.z * 0.5, { vol: 1.1, ref: 0.6 }); c.sfx('sting2', undefined, 0, 0, { vol: 0.5 });
    e.setFade(0.5, 0x400000, 10); target = SPEED * 0.4; await c.sleep(0.8); target = SPEED; e.setFade(0, undefined, 1.5); }
  await reach(6); name(6);
  // silence, and the fall slows almost to nothing while they watch you
  a.silence(7); target = 0.6; await c.sleep(7.5);
  // then it drops: much faster, all the way to the bottom
  target = SPEED * 2.6; c.sfx('d_roar1', h0.x, h0.y - 10, h0.z, { vol: 0.4, rate: 0.4 });
  await c.until(() => Y + floorY >= h0.y - 9);
  e.setFade(1, 0x000000, 6);
  await c.until(() => Y + floorY >= h0.y - 1.6);
  // impact
  target = 0; v = 0; c.sfx('thud1', h0.x, h0.y - 0.5, h0.z, { vol: 1.2, rate: 0.5 }); c.sfx('thud4', h0.x, h0.y - 0.5, h0.z, { vol: 1, rate: 0.6 }); c.sfx('rip1', h0.x, h0.y, h0.z, { vol: 0.4, offset: 2, dur: 0.6 });
  e.setFade(1, 0x000000, 60); a.silence(4); if (rush) rush.gain.value = 0; if (lowRush) lowRush.gain.value = 0;
  await c.sleep(4);
}
