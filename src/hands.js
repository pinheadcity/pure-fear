// Your own hands in VR, in place of the controllers: real skinned hands (WebXR input profiles "generic-hand",
// MIT) that hold the controller the way you do. Grip closes the last three fingers, the trigger curls the index,
// and the thumb rests on the buttons when you touch them. The skin is yours: grey, cold, dirt in the creases.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const FINGERS = ['thumb', 'index-finger', 'middle-finger', 'ring-finger', 'pinky-finger'];
const chain = f => f === 'thumb' ? ['thumb-metacarpal', 'thumb-phalanx-proximal', 'thumb-phalanx-distal', 'thumb-tip']
  : [f + '-metacarpal', f + '-phalanx-proximal', f + '-phalanx-intermediate', f + '-phalanx-distal', f + '-tip'];
// curl per joint at "open" (relaxed on the controller) and "closed" (a fist round the handle)
const OPEN = { thumb: [0.15, 0.2, 0.2], 'index-finger': [0.35, 0.45, 0.3], 'middle-finger': [0.5, 0.6, 0.4], 'ring-finger': [0.55, 0.65, 0.4], 'pinky-finger': [0.6, 0.65, 0.4] };
const SHUT = { thumb: [0.35, 0.45, 0.5], 'index-finger': [0.9, 1.3, 0.9], 'middle-finger': [1.0, 1.3, 0.9], 'ring-finger': [1.05, 1.3, 0.9], 'pinky-finger': [1.1, 1.3, 0.9] };

let skinMat = null;
function deadSkin() {
  if (skinMat) return skinMat;
  // pale and grey, blotched, darker at the knuckles and fingertips (object-space noise: the model has no UVs)
  const m = new THREE.MeshStandardMaterial({ color: 0x8f7a70, roughness: 0.62, metalness: 0 });
  m.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOP = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vOP;
      float h3(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
        return mix(mix(mix(h3(i), h3(i+vec3(1,0,0)), f.x), mix(h3(i+vec3(0,1,0)), h3(i+vec3(1,1,0)), f.x), f.y),
                   mix(mix(h3(i+vec3(0,0,1)), h3(i+vec3(1,0,1)), f.x), mix(h3(i+vec3(0,1,1)), h3(i+vec3(1,1,1)), f.x), f.y), f.z); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float blot = n3(vOP * 90.0) * 0.6 + n3(vOP * 260.0) * 0.4;
        float tips = smoothstep(-0.06, -0.12, vOP.y);          // toward the fingertips
        diffuseColor.rgb *= mix(vec3(1.0), vec3(0.62, 0.55, 0.55), smoothstep(0.45, 0.85, blot) * 0.6);   // mottled
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.34, 0.27, 0.26), tips * 0.45);                  // dirt and cold at the tips
        diffuseColor.rgb *= 0.9 + 0.2 * n3(vOP * 600.0);
        diffuseColor.rgb *= 1.0 - smoothstep(0.035, 0.06, vOP.y) * 0.92;                              // the wrist fades into your sleeve, into dark`);
  };
  return skinMat = m;
}

export class Hands {
  constructor() { this.models = {}; this.ready = false; }
  load(base = 'assets/hands/') {
    const L = new GLTFLoader();
    return Promise.all(['left', 'right'].map(s => L.loadAsync(base + s + '.glb').then(g => { this.models[s] = g.scene; })))
      .then(() => { this.ready = true; }).catch(e => console.warn('hands', e));
  }
  // a hand for one side, to put inside that controller's grip space
  make(side) {
    const src = this.models[side]; if (!src) return null;
    const root = src.clone(true), bones = {};
    root.traverse(o => { if (o.isBone) { bones[o.name] = o; o.userData.p0 = o.position.clone(); o.userData.q0 = o.quaternion.clone(); }
      if (o.isSkinnedMesh) { o.material = deadSkin(); o.frustumCulled = false; o.castShadow = false; o.receiveShadow = false; } });
    // SkeletonUtils-free clone: rebind the skinned mesh to the cloned bones
    root.traverse(o => { if (o.isSkinnedMesh) { const sk = o.skeleton; o.bind(new THREE.Skeleton(sk.bones.map(b => bones[b.name] || b), sk.boneInverses), o.bindMatrix); } });
    const h = { root, bones, grip: 0, trig: 0, thumb: 0, _ax: new THREE.Vector3(), _q: new THREE.Quaternion() };
    this.pose(h, 0, 0, 0); return h;
  }
  // grip, trigger: 0..1. thumb: 0 up off the controller, 1 down on the buttons
  pose(h, grip, trig, thumb) {
    const B = h.bones;
    for (const b of Object.values(B)) { b.position.copy(b.userData.p0); b.quaternion.copy(b.userData.q0); }
    for (const f of FINGERS) {
      const k = f === 'thumb' ? thumb : f === 'index-finger' ? trig : grip, ch = chain(f).map(n => B[n]); if (ch.some(b => !b)) continue;
      const start = f === 'thumb' ? 0 : 1;
      for (let j = start; j < ch.length - 1; j++) {
        const a = OPEN[f][j - start] + (SHUT[f][j - start] - OPEN[f][j - start]) * k; if (!a) continue;
        const J = ch[j]; h._ax.set(1, 0, 0).applyQuaternion(J.quaternion); h._q.setFromAxisAngle(h._ax, -a);
        for (let m = j + 1; m < ch.length; m++) { const b = ch[m]; b.position.sub(J.position).applyQuaternion(h._q).add(J.position); b.quaternion.premultiply(h._q); }
        J.quaternion.premultiply(h._q);
      }
    }
  }
  // follow the controller's buttons, smoothly
  update(h, gp, dt) {
    if (!h) return;
    const v = i => gp && gp.buttons[i] ? (gp.buttons[i].value || (gp.buttons[i].pressed ? 1 : 0)) : 0;
    const touched = i => !!(gp && gp.buttons[i] && (gp.buttons[i].touched || gp.buttons[i].pressed));
    const k = Math.min(1, dt * 18), th = touched(3) || touched(4) || touched(5) || touched(6) ? 1 : 0;
    // a resting finger on the trigger is half curled already
    const tg = Math.max(v(0), touched(0) ? 0.25 : 0);
    h.grip += (v(1) - h.grip) * k; h.trig += (tg - h.trig) * k; h.thumb += (th - h.thumb) * k;
    if (Math.abs(h.grip - h._g) + Math.abs(h.trig - h._t) + Math.abs(h.thumb - h._th) < 0.002) return;
    h._g = h.grip; h._t = h.trig; h._th = h.thumb;
    this.pose(h, h.grip, h.trig, h.thumb);
  }
}
