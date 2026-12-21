// Fully synthesized, spatialized WebAudio. No samples.
export class Audio {
  constructor() { this.ctx = null; this.micLevel = 0; this.micOn = false; this.volume = 1; this._hb = 0; this.heartRate = 0; }
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const ctx = this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    this.out = ctx.createGain(); this.out.gain.value = this.volume;
    this.comp = ctx.createDynamicsCompressor(); this.comp.threshold.value = -16; this.comp.ratio.value = 6;
    this.master = ctx.createGain(); // used for "sudden silence"
    this.lp = ctx.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 20000; this.lp.Q.value = 0.5;
    this.master.connect(this.lp); this.lp.connect(this.comp); this.comp.connect(this.out);
    // a brick-wall limiter last, so nothing ever clips however much piles up at once
    this.lim = ctx.createDynamicsCompressor(); this.lim.threshold.value = -2; this.lim.knee.value = 0; this.lim.ratio.value = 20; this.lim.attack.value = 0.002; this.lim.release.value = 0.12;
    this.out.connect(this.lim); this.lim.connect(ctx.destination);
    // tinnitus: rises as it gets close
    this.tin = ctx.createOscillator(); this.tin.frequency.value = 6100; this.tinG = ctx.createGain(); this.tinG.gain.value = 0;
    this.tin.connect(this.tinG); this.tinG.connect(this.out); this.tin.start();
    // sub-audible pressure: a slow 19 Hz throb that swells with dread
    this.sub = ctx.createOscillator(); this.sub.frequency.value = 19; this.subG = ctx.createGain(); this.subG.gain.value = 0;
    this.sub.connect(this.subG); this.subG.connect(this.out); // around the compressor, so the bed never pumps the mix this.sub.start();
    // near-infrasound bed (as low as headphones really reproduce): two tones 2.5 Hz apart beat against each other,
    // under a low growl of filtered noise. Felt more than heard; silent in safe places so the body learns the difference.
    this.rumG = ctx.createGain(); this.rumG.gain.value = 0; this.rumG.connect(this.out);
    for (const f of [33, 35.5]) { const o = ctx.createOscillator(); o.frequency.value = f; const g = ctx.createGain(); g.gain.value = 0.5; o.connect(g); g.connect(this.rumG); o.start(); }    // reverb send
    this.verb = ctx.createConvolver(); this.verb.buffer = this._impulse(2.8, 2.2);
    this.verbIn = ctx.createGain(); this.verbIn.gain.value = 0.35;
    this.verbIn.connect(this.verb); this.verb.connect(this.master);
    this.dry = ctx.createGain(); this.dry.connect(this.master); this.dry.connect(this.verbIn);
    // noise
    const len = ctx.sampleRate * 2, b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.noiseBuf = b;
    { const n = ctx.createBufferSource(); n.buffer = b; n.loop = true; const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 70; f.Q.value = 2;
      const g = ctx.createGain(); g.gain.value = 1.4; n.connect(f); f.connect(g); g.connect(this.rumG); n.start(); }
    this.droneNodes = null;
  }
  _impulse(sec, decay) {
    const ctx = this.ctx, n = ctx.sampleRate * sec, b = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, decay); }
    return b;
  }
  get t() { return this.ctx ? this.ctx.currentTime : 0; }
  setVolume(v) { this.volume = v; if (this.out) this.out.gain.value = v; }
  setReverb(v) { if (this.verbIn) this.verbIn.gain.setTargetAtTime(v, this.t, 0.5); }

  updateListener(cam) {
    if (!this.ctx) return;
    const L = this.ctx.listener, e = cam.matrixWorld.elements;
    const px = e[12], py = e[13], pz = e[14];
    const fx = -e[8], fy = -e[9], fz = -e[10], ux = e[4], uy = e[5], uz = e[6];
    if (L.positionX) {
      L.positionX.value = px; L.positionY.value = py; L.positionZ.value = pz;
      L.forwardX.value = fx; L.forwardY.value = fy; L.forwardZ.value = fz;
      L.upX.value = ux; L.upY.value = uy; L.upZ.value = uz;
    } else { L.setPosition(px, py, pz); L.setOrientation(fx, fy, fz, ux, uy, uz); }
    this.listenerPos = [px, py, pz]; this.listenerFwd = [fx, fy, fz];
  }
  // destination: spatial panner at pos, or dry bus
  _dest(pos, ref = 1.2) {
    if (!pos) return this.dry;
    const L = this.listenerPos, near = !L || Math.hypot(pos.x - L[0], pos.y - L[1], pos.z - L[2]) < 6;
    const p = new PannerNode(this.ctx, { panningModel: near ? 'HRTF' : 'equalpower', distanceModel: 'inverse', refDistance: ref, maxDistance: 60, rolloffFactor: 1.2 });
    p.positionX.value = pos.x; p.positionY.value = pos.y; p.positionZ.value = pos.z;
    p.connect(this.dry); return p;
  }
  _noise(dur, at) {
    const s = this.ctx.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true;
    s.start(at, Math.random() * 1.5); s.stop(at + dur + 0.1); return s;
  }
  _env(g, at, a, peak, hold, rel) {
    g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(peak, at + a);
    g.gain.setValueAtTime(peak, at + a + hold); g.gain.exponentialRampToValueAtTime(0.0001, at + a + hold + rel);
  }
  // ---------- sounds -----------
  step(surface = 'hard', pos, vol = 1, delay = 0) {
    if (!this.ctx) return; const c = this.ctx, at = this.t + delay, dest = this._dest(pos, 1);
    const n = this._noise(0.4, at), f = c.createBiquadFilter(), g = c.createGain();
    const cfg = { hard: [900, 1.2, 0.08], carpet: [380, 0.8, 0.06], water: [600, 0.6, 0.25], wood: [500, 2, 0.1], void: [2500, 4, 0.03], tile: [1400, 1.4, 0.07] }[surface] || [800, 1, 0.08];
    f.type = 'bandpass'; f.frequency.value = cfg[0] * (0.8 + Math.random() * 0.4); f.Q.value = cfg[1];
    if (surface === 'water') { f.type = 'lowpass'; f.frequency.setValueAtTime(1800, at); f.frequency.exponentialRampToValueAtTime(300, at + 0.3); }
    n.connect(f); f.connect(g); g.connect(dest); this._env(g, at, 0.005, 0.5 * vol, 0.01, cfg[2]);
    const o = c.createOscillator(), og = c.createGain(); o.frequency.setValueAtTime(90, at); o.frequency.exponentialRampToValueAtTime(40, at + 0.12);
    o.connect(og); og.connect(dest); this._env(og, at, 0.003, 0.35 * vol, 0.01, 0.1); o.start(at); o.stop(at + 0.2);
    if (surface === 'wood' && Math.random() < 0.25) this.creak(pos, 0.4, delay + 0.05);
  }
  creak(pos, vol = 0.5, delay = 0) {
    if (!this.ctx) return; const c = this.ctx, at = this.t + delay, dest = this._dest(pos);
    const o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain(); o.type = 'sawtooth';
    const base = 70 + Math.random() * 60; o.frequency.setValueAtTime(base, at);
    for (let i = 1; i < 8; i++) o.frequency.linearRampToValueAtTime(base * (0.8 + Math.random() * 0.5), at + i * 0.08);
    f.type = 'bandpass'; f.frequency.value = 700; f.Q.value = 3; o.connect(f); f.connect(g); g.connect(dest);
    this._env(g, at, 0.05, 0.25 * vol, 0.4, 0.3); o.start(at); o.stop(at + 1);
  }
  whisper(pos, dur = 2.5, vol = 0.5) {
    if (!this.ctx) return; const c = this.ctx, at = this.t, dest = this._dest(pos, 0.6);
    const n = this._noise(dur + 0.5, at), hp = c.createBiquadFilter(), f1 = c.createBiquadFilter(), f2 = c.createBiquadFilter(), g = c.createGain();
    hp.type = 'highpass'; hp.frequency.value = 900; f1.type = 'bandpass'; f1.Q.value = 6; f2.type = 'peaking'; f2.gain.value = 12; f2.Q.value = 4;
    n.connect(hp); hp.connect(f1); f1.connect(f2); f2.connect(g); g.connect(dest);
    g.gain.setValueAtTime(0.0001, at);
    let t = at;
    while (t < at + dur) {
      const syl = 0.07 + Math.random() * 0.16;
      f1.frequency.setValueAtTime(1500 + Math.random() * 2500, t); f2.frequency.setValueAtTime(2500 + Math.random() * 3000, t);
      g.gain.linearRampToValueAtTime(vol * (0.4 + Math.random() * 0.8), t + syl * 0.3);
      g.gain.linearRampToValueAtTime(0.0001, t + syl);
      t += syl + (Math.random() < 0.2 ? 0.2 + Math.random() * 0.3 : 0.02);
    }
  }
  breath(pos, vol = 0.4, n = 3) {
    if (!this.ctx) return; const c = this.ctx; let at = this.t; const dest = this._dest(pos, 0.5);
    for (let i = 0; i < n; i++) {
      const s = this._noise(2.2, at), f = c.createBiquadFilter(), g = c.createGain();
      f.type = 'bandpass'; f.frequency.value = i % 2 ? 700 : 1100; f.Q.value = 1.5;
      s.connect(f); f.connect(g); g.connect(dest);
      g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(vol, at + 0.6); g.gain.linearRampToValueAtTime(0.0001, at + 1.4);
      at += 1.6 + Math.random() * 0.4;
    }
  }
  heartbeat(vol = 0.6) {
    if (!this.ctx) return; const c = this.ctx;
    [0, 0.28].forEach((d, i) => {
      const at = this.t + d, o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(55, at); o.frequency.exponentialRampToValueAtTime(30, at + 0.15);
      o.connect(g); g.connect(this.master); this._env(g, at, 0.01, vol * (i ? 0.6 : 1), 0.02, 0.15); o.start(at); o.stop(at + 0.3);
    });
  }
  stinger(kind = 'swell', pos) {
    if (!this.ctx) return; const c = this.ctx, at = this.t, dest = this._dest(pos);
    if (kind === 'swell') {
      const base = 55 + Math.random() * 20;
      [1, 1.059, 1.414, 2.12, 2.996].forEach(m => {
        const o = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.value = base * m;
        o.detune.setValueAtTime(0, at); o.detune.linearRampToValueAtTime(-60 + Math.random() * 120, at + 3);
        f.type = 'lowpass'; f.frequency.setValueAtTime(200, at); f.frequency.exponentialRampToValueAtTime(3000, at + 2.8);
        o.connect(f); f.connect(g); g.connect(dest);
        g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(0.09, at + 2.8); g.gain.setValueAtTime(0.0001, at + 2.85);
        o.start(at); o.stop(at + 3);
      });
    } else if (kind === 'hit') {
      const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(120, at); o.frequency.exponentialRampToValueAtTime(28, at + 0.8);
      o.connect(g); g.connect(dest); this._env(g, at, 0.005, 0.9, 0.05, 1.2); o.start(at); o.stop(at + 1.5);
      const n = this._noise(1, at), f = c.createBiquadFilter(), ng = c.createGain(); f.type = 'lowpass'; f.frequency.value = 2500;
      n.connect(f); f.connect(ng); ng.connect(dest); this._env(ng, at, 0.003, 0.5, 0.02, 0.6);
      [233, 247, 311, 349].forEach(fr => { const s = c.createOscillator(), sg = c.createGain(); s.type = 'square'; s.frequency.value = fr; s.connect(sg); sg.connect(dest); this._env(sg, at, 0.01, 0.04, 0.3, 0.8); s.start(at); s.stop(at + 1.3); });
    } else if (kind === 'low') {
      const o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.value = 31;
      o.connect(g); g.connect(dest); this._env(g, at, 1.5, 0.7, 2, 2); o.start(at); o.stop(at + 6);
    } else if (kind === 'chime') { // (the old bright chime is gone: a whisper instead)
      this.beep(1000, 0, 0.06);
    } else if (kind === 'wrong') {
      [440, 466].forEach(fr => { const o = c.createOscillator(), g = c.createGain(); o.type = 'square'; o.frequency.value = fr; o.connect(g); g.connect(dest); this._env(g, at, 0.005, 0.06, 0.3, 0.05); o.start(at); o.stop(at + 0.5); });
    }
  }
  glitch(dur = 0.6, pos) {
    if (!this.ctx) return; const c = this.ctx, dest = this._dest(pos); let at = this.t;
    while (at < this.t + dur) {
      const o = c.createOscillator(), g = c.createGain(); o.type = Math.random() < 0.5 ? 'square' : 'sawtooth';
      o.frequency.value = 80 + Math.random() * 3000; o.connect(g); g.connect(dest);
      const l = 0.01 + Math.random() * 0.05; g.gain.setValueAtTime(0.05, at); g.gain.setValueAtTime(0, at + l); o.start(at); o.stop(at + l + 0.01); at += l + Math.random() * 0.03;
    }
  }
  // UI and message cue: no tone (a bright chirp read as a cheerful game fairy). A faint ghostly whisper instead,
  // a few breathy syllables from one side, falling away. f only shades the voice: higher f, a slightly higher mouth.
  beep(f = 1000, d = 0.08, v = 0.08) {
    if (!this.ctx) return; const c = this.ctx, at = this.t, dur = 0.45 + Math.random() * 0.5;
    const n = this._noise(dur + 0.4, at), hp = c.createBiquadFilter(), bp = c.createBiquadFilter(), pk = c.createBiquadFilter(), g = c.createGain(), pan = c.createStereoPanner();
    hp.type = 'highpass'; hp.frequency.value = 700; bp.type = 'bandpass'; bp.Q.value = 4; pk.type = 'peaking'; pk.gain.value = 9; pk.Q.value = 3;
    pan.pan.value = (Math.random() < 0.5 ? -1 : 1) * (0.5 + Math.random() * 0.5);
    n.connect(hp); hp.connect(bp); bp.connect(pk); pk.connect(g); g.connect(pan); pan.connect(this.master);
    const vol = Math.min(0.06, v * 0.9), shade = Math.min(1.3, Math.max(0.8, f / 1100));
    g.gain.setValueAtTime(0.0001, at); let t = at;
    while (t < at + dur) {
      const syl = 0.06 + Math.random() * 0.12;
      bp.frequency.setValueAtTime((1300 + Math.random() * 1800) * shade, t); pk.frequency.setValueAtTime((2400 + Math.random() * 2200) * shade, t);
      g.gain.linearRampToValueAtTime(vol * (0.3 + Math.random() * 0.7) * (1 - (t - at) / dur * 0.6), t + syl * 0.35);
      g.gain.linearRampToValueAtTime(0.0001, t + syl);
      t += syl + (Math.random() < 0.25 ? 0.08 + Math.random() * 0.15 : 0.015);
    }
  }
  knock(pos, n = 3, vol = 0.8) {
    if (!this.ctx) return; for (let i = 0; i < n; i++) this.step('wood', pos, vol, i * (0.25 + Math.random() * 0.1));
  }
  slam(pos) {
    if (!this.ctx) return; const c = this.ctx, at = this.t, dest = this._dest(pos);
    const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(70, at); o.frequency.exponentialRampToValueAtTime(30, at + 0.3);
    o.connect(g); g.connect(dest); this._env(g, at, 0.002, 1, 0.02, 0.5); o.start(at); o.stop(at + 0.8);
    const n = this._noise(0.5, at), f = c.createBiquadFilter(), ng = c.createGain(); f.type = 'lowpass'; f.frequency.value = 1200;
    n.connect(f); f.connect(ng); ng.connect(dest); this._env(ng, at, 0.002, 0.7, 0.02, 0.35);
  }
  drip(pos) {
    if (!this.ctx) return; const c = this.ctx, at = this.t, dest = this._dest(pos), o = c.createOscillator(), g = c.createGain();
    o.frequency.setValueAtTime(900 + Math.random() * 600, at); o.frequency.exponentialRampToValueAtTime(2400, at + 0.05);
    o.connect(g); g.connect(dest); this._env(g, at, 0.002, 0.15, 0.005, 0.06); o.start(at); o.stop(at + 0.12);
  }
  musicBox(pos, wrong = 0) {
    if (!this.ctx) return; const c = this.ctx, dest = this._dest(pos);
    const notes = [0, 4, 7, 12, 7, 4, 0, -5, 0, 4, 7, 4];
    notes.forEach((n, i) => {
      const at = this.t + i * 0.42, o = c.createOscillator(), g = c.createGain();
      o.type = 'sine'; o.frequency.value = 523 * Math.pow(2, (n + (Math.random() < wrong ? (Math.random() < 0.5 ? 1 : -1) : 0)) / 12) * (1 - wrong * 0.03 * i / 12);
      o.connect(g); g.connect(dest); this._env(g, at, 0.003, 0.12, 0.01, 0.9); o.start(at); o.stop(at + 1.2);
    });
  }
  // persistent ambience
  drone({ base = 41, noise = 0.05, nf = 400, hum = 0, gain = 0.25 } = {}) {
    if (!this.ctx) return; this.stopDrone(); const c = this.ctx, at = this.t;
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(gain, at + 4); g.connect(this.master);
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 220; f.connect(g);
    const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 0.07; lg.gain.value = 120; lfo.connect(lg); lg.connect(f.frequency); lfo.start();
    const nodes = [lfo];
    [1, 1.498, 2.003, 0.5].forEach((m, i) => { const o = c.createOscillator(); o.type = i === 3 ? 'sine' : 'sawtooth'; o.frequency.value = base * m; o.detune.value = (Math.random() - 0.5) * 14; o.detune.linearRampToValueAtTime(-380 + (Math.random() - 0.5) * 40, c.currentTime + 1500); const og = c.createGain(); og.gain.value = i === 3 ? 0.6 : 0.2; o.connect(og); og.connect(f); o.start(); nodes.push(o); });
    const n = c.createBufferSource(); n.buffer = this.noiseBuf; n.loop = true; const nfl = c.createBiquadFilter(); nfl.type = 'bandpass'; nfl.frequency.value = nf; nfl.Q.value = 0.7;
    const ng = c.createGain(); ng.gain.value = noise * 4; n.connect(nfl); nfl.connect(ng); ng.connect(g); n.start(); nodes.push(n);
    if (hum) { const h = c.createOscillator(); h.type = 'sawtooth'; h.frequency.value = 120; const hf = c.createBiquadFilter(); hf.type = 'bandpass'; hf.frequency.value = 240; hf.Q.value = 8; const hg = c.createGain(); hg.gain.value = hum; h.connect(hf); hf.connect(hg); hg.connect(this.master); h.start(); nodes.push(h); this.humGain = hg; }
    this.droneNodes = { g, nodes };
  }
  stopDrone() {
    if (!this.droneNodes) return; const { g, nodes } = this.droneNodes, at = this.t;
    g.gain.setTargetAtTime(0.0001, at, 0.5); nodes.forEach(n => { try { n.stop(at + 2); } catch (e) { } });
    if (this.humGain) { this.humGain.gain.setTargetAtTime(0, at, 0.3); this.humGain = null; }
    this.droneNodes = null;
  }
  setHum(v) { if (this.humGain) this.humGain.gain.setTargetAtTime(v, this.t, 0.1); }
  // dread 0..1: the world muffles, the ears ring, the air thickens
  setDread(v) {
    if (!this.ctx) return; const t = this.t;
    this.lp.frequency.setTargetAtTime(18000 * Math.pow(0.03, v), t, 0.4);
    // (no tinnitus tone: a high whine reads as a game chime, not dread)
    this.subG.gain.setTargetAtTime(v * 0.35, t, 1.0);
  }
  // dry little clicks, like joints settling somewhere close
  clicks(pos, n = 4, vol = 0.35) {
    if (!this.ctx) return; const c = this.ctx, dest = this._dest(pos, 0.6); let at = this.t;
    for (let i = 0; i < n; i++) {
      const s = this._noise(0.05, at), f = c.createBiquadFilter(), g = c.createGain(); f.type = 'bandpass'; f.frequency.value = 1800 + Math.random() * 2500; f.Q.value = 9;
      s.connect(f); f.connect(g); g.connect(dest); this._env(g, at, 0.001, vol * (0.5 + Math.random() * 0.5), 0.004, 0.02);
      at += 0.04 + Math.random() * (Math.random() < 0.3 ? 0.4 : 0.09);
    }
  }
  // a long, distant, wordless voice from somewhere in the building
  distantVoice(pos, vol = 0.12) {
    if (!this.ctx) return; const c = this.ctx, at = this.t, dest = this._dest(pos, 4);
    const o = c.createOscillator(), f1 = c.createBiquadFilter(), f2 = c.createBiquadFilter(), g = c.createGain(); o.type = 'sawtooth';
    const base = 140 + Math.random() * 60; o.frequency.setValueAtTime(base, at); o.frequency.linearRampToValueAtTime(base * 0.93, at + 4); o.frequency.linearRampToValueAtTime(base * 0.8, at + 6);
    f1.type = 'bandpass'; f1.frequency.setValueAtTime(700, at); f1.frequency.linearRampToValueAtTime(400, at + 6); f1.Q.value = 6;
    f2.type = 'lowpass'; f2.frequency.value = 1200;
    o.connect(f1); f1.connect(f2); f2.connect(g); g.connect(dest);
    g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(vol, at + 2); g.gain.linearRampToValueAtTime(vol * 0.7, at + 4.5); g.gain.linearRampToValueAtTime(0.0001, at + 6.5);
    o.start(at); o.stop(at + 7);
  }
  // your own microphone, delayed and dulled, played back from behind you
  micEcho(pos, delay = 2.2, dur = 7) {
    if (!this.ctx || !this.micSrc) return; const c = this.ctx, at = this.t;
    const d = c.createDelay(5); d.delayTime.value = delay; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1600;
    const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 200;
    const g = c.createGain(); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(1.6, at + delay + 0.5); g.gain.setValueAtTime(1.6, at + delay + dur - 1); g.gain.linearRampToValueAtTime(0, at + delay + dur);
    const dest = this._dest(pos, 0.5);
    this.micSrc.connect(d); d.connect(hp); hp.connect(f); f.connect(g); g.connect(dest);
    setTimeout(() => { try { this.micSrc.disconnect(d); } catch (e) { } }, (delay + dur + 1) * 1000);
  }
  // recorded CC0 sample, optionally spatialized. name may be an array (random pick).
  // rough: wobble the loudness this many times a second (30-150 Hz), which the amygdala hears as a scream (Arnal 2015)
  play(name, pos, { vol = 1, rate = 1, loop = false, offset = 0, dur, ref = 1.2, jitter = 0.08, dry = false, rough = 0 } = {}) {
    if (!this.ctx || !this.sampleFn) return null;
    if (Array.isArray(name)) name = name[(Math.random() * name.length) | 0];
    const buf = this.sampleFn(name); if (!buf) return null;
    const vo = name.startsWith('vo_'); this.live = this.live || 0;
    if (!vo && !loop && this.live >= 10) return null;
    const c = this.ctx, s = c.createBufferSource(), g = c.createGain();
    if (!loop) { this.live++; s.onended = () => { this.live--; try { g.disconnect(); } catch (e) { } }; }
    s.buffer = buf; s.loop = loop; s.playbackRate.value = rate * (1 + (Math.random() - 0.5) * jitter);
    g.gain.value = vol; s.connect(g);
    // every demon voice and scream is made rough; ordinary voices (vo_) and the world stay clean, so roughness means danger
    if (rough === 0 && /^(d_|c_scream|scream|c_troll|c_howl|c_barking|c_weird)/.test(name)) rough = 45 + Math.random() * 70;
    let out = g; if (rough) out = this._rough(g, rough, loop ? 600 : (buf.duration / (rate || 1)) + 0.5, 0.7);
    out.connect(pos ? this._dest(pos, ref) : (dry ? this.master : this.dry));
    s.start(this.t, offset, dur); const h = { src: s, gain: g, stop: (f = 0.3) => { g.gain.setTargetAtTime(0, this.t, f / 3); try { s.stop(this.t + f); } catch (e) { } } };
    return h;
  }
  // amplitude roughness: node -> gain whose level swings at hz. Returns the output node.
  _rough(node, hz = 70, life = 10, depth = 0.85) {
    const c = this.ctx, am = c.createGain(), o = c.createOscillator(), d = c.createGain();
    am.gain.value = 1 - depth / 2; o.frequency.value = hz * (0.9 + Math.random() * 0.2); d.gain.value = depth / 2;
    o.connect(d); d.connect(am.gain); node.connect(am); o.start(); o.stop(this.t + life); return am;
  }
  // the heart monitor beside the bed
  monitorBeep() { if (!this.ctx) return; const c = this.ctx, at = this.t, o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.value = 960; o.connect(g); g.connect(this.master); g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(0.07, at + 0.01); g.gain.setValueAtTime(0.07, at + 0.11); g.gain.linearRampToValueAtTime(0.0001, at + 0.14); o.start(at); o.stop(at + 0.2); }
  flatline(on) {
    if (this._flat) { try { this._flat.o.stop(this.t + 0.05); } catch (e) { } this._flat = null; }
    if (!on || !this.ctx) return; const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.value = 960; o.connect(g); g.connect(this.master); g.gain.setValueAtTime(0.0001, this.t); g.gain.linearRampToValueAtTime(0.06, this.t + 0.02); o.start(); this._flat = { o, g };
  }
  setRumble(v) { if (this.rumG) this.rumG.gain.setTargetAtTime(Math.max(0, Math.min(1, v)) * 0.3, this.t, 1.5); }
  // a point beside your head: side -1 left, 1 right; back > 0 behind you. Follows where you are when it starts.
  earPos(side = 1, back = 0.15, up = 0, dist = 0.25) {
    const L = this.listenerPos || [0, 1.6, 0], F = this.listenerFwd || [0, 0, -1];
    const fl = Math.hypot(F[0], F[2]) || 1, fx = F[0] / fl, fz = F[2] / fl, rx = -fz, rz = fx; // right = forward x up
    return { x: L[0] + (rx * side - fx * back) * dist / Math.hypot(1, back), y: L[1] + up, z: L[2] + (rz * side - fz * back) * dist / Math.hypot(1, back) };
  }
  // something at your ear: 'whisper' | 'breath' | 'inhale' | 'click' | 'wet' | 'growl'
  ear(kind = 'whisper', side = Math.random() < 0.5 ? -1 : 1, vol = 0.3) {
    if (!this.ctx) return; const p = this.earPos(side, 0.3 + Math.random() * 0.6, Math.random() * 0.08 - 0.02);
    if (kind === 'whisper') this.whisper(p, 1.2 + Math.random() * 1.6, vol);
    else if (kind === 'breath') this.breath(p, vol, 1 + (Math.random() * 2 | 0));
    else if (kind === 'inhale') this.inhale(p, vol);
    else if (kind === 'click') this.clicks(p, 3 + (Math.random() * 4 | 0), vol * 0.8);
    else if (kind === 'wet') this.play(['wet1', 'wet3', 'squish2', 'squish5'], p, { vol: vol * 0.7, ref: 0.4, rate: 0.8 + Math.random() * 0.3 });
    else if (kind === 'growl') this.growl(p, vol, 1.4);
  }
  // one long, slow intake of breath, very close
  inhale(pos, vol = 0.3) {
    if (!this.ctx) return; const c = this.ctx, at = this.t, dest = this._dest(pos, 0.4);
    const s = this._noise(2.4, at), f = c.createBiquadFilter(), g = c.createGain(); f.type = 'bandpass'; f.Q.value = 2;
    f.frequency.setValueAtTime(600, at); f.frequency.linearRampToValueAtTime(1500, at + 1.8);
    s.connect(f); f.connect(g); g.connect(dest);
    g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(vol, at + 1.6); g.gain.linearRampToValueAtTime(0.0001, at + 2.1);
  }
  // a low voice with no words: a throat through two formants, made rough. Not a sample, so never the same twice.
  growl(pos, vol = 0.35, dur = 1.6) {
    if (!this.ctx) return; const c = this.ctx, at = this.t, dest = this._dest(pos, 0.8);
    const o = c.createOscillator(), o2 = c.createOscillator(), f1 = c.createBiquadFilter(), f2 = c.createBiquadFilter(), g = c.createGain();
    const base = 55 + Math.random() * 35; o.type = 'sawtooth'; o2.type = 'sawtooth';
    o.frequency.setValueAtTime(base, at); o.frequency.linearRampToValueAtTime(base * (0.75 + Math.random() * 0.2), at + dur);
    o2.frequency.setValueAtTime(base * 1.51, at); o2.frequency.linearRampToValueAtTime(base * 1.13, at + dur); // a second, wrong voice under it
    f1.type = 'bandpass'; f1.frequency.setValueAtTime(380 + Math.random() * 200, at); f1.frequency.linearRampToValueAtTime(260, at + dur); f1.Q.value = 5;
    f2.type = 'bandpass'; f2.frequency.value = 900 + Math.random() * 400; f2.Q.value = 7;
    const n = this._noise(dur + 0.3, at), nf = c.createBiquadFilter(); nf.type = 'bandpass'; nf.frequency.value = 500; nf.Q.value = 1; n.connect(nf); nf.connect(f1);
    o.connect(f1); o2.connect(f1); o.connect(f2); f1.connect(g); f2.connect(g);
    this._rough(g, 40 + Math.random() * 60, dur + 1).connect(dest);
    g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(vol, at + 0.25); g.gain.setValueAtTime(vol, at + dur - 0.4); g.gain.linearRampToValueAtTime(0.0001, at + dur);
    o.start(at); o2.start(at); o.stop(at + dur + 0.1); o2.stop(at + dur + 0.1);
  }
  // many whispering at once, all around and close: "for we are many"
  chorus(n = 6, vol = 0.18, dur = 4) {
    if (!this.ctx) return;
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + Math.random() * 0.5, d = 0.6 + Math.random() * 1.6, L = this.listenerPos || [0, 1.6, 0];
      const p = { x: L[0] + Math.cos(a) * d, y: L[1] - 0.3 + Math.random() * 0.6, z: L[2] + Math.sin(a) * d };
      setTimeout(() => this.whisper(p, dur * (0.6 + Math.random() * 0.4), vol * (0.6 + Math.random() * 0.6)), Math.random() * 900); }
  }
  // footsteps coming up behind you, then stopping
  approach(steps = 6, from = 9, vol = 0.6) {
    if (!this.ctx) return; const L = this.listenerPos || [0, 1.6, 0], F = this.listenerFwd || [0, 0, -1], fl = Math.hypot(F[0], F[2]) || 1, side = (Math.random() - 0.5) * 0.6;
    for (let i = 0; i < steps; i++) { const d = from * (1 - i / steps) + 1.2, x = L[0] - F[0] / fl * d + side * d * 0.3, z = L[2] - F[2] / fl * d;
      this.step('hard', { x, y: L[1] - 1.55, z }, vol * (0.5 + i / steps * 0.7), i * (0.62 - i * 0.02)); }
  }
  ambience(name, vol = 0.5) { if (this.ambH) this.ambH.stop(2); this.ambH = name ? this.play(name, null, { vol, loop: true, jitter: 0, dry: true }) : null; }
  // daylight: birds outside the window
  birds(on) {
    if (this.birdT) { clearInterval(this.birdT); this.birdT = null; }
    if (!on || !this.ctx) return;
    this.birdT = setInterval(() => {
      if (!this.ctx || this.ctx.state !== 'running' || Math.random() < 0.4) return;
      const c = this.ctx, at = this.t, n = 2 + (Math.random() * 5 | 0), base = 2600 + Math.random() * 2200, pos = { x: (Math.random() - 0.5) * 40, y: 4, z: (Math.random() - 0.5) * 40 };
      const dest = this._dest(pos, 6);
      for (let i = 0; i < n; i++) { const o = c.createOscillator(), g = c.createGain(), t = at + i * (0.09 + Math.random() * 0.05); o.frequency.setValueAtTime(base, t); o.frequency.exponentialRampToValueAtTime(base * (1.2 + Math.random() * 0.4), t + 0.05); o.connect(g); g.connect(dest); this._env(g, t, 0.005, 0.05, 0.02, 0.05); o.start(t); o.stop(t + 0.12); }
    }, 900);
  }
  // flies over meat
  flies(pos, vol = 0.12) {
    if (!this.ctx) return null; const c = this.ctx, n = c.createBufferSource(); n.buffer = this.noiseBuf; n.loop = true;
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 230; f.Q.value = 6; const g = c.createGain(); g.gain.value = vol;
    const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 7; lg.gain.value = 80; lfo.connect(lg); lg.connect(f.frequency); lfo.start();
    n.connect(f); f.connect(g); g.connect(this._dest(pos, 1)); n.start(); return { stop: () => { try { n.stop(); lfo.stop(); } catch (e) { } } };
  }
  silence(sec = 3) {
    if (!this.ctx) return; const g = this.master.gain, at = this.t;
    g.cancelScheduledValues(at); g.setValueAtTime(g.value, at); g.linearRampToValueAtTime(0.0001, at + 0.04);
    g.setValueAtTime(0.0001, at + sec); g.linearRampToValueAtTime(1, at + sec + 1.5);
  }
  tick(dt) {
    if (!this.ctx) return;
    if (this.heartRate > 0) { this._hb -= dt; if (this._hb <= 0) { this.heartbeat(0.25 + this.heartRate * 0.5); this._hb = 60 / (60 + this.heartRate * 80); } }
    if (this.micOn && this.analyser) {
      this.analyser.getFloatTimeDomainData(this.micData); let s = 0;
      for (let i = 0; i < this.micData.length; i++) s += this.micData[i] * this.micData[i];
      const rms = Math.sqrt(s / this.micData.length);
      const lvl = Math.min(1, Math.max(0, (rms - 0.008) * 12));
      this.micLevel += (lvl - this.micLevel) * Math.min(1, dt * (lvl > this.micLevel ? 8 : 1.5));
    }
  }
  async enableMic() {
    this.init();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      const src = this.ctx.createMediaStreamSource(stream);
      this.analyser = this.ctx.createAnalyser(); this.analyser.fftSize = 1024; this.micData = new Float32Array(1024);
      src.connect(this.analyser); this.micSrc = src; this.micStream = stream; this.micOn = true; return true;
    } catch (e) { this.micOn = false; return false; }
  }
  disableMic() { if (this.micStream) this.micStream.getTracks().forEach(t => t.stop()); this.micOn = false; this.micLevel = 0; }
}
