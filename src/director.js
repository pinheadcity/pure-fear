// The dread director. Fear peaks when you know something is coming but not when (anticipation beats the jump
// scare), so tension rises and falls on an irregular schedule and picks what happens: a breath at your ear,
// steps behind you, a figure at the edge of sight that is gone when you look. Most build-ups resolve into nothing.
// The ones that land, land after you have relaxed. It learns which scares made you turn your head, and uses them more.
import * as THREE from 'three';
import { DemonActor, has as hasDemon } from './demons.js';

const R = (a, b) => a + Math.random() * (b - a);
const pickW = w => { let s = 0; for (const k in w) s += w[k]; let r = Math.random() * s; for (const k in w) { r -= w[k]; if (r <= 0) return k; } return Object.keys(w)[0]; };

// small cues while tension builds (never a payoff on their own)
const CUES = ['distant', 'clicks', 'breathEar', 'growlFar', 'silenceShort', 'whisperEar'];
// payoffs
const STRIKES = ['glimpse', 'approach', 'earGrowl', 'chorus', 'inhale', 'micEcho', 'silenceDrop', 'glimpseClose'];

export class Director {
  // cfg: intensity 0..1 (how often and how hard), rumble 0..1 (how much low bed this place gets),
  // figures: demon ids it may show at the edge of sight, strikes/cues: allowed lists, calm: [min, max] seconds
  constructor(c, cfg = {}) {
    this.c = c; this.g = c.g; this.a = c.g.audio;
    this.cfg = Object.assign({ intensity: 0.6, rumble: 0.6, figures: ['damned', 'gadarene'], calm: [18, 45], build: [12, 28], strikes: STRIKES, cues: CUES }, cfg);
    this.T = 0; this.phase = 'calm'; this.left = R(8, 16); this.cue = R(3, 6); this.on = true;
    const mem = this.g.save?.d; this.mem = mem ? (mem.fear || (mem.fear = {})) : {}; // what has scared this player before
    this.react = null; this._yaw = 0; this._v = new THREE.Vector3(); this._f = new THREE.Vector3();
    // the figures it can show: built once, hidden, each its own body
    this.figs = [];
    for (const id of this.cfg.figures) if (hasDemon(id)) { const f = new DemonActor(c, id, { dark: 0.4, fps: 5 }); f.visible = false; f.h.look = () => c.head(); this.figs.push(f); }
    this.glimpse = null;
    c.onUpdate(dt => this.update(dt));
  }
  stop() { this.on = false; this.T = 0; this.a.setRumble(0); this.g.directorDread = 0; }
  // scripted moments can borrow the tension: push it up, or hold it down while something else plays
  push(v) { this.T = Math.min(1, this.T + v); }
  quiet(sec) { this.phase = 'calm'; this.left = Math.max(this.left, sec); }

  get busy() { const g = this.g; return !this.on || g.dying || g.state !== 'play' || !g.player.enabled || g.panel?.open; }

  update(dt) {
    const c = this.c, cfg = this.cfg;
    this._watch(dt);
    if (this.busy) { this.g.directorDread = this.T * 0.3; return; }
    this.left -= dt;
    if (this.phase === 'calm') {
      this.T += (0.05 - this.T) * dt * 0.15;
      // false calm: sometimes the strike comes just after it seemed to be over
      if (this.left <= 0 || (this._sinceStrike > 25 && Math.random() < dt * 0.004 * cfg.intensity)) {
        if (this.left > 0) { this.phase = 'strike'; } else { this.phase = 'build'; this.left = R(...cfg.build) / (0.6 + cfg.intensity * 0.6); this.cue = R(2, 5); }
      }
    } else if (this.phase === 'build') {
      this.T = Math.min(1, this.T + dt * (0.03 + cfg.intensity * 0.04));
      this.cue -= dt; if (this.cue <= 0) { this.cue = R(3, 8) * (1.3 - this.T * 0.6); this._cue(); }
      if (this.left <= 0) {
        // most build-ups resolve into nothing; the more intense the place, the more of them land
        if (Math.random() < 0.25 + cfg.intensity * 0.3) this.phase = 'strike';
        else { this._nothing(); this.phase = 'calm'; this.left = R(...cfg.calm) * 0.6; }
      }
    }
    if (this.phase === 'strike') { this._strike(); this.phase = 'calm'; this.left = R(...cfg.calm); this._sinceStrike = 0; }
    this._sinceStrike = (this._sinceStrike || 0) + dt;
    // the low bed follows tension; the director's share of dread feeds the muffling and the heartbeat
    this.a.setRumble(this.T * cfg.rumble);
    this.g.directorDread = this.T * 0.55;
  }

  // ---------------------------------------------------------------- what can happen
  _cue() {
    const a = this.a, k = this.cfg.cues[(Math.random() * this.cfg.cues.length) | 0], h = this.c.head();
    const ring = (d) => { const ang = R(0, 6.28); return new THREE.Vector3(h.x + Math.cos(ang) * d, h.y - 0.6, h.z + Math.sin(ang) * d); };
    if (k === 'distant') this.c.sfx(['moan2', 'moan4', 'c_hurt3', 'c_weird1', 'd_weird2'], ...ring(R(15, 30)).toArray(), { vol: R(0.1, 0.25), ref: 5, rate: R(0.6, 0.85) });
    else if (k === 'clicks') a.clicks(ring(R(2.5, 6)), 3 + (Math.random() * 4 | 0), 0.25);
    else if (k === 'breathEar' && this.T > 0.4) a.ear('breath', undefined, 0.12 + this.T * 0.12);
    else if (k === 'whisperEar' && this.T > 0.5) a.ear('whisper', undefined, 0.1 + this.T * 0.1);
    else if (k === 'growlFar') a.growl(ring(R(10, 22)), 0.12 + this.T * 0.1, R(1.2, 2.4));
    else if (k === 'silenceShort' && this.T > 0.6) a.silence(R(1.2, 2.2));
  }
  _nothing() { // the build simply stops: the bed drains away, and that is all
    this.T *= 0.5; if (Math.random() < 0.3) this.a.silence(R(2, 3.5));
  }
  _strike() {
    const allowed = this.cfg.strikes.filter(k => (!k.startsWith('glimpse') || this.figs.length) && (k !== 'micEcho' || this.a.micSrc));
    // weight by what has worked on this player before
    const w = {}; for (const k of allowed) w[k] = 1 + Math.min(3, (this.mem[k] || 0) * 0.5);
    const k = pickW(w), a = this.a; this.T = 1;
    if (k === 'glimpse' || k === 'glimpseClose') this._glimpse(k === 'glimpseClose' ? R(3.5, 6) : R(9, 16));
    else if (k === 'approach') { a.approach(6 + (Math.random() * 4 | 0), R(8, 12), 0.7); this.g.after(4.5, () => this.g.state === 'play' && a.ear('inhale', undefined, 0.35)); }
    else if (k === 'earGrowl') a.ear('growl', undefined, 0.4);
    else if (k === 'chorus') a.chorus(5 + (Math.random() * 5 | 0), 0.2, R(3, 5));
    else if (k === 'inhale') a.ear('inhale', undefined, 0.45);
    else if (k === 'micEcho') a.micEcho(a.earPos(Math.random() < 0.5 ? -1 : 1, 1.5, 0, 1.2), 2.2, 6);
    else if (k === 'silenceDrop') { a.silence(3.2); this.g.after(3.3, () => this.g.state === 'play' && a.ear('whisper', undefined, 0.4)); }
    this._expect(k);
  }
  // a figure at the edge of sight, behind or to the side. Look straight at it and it is gone.
  _glimpse(dist) {
    const f = this.figs[(Math.random() * this.figs.length) | 0], c = this.c, h = c.head();
    c.e.headDir(this._f); this._f.y = 0; this._f.normalize();
    const side = Math.random() < 0.5 ? -1 : 1, ang = Math.atan2(this._f.x, this._f.z) + side * R(1.6, 2.6); // out of view, off your shoulder
    const x = h.x + Math.sin(ang) * dist, z = h.z + Math.cos(ang) * dist;
    f.place(x, z, 0, c.ground ? c.ground(x, z) : h.y - 1.6); f.faceTo(h.x, h.z); f.visible = true; f.play('idle');
    if (dist < 7) this.a.ear('breath', -side, 0.3);
    let seen = 0, t = 0;
    const u = c.onUpdate(dt => {
      t += dt; const hh = c.head(); c.e.headDir(this._f); this._v.subVectors(f.pos, hh); this._v.y = 0; const l = this._v.length();
      const look = this._f.dot(this._v.normalize());
      if (look > 0.75) seen += dt; // in the middle of your view
      if (seen > 0.12 || t > 9 || this.g.dying) { f.visible = false; u.dead = true;
        if (seen > 0.12) { this.c.sfx('sting1', f.pos.x, f.pos.y + 1.6, f.pos.z, { vol: 0.12, rate: 0.6 }); } }
      else if (look > 0.3 && l > 3) f.play('idle', 0, 0.0001); // in the corner of your eye it holds perfectly still
      else f.play('idle');
    });
  }
  // ---------------------------------------------------------------- learning what works
  _expect(kind) { this.react = { kind, t: 0, yaw0: this.c.e.headYaw(), max: 0 }; }
  _watch(dt) {
    const r = this.react; if (!r) return; r.t += dt;
    let d = this.c.e.headYaw() - r.yaw0; d = Math.abs(Math.atan2(Math.sin(d), Math.cos(d))); r.max = Math.max(r.max, d);
    if (r.t > 2.5) { // a sharp turn of the head in the first seconds means it worked
      if (r.max > 1.0) { this.mem[r.kind] = (this.mem[r.kind] || 0) + 1; this.g.save?.write?.(); }
      this.react = null;
    }
  }
}
