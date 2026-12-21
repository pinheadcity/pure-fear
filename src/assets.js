// Asset loading: CC0 photo textures, CC0 prop models, rigged characters, recorded sounds.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

const texLoader = new THREE.TextureLoader();
const gltfLoader = new GLTFLoader();
import { VO_IDS } from './lines.js';
export const CHARS = ['mama', 'doll', 'dale', 'victim'];
// AI-made demon bodies (see docs/DEMON-PROMPTS.md); any that are missing are skipped and the old figures stand in
const DEMON_IDS = ['damned', 'gadarene', 'watcher', 'locust', 'legion'];
// real rigged bodies (see bodies.js)
const BODY_FILES = ['flayed', 'mottled', 'zombie', 'crawler', 'demon', 'runner', 'pask', 'spike', 'nurse'];
const ROUGH = new Set(['decrepit_wallpaper', 'dirty_tiles', 'dirty_concrete', 'rusty_metal_02', 'rusty_corrugated_iron', 'wood_planks_dirt', 'weathered_planks', 'worn_cracked_plaster', 'dirt_floor', 'muddy_tracks', 'dirty_carpet', 'metal_grate_rusty', 'wood_peeling_paint_weathered', 'peeling_painted_wall', 'denim_fabric', 'brown_leather']);
const texCache = new Map(), matCache = new Map(), gltfCache = new Map(), sndCache = new Map();

export const SOUNDS = [
  'amb1', 'breath1', 'scream1', 'creak1', 'sting1', 'sting2', 'rip1',
  ...[1, 2, 3, 4, 5, 6].map(i => 'step' + i), ...[1, 2, 3, 4, 5, 6, 7, 8].map(i => 'wet' + i), ...[1, 2, 3, 4, 5, 6, 7, 8].map(i => 'thud' + i),
  ...[1, 2, 3, 4, 5, 6, 7, 8].map(i => 'door' + i), ...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(i => 'meat' + i), ...[1, 2, 3, 4, 5, 6, 7].map(i => 'squish' + i),
  ...[1, 2, 3, 4, 5].map(i => 'moan' + i),
  'c_breath', 'c_snore', 'c_scream1', 'c_scream2', 'c_hurt2', 'c_hurt3', 'c_hurt4', 'c_hurt5', 'c_cough1', 'c_cough2', 'c_cough3',
  'c_grunt1', 'c_grunt3', 'c_grunt4', 'c_grunt5', 'c_eat1', 'c_eat2', 'c_eat3', 'c_eat4', 'c_troll1', 'c_troll2', 'c_troll3',
  'c_barking1', 'c_barking2', 'c_howl', 'c_nose', 'c_spit1', 'c_weird1', 'c_weird3',
  'd_roar1', 'd_roar2', 'd_roar3', 'd_monster1', 'd_monster4', 'd_monster6', 'd_howl', 'd_weird2', 'd_weird4',
];
export const MODELS = []; // the old scanned props (assets/mdl) are no longer used by the chapters
// real furniture and objects (Poly Haven, CC0), packed by tools/gltf2glb.py into assets/props
export const PROPS = ['old_bed_frame', 'wheelchair_01', 'medical_box', 'worn_metal_rack', 'hanging_industrial_lamp', 'painted_wooden_nightstand', 'wall_clock'];

// photo-scanned PBR surface. size = metres per texture repeat
export function surf(name, { size = 2, color = 0xffffff, rough = 0.92, metal = 0, normal = 1 } = {}) {
  const key = name + size + color + rough + metal;
  if (matCache.has(key)) return matCache.get(key);
  const load = (suf, srgb) => {
    const k = name + suf; if (texCache.has(k)) return texCache.get(k);
    const t = texLoader.load(`assets/tex/${name}_${suf}.jpg`); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace; texCache.set(k, t); return t;
  };
  const m = new THREE.MeshStandardMaterial({ map: load('d', true), normalMap: load('n', false), roughnessMap: ROUGH.has(name) ? load('r', false) : null, color, roughness: ROUGH.has(name) ? 1 : rough, metalness: metal });
  m.normalScale.set(normal, normal);
  m.userData.uvScale = size;
  matCache.set(key, m);
  return m;
}

export async function loadModels(onProgress) {
  let n = 0; const all = [...MODELS, 'Xbot', 'XbotLow', ...CHARS, ...DEMON_IDS, ...PROPS, ...BODY_FILES.map(b => 'b:' + b)];
  await Promise.all(all.map(name => gltfLoader.loadAsync(name.startsWith('b:') ? `assets/bodies/${name.slice(2)}.glb` : CHARS.includes(name) || DEMON_IDS.includes(name) ? `assets/chars/${name}.glb` : PROPS.includes(name) ? `assets/props/${name}.glb` : `assets/mdl/${name}.glb`).then(g => {
    g.scene.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    gltfCache.set(name, g); onProgress && onProgress(++n / all.length);
  }).catch(e => console.warn('model', name, e))));
}
// a static prop instance (geometry/materials shared)
export function prop(name, scale = 1) {
  const g = gltfCache.get(name); if (!g) return new THREE.Group();
  const o = g.scene.clone(true); o.scale.setScalar(scale);
  o.traverse(c => { if (c.isMesh) c.userData.shared = true; });
  return o;
}
// a rigged, animated person
export function character(name) {
  const g = gltfCache.get(name);
  const root = SkeletonUtils.clone(g.scene);
  root.traverse(o => { if (o.isMesh || o.isSkinnedMesh) { o.frustumCulled = false; o.userData.shared = true; } });
  const mixer = new THREE.AnimationMixer(root);
  const actions = {}; for (const clip of g.animations) actions[clip.name] = mixer.clipAction(clip);
  return { root, mixer, actions, bone: n => root.getObjectByName('mixamorig' + n) || root.getObjectByName('mixamorig:' + n) };
}

export async function loadSounds(ctx, onProgress) {
  let n = 0; const all = [...SOUNDS, ...VO_IDS.map(i => 'vo_' + i)];
  await Promise.all(all.map(name => fetch(name.startsWith('vo_') ? `assets/vo/${name.slice(3)}.ogg` : `assets/snd/${name}.ogg`).then(r => r.arrayBuffer()).then(b => ctx.decodeAudioData(b)).then(buf => { sndCache.set(name, buf); onProgress && onProgress(++n / all.length); }).catch(e => console.warn('snd', name, e))));
}
export function sound(name) { return sndCache.get(name); }
export const gltf = name => gltfCache.get(name);
