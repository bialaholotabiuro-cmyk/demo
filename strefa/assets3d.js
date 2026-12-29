// STREFARZ 3D (Alpha v0.6) — Real .glb Asset Manager & Skeletal AnimationMixer Controller
import * as THREE from './lib/three.module.min.js?v=0.6.3';
import { GLTFLoader } from './lib/loaders/GLTFLoader.js?v=0.6.3';
import * as SkeletonUtils from './lib/utils/SkeletonUtils.js?v=0.6.3';
import * as BufferGeometryUtils from './lib/utils/BufferGeometryUtils.js?v=0.6.3';
import { retargetClips } from './retarget3d.js?v=0.6.3';

const MODEL_BASE = './assets/models/';

// Target world heights (meters) & dark post-apo material grading for Diablo 3 / STALKER atmosphere
const MODEL_SPECS = {
  // Shared hero skeletal animation clips (CharacterArmature)
  hero_anims:        { file: 'hero_anims.glb',       targetH: 1.85, rotY: 0, darken: 1.0,  isAnimOnly: true },

  // 5 Playable Hero Classes (Quaternius modular men, same skeleton family as hero_anims)
  hero_szturmowiec:  { file: 'hero_szturmowiec.glb', targetH: 2.35, rotY: 0, darken: 0.95, accent: 0x38bdf8 },
  hero_zwiadowca:    { file: 'hero_zwiadowca.glb',   targetH: 2.30, rotY: 0, darken: 0.94, accent: 0x4ade80 },
  hero_technik:      { file: 'hero_technik.glb',     targetH: 2.32, rotY: 0, darken: 0.95, accent: 0xfbbf24 },
  hero_anomalista:   { file: 'hero_anomalista.glb',  targetH: 2.35, rotY: 0, darken: 0.96, accent: 0xc084fc },
  hero_chemik:       { file: 'hero_chemik.glb',      targetH: 2.32, rotY: 0, darken: 0.95, accent: 0xa3e635 },

  // Enemies
  enemy_ogar:        { file: 'enemy_ogar.glb',       targetH: 1.35, rotY: 0, darken: 1.15, tint: 0x806b58, tintAmt: 0.40, lift: 0.08 }, // Ślepy Ogar — wolf
  enemy_maruder:     { file: 'hero_chemik.glb',      targetH: 2.30, rotY: 0, darken: 0.92, tint: 0x6b4b3b, tintAmt: 0.18, humanoid: true, armed: true, lift: 0.07 }, // Maruder — uzbrojony Punk
  enemy_monter:      { file: 'hero_technik.glb',     targetH: 2.72, rotY: 0, darken: 0.65, tint: 0x52646a, tintAmt: 0.62, skin: 0x7d9695, width: 1.30, humanoid: true, lift: 0.08 }, // Monter — zarażony robotnik
  enemy_skoczek:     { file: 'enemy_spider.glb',     targetH: 0, fitW: 2.35, rotY: 0, darken: 1.0, tint: 0x6d5448, tintAmt: 0.50, lift: 0.12 }, // Skoczek — pająk

  // Side Bosses & Act 1 Boss
  boss_rzeznik:      { file: 'hero_technik.glb',     targetH: 3.40, rotY: 0, darken: 0.62, tint: 0x74483f, tintAmt: 0.60, skin: 0x8e7770, width: 1.28, humanoid: true, lift: 0.08 },
  boss_wezel:        { file: 'boss_wezel.glb',       targetH: 2.70, rotY: 0, darken: 0.55, tint: 0x3d5566, tintAmt: 0.45 },
  boss_widmo:        { file: 'hero_zwiadowca.glb',   targetH: 3.05, rotY: 0, darken: 0.65, tint: 0x655c78, tintAmt: 0.50, skin: 0x87908e, humanoid: true, lift: 0.08 },
  boss_krab7:        { file: 'boss_krab7.glb',       targetH: 3.85, rotY: 0, darken: 0.50, tint: 0x5a4a42, tintAmt: 0.40 },

  // Props
  prop_bonfire:      { file: 'prop_bonfire.glb',     targetH: 0.95, rotY: 0, darken: 0.75 },
  prop_chest:        { file: 'prop_crate_mil.glb',   targetH: 0.0,  fitW: 1.45, rotY: 0, darken: 0.80, keepHalf: '_b' },
  prop_barrel:       { file: 'prop_barrel_ph.glb',   targetH: 1.08, rotY: 0, darken: 0.62, tint: 0x5c5a50, tintAmt: 0.35 },
  prop_tree1:        { file: 'prop_tree1.glb',       targetH: 5.20, rotY: 0, darken: 0.55 },
  prop_tree2:        { file: 'prop_tree2.glb',       targetH: 4.80, rotY: 0, darken: 0.55 },
  prop_car:          { file: 'prop_car_covered.glb', targetH: 0.0,  fitW: 4.3, rotY: 0, darken: 0.70 },
  prop_lamp:         { file: 'prop_lamp_ph.glb',     targetH: 4.40, rotY: 0, darken: 0.70 },
  prop_rock_a:       { file: 'prop_rock_a.glb',      targetH: 1.0,  rotY: 0, darken: 0.80 },
  prop_rock_b:       { file: 'prop_rock_b.glb',      targetH: 1.0,  rotY: 0, darken: 0.80 },
  prop_rock_moss:    { file: 'prop_rock_moss.glb',   targetH: 1.0,  rotY: 0, darken: 0.80 },
  prop_rifle:        { file: 'prop_rifle.glb',       targetH: 0.0,  rotY: 0, darken: 0.75 }
};

// Assets the gameplay level needs before it is considered fully dressed.
export const LEVEL_ASSET_KEYS = [
  'prop_bonfire', 'prop_car', 'prop_lamp', 'prop_tree1', 'prop_tree2', 'prop_barrel', 'prop_chest',
  'prop_rock_a', 'prop_rock_b', 'prop_rock_moss', 'prop_rifle',
  'enemy_ogar', 'enemy_maruder', 'enemy_monter', 'enemy_skoczek',
  'boss_wezel', 'boss_krab7'
];


function applyDesat(m, spec) {
  if (!m || !spec || !spec.desat) return;
  const amt = spec.desat;
  const mul = spec.desatMul ?? 0.7;
  m.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      {
        float gL = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(gL) * vec3(1.05, 0.98, 0.86), ${amt.toFixed(2)});
        diffuseColor.rgb *= ${mul.toFixed(2)};
      }`);
  };
  m.customProgramCacheKey = () => 'desat_' + amt + '_' + mul;
  m.needsUpdate = true;
}
function findClip(clips, patterns) {
  if (!clips || !clips.length) return null;
  for (const pat of patterns) {
    const re = new RegExp(pat, 'i');
    const hit = clips.find(c => re.test(c.name));
    if (hit) return hit;
  }
  return null;
}

// Drop animation tracks that target nodes missing on this rig (e.g. "Body", "PT.L" from the
// animation donor file) so the mixer does not spam warnings.
function filterClipsFor(root, clips) {
  const names = new Set();
  root.traverse(o => { if (o.name) names.add(o.name); });
  return clips.map(c => {
    const tracks = c.tracks.filter(t => {
      const dot = t.name.lastIndexOf('.');
      const node = THREE.PropertyBinding.parseTrackName(t.name).nodeName;
      return names.has(node);
    });
    return new THREE.AnimationClip(c.name, c.duration, tracks);
  });
}

function specIsHuman(spec) { return !!(spec && spec.width); }

// Merge skinned parts that share one skeleton into a single draw, baking each part colour into vertex colours.
function mergeSkinnedParts(root) {
  const parts = [];
  root.traverse(o => {
    if (o.isSkinnedMesh && !Array.isArray(o.material) && o.material && o.material.isMeshStandardMaterial && !o.material.map && !o.material.transparent && o.geometry.index) parts.push(o);
  });
  if (parts.length < 2) return;
  const base = parts[0];
  const same = parts.every(m => m.skeleton.bones.length === base.skeleton.bones.length
    && m.skeleton.bones.every((b, i) => b === base.skeleton.bones[i])
    && m.bindMatrix.equals(base.bindMatrix)
    && m.matrixWorld.equals(base.matrixWorld));
  if (!same) return;
  const geos = [];
  let rough = 0;
  for (const m of parts) {
    const g = m.geometry.clone();
    for (const name of Object.keys(g.attributes)) {
      if (!['position', 'normal', 'uv', 'skinIndex', 'skinWeight'].includes(name)) g.deleteAttribute(name);
    }
    if (!g.attributes.uv) {
      const n = g.attributes.position.count;
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    }
    const n = g.attributes.position.count;
    const col = new Float32Array(n * 3);
    const c = m.material.color;
    for (let i = 0; i < n; i++) { col[i*3] = c.r; col[i*3+1] = c.g; col[i*3+2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geos.push(g);
    rough += m.material.roughness;
  }
  const merged = BufferGeometryUtils.mergeGeometries(geos, false);
  if (!merged) return;
  const mat = base.material.clone();
  mat.color.setRGB(1, 1, 1);
  mat.vertexColors = true;
  mat.roughness = rough / parts.length;
  const mesh = new THREE.SkinnedMesh(merged, mat);
  mesh.name = 'merged_body';
  mesh.castShadow = parts.some(m => m.castShadow);
  mesh.receiveShadow = parts.some(m => m.receiveShadow);
  base.parent.add(mesh);
  mesh.position.copy(base.position);
  mesh.quaternion.copy(base.quaternion);
  mesh.scale.copy(base.scale);
  mesh.updateMatrix();
  mesh.bind(base.skeleton, base.bindMatrix);
  for (const m of parts) m.parent.remove(m);
}

class GLBAssetManager {
  constructor() {
    this.loader = new GLTFLoader();
    this.cache = new Map();       // key -> entry
    this.failed = new Set();
    this.pending = new Map();     // key -> Promise
    this.heroClips = [];
    this.onAssetReady = null;
    this._queue = [];
    this._active = 0;
    this._maxConcurrent = 6;
  }

  isLoaded(key) { return this.cache.has(key); }
  isSettled(key) { return this.cache.has(key) || this.failed.has(key); }
  hasHeroAnims() { return this.heroClips.length > 0; }
  allSettled(keys) { return keys.every(k => this.isSettled(k)); }

  _pump() {
    while (this._active < this._maxConcurrent && this._queue.length) {
      const job = this._queue.shift();
      this._active++;
      job(() => { this._active--; this._pump(); });
    }
  }

  load(key) {
    if (this.cache.has(key)) return Promise.resolve(this.cache.get(key));
    if (this.pending.has(key)) return this.pending.get(key);
    const spec = MODEL_SPECS[key];
    if (!spec) return Promise.resolve(null);

    const p = new Promise((resolve) => {
      const start = (done) => {
        this.loader.load(
          MODEL_BASE + spec.file,
          (gltf) => {
            try {
              const entry = this._prepare(key, spec, gltf);
              this.cache.set(key, entry);
              if (key === 'hero_anims') { this.heroClips = entry.animations; this.donorScene = entry.scene; }
              if (this.onAssetReady) this.onAssetReady(key);
              resolve(entry);
            } catch (e) {
              console.warn('[assets3d] prepare failed', key, e);
              this.failed.add(key);
              resolve(null);
            }
            done();
          },
          undefined,
          (err) => {
            console.warn('[assets3d] Failed to load', key, err);
            this.failed.add(key);
            resolve(null);
            done();
          }
        );
      };
      this._queue.push(start);
      this._pump();
    });
    this.pending.set(key, p);
    return p;
  }

  _prepare(key, spec, gltf) {
    const root = gltf.scene;
    // Military crate pack contains two crates side by side: drop variant "_b".
    if (spec.keepHalf) {
      const drop = [];
      root.traverse(o => { if (o.name && o.name.endsWith(spec.keepHalf)) drop.push(o); });
      drop.forEach(o => o.parent && o.parent.remove(o));
    }
    root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(root);
    const size = new THREE.Vector3();
    box.getSize(size);
    let scale;
    if (spec.fitW) scale = spec.fitW / Math.max(0.05, Math.max(size.x, size.z));
    else if (spec.targetH > 0) scale = spec.targetH / Math.max(0.05, size.y);
    else scale = 1;
    const yOffset = -box.min.y * scale;

    const tintCol = spec.tint ? new THREE.Color(spec.tint) : null;
    root.traverse((obj) => {
      if (obj.isMesh && key.startsWith('hero_') && key !== 'hero_anims') {
        for (const m of (Array.isArray(obj.material) ? obj.material : [obj.material])) {
          if (m && m.emissive && m.color) {
            m.emissive.setHex(key === 'hero_szturmowiec' ? 0x26343d : 0x100e0b);
            m.emissiveIntensity = 0.65;
          }
        }
      }
      if (obj.isMesh && key.startsWith('prop_rock')) {
        obj.geometry.deleteAttribute('color');
        const rm = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of rm) { if (m) { m.vertexColors = false; m.needsUpdate = true; } }
      }
      if (obj.isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          if (!m) continue;
          if (m.color) {
            m.color.multiplyScalar(spec.darken ?? 0.78);
            if (tintCol) m.color.lerp(tintCol, spec.tintAmt ?? 0.28);
            if (spec.skin && m.name === 'Skin') m.color.setHex(spec.skin);
          }
          if (spec.lift && m.emissive && m.color) {
            m.emissive.copy(m.color);
            m.emissiveIntensity = spec.lift;
          }
          if ('roughness' in m) m.roughness = Math.min(0.95, Math.max(0.32, (m.roughness ?? 0.7) * 1.08));
          if ('metalness' in m && m.metalness > 0.8 && !m.metalnessMap) m.metalness = 0.6;
          if ('envMapIntensity' in m) m.envMapIntensity = 1.0;
          if (spec.desat) {
            const amt = spec.desat;
            const mul = spec.desatMul ?? 0.7;
            m.onBeforeCompile = (shader) => {
              shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
              {
                float gL = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
                diffuseColor.rgb = mix(diffuseColor.rgb, vec3(gL) * vec3(1.05, 0.98, 0.86), ${amt.toFixed(2)});
                diffuseColor.rgb *= ${mul.toFixed(2)};
              }`);
            };
            m.customProgramCacheKey = () => 'desat_' + amt + '_' + mul;
          }
          m.needsUpdate = true;
        }
      }
    });

    return { scene: root, animations: gltf.animations || [], scale, yOffset, size, spec };
  }

  // Load everything needed up front, in parallel (bounded concurrency), heroes first.
  preloadPriority(initialClassId = 'szturmowiec') {
    const heroKey = `hero_${initialClassId}`;
    const order = ['hero_anims', heroKey, 'prop_rifle', ...LEVEL_ASSET_KEYS, ...Object.keys(MODEL_SPECS),
      ...Object.keys(MODEL_SPECS).filter(k => k.startsWith('hero_'))];
    const seen = new Set();
    const all = [];
    for (const k of order) if (!seen.has(k)) { seen.add(k); all.push(this.load(k)); }
    return Promise.all(all);
  }

  loadProgress() {
    let settled = 0, total = 0;
    for (const k of this.pending.keys()) { total++; if (this.isSettled(k)) settled++; }
    return total ? settled / total : 1;
  }

  // Collect individual rock geometries (world-baked, centred on XZ, base at y=0, unit footprint)
  getRockPrototypes() {
    if (this._rocks) return this._rocks;
    const out = [];
    for (const key of ['prop_rock_a', 'prop_rock_b', 'prop_rock_moss']) {
      const entry = this.cache.get(key);
      if (!entry) continue;
      entry.scene.updateMatrixWorld(true);
      entry.scene.traverse(o => {
        if (!o.isMesh) return;
        const g = o.geometry.clone();
        g.applyMatrix4(o.matrixWorld);
        g.computeBoundingBox();
        const bb = g.boundingBox;
        const c = new THREE.Vector3(); bb.getCenter(c);
        const s = new THREE.Vector3(); bb.getSize(s);
        const foot = Math.max(s.x, s.z) || 1;
        g.translate(-c.x, -bb.min.y, -c.z);
        g.scale(1 / foot, 1 / foot, 1 / foot);
        const mat = Array.isArray(o.material) ? o.material[0].clone() : o.material.clone();
        if (mat.color) mat.color.multiplyScalar(0.62);
        mat.roughness = 0.95;
        out.push({ geometry: g, material: mat, relH: s.y / foot });
      });
    }
    if (out.length) this._rocks = out;
    return out;
  }

  instantiate(key, opts = {}) {
    const entry = this.cache.get(key);
    if (!entry) return null;

    const isHero = key.startsWith('hero_') && key !== 'hero_anims';
    const isSkinned = isHero || key.startsWith('enemy_') || key.startsWith('boss_');
    // Humanoids use the cyberpunk character that owns these clips, so animations match the skeleton.
    const donor = this.cache.get('hero_anims');
    const useDonor = (isHero || entry.spec.humanoid) && donor && donor.scene;
    const srcEntry = useDonor ? donor : entry;
    const cloned = isSkinned ? SkeletonUtils.clone(srcEntry.scene) : entry.scene.clone(true);
    if (useDonor) {
      const drop = [];
      cloned.traverse(o => { if (o.isMesh && /sword/i.test(o.name)) drop.push(o); });
      drop.forEach(o => o.parent && o.parent.remove(o));
    }

    if (isSkinned || opts.uniqueMat) {
      cloned.traverse((obj) => {
        if (obj.isMesh && obj.material) {
          obj.material = Array.isArray(obj.material)
            ? obj.material.map(m => m.clone())
            : obj.material.clone();
          if (opts.explosiveTint && obj.material.color) {
            obj.material.color.lerp(new THREE.Color(0x6b2418), 0.55);
          }
          const spec = entry.spec;
          if (spec && spec.desat) {
            const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
            for (const m of mats) applyDesat(m, spec);
          }
        }
      });
    }

    if (false && isSkinned) { cloned.updateMatrixWorld(true); try { mergeSkinnedParts(cloned); } catch (e) { console.warn('[assets3d] merge skipped', key, e); } }

    const wrapper = new THREE.Group();
    const scaleMult = opts.scaleMult || 1.0;
    cloned.scale.setScalar((useDonor ? srcEntry.scale * ((entry.spec.targetH || 2.3) / (srcEntry.spec.targetH || 1.85)) : entry.scale) * scaleMult);
    cloned.position.y = (useDonor ? srcEntry.yOffset * ((entry.spec.targetH || 2.3) / (srcEntry.spec.targetH || 1.85)) : entry.yOffset) * scaleMult;
    if (entry.spec.rotY) cloned.rotation.y = entry.spec.rotY;
    if (specIsHuman(entry.spec)) {
      const fit = new THREE.Group();
      fit.scale.set(entry.spec.width || 1, 1, entry.spec.width ? 1.12 : 1);
      fit.add(cloned);
      wrapper.add(fit);
    } else wrapper.add(cloned);

    if (useDonor) {
      const tint = isHero ? (entry.spec.accent || 0x8aa0b4) : (entry.spec.tint || 0x6b4b3b);
      const amt = isHero ? 0.28 : 0.45;
      cloned.traverse(o => {
        if (!o.isMesh || !o.material) return;
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        for (const m of mats) if (m && m.color) m.color.lerp(new THREE.Color(tint), amt);
      });
    }
    wrapper.userData.isGLB = true;
    wrapper.userData.glbKey = key;
    wrapper.userData.body = cloned;

    if (isHero && entry.spec.accent) {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.50, 0.62, 28),
        new THREE.MeshBasicMaterial({
          color: entry.spec.accent, side: THREE.DoubleSide, transparent: true, opacity: 0.42,
          blending: THREE.AdditiveBlending, depthWrite: false
        })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.05;
      ring.material.opacity = 0.78;
      wrapper.add(ring);
    }

    // Chest lid reference (military crate)
    if (key === 'prop_chest') {
      const lidParts = [];
      cloned.traverse(o => { if (/lid_a|loop_a|latch_a/.test(o.name)) lidParts.push(o); });
      wrapper.userData.lidParts = lidParts;
    }

    let clips = (isHero || entry.spec.humanoid) ? this.heroClips : entry.animations;
if (false && (isHero || entry.spec.humanoid) && this.donorScene && clips.length) {
      if (!entry.retargeted) {
        try { entry.retargeted = retargetClips(this.donorScene, entry.scene, this.heroClips); }
        catch (e) { console.warn('[assets3d] retarget failed', key, e); entry.retargeted = this.heroClips; }
      }
      clips = entry.retargeted;
    }
    if (clips && clips.length > 0 && isSkinned) {
      clips = filterClipsFor(cloned, clips);
      const mixer = new THREE.AnimationMixer(cloned);
      const melee = entry.spec.humanoid && !entry.spec.armed;
      const idleClip = melee ? findClip(clips, ['Idle_Neutral', 'Idle']) : findClip(clips, ['Idle_Gun_Pointing', 'Idle_Neutral', 'ZombieIdle', 'Idle$', 'Idle']);
      // Normal locomotion uses plain Run (never Run_Shoot / Run_Arms)
      const runClip = findClip(clips, ['\\|Run$', '^Run$', 'ZombieRun', 'Gallop$', 'Walk']);
      const attackClip = melee ? findClip(clips, ['Punch_Right', 'Sword_Slash', 'Punch']) : findClip(clips, ['Gun_Shoot', 'ZombieBite', 'Shoot$', 'Attack$', 'Punch', 'Weapon']);
      const skillClip = findClip(clips, ['Sword_Slash', 'Kick_Right', 'Punch_Right', 'Attack\\.001', 'Jump', 'Weapon']);
      const hitClip = findClip(clips, ['HitRecieve$', 'HitReact', 'Hit']);

      const actions = {};
      if (idleClip) actions.idle = mixer.clipAction(idleClip);
      if (runClip) actions.run = mixer.clipAction(runClip);
      if (attackClip) actions.attack = mixer.clipAction(attackClip);
      if (skillClip) actions.skill = mixer.clipAction(skillClip);
      if (hitClip) actions.hit = mixer.clipAction(hitClip);
      const deathClip = findClip(clips, ['Death', 'Die']);
      if (deathClip) actions.death = mixer.clipAction(deathClip);

      // Upper/lower body split: legs keep running while a shot or strike plays on the upper body.
      const LOWER = /^(Root|Hips|UpperLeg|LowerLeg|Foot)/;
      const part = (clip, lower) => new THREE.AnimationClip(clip.name + (lower ? '#L' : '#U'), clip.duration,
        clip.tracks.filter(t => LOWER.test(t.name.split('.')[0]) === lower));
      const layered = !!(idleClip && runClip && idleClip.tracks.some(t => LOWER.test(t.name.split('.')[0]))
        && idleClip.tracks.some(t => !LOWER.test(t.name.split('.')[0])));
      const L = {}, U = {};
      if (layered) {
        for (const k of ['idle', 'run']) {
          const c = actions[k].getClip();
          L[k] = mixer.clipAction(part(c, true));
          U[k] = mixer.clipAction(part(c, false));
          L[k].play(); U[k].play();
        }
        L.idle.time = U.idle.time = Math.random() * (idleClip.duration || 1);
        L.run.setEffectiveWeight(0); U.run.setEffectiveWeight(0);
      } else if (actions.idle) {
        actions.idle.play();
        actions.idle.time = Math.random() * (idleClip.duration || 1);
      }

      wrapper.userData.mixer = mixer;
      wrapper.userData.actions = actions;
      wrapper.userData.layered = layered;
      wrapper.userData.activeAction = actions.idle || null;
      wrapper.userData.animState = 'idle';
      wrapper.userData.oneShotTimer = 0;
      wrapper.userData.loco = 'idle';
      wrapper.userData.clipNames = Object.fromEntries(Object.entries(actions).map(([k, a]) => [k, a.getClip().name]));

      const fadeLoco = (name) => {
        const ud = wrapper.userData;
        if (ud.loco === name) return;
        const from = ud.loco;
        ud.loco = name;
        if (layered) {
          for (const grp of [L, U]) {
            if (grp === U && ud.upperShot) continue;
            grp[name].enabled = true;
            grp[name].setEffectiveWeight(1);
            if (grp[from]) grp[name].crossFadeFrom(grp[from], 0.18, false);
          else { grp[name].reset().play(); grp[name === 'idle' ? 'run' : 'idle'].stop(); }
          }
        }
      };
      wrapper.userData.setLoco = fadeLoco;

      wrapper.userData.playAnim = (name, oneShotDur = 0) => {
        const ud = wrapper.userData;
        if (layered) {
          if (oneShotDur > 0) {
            const src = actions[name] || actions.attack;
            if (!src) return;
            // Do not restart an upper-body shot that is still playing (rapid fire).
            if (ud.upperShot && ud.upperShotName === name && ud.upperShot.time < ud.upperShot.getClip().duration * 0.8) return;
            const clip = part(src.getClip(), false);
            const next = mixer.clipAction(clip);
            if (ud.upperShot && ud.upperShot !== next) ud.upperShot.fadeOut(0.08);
            const base = U[ud.loco];
            next.reset();
            next.setLoop(THREE.LoopOnce, 1);
            next.clampWhenFinished = false;
            next.enabled = true;
            next.setEffectiveTimeScale(Math.max(0.5, clip.duration / oneShotDur));
            next.fadeIn(0.07).play();
            base.fadeOut(0.07);
            U[ud.loco === 'idle' ? 'run' : 'idle'].setEffectiveWeight(0);
            ud.upperShot = next;
            ud.upperShotName = name;
            ud.upperShotT = oneShotDur;
            ud.oneShotTimer = oneShotDur;
            ud.animState = name;
            return;
          }
          fadeLoco(actions[name] ? name : 'idle');
          if (!ud.upperShot) ud.animState = ud.loco;
          return;
        }
        const next = actions[name] || actions.idle;
        if (!next) return;
        if (oneShotDur > 0) {
          if (ud.activeAction === next && ud.oneShotTimer > 0 && next.time < next.getClip().duration * 0.8) return;
          ud.oneShotTimer = oneShotDur;
          next.reset();
          next.setLoop(THREE.LoopOnce, 1);
          next.clampWhenFinished = false;
          if (ud.activeAction && ud.activeAction !== next) ud.activeAction.fadeOut(0.08);
          next.fadeIn(0.08).play();
          ud.activeAction = next;
          ud.animState = name;
          return;
        }
        if (ud.animState === name && ud.oneShotTimer <= 0) return;
        next.setLoop(THREE.LoopRepeat, Infinity);
        if (ud.activeAction && ud.activeAction !== next) ud.activeAction.fadeOut(0.14);
        next.reset().fadeIn(0.14).play();
        ud.activeAction = next;
        ud.animState = name;
      };

      // Called every frame: ends upper-body shots and matches run tempo to speed.
      wrapper.userData.tickAnim = (dt, speedRatio) => {
        const ud = wrapper.userData;
        if (layered && ud.upperShot) {
          ud.upperShotT -= dt;
          if (ud.upperShotT <= 0) {
            ud.upperShot.fadeOut(0.12);
            U[ud.loco].enabled = true;
            U[ud.loco].fadeIn(0.12).play();
            ud.upperShot = null;
            ud.animState = ud.loco;
          }
        }
        if (speedRatio) {
          const ts = Math.max(0.75, Math.min(1.6, speedRatio));
          if (layered) { L.run.timeScale = ts; if (!ud.upperShot) U.run.timeScale = ts; }
          else if (actions.run) actions.run.timeScale = ts;
        }
      };
    }

    // Weapon in the hero's right hand
    if ((isHero || entry.spec.armed) && this.cache.has('prop_rifle') && opts.weapon !== false) {
      const hand = cloned.getObjectByName('HandR') || cloned.getObjectByName('Hand.R');
      if (hand) {
        const gun = this._makeRifle();
        if (gun) hand.add(gun);
      }
    }
    return wrapper;
  }

  _makeRifle() {
    const entry = this.cache.get('prop_rifle');
    if (!entry) return null;
    if (!this._rifleProto) {
      const src = entry.scene.clone(true);
      src.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(src);
      const size = new THREE.Vector3(); box.getSize(size);
      const len = Math.max(size.x, size.y, size.z) || 1;
      const proto = new THREE.Group();
      const inner = new THREE.Group();
      inner.add(src);
      // Longest axis -> +Z (forward). Determine axis.
      if (size.x >= size.y && size.x >= size.z) inner.rotation.y = -Math.PI / 2;
      else if (size.y >= size.x && size.y >= size.z) inner.rotation.x = Math.PI / 2;
      proto.add(inner);
      proto.userData.len = len;
      this._rifleProto = proto;
    }
    const g = this._rifleProto.clone(true);
    // Bone space: heroes are authored at scale 100 on mesh nodes, bones are ~1 unit.
    // Compute world scale of hand later is hard; use a fixed factor tuned visually.
    const targetLen = 0.95; // meters in world
    g.userData.isRifle = true;
    g.userData.targetLen = targetLen;
    return g;
  }
}

export const assets3D = new GLBAssetManager();

window.assets3D = assets3D;
