// STREFARZ 3D (Alpha v0.6 — Real .glb Skeletal 3D & Diablo-Style Atmosphere) — Three.js WebGL PBR + UnrealBloomPass + 20 Unique Skill VFX
import * as THREE from './lib/three.module.min.js?v=0.6.3';
import { EffectComposer } from './lib/post/EffectComposer.js?v=0.6.3';
import { RenderPass } from './lib/post/RenderPass.js?v=0.6.3';
import { UnrealBloomPass } from './lib/post/UnrealBloomPass.js?v=0.6.3';
import { OutputPass } from './lib/post/OutputPass.js?v=0.6.3';
import { createZoneTextures, createZoneEnvMap, createGlowTexture, createHazardTexture } from './textures3d.js?v=0.6.3';
import {
  createHeroModel,
  applyHeroSkillAnimation,
  createEnemyModel,
  createPropModel,
  createAnomalyModel,
  createLootPillar
} from './models3d.js?v=0.6.3';
import { SkillVFXManager } from './vfx3d.js?v=0.6.3';
import { assets3D, LEVEL_ASSET_KEYS } from './assets3d.js?v=0.6.3';
import { createTerrainMaterial, createRuinMaterial, preloadTerrainTextures, terrainTexturesReady, onTerrainTexturesReady } from './terrain3d.js?v=0.6.3';
import * as BufferGeometryUtils from './lib/utils/BufferGeometryUtils.js?v=0.6.3';

function enemyToGLBKey(kind, isSideBoss, isBoss) {
  if (isBoss || kind === 'krab7' || kind === 'krab') return 'boss_krab7';
  if (isSideBoss) {
    if (kind === 'rzeznik') return 'boss_rzeznik';
    if (kind === 'wezel') return 'boss_wezel';
    return 'boss_widmo';
  }
  if (kind === 'ogar' || kind === 'hound') return 'enemy_ogar';
  if (kind === 'maruder') return 'enemy_maruder';
  if (kind === 'monter' || kind === 'brute') return 'enemy_monter';
  if (kind === 'skoczek' || kind === 'jumper') return 'enemy_skoczek';
  return 'enemy_maruder';
}

function enemyAssetsReady(key) {
  if (!assets3D.isLoaded(key)) return false;
  const human = ['enemy_maruder', 'enemy_monter', 'boss_rzeznik', 'boss_widmo'].includes(key);
  if (human && !assets3D.hasHeroAnims()) return false;
  if (key === 'enemy_maruder' && !assets3D.isSettled('prop_rifle')) return false;
  return true;
}

const TILE_PX = 48;
const S = 1 / 24; // 48px tile === 2.0 meters in 3D world
const TILE_M = TILE_PX * S; // 2.0m

const ZONE_ATMOS = [
  { bg: 0x080e13, fog: 0x0b1319, fogDensity: 0.015, dirCol: 0xc5d8f2, dirInt: 2.15, hemiSky: 0x9bbbd0, hemiGnd: 0x343b39 },
  { bg: 0x060d0d, fog: 0x071212, fogDensity: 0.016, dirCol: 0xc2f2ea, dirInt: 2.05, hemiSky: 0x62a09a, hemiGnd: 0x223330 },
  { bg: 0x0c080a, fog: 0x100a0c, fogDensity: 0.015, dirCol: 0xd8d9e8, dirInt: 2.05, hemiSky: 0x9b7970, hemiGnd: 0x332a30 }
];

function attachHeroShield(heroMesh) {
  const shield = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.18, 1),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8, wireframe: true, transparent: true, opacity: 0.48,
      blending: THREE.AdditiveBlending, depthWrite: false
    })
  );
  shield.position.y = 1.02;
  shield.visible = false;
  heroMesh.add(shield);
  heroMesh.userData.shieldMesh = shield;
  return heroMesh;
}

function attachEnemyDecor(enemyMesh, e) {
  const rad = e.isBoss ? 1.85 : e.isSideBoss ? 1.15 : 0.68;
  const targetRing = new THREE.Mesh(
    new THREE.RingGeometry(rad * 0.86, rad, 28),
    new THREE.MeshBasicMaterial({
      color: e.isBoss ? 0xef4444 : e.isSideBoss ? 0xf59e0b : 0xfacc15,
      side: THREE.DoubleSide, transparent: true, opacity: 0,
      blending: THREE.AdditiveBlending, depthWrite: false
    })
  );
  targetRing.rotation.x = -Math.PI / 2;
  targetRing.position.y = 0.06;
  enemyMesh.add(targetRing);
  enemyMesh.userData.targetRing = targetRing;

  if (e.isBoss || e.isSideBoss) {
    const tele = new THREE.Mesh(
      new THREE.RingGeometry(rad * 0.2, rad * 2.1, 32),
      new THREE.MeshBasicMaterial({
        color: 0xef4444, side: THREE.DoubleSide, transparent: true, opacity: 0.45,
        blending: THREE.AdditiveBlending, depthWrite: false
      })
    );
    tele.rotation.x = -Math.PI / 2;
    tele.position.y = 0.08;
    tele.visible = false;
    enemyMesh.add(tele);
    enemyMesh.userData.telegraphMesh = tele;
  }
  return enemyMesh;
}

function animateChar(mesh, t, moving, hitFlash, atkPulse, dt = 0.016) {
  const ud = mesh.userData;
  if (!ud || !ud.body) return;

  // Real skeletal GLB animation path (AnimationMixer)
  if (ud.isGLB) {
    if (ud.mixer) {
      if (ud.oneShotTimer > 0) ud.oneShotTimer = Math.max(0, ud.oneShotTimer - dt);
      if (ud.playAnim && (ud.layered || ud.oneShotTimer <= 0)) {
        ud.playAnim(moving ? 'run' : 'idle');
      }
      if (ud.tickAnim) ud.tickAnim(dt, moving ? (ud.speedRatio || 1) : 0);
      ud.mixer.update(dt);
    } else {
      // Fallback breathing if clips not yet attached
      ud.body.position.y = (ud.baseY || 0) + (moving ? Math.abs(Math.sin(t * 10)) * 0.06 : Math.sin(t * 2.4) * 0.015);
    }
    // Hit flash tint for GLB models
    const flashing = hitFlash > 0;
    if (ud._wasFlashing !== flashing) {
      ud._wasFlashing = flashing;
      ud.body.traverse((c) => {
        if (c.isMesh && c.material && c.material.emissive) {
          if (flashing) {
            c.userData._oldEm = c.material.emissive.getHex();
            c.userData._oldEmI = c.material.emissiveIntensity;
            c.material.emissive.setHex(0xffffff);
            c.material.emissiveIntensity = 1.1;
          } else if (c.userData._oldEm !== undefined) {
            c.material.emissive.setHex(c.userData._oldEm);
            c.material.emissiveIntensity = c.userData._oldEmI;
          }
        }
      });
    }
    return;
  }

  const spd = moving ? 10.5 : 2.2;
  const amp = moving ? 0.55 : 0.04;

  if (ud.legs && ud.legs.length) {
    // 6-legged Spider-Mech Krab-7 gait
    for (let i = 0; i < ud.legs.length; i++) {
      const phase = t * (moving ? 9 : 2.5) + i * 1.1;
      ud.legs[i].rotation.z = Math.sin(phase) * (moving ? 0.22 : 0.05);
    }
    ud.body.position.y = Math.sin(t * 4) * 0.06;
    if (ud.core) ud.core.rotation.y = t * 2.4;
  } else if (ud.shell) {
    // Floating anomaly jumper
    ud.body.position.y = Math.sin(t * 5.2) * 0.16;
    ud.shell.rotation.y = t * 1.8;
    if (ud.orbitRing) { ud.orbitRing.rotation.x = t * 3.1; ud.orbitRing.rotation.y = t * 2.2; }
  } else {
    const sw = Math.sin(t * spd) * amp;
    if (ud.leftLeg) ud.leftLeg.rotation.x = sw;
    if (ud.rightLeg) ud.rightLeg.rotation.x = -sw;
    if (ud.backL) ud.backL.rotation.x = -sw;
    if (ud.backR) ud.backR.rotation.x = sw;
    if (ud.leftArm) ud.leftArm.rotation.x = -sw * 0.65;
    if (ud.rightArm) ud.rightArm.rotation.x = sw * 0.45 - (atkPulse || 0) * 0.35;
    ud.body.position.y = moving ? Math.abs(Math.sin(t * spd)) * 0.07 : Math.sin(t * 2.4) * 0.02;
    if (ud.orbitRing) { ud.orbitRing.rotation.x = t * 2.6; ud.orbitRing.rotation.z = t * 1.7; }
    if (ud.weaponMesh?.userData?.orb) {
      ud.weaponMesh.userData.orb.rotation.y = t * 3.2;
      if (ud.weaponMesh.userData.ring) {
        ud.weaponMesh.userData.ring.rotation.x = t * 3.6;
        ud.weaponMesh.userData.ring.rotation.y = t * 2.4;
      }
    }
  }

  // Hit flash tint
  const flashing = hitFlash > 0;
  if (ud._wasFlashing !== flashing) {
    ud._wasFlashing = flashing;
    ud.body.traverse((c) => {
      if (c.isMesh && c.material && c.material.emissive && c.material.emissiveIntensity < 1.5) {
        if (flashing) {
          c.userData._oldEm = c.material.emissive.getHex();
          c.userData._oldEmI = c.material.emissiveIntensity;
          c.material.emissive.setHex(0xffffff);
          c.material.emissiveIntensity = 1.15;
        } else if (c.userData._oldEm !== undefined) {
          c.material.emissive.setHex(c.userData._oldEm);
          c.material.emissiveIntensity = c.userData._oldEmI;
        }
      }
    });
  }
}

function smoothYaw(mesh, target, dt) {
  let d = target - mesh.rotation.y;
  d = Math.atan2(Math.sin(d), Math.cos(d));
  mesh.rotation.y += d * (1 - Math.exp(-16 * dt));
}
// Hysteresis on speed (px/s) so idle/run does not flicker.
function moveState(ud, speed) {
  if (ud._mv) { if (speed < 12) ud._mv = false; }
  else if (speed > 30) ud._mv = true;
  return !!ud._mv;
}

function resetPooledEnemy(mesh) {
  const ud = mesh.userData;
  ud.dying = undefined;
  ud.oneShotTimer = 0;
  ud.upperShot = null;
  ud._px = undefined;
  ud._atkPrev = undefined;
  ud._hitPrev = false;
  ud._mv = false;
  ud._wasFlashing = false;
  if (ud.mixer) {
    ud.mixer.stopAllAction();
    if (ud.layered) {
      // locomotion actions are re-enabled by playAnim on the next frame
      ud.loco = '';
    }
    const idle = ud.actions && ud.actions.idle;
    if (idle && !ud.layered) { idle.reset().play(); ud.activeAction = idle; }
    ud.animState = 'idle';
  }
  mesh.visible = true;
  mesh.rotation.set(0, 0, 0);
  if (ud.targetRing) ud.targetRing.material.opacity = 0;
}


function splitInstancedChunks(root, chunkSize = 18) {
  const meshes = [];
  root.traverse(o => { if (o.isInstancedMesh && !o.userData.chunked) meshes.push(o); });
  const m = new THREE.Matrix4();
  const p = new THREE.Vector3();
  const c = new THREE.Color();
  for (const mesh of meshes) {
    const buckets = new Map();
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, m);
      p.setFromMatrixPosition(m);
      const key = Math.floor(p.x / chunkSize) + ',' + Math.floor(p.z / chunkSize);
      if (!buckets.has(key)) buckets.set(key, []);
      buckets.get(key).push(i);
    }
    if (buckets.size <= 1) { mesh.userData.chunked = true; mesh.frustumCulled = true; continue; }
    const parent = mesh.parent;
    for (const list of buckets.values()) {
      const im = new THREE.InstancedMesh(mesh.geometry, mesh.material, list.length);
      im.castShadow = mesh.castShadow;
      im.receiveShadow = mesh.receiveShadow;
      im.frustumCulled = true;
      im.userData.chunked = true;
      for (let j = 0; j < list.length; j++) {
        mesh.getMatrixAt(list[j], m);
        im.setMatrixAt(j, m);
        if (mesh.instanceColor) {
          mesh.getColorAt(list[j], c);
          im.setColorAt(j, c);
        }
      }
      im.instanceMatrix.needsUpdate = true;
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
      im.computeBoundingSphere();
      parent.add(im);
    }
    parent.remove(mesh);
  }
}

class StrefarzRenderer3D {
  constructor() {
    this.canvas = document.getElementById('glCanvas');
    this.isMobile = (navigator.maxTouchPoints > 0 && Math.min(screen.width, screen.height) < 900) || /Android|iPhone|Mobile/i.test(navigator.userAgent);
    this._pr = this.isMobile ? Math.min(window.devicePixelRatio || 1, 1.25) : Math.min(window.devicePixelRatio || 1, 1.75);
    this._prMin = this.isMobile ? 0.85 : 1.0;
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: 'high-performance'
    });
    this.renderer.setPixelRatio(this._pixelRatio());
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    if (this.isMobile) { this.renderer.shadowMap.autoUpdate = false; this.renderer.shadowMap.needsUpdate = true; }
    this.renderer.shadowMap.type = this.isMobile ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.22;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x090e0b);
    this.scene.fog = new THREE.FogExp2(0x0a100c, 0.018);

    this.camera = new THREE.PerspectiveCamera(39, window.innerWidth / window.innerHeight, 0.5, 145);
    this.zoomLevels = [1.0, 0.72, 1.28];
    this.zoomIdx = 0;
    this.currentZoom = 1.0;

    // 2026 Post-Processing Pipeline: EffectComposer + UnrealBloomPass + OutputPass
    this.useBloom = true;
    try {
      this.composer = new EffectComposer(this.renderer);
      this.composer.addPass(new RenderPass(this.scene, this.camera));
      this.bloomPass = new UnrealBloomPass(
        new THREE.Vector2(window.innerWidth, window.innerHeight),
        0.55, // strength — crisp 2026 HDR glow on visors, flames, lasers, skills
        0.42, // radius
        0.84  // threshold — keeps concrete/armor razor-sharp while emissives bloom
      );
      this.composer.addPass(this.bloomPass);
      if (this.isMobile) {
        // Cheaper bloom on phones: quarter-size blur chain, look stays close.
        this.bloomPass.setSize(Math.max(64, Math.floor(window.innerWidth * 0.5)), Math.max(64, Math.floor(window.innerHeight * 0.5)));
        this._bloomHalf = true;
      }
      this.composer.addPass(new OutputPass());
    } catch (err) {
      console.warn('Bloom fallback:', err);
      this.useBloom = false;
    }

    // Procedural PBR Environment Map (IBL reflections!)
    this.envMaps = {};
    this.scene.environment = this._getEnvMap(0);

    this.glowTex = createGlowTexture('rgba(255,244,214,0.95)', 'rgba(255,180,90,0.35)');
    this.hazardTex = createHazardTexture();

    this.raycaster = new THREE.Raycaster();
    this.groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    this.tmpVec = new THREE.Vector3();
    this.tmpHit = new THREE.Vector3();

    // Diablo 3-inspired high-contrast 3-point lighting rig (key + cool rim + moody hemi)
    this.hemiLight = new THREE.HemisphereLight(0x7c9fb0, 0x262922, 0.96);
    this.scene.add(this.hemiLight);

    this.rimLight = new THREE.DirectionalLight(0x93b8e0, 0.65);
    this.rimLight.position.set(-14, 10, -16);
    this.scene.add(this.rimLight);

    this.dirLight = new THREE.DirectionalLight(0xffeed0, 2.55);
    this.dirLight.castShadow = true;
    this.dirLight.shadow.mapSize.width = this.isMobile ? 512 : 1024;
    this.dirLight.shadow.mapSize.height = this.isMobile ? 512 : 1024;
    this.dirLight.shadow.camera.near = 2;
    this.dirLight.shadow.camera.far = 65;
    const d = 22;
    this.dirLight.shadow.camera.left = -d;
    this.dirLight.shadow.camera.right = d;
    this.dirLight.shadow.camera.top = d;
    this.dirLight.shadow.camera.bottom = -d;
    this.dirLight.shadow.bias = -0.0008;
    this.scene.add(this.dirLight);
    this.scene.add(this.dirLight.target);

    // Hero headlamp / local tactical rim light
    this.heroLight = new THREE.PointLight(0xffe9c4, 8.0, 24, 1.15);
    this.heroLight.position.set(0, 3.0, 0);
    this.scene.add(this.heroLight);

    // 8 Dynamic pooled point lights
    this.lightPool = [];
    for (let i = 0; i < (this.isMobile ? 4 : 8); i++) {
      const pl = new THREE.PointLight(0xffffff, 0, 13, 1.5);
      pl.visible = true; // constant light count: toggling visible recompiles shaders
      this.scene.add(pl);
      this.lightPool.push(pl);
    }

    // Scene Groups
    this.worldGroup = new THREE.Group();
    this.scene.add(this.worldGroup);

    this.titleGroup = new THREE.Group();
    this.scene.add(this.titleGroup);

    // 20 Unique 3D Skill VFX Manager!
    this.skillVFX = new SkillVFXManager(this.scene);
    this.assets3D = assets3D;

    // Tracked dynamic 3D meshes
    this.heroMesh = null;
    this.heroClassId = null;
    this.enemyMeshes = new Map();
    this.barrelMeshes = new Map();
    this.chestMeshes = new Map();
    this.shrineMeshes = [];
    this.lampMeshes = [];
    this.anomalyMeshes = [];
    this.lootMeshes = new Map();
    this.summonMeshes = new Map();
    this.portalMesh = null;

    // Pooled VFX meshes
    this.vfxGroup = new THREE.Group();
    this.worldGroup.add(this.vfxGroup);
    this.projPool = [];
    this.partPool = [];
    this.ringPool = [];
    this.acidPoolMeshes = [];
    this.orbPool = [];

    this.projGeo = new THREE.SphereGeometry(0.18, 8, 6);
    this.partGeo = new THREE.DodecahedronGeometry(0.12, 0);
    this.ringGeo = new THREE.RingGeometry(0.82, 1.0, 28);
    this.acidGeo = new THREE.CircleGeometry(1.0, 20);
    this.orbGeo = new THREE.OctahedronGeometry(0.22, 0);

    // Ambient floating 3D ash / radiation motes
    this.ashCount = 280;
    const ashPos = new Float32Array(this.ashCount * 3);
    for (let i = 0; i < this.ashCount; i++) {
      ashPos[i * 3] = (Math.random() - 0.5) * 44;
      ashPos[i * 3 + 1] = 0.4 + Math.random() * 10;
      ashPos[i * 3 + 2] = (Math.random() - 0.5) * 44;
    }
    const ashGeo = new THREE.BufferGeometry();
    ashGeo.setAttribute('position', new THREE.BufferAttribute(ashPos, 3));
    const ashMat = new THREE.PointsMaterial({
      color: 0xd9e4cf,
      size: 0.17,
      map: createGlowTexture('rgba(255,255,255,0.9)', 'rgba(210,230,190,0.35)'),
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    this.ashPoints = new THREE.Points(ashGeo, ashMat);
    this.scene.add(this.ashPoints);

    // Kick off priority .glb preload immediately
    this.levelDressKey = null;
    preloadTerrainTextures();
    assets3D.preloadPriority('szturmowiec');

    // Build Live 3D Title Diorama
    this.titleHeroClass = null;
    this.titleHeroMesh = null;
    this.titleHeroIsGLB = false;
    this._buildTitleDiorama();

    this.currentMapRef = null;
    this.prevPlayerPos = { x: 0, y: 0 };
    this.atkPulse = 0;
    this.lastTime = 0;

    window.addEventListener('resize', () => this.resize());
  }

  _getEnvMap(zoneIdx) {
    const k = zoneIdx % 3;
    if (!this.envMaps[k]) {
      this.envMaps[k] = createZoneEnvMap(this.renderer, k);
    }
    return this.envMaps[k];
  }

  _pixelRatio() { return this._pr; }

  // Lower internal resolution when frames are slow, raise it again when there is headroom.
  _adaptResolution(dt) {
    this._ftAvg = this._ftAvg ? this._ftAvg * 0.95 + dt * 0.05 : dt;
    this._adaptT = (this._adaptT || 0) + dt;
    if (this._adaptT < 1.5) return;
    this._adaptT = 0;
    const maxPr = this.isMobile ? Math.min(window.devicePixelRatio || 1, 1.25) : Math.min(window.devicePixelRatio || 1, 1.75);
    let pr = this._pr;
    if (this._ftAvg > 0.026) pr = Math.max(this._prMin, pr - 0.1);
    else if (this._ftAvg < 0.0185) pr = Math.min(maxPr, pr + 0.05);
    if (Math.abs(pr - this._pr) > 0.001) {
      this._pr = pr;
      this.renderer.setPixelRatio(pr);
      if (this.composer) this.composer.setPixelRatio(pr);
    }
  }

  resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(this._pixelRatio());
    this.renderer.setSize(w, h);
    if (this.composer) this.composer.setSize(w, h);
    if (this.bloomPass) this.bloomPass.setSize(this._bloomHalf ? Math.max(64, Math.floor(w * 0.5)) : w, this._bloomHalf ? Math.max(64, Math.floor(h * 0.5)) : h);
  }

  toggleZoom() {
    this.zoomIdx = (this.zoomIdx + 1) % this.zoomLevels.length;
    return this.zoomLevels[this.zoomIdx];
  }

  triggerAttackPulse() {
    this.atkPulse = 1.0;
    if (this.heroMesh?.userData?.isGLB && this.heroMesh.userData.playAnim) {
      this.heroMesh.userData.playAnim('attack', 0.34);
    }
  }

  // Trigger one of the 20 unique 3D skill animations + bloom VFX!
  triggerSkillVFX(classId, skillIdx, heroX, heroY, angle, targets = []) {
    this.skillVFX.triggerSkill(classId, skillIdx, heroX, heroY, angle, targets);
    if (this.heroMesh && this.heroMesh.userData) {
      const dur = skillIdx === 3 ? 0.85 : 0.48;
      this.heroMesh.userData.skillAnim = { key: `${classId}_${skillIdx}`, life: dur, max: dur };
      if (this.heroMesh.userData.isGLB && this.heroMesh.userData.playAnim) {
        this.heroMesh.userData.playAnim(skillIdx === 3 ? 'skill' : 'attack', dur);
      }
    }
  }

  _makeHeroMesh(classId) {
    const key = `hero_${classId}`;
    assets3D.load(key);
    if (assets3D.isLoaded(key) && assets3D.hasHeroAnims()) {
      const hero = attachHeroShield(assets3D.instantiate(key));
      this._fitHeroWeapon(hero);
      return hero;
    }
    return attachHeroShield(createHeroModel(classId));
  }

  // Scale & orient the rifle so it sits in the right hand at ~0.95 m length regardless of bone scale
  _fitHeroWeapon(hero) {
    let gun = null;
    hero.traverse(o => { if (o.userData && o.userData.isRifle) gun = o; });
    if (!gun) return;
    const hand = gun.parent;
    gun.scale.setScalar(1);
    gun.quaternion.identity();
    gun.position.set(0, 0, 0);
    hero.updateMatrixWorld(true);
    const bb = new THREE.Box3().setFromObject(gun);
    const sz = new THREE.Vector3(); bb.getSize(sz);
    const worldLen = Math.max(sz.x, sz.y, sz.z) || 1;
    const want = gun.userData.targetLen || 0.95;
    gun.scale.setScalar(want / worldLen);
    // align rifle axes with the hero wrapper axes (character faces +Z)
    const hq = new THREE.Quaternion();
    const wq = new THREE.Quaternion();
    hand.getWorldQuaternion(hq);
    hero.getWorldQuaternion(wq);
    gun.quaternion.copy(hq.invert().multiply(wq));
    hero.updateMatrixWorld(true);
  }

  _makeEnemyMesh(e) {
    const key = enemyToGLBKey(e.kind, e.isSideBoss, e.isBoss);
    assets3D.load(key);
    if (enemyAssetsReady(key)) {
      if (!this._enemyPool) this._enemyPool = new Map();
      const pool = this._enemyPool.get(key);
      let mesh = pool && pool.length ? pool.pop() : null;
      if (mesh) {
        resetPooledEnemy(mesh);
      } else {
        mesh = assets3D.instantiate(key);
        if (key === 'enemy_maruder') this._fitHeroWeapon(mesh);
        mesh.userData.poolKey = key;
      }
      return attachEnemyDecor(mesh, e);
    }
    return attachEnemyDecor(createEnemyModel(e.kind, e.isSideBoss, e.isBoss), e);
  }

  _makePropMesh(kind) {
    if (kind === 'wreck' && assets3D.isLoaded('prop_car')) {
      const m = assets3D.instantiate('prop_car');
      m.rotation.z = 0.06;
      return m;
    }
    if (kind === 'lamp' && assets3D.isLoaded('prop_lamp')) {
      const m = assets3D.instantiate('prop_lamp');
      // soft glow at the lamp head instead of a hard light cone
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({
        map: this.glowTex, color: 0xffd9a0, transparent: true, opacity: 0.55,
        blending: THREE.AdditiveBlending, depthWrite: false
      }));
      glow.scale.set(1.6, 1.6, 1);
      glow.position.set(0, 4.15, 0);
      m.add(glow);
      return m;
    }
    if (kind === 'campfire' && assets3D.isLoaded('prop_bonfire')) {
      const m = assets3D.instantiate('prop_bonfire');
      const flame = new THREE.Mesh(
        new THREE.ConeGeometry(0.32, 0.85, 10),
        new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.88, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      flame.position.y = 0.52;
      m.add(flame);
      const inner = new THREE.Mesh(
        new THREE.ConeGeometry(0.16, 0.52, 8),
        new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      inner.position.y = 0.44;
      m.add(inner);
      m.userData.flame = flame;
      m.userData.inner = inner;
      return m;
    }
    if (kind === 'chest' && assets3D.isLoaded('prop_chest')) {
      const m = assets3D.instantiate('prop_chest');
      // hinge pivot at the back edge of the lid so the opened state is visible
      const parts = m.userData.lidParts || [];
      if (parts.length) {
        m.updateMatrixWorld(true);
        const body = m.userData.body;
        const bb = new THREE.Box3();
        for (const lp of parts) bb.union(new THREE.Box3().setFromObject(lp));
        const pivot = new THREE.Group();
        const hingeWorld = new THREE.Vector3((bb.min.x + bb.max.x) / 2, bb.min.y, bb.min.z);
        body.add(pivot);
        pivot.position.copy(body.worldToLocal(hingeWorld.clone()));
        body.updateMatrixWorld(true);
        for (const lp of parts) pivot.attach(lp);
        m.userData.lid = pivot;
      }
      return m;
    }
    if ((kind === 'barrel' || kind === 'barrel_explosive') && assets3D.isLoaded('prop_barrel')) {
      return assets3D.instantiate('prop_barrel', {
        uniqueMat: kind === 'barrel_explosive',
        explosiveTint: kind === 'barrel_explosive'
      });
    }
    return createPropModel(kind, this.hazardTex, this.glowTex);
  }

  _present() {
    if (this.isMobile) {
      this._shadowTick = (this._shadowTick || 0) + 1;
      this.renderer.shadowMap.needsUpdate = this._shadowTick % 2 === 0;
    }
    if (this.useBloom && this.composer) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }

  // ==================== LIVE 3D TITLE DIORAMA (REAL .GLB) ====================
  _buildTitleDiorama() {
    while (this.titleGroup.children.length > 0) {
      this.titleGroup.remove(this.titleGroup.children[0]);
    }
    this.titleHeroMesh = null;
    this.titleHeroClass = null;
    this.titleHeroIsGLB = false;

    const tex = createZoneTextures(0);
    const gnd = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), createTerrainMaterial(0));
    gnd.rotation.x = -Math.PI / 2;
    gnd.receiveShadow = true;
    this.titleGroup.add(gnd);

    // Dark ruined masonry backdrop with rubble (no cheerful apartment block)
    {
      const ruinMat = createRuinMaterial(0);
      for (let i = -4; i <= 4; i++) {
        const hh = 2.4 + ((i * 7) % 3) * 0.6 + (i % 2) * 0.4;
        const wall = new THREE.Mesh(new THREE.BoxGeometry(2.3, hh, 1.2), ruinMat);
        wall.position.set(i * 2.25, hh / 2 - 0.05, -7.6);
        wall.rotation.y = ((i % 3) - 1) * 0.05;
        wall.castShadow = true;
        wall.receiveShadow = true;
        this.titleGroup.add(wall);
      }
      const rocks = assets3D.getRockPrototypes();
      rocks.forEach((proto, i) => {
        for (let k = 0; k < 3; k++) {
          const m = new THREE.Mesh(proto.geometry, proto.material);
          const sc = 1.4 + ((i + k) % 3) * 0.5;
          m.scale.set(sc, sc * 0.9, sc);
          m.position.set(-8 + i * 2.6 + k * 5.1, -0.1, -5.6 - (k % 2) * 0.8);
          m.rotation.y = i + k;
          m.castShadow = true;
          m.receiveShadow = true;
          this.titleGroup.add(m);
        }
      });
    }

    // Broken Gothic/Soviet ruins & dead Zone trees
    if (assets3D.isLoaded('prop_column')) {
      const c1 = assets3D.instantiate('prop_column');
      c1.position.set(-4.8, 0, -4.4);
      c1.rotation.y = 0.7;
      this.titleGroup.add(c1);
      const c2 = assets3D.instantiate('prop_column', { scaleMult: 0.85 });
      c2.position.set(4.9, 0, -4.8);
      c2.rotation.y = -1.1;
      this.titleGroup.add(c2);
    }
    if (assets3D.isLoaded('prop_tree1')) {
      const t1 = assets3D.instantiate('prop_tree1');
      t1.position.set(-6.4, 0, -2.8);
      this.titleGroup.add(t1);
      const t2 = assets3D.instantiate('prop_tree1', { scaleMult: 0.88 });
      t2.position.set(6.0, 0, -2.2);
      t2.rotation.y = 1.9;
      this.titleGroup.add(t2);
    }

    const wreck = this._makePropMesh('wreck');
    wreck.position.set(-3.8, 0, -1.8);
    wreck.rotation.y = 0.58;
    this.titleGroup.add(wreck);

    const lamp = this._makePropMesh('lamp');
    lamp.position.set(3.5, 0, -2.3);
    lamp.rotation.y = -0.8;
    this.titleGroup.add(lamp);

    this.titleCampfire = this._makePropMesh('campfire');
    this.titleCampfire.position.set(1.5, 0, 0.9);
    this.titleGroup.add(this.titleCampfire);

    const barrel1 = this._makePropMesh('barrel_explosive');
    barrel1.position.set(-2.1, 0, -3.2);
    this.titleGroup.add(barrel1);
    const barrel2 = this._makePropMesh('barrel');
    barrel2.position.set(-1.3, 0, -3.5);
    this.titleGroup.add(barrel2);
  }

  renderTitle(classId, t) {
    this.worldGroup.visible = false;
    this.titleGroup.visible = true;
    this.scene.environment = this._getEnvMap(0);

    const dt = Math.min(0.05, Math.max(0.001, t - (this._lastTitleT || t)));
    this._lastTitleT = t;

    const titleKey = ['prop_car', 'prop_bonfire', 'prop_lamp', 'prop_barrel', 'prop_tree1', 'prop_rock_a', 'prop_rock_b'].map(k => assets3D.isSettled(k) ? '1' : '0').join('') + (terrainTexturesReady() ? 't' : '-');
    if (this.titleDressKey !== titleKey) {
      this.titleDressKey = titleKey;
      this._buildTitleDiorama();
    }

    const wantHeroGLB = assets3D.isLoaded(`hero_${classId}`) && assets3D.hasHeroAnims();
    if (this.titleHeroClass !== classId || (wantHeroGLB && !this.titleHeroIsGLB)) {
      if (this.titleHeroMesh) this.titleGroup.remove(this.titleHeroMesh);
      this.titleHeroClass = classId;
      this.titleHeroMesh = this._makeHeroMesh(classId);
      this.titleHeroIsGLB = !!this.titleHeroMesh.userData.isGLB;
      this.titleHeroMesh.position.set(-0.3, 0, 0.1);
      this.titleHeroMesh.rotation.y = 0.35;
      this.titleGroup.add(this.titleHeroMesh);
    }

    if (this.titleHeroMesh) {
      animateChar(this.titleHeroMesh, t, false, 0, 0, dt);
      this.titleHeroMesh.rotation.y = 0.35 + Math.sin(t * 0.45) * 0.25;
    }

    const cf = this.titleCampfire.userData;
    if (cf.flame) cf.flame.scale.set(1 + Math.sin(t * 14) * 0.12, 1 + Math.cos(t * 17) * 0.16, 1 + Math.sin(t * 13) * 0.12);
    if (cf.inner) cf.inner.scale.set(1 + Math.cos(t * 18) * 0.14, 1 + Math.sin(t * 21) * 0.18, 1);

    this.scene.background.setHex(0x090d0a);
    this.scene.fog.color.setHex(0x090d0a);
    this.scene.fog.density = 0.028;

    this.dirLight.position.set(8, 14, 10);
    this.dirLight.target.position.set(0, 0, 0);
    this.heroLight.color.setHex(0xf97316);
    this.heroLight.intensity = 9.5 + Math.sin(t * 15) * 1.1;
    this.heroLight.position.set(1.5, 1.4, 0.9);

    for (const pl of this.lightPool) pl.intensity = 0;
    this.lightPool[0].visible = true;
    this.lightPool[0].color.setHex(0xfde68a);
    this.lightPool[0].intensity = 3.2;
    this.lightPool[0].position.set(3.2, 3.8, -2.0);

    const ang = Math.sin(t * 0.22) * 0.32;
    this.camera.position.set(Math.sin(ang) * 9.5, 5.4, Math.cos(ang) * 9.5);
    this.camera.lookAt(0, 1.25, -0.5);

    this._updateAsh(0, 0, t);
    this._present();
  }


  _makeBrokenBlock(variant) {
    const geo = new THREE.BoxGeometry(1, 1, 1, 3, 3, 3);
    const pos = geo.attributes.position;
    const rnd = (i, s) => {
      const x = Math.sin(i * 12.9898 + variant * 78.233 + s * 37.719) * 43758.5453;
      return x - Math.floor(x);
    };
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const top = y > 0.45;
      const edge = Math.abs(x) > 0.45 || Math.abs(z) > 0.45;
      if (top) {
        y -= rnd(i, 1) * 0.28;
        x += (rnd(i, 2) - 0.5) * 0.16;
        z += (rnd(i, 3) - 0.5) * 0.16;
      } else if (edge && y > -0.2) {
        x += (rnd(i, 4) - 0.5) * 0.08;
        z += (rnd(i, 5) - 0.5) * 0.08;
      }
      // chip one corner
      if (variant === 1 && x > 0.2 && z > 0.2 && y > 0.1) { x -= 0.12; z -= 0.1; y -= 0.08; }
      if (variant === 2 && x < -0.15 && y > 0.2) { y -= 0.16; x += 0.06; }
      pos.setXYZ(i, x, y, z);
    }
    geo.computeVertexNormals();
    return geo;
  }

  // ==================== RUINS (walls) ====================
  _hash2(x, y, salt = 0) {
    let h = (x * 374761393 + y * 668265263 + salt * 1442695041) >>> 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  _buildRuins(map, wallCoords, pillarCoords, W, H) {
    const g = map.grid;
    const isFloor = (x, y) => x >= 0 && y >= 0 && x < W && y < H && g[y][x] !== 0;
    const zone = map.zoneIdx % 3;
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    // Height class per wall tile:
    //  - camera-facing (walkable floor directly to the north, i.e. the wall is on the south side of a room) -> low rubble
    //  - north walls (floor to the south) -> tall broken masonry
    //  - side walls -> medium
    const tiles = [];
    for (const [x, y] of wallCoords) {
      const floorN = isFloor(x, y - 1) || isFloor(x - 1, y - 1) || isFloor(x + 1, y - 1);
      const floorS = isFloor(x, y + 1) || isFloor(x - 1, y + 1) || isFloor(x + 1, y + 1);
      let cls;
      if (floorN) cls = 'low';
      else if (floorS) cls = 'tall';
      else cls = 'mid';
      tiles.push({ x, y, cls });
    }

    // Dark fill for the interior of wall masses (tiles not adjacent to floor) so gaps between rubble read as shadow, not void
    const massPos = [];
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        if (g[y][x] !== 0) continue;
        let near = false;
        for (let dy = -1; dy <= 1 && !near; dy++) for (let dx = -1; dx <= 1; dx++) if (isFloor(x + dx, y + dy)) { near = true; break; }
        if (!near) massPos.push([x, y]);
      }
    }
    if (massPos.length) {
      const massGeo = new THREE.BoxGeometry(TILE_M * 1.02, 1.0, TILE_M * 1.02);
      const massMat = new THREE.MeshStandardMaterial({ color: zone === 1 ? 0x0d1413 : 0x12110e, roughness: 1.0 });
      const mass = new THREE.InstancedMesh(massGeo, massMat, massPos.length);
      mass.receiveShadow = true;
      massPos.forEach(([x, y], i) => {
        dummy.position.set((x + 0.5) * TILE_M, 0.42, (y + 0.5) * TILE_M);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        mass.setMatrixAt(i, dummy.matrix);
      });
      this.worldGroup.add(mass);
    }

    const blockGeos = [0, 1, 2].map(v => this._makeBrokenBlock(v));
    const ruinMat = createRuinMaterial(zone);
    // Broken masonry: contiguous wall runs become irregular ruined wall segments (real brick / plaster
    // textures) with collapsed gaps, jagged tops, tilted slabs and rubble. Camera-side runs stay low.
    const tileMap = new Map();
    for (const t of tiles) tileMap.set(t.x + ',' + t.y, t);
    const blocks = [];
    const visited = new Set();
    const runs = [];
    // horizontal runs first (along x), then remaining vertical runs (along z)
    for (const t of tiles) {
      const k = t.x + ',' + t.y;
      if (visited.has(k)) continue;
      if (tileMap.has((t.x - 1) + ',' + t.y)) continue;
      const run = [];
      let x = t.x;
      while (tileMap.has(x + ',' + t.y) && !visited.has(x + ',' + t.y)) {
        const tt = tileMap.get(x + ',' + t.y);
        run.push(tt); visited.add(x + ',' + t.y); x++;
      }
      runs.push({ dir: 'x', cells: run });
    }
    for (const t of tiles) {
      const k = t.x + ',' + t.y;
      if (visited.has(k)) continue;
      if (tileMap.has(t.x + ',' + (t.y - 1)) && !visited.has(t.x + ',' + (t.y - 1))) continue;
      const run = [];
      let y = t.y;
      while (tileMap.has(t.x + ',' + y) && !visited.has(t.x + ',' + y)) {
        run.push(tileMap.get(t.x + ',' + y)); visited.add(t.x + ',' + y); y++;
      }
      runs.push({ dir: 'z', cells: run });
    }
    const heightFor = (cls, r) => cls === 'low' ? 0.42 + r * 0.38 : cls === 'tall' ? 1.85 + r * 1.35 : 1.05 + r * 0.95;
    for (const run of runs) {
      const n = run.cells.length;
      let i = 0;
      while (i < n) {
        const c0 = run.cells[i];
        const segLen = Math.min(n - i, 1 + Math.floor(this._hash2(c0.x, c0.y, 41) * 2)); // 1–2 tiles
        const cells = run.cells.slice(i, i + segLen);
        i += segLen;
        const r1 = this._hash2(c0.x, c0.y, 42), r2 = this._hash2(c0.x, c0.y, 43), r3 = this._hash2(c0.x, c0.y, 44);
        const counts = { low: 0, tall: 0, mid: 0 };
        cells.forEach(c => counts[c.cls]++);
        const cls = counts.low >= counts.tall && counts.low >= counts.mid ? 'low' : (counts.tall >= counts.mid ? 'tall' : 'mid');
        const collapsed = cls !== 'low' && r3 > 0.82;
        let cx = 0, cz = 0;
        cells.forEach(c => { cx += (c.x + 0.5) * TILE_M; cz += (c.y + 0.5) * TILE_M; });
        cx /= cells.length; cz /= cells.length;
        const len = cells.length * TILE_M * (0.92 + r1 * 0.12);
        const thick = TILE_M * (cls === 'low' ? 0.55 + r2 * 0.16 : 0.68 + r2 * 0.18);
        const hgt = collapsed ? 0.32 + r1 * 0.28 : heightFor(cls, r1);
        blocks.push({
          x: cx + (run.dir === 'z' ? (r2 - 0.5) * 0.22 : 0),
          z: cz + (run.dir === 'x' ? (r3 - 0.5) * 0.22 : 0),
          sx: run.dir === 'x' ? len : thick,
          sz: run.dir === 'x' ? thick : len,
          h: hgt, y: -0.08,
          ry: (r2 - 0.5) * 0.08,
          rz: run.dir === 'x' ? (r3 - 0.5) * 0.07 : 0,
          rx: run.dir === 'z' ? (r3 - 0.5) * 0.07 : 0,
          shade: 0.7 + r2 * 0.28,
          variant: Math.floor(r1 * 3)
        });
        if (!collapsed && r2 > 0.28) {
          const topH = cls === 'low' ? 0.16 + r3 * 0.12 : 0.28 + r3 * 0.55;
          const topLen = len * (0.28 + r1 * 0.34);
          const off = (r3 - 0.5) * (len - topLen);
          blocks.push({
            x: cx + (run.dir === 'x' ? off : 0),
            z: cz + (run.dir === 'z' ? off : 0),
            sx: run.dir === 'x' ? topLen : thick * 0.72,
            sz: run.dir === 'x' ? thick * 0.72 : topLen,
            h: topH, y: hgt - 0.12,
            ry: (r1 - 0.5) * 0.4,
            rz: (r2 - 0.5) * 0.22,
            shade: 0.62 + r1 * 0.26,
            variant: Math.floor(r2 * 3)
          });
        }
      }
    }
    if (blocks.length) {
      const groups = blockGeos.map(() => []);
      for (const b of blocks) groups[(b.variant || 0) % groups.length].push(b);
      groups.forEach((list, gi) => {
        if (!list.length) return;
        const bm = new THREE.InstancedMesh(blockGeos[gi], ruinMat, list.length);
        bm.castShadow = true;
        bm.receiveShadow = true;
        list.forEach((b, i) => {
          dummy.position.set(b.x, b.y + b.h / 2, b.z);
          dummy.rotation.set(b.rx || 0, b.ry, b.rz || 0);
          dummy.scale.set(b.sx, b.h, b.sz);
          dummy.updateMatrix();
          bm.setMatrixAt(i, dummy.matrix);
          color.setScalar(b.shade);
          bm.setColorAt(i, color);
        });
        bm.instanceMatrix.needsUpdate = true;
        if (bm.instanceColor) bm.instanceColor.needsUpdate = true;
        this.worldGroup.add(bm);
      });
    }

    // Scanned rocks & rubble (Poly Haven CC0) piled along the ruin edges
    const rocks = assets3D.getRockPrototypes();
    if (rocks.length) {
      const perProto = rocks.map(() => []);
      const addRock = (pi, x, z, y, sx, sy, sz, ry, shade) => perProto[pi % rocks.length].push({ x, y, z, sx, sy, sz, ry, shade });
      for (const t of tiles) {
        const r1 = this._hash2(t.x, t.y, 11), r2 = this._hash2(t.x, t.y, 12), r3 = this._hash2(t.x, t.y, 13);
        const wx = (t.x + 0.5) * TILE_M, wz = (t.y + 0.5) * TILE_M;
        const n = (t.cls === 'low' ? 1 : 1) + (r2 > 0.6 ? 1 : 0);
        for (let k = 0; k < n; k++) {
          const a = this._hash2(t.x * 3 + k, t.y * 5 - k, 21), b = this._hash2(t.x - k, t.y + k * 7, 22), c = this._hash2(t.x + k, t.y - k, 23);
          const pi = Math.floor(a * rocks.length);
          const size = t.cls === 'low' ? 1.5 + b * 0.9 : 2.0 + b * 1.4;
          const relH = rocks[pi % rocks.length].relH || 0.6;
          let sy = size * (0.8 + c * 0.4);
          // keep camera-side rubble low
          if (t.cls === 'low') sy = Math.min(sy, 0.95 / Math.max(0.2, relH));
          // push rocks toward the floor side so they read as collapsed edges
          let ox = (b - 0.5) * 1.4, oz = (c - 0.5) * 1.4;
          if (t.cls === 'low') oz += 0.45;
          if (t.cls === 'tall') oz -= 0.35;
          addRock(pi, wx + ox, wz + oz, -0.12, size, sy, size * (0.85 + a * 0.3), a * 6.28, 0.7 + c * 0.35);
        }
        // rubble spill onto the floor edge on the camera side is avoided to keep readability; spill on north side ok
      }
      // pillars become broken rock/masonry stumps
      for (const [x, y] of pillarCoords) {
        const r1 = this._hash2(x, y, 31);
        addRock(Math.floor(r1 * rocks.length), (x + 0.5) * TILE_M, (y + 0.5) * TILE_M, -0.1, 1.9, 2.4 + r1 * 0.8, 1.9, r1 * 6.28, 0.85);
      }
      rocks.forEach((proto, pi) => {
        const list = perProto[pi];
        if (!list.length) return;
        const im = new THREE.InstancedMesh(proto.geometry, proto.material, list.length);
        im.castShadow = true;
        im.receiveShadow = true;
        list.forEach((r, i) => {
          dummy.position.set(r.x, r.y, r.z);
          dummy.rotation.set(0, r.ry, 0);
          dummy.scale.set(r.sx, r.sy, r.sz);
          dummy.updateMatrix();
          im.setMatrixAt(i, dummy.matrix);
          color.setScalar(r.shade);
          im.setColorAt(i, color);
        });
        im.instanceMatrix.needsUpdate = true;
        this.worldGroup.add(im);
      });
    } else {
      // fallback pillars if rocks are unavailable
      if (pillarCoords.length) {
        const pilGeo = new THREE.BoxGeometry(1.2, 2.6, 1.2);
        const pil = new THREE.InstancedMesh(pilGeo, ruinMat, pillarCoords.length);
        pillarCoords.forEach(([x, y], i) => {
          dummy.position.set((x + 0.5) * TILE_M, 1.3, (y + 0.5) * TILE_M);
          dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix();
          pil.setMatrixAt(i, dummy.matrix);
        });
        this.worldGroup.add(pil);
      }
    }
  }

  // ==================== BUILD 104×104 3D LEVEL ====================
  buildLevel(map) {
    this.currentMapRef = map;
    this._clearWorld();
    this.skillVFX.clear();

    const atmos = ZONE_ATMOS[map.zoneIdx % ZONE_ATMOS.length];
    this.scene.background.setHex(atmos.bg);
    this.scene.fog.color.setHex(atmos.fog);
    this.scene.fog.density = atmos.fogDensity;
    this.scene.environment = this._getEnvMap(map.zoneIdx);
    this.dirLight.color.setHex(atmos.dirCol);
    this.dirLight.intensity = atmos.dirInt;
    this.hemiLight.color.setHex(atmos.hemiSky);
    this.hemiLight.groundColor.setHex(atmos.hemiGnd);

    const tex = createZoneTextures(map.zoneIdx);
    const H = map.grid.length;
    const W = map.grid[0].length;

    const floorCoords = [];
    const pillarCoords = [];
    const wallCoords = [];

    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const v = map.grid[y][x];
        if (v === 1) {
          floorCoords.push([x, y]);
        } else if (v === 2) {
          floorCoords.push([x, y]);
          pillarCoords.push([x, y]);
        } else {
          const near =
            (y + 1 < H && map.grid[y + 1][x] !== 0) ||
            (y > 0 && map.grid[y - 1][x] !== 0) ||
            (x + 1 < W && map.grid[y][x + 1] !== 0) ||
            (x > 0 && map.grid[y][x - 1] !== 0) ||
            (y + 1 < H && x + 1 < W && map.grid[y + 1][x + 1] !== 0) ||
            (y + 1 < H && x > 0 && map.grid[y + 1][x - 1] !== 0) ||
            (y > 0 && x + 1 < W && map.grid[y - 1][x + 1] !== 0) ||
            (y > 0 && x > 0 && map.grid[y - 1][x - 1] !== 0);
          if (near) wallCoords.push([x, y]);
        }
      }
    }

    const dummy = new THREE.Object3D();

    // 1. Seamless natural terrain (real CC0 PBR textures blended by large noise patches, no tile grid)
    const worldW = W * TILE_M;
    const worldH = H * TILE_M;
    // dark ground far beyond the map so the void outside the ruins is never a pale backdrop
    const outer = new THREE.Mesh(
      new THREE.PlaneGeometry(worldW + 260, worldH + 260),
      new THREE.MeshStandardMaterial({ color: 0x070907, roughness: 1.0, metalness: 0.0 })
    );
    outer.rotation.x = -Math.PI / 2;
    outer.position.set(worldW * 0.5, -0.08, worldH * 0.5);
    outer.receiveShadow = true;
    this.worldGroup.add(outer);

    const floorMesh = new THREE.Mesh(new THREE.PlaneGeometry(worldW, worldH), createTerrainMaterial(map.zoneIdx));
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.set(worldW * 0.5, 0.0, worldH * 0.5);
    floorMesh.receiveShadow = true;
    this.worldGroup.add(floorMesh);

    // 2. Irregular ruins instead of brick boxes: broken masonry blocks + real scanned rocks, instanced.
    this._buildRuins(map, wallCoords, pillarCoords, W, H);

    // 3. Dead trees standing on the ground inside the ruin mass (never floating, never in passages)
    const isFloor = (x, y) => x >= 0 && y >= 0 && x < W && y < H && map.grid[y][x] !== 0;
    const clearOfFloor = (x, y, r) => {
      for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (isFloor(x + dx, y + dy)) return false;
      return true;
    };
    let treeCount = 0;
    for (let i = 0; i < wallCoords.length && treeCount < 70; i++) {
      const [tx, ty] = wallCoords[i];
      const h = (tx * 73856093 ^ ty * 19349663) >>> 0;
      if (h % 17 !== 0) continue;
      // keep trees at least one tile away from walkable floor so they don't hang over corridors
      if (!clearOfFloor(tx, ty, 1)) continue;
      const tk = (assets3D.isLoaded('prop_tree2') && (h % 2 === 1)) ? 'prop_tree2' : 'prop_tree1';
      if (!assets3D.isLoaded(tk)) continue;
      const tr = assets3D.instantiate(tk, { scaleMult: 0.8 + (h % 4) * 0.12 });
      tr.position.set((tx + 0.5) * TILE_M, 0, (ty + 0.5) * TILE_M);
      tr.rotation.y = (h % 360) * (Math.PI / 180);
      this.worldGroup.add(tr);
      treeCount++;
    }

    // 4. Static Environmental Props
    for (const pr of map.props) {
      const wx = pr.x * S, wz = pr.y * S;
      if (pr.kind === 'wreck') {
        const m = this._makePropMesh('wreck');
        m.position.set(wx, 0, wz);
        m.rotation.y = pr.rot || 0;
        this.worldGroup.add(m);
      } else if (pr.kind === 'lamp') {
        const m = this._makePropMesh('lamp');
        m.position.set(wx, 0, wz);
        m.rotation.y = (pr.seed || 0) * 1.3;
        this.worldGroup.add(m);
        this.lampMeshes.push({ mesh: m, wx, wz, seed: pr.seed || 0 });
      } else if (pr.kind === 'puddle') {
        const rad = (pr.r || 22) * S;
        // dark, wet, irregular puddle (no neon disc)
        const pCol = map.zoneIdx === 1 ? 0x1d2a22 : map.zoneIdx === 2 ? 0x1b2226 : 0x1e221a;
        const seg = 26;
        const shape = new THREE.Shape();
        const seed = Math.floor(pr.x * 7 + pr.y * 13);
        for (let k = 0; k <= seg; k++) {
          const a = (k % seg) / seg * Math.PI * 2;
          const rr = rad * (0.78 + 0.22 * Math.sin(a * 3 + seed) * Math.cos(a * 2 - seed * 0.7) + 0.08 * Math.sin(a * 5 + seed));
          const px2 = Math.cos(a) * rr, py2 = Math.sin(a) * rr * 0.8;
          if (k === 0) shape.moveTo(px2, py2); else shape.lineTo(px2, py2);
        }
        const pMesh = new THREE.Mesh(
          new THREE.ShapeGeometry(shape),
          new THREE.MeshStandardMaterial({
            color: pCol, roughness: 0.06, metalness: 0.35, transparent: true, opacity: 0.78,
            envMapIntensity: 2.2, depthWrite: false
          })
        );
        pMesh.rotation.x = -Math.PI / 2;
        pMesh.position.set(wx, 0.02, wz);
        pMesh.renderOrder = 1;
        this.worldGroup.add(pMesh);
      } else if (pr.kind === 'debris') {
        const dg = new THREE.Group();
        dg.position.set(wx, 0, wz);
        dg.rotation.y = pr.rot || 0;
        const rMat = new THREE.MeshStandardMaterial({ color: 0x3f433e, roughness: 0.9, metalness: 0.12 });
        for (let k = 0; k < 3; k++) {
          const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.14 + k * 0.05, 0), rMat);
          rock.position.set((k - 1) * 0.24, 0.10, (k % 2) * 0.18);
          rock.castShadow = true;
          rock.receiveShadow = true;
          dg.add(rock);
        }
        this.worldGroup.add(dg);
      }
    }

    // Small decorative debris and dry grass: two instanced meshes, no colliders
    {
      const stones = [], grass = [];
      for (const [x, y] of floorCoords) {
        for (let k = 0; k < 2; k++) {
          const a = this._hash2(x + k * 17, y - k * 11, 81);
          const b = this._hash2(x - k * 7, y + k * 19, 82);
          const c = this._hash2(x + k * 3, y + k * 5, 83);
          const wx = (x + b) * TILE_M, wz = (y + c) * TILE_M;
          const cluster = 0.5 + 0.5 * Math.sin(wx * 0.31 + Math.cos(wz * 0.27) * 2.0) * Math.cos(wz * 0.23 - wx * 0.08);
          if (a < 0.16 + cluster * 0.34) {
            (a < 0.14 ? stones : grass).push({ x: wx, z: wz, a: this._hash2(x + k, y, 84 + k), r: b * 6.283 });
          }
        }
      }
      const zone = map.zoneIdx % 3;
      const stoneGeo = new THREE.DodecahedronGeometry(1, 0);
      const stoneMat = new THREE.MeshStandardMaterial({ color: 0x77766c, roughness: 0.96 });
      const sm = new THREE.InstancedMesh(stoneGeo, stoneMat, stones.length);
      sm.castShadow = false;
      const blades = [];
      for (let k = 0; k < 5; k++) {
        const a = k * 2.4;
        const cx = Math.cos(a) * 0.13, cz = Math.sin(a) * 0.13;
        const h = 0.22 + (k % 3) * 0.09;
        const dx = Math.cos(a + 1.2) * 0.055, dz = Math.sin(a + 1.2) * 0.055;
        blades.push(cx - dx, 0, cz - dz, cx + dx, 0, cz + dz, cx + Math.cos(a) * 0.16, h, cz + Math.sin(a) * 0.16);
      }
      const grassGeo = new THREE.BufferGeometry();
      grassGeo.setAttribute('position', new THREE.Float32BufferAttribute(blades, 3));
      grassGeo.computeVertexNormals();
      const grassMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, side: THREE.DoubleSide });
      const gm = new THREE.InstancedMesh(grassGeo, grassMat, grass.length);
      gm.castShadow = false;
      const o = new THREE.Object3D();
      const col = new THREE.Color();
      stones.forEach((v, i) => {
        const sz = 0.07 + v.a * v.a * 0.24;
        o.position.set(v.x, sz * 0.18, v.z);
        o.rotation.set(v.a * 0.4, v.r, 0);
        o.scale.set(sz * 1.3, sz * 0.55, sz);
        o.updateMatrix(); sm.setMatrixAt(i, o.matrix);
        col.setHex(v.a > 0.72 ? 0x86634e : v.a > 0.35 ? 0x62635d : 0x41443e);
        sm.setColorAt(i, col);
      });
      grass.forEach((v, i) => {
        const sz = 0.7 + v.a * 1.1;
        o.position.set(v.x, 0.005, v.z);
        o.rotation.set(0, v.r, 0);
        o.scale.set(sz, sz, sz);
        o.updateMatrix(); gm.setMatrixAt(i, o.matrix);
        col.setHex(zone === 1 ? (v.a > 0.5 ? 0x466b52 : 0x355747) : (v.a > 0.65 ? 0x77734d : v.a > 0.3 ? 0x4e6040 : 0x3b5037));
        gm.setColorAt(i, col);
      });
      sm.receiveShadow = true;
      gm.receiveShadow = true;
      sm.computeBoundingSphere();
      gm.computeBoundingSphere();
      this.worldGroup.add(sm, gm);
    }

    // 5. Campfire Shrines
    for (const sh of map.shrines) {
      const m = this._makePropMesh('campfire');
      m.position.set(sh.x * S, 0, sh.y * S);
      this.worldGroup.add(m);
      this.shrineMeshes.push({ mesh: m, shrine: sh, wx: sh.x * S, wz: sh.y * S });
    }

    // 6. Secret Stash Chests
    for (const ch of map.chests) {
      const m = this._makePropMesh('chest');
      m.position.set(ch.x * S, 0, ch.y * S);
      this.worldGroup.add(m);
      this.chestMeshes.set(ch, m);
    }

    // 7. Destructible Barrels
    for (const bar of map.barrels) {
      const m = this._makePropMesh(bar.explosive ? 'barrel_explosive' : 'barrel');
      m.position.set(bar.x * S, 0, bar.y * S);
      this.worldGroup.add(m);
      this.barrelMeshes.set(bar, m);
    }

    // 8. Anomalies
    for (const an of map.anomalies) {
      const k = an.kind === 'acid' ? 'acid' : an.kind === 'fire' ? 'burner' : 'electro';
      const col = an.kind === 'acid' ? 0xa3e635 : an.kind === 'fire' ? 0xf97316 : 0x38bdf8;
      const g = createAnomalyModel(k);
      g.position.set(an.x * S, 0, an.y * S);
      const sc = Math.max(0.7, (an.radius * S) / 1.48);
      g.userData.disc.scale.setScalar(sc);
      this.worldGroup.add(g);
      this.anomalyMeshes.push({ group: g, disc: g.userData.disc, core: g.userData.core, an, col, wx: an.x * S, wz: an.y * S, baseSc: sc });
    }

    // 9. Exit Portal
    this.portalMesh = createPropModel('portal', this.hazardTex, this.glowTex);
    this.portalMesh.position.set(map.portal.x * S, 0, map.portal.y * S);
    this.portalMesh.userData.active = null;
    this.worldGroup.add(this.portalMesh);

    this.worldGroup.add(this.vfxGroup);
  }

  _clearWorld() {
    while (this.worldGroup.children.length > 0) {
      const ch = this.worldGroup.children[0];
      this.worldGroup.remove(ch);
      if (ch !== this.vfxGroup && !ch.userData?.isGLB) {
        ch.traverse(obj => {
          if (obj.userData?.isGLB) return;
          if (obj.geometry && obj.geometry !== this.projGeo && obj.geometry !== this.partGeo && obj.geometry !== this.ringGeo) {
            obj.geometry.dispose?.();
          }
        });
      }
    }
    this.heroMesh = null;
    this.heroClassId = null;
    this.enemyMeshes.clear();
    this.barrelMeshes.clear();
    this.chestMeshes.clear();
    this.shrineMeshes = [];
    this.lampMeshes = [];
    this.anomalyMeshes = [];
    this.lootMeshes.clear();
    this.summonMeshes.clear();
    this.portalMesh = null;
  }

  // ==================== MAIN GAMEPLAY 3D FRAME ====================
  renderGame(state, map, gameTime, screenShake) {
    // Rebuild only when the map changes or when the set of loaded dressing assets changes
    // (so the level is re-dressed once everything needed has arrived, never half-way repeatedly).
    let dressKey = terrainTexturesReady() ? 't' : '-';
    for (let i = 0; i < LEVEL_ASSET_KEYS.length; i++) {
      const k = LEVEL_ASSET_KEYS[i];
      dressKey += assets3D.isSettled(k) ? (assets3D.isLoaded(k) ? '1' : 'x') : '0';
    }
    if (this.currentMapRef !== map || this.levelDressKey !== dressKey) {
      this.buildLevel(map);
      splitInstancedChunks(this.worldGroup, 16);
      this.levelDressKey = dressKey;
    }
    this.titleGroup.visible = false;
    this.worldGroup.visible = true;

    const dt = Math.min(0.05, Math.max(0.001, gameTime - (this.lastTime || gameTime)));
    this.lastTime = gameTime;
    this._adaptResolution(dt);

    const p = state.player;
    const px = p.x * S;
    const pz = p.y * S;

    // 1. Sync Hero 3D Model (Real .glb Skeletal Rig + Per-Skill Cast Animation!)
    const wantHeroGLB = assets3D.isLoaded(`hero_${p.classId}`) && assets3D.hasHeroAnims();
    if (!this.heroMesh || this.heroClassId !== p.classId || (wantHeroGLB && !this.heroMesh.userData.isGLB)) {
      if (this.heroMesh) this.worldGroup.remove(this.heroMesh);
      this.heroClassId = p.classId;
      this.heroMesh = this._makeHeroMesh(p.classId);
      this.worldGroup.add(this.heroMesh);
    }
    this.heroMesh.position.set(px, 0, pz);
    smoothYaw(this.heroMesh, Math.PI / 2 - p.angle, dt);
    const hSpeed = Math.hypot(p.x - this.prevPlayerPos.x, p.y - this.prevPlayerPos.y) / dt; // px/s, frame-rate independent
    this.prevPlayerPos.x = p.x;
    this.prevPlayerPos.y = p.y;
    const moving = moveState(this.heroMesh.userData, hSpeed);
    this.heroMesh.userData.speedRatio = hSpeed / 150;
    if (this.atkPulse > 0) this.atkPulse = Math.max(0, this.atkPulse - 0.14);

    if (this.heroMesh.userData.isGLB) {
      animateChar(this.heroMesh, gameTime, moving, 0, this.atkPulse, dt);
    } else if (!applyHeroSkillAnimation(this.heroMesh, dt)) {
      animateChar(this.heroMesh, gameTime, moving, 0, this.atkPulse, dt);
    }
    if (this.heroMesh.userData.shieldMesh) {
      this.heroMesh.userData.shieldMesh.visible = p.shield > 0;
      this.heroMesh.userData.shieldMesh.rotation.y = gameTime * 1.4;
    }
    this.heroMesh.visible = !(p.stealthTimer > 0 && Math.floor(gameTime * 16) % 2 === 0);

    // 2. Smooth Isometric Diablo Camera + Shadow Rig
    const targetZoom = this.zoomLevels[this.zoomIdx];
    this.currentZoom += (targetZoom - this.currentZoom) * 0.12;
    const shakeX = (Math.random() - 0.5) * screenShake * 0.04;
    const shakeZ = (Math.random() - 0.5) * screenShake * 0.04;
    const cx = state.cam.x * S + shakeX;
    const cz = state.cam.y * S + shakeZ;

    this.camera.position.set(cx, 12.6 * this.currentZoom, cz + 13.8 * this.currentZoom);
    this.camera.lookAt(cx, 0.75, cz);

    this.dirLight.position.set(px + 11, 22, pz + 9);
    this.dirLight.target.position.set(px, 0, pz);
    this.heroLight.color.setHex(0xfff0dc);
    this.heroLight.intensity = 5.5;
    this.heroLight.position.set(px, 3.0, pz + 1.2);
    // attach rifle if it finished loading after the hero was created
    if (this.heroMesh.userData.isGLB && !this.heroMesh.userData.weaponChecked && assets3D.isSettled('prop_rifle')) {
      this.heroMesh.userData.weaponChecked = true;
      let hasGun = false;
      this.heroMesh.traverse(o => { if (o.userData && o.userData.isRifle) hasGun = true; });
      if (!hasGun && assets3D.isLoaded('prop_rifle')) {
        const rebuilt = this._makeHeroMesh(p.classId);
        this.worldGroup.remove(this.heroMesh);
        this.heroMesh = rebuilt;
        this.worldGroup.add(rebuilt);
      }
    }

    // 3. Sync Enemies
    for (const e of map.enemies) {
      const ex = e.x * S, ez = e.y * S;
      const distSq = (ex - cx) * (ex - cx) + (ez - cz) * (ez - cz);
      if (distSq > 950) {
        const old = this.enemyMeshes.get(e.id);
        if (old) old.visible = false;
        continue;
      }
      let mesh = this.enemyMeshes.get(e.id);
      const wantEnGLB = enemyAssetsReady(enemyToGLBKey(e.kind, e.isSideBoss, e.isBoss));
      if (!mesh || (wantEnGLB && !mesh.userData.isGLB)) {
        if (mesh) this.worldGroup.remove(mesh);
        mesh = this._makeEnemyMesh(e);
        this.worldGroup.add(mesh);
        this.enemyMeshes.set(e.id, mesh);
      }
      mesh.visible = true;
      mesh.position.set(ex, 0, ez);
      smoothYaw(mesh, Math.PI / 2 - e.angle, dt);
      const eud = mesh.userData;
      if (eud._px === undefined) { eud._px = e.x; eud._py = e.y; }
      const eSpeed = Math.hypot(e.x - eud._px, e.y - eud._py) / dt;
      eud._px = e.x; eud._py = e.y;
      const eMoving = moveState(eud, eSpeed) && e.stunTimer <= 0;
      eud.speedRatio = eSpeed / 110;
      // Attack: cooldown was just reset by a strike
      if (eud._atkPrev !== undefined && e.atkTimer > eud._atkPrev + 0.2 && eud.playAnim) eud.playAnim('attack', 0.45);
      eud._atkPrev = e.atkTimer;
      // Hit reaction on rising edge of hit flash, only when standing still or not attacking
      if (e.hitFlash > 0 && !eud._hitPrev && eud.playAnim && !eMoving && !(eud.upperShot)) eud.playAnim('hit', 0.28);
      eud._hitPrev = e.hitFlash > 0;
      animateChar(mesh, gameTime, eMoving, e.hitFlash, 0, dt);

      const ud = mesh.userData;
      if (ud.targetRing) {
        ud.targetRing.material.opacity = (map.currentTarget === e) ? 0.88 : (e.isBoss || e.isSideBoss ? 0.55 : 0.0);
      }
      if (ud.telegraphMesh) {
        ud.telegraphMesh.visible = e.specialTelegraph > 0;
        if (e.specialTelegraph > 0) {
          const prog = 1 - Math.min(1, e.specialTelegraph / 0.85);
          ud.telegraphMesh.scale.setScalar(0.35 + prog * 0.65);
          ud.telegraphMesh.material.opacity = 0.25 + prog * 0.5;
        }
      }
    }
    if (!this._liveIds) this._liveIds = new Set();
    this._liveIds.clear();
    for (let i = 0; i < map.enemies.length; i++) this._liveIds.add(map.enemies[i].id);
    for (const [id, mesh] of this.enemyMeshes.entries()) {
      if (!this._liveIds.has(id)) {
        const ud = mesh.userData;
        if (ud.dying === undefined && ud.playAnim && ud.actions && ud.actions.death && mesh.visible) {
          // Short death animation before the corpse is removed (visual only).
          ud.dying = 0.9;
          ud.oneShotTimer = 99;
          const d = ud.actions.death;
          if (ud.upperShot) { ud.upperShot.stop(); ud.upperShot = null; }
          for (const a of Object.values(ud.actions)) if (a !== d) a.fadeOut(0.1);
          if (ud.layered) {
            // layered locomotion actions are separate from ud.actions
            ud.mixer.stopAllAction();
          }
          d.reset().setLoop(THREE.LoopOnce, 1);
          d.clampWhenFinished = true;
          d.fadeIn(0.08).play();
          if (ud.targetRing) ud.targetRing.material.opacity = 0;
        }
        if (ud.dying !== undefined) {
          ud.dying -= dt;
          if (ud.mixer) ud.mixer.update(dt);
          if (ud.dying > 0) continue;
        }
        this.worldGroup.remove(mesh);
        this.enemyMeshes.delete(id);
        if (mesh.userData.poolKey) {
          if (!this._enemyPool) this._enemyPool = new Map();
          const pool = this._enemyPool.get(mesh.userData.poolKey) || [];
          if (pool.length < 6) { pool.push(mesh); this._enemyPool.set(mesh.userData.poolKey, pool); }
        }
      }
    }

    // 4. Sync Barrels, Chests, Shrines, Portal
    for (const [bar, mesh] of this.barrelMeshes.entries()) {
      if (!map.barrels.includes(bar)) {
        this.worldGroup.remove(mesh);
        this.barrelMeshes.delete(bar);
      }
    }
    for (const [ch, mesh] of this.chestMeshes.entries()) {
      if (mesh.userData.lid) {
        const target = ch.opened ? -1.9 : 0;
        mesh.userData.lid.rotation.x += (target - mesh.userData.lid.rotation.x) * 0.2;
      }
      // late-loaded chest model replaces fallback
      if (!mesh.userData.isGLB && assets3D.isLoaded('prop_chest')) {
        const nm = this._makePropMesh('chest');
        nm.position.copy(mesh.position);
        this.worldGroup.remove(mesh);
        this.worldGroup.add(nm);
        this.chestMeshes.set(ch, nm);
      }
    }
    for (const sObj of this.shrineMeshes) {
      const ud = sObj.mesh.userData;
      const active = !sObj.shrine.used;
      if (ud.flame) ud.flame.visible = active;
      if (ud.inner) ud.inner.visible = active;
      if (active) {
        if (ud.flame) ud.flame.scale.set(1 + Math.sin(gameTime * 14) * 0.14, 1 + Math.cos(gameTime * 16) * 0.18, 1);
        if (ud.inner) ud.inner.scale.set(1 + Math.cos(gameTime * 18) * 0.14, 1 + Math.sin(gameTime * 20) * 0.16, 1);
      }
    }
    if (this.portalMesh) {
      const pu = this.portalMesh.userData;
      if (pu.outer) pu.outer.rotation.z = gameTime * 1.6;
      if (pu.active !== map.portal.active) {
        pu.active = map.portal.active;
        const c = pu.active ? 0x22c55e : 0xef4444;
        if (pu.outer) { pu.outer.material.color.setHex(c); pu.outer.material.emissive.setHex(c); }
        if (pu.inner) pu.inner.material.color.setHex(c);
      }
    }

    // 5. Sync Anomalies
    for (const ao of this.anomalyMeshes) {
      const sc = ao.baseSc * (1 + Math.sin(ao.an.pulse) * 0.08);
      if (ao.disc) ao.disc.scale.setScalar(sc);
      if (ao.core) {
        ao.core.rotation.y = gameTime * 2.5;
        ao.core.position.y = 0.72 + Math.sin(gameTime * 3.5 + ao.wx) * 0.15;
      }
    }

    // 6. Sync Summons (Turrets & Drones)
    for (const s of map.summons) {
      let mesh = this.summonMeshes.get(s);
      if (!mesh) {
        mesh = createPropModel(s.kind === 'drone' ? 'drone' : 'turret', this.hazardTex, this.glowTex);
        this.worldGroup.add(mesh);
        this.summonMeshes.set(s, mesh);
      }
      mesh.position.set(s.x * S, s.kind === 'drone' ? 1.85 + Math.sin(gameTime * 5) * 0.15 : 0, s.y * S);
      if (mesh.userData.head) mesh.userData.head.rotation.y = gameTime * 2.5;
    }
    for (const [s, mesh] of this.summonMeshes.entries()) {
      if (!map.summons.includes(s)) {
        this.worldGroup.remove(mesh);
        this.summonMeshes.delete(s);
      }
    }

    // 7. Sync 3D Diablo Loot Pillars
    for (const drop of map.lootDrops) {
      let mesh = this.lootMeshes.get(drop);
      if (!mesh) {
        mesh = createLootPillar(drop.item.rarity);
        mesh.position.set(drop.x * S, 0, drop.y * S);
        this.worldGroup.add(mesh);
        this.lootMeshes.set(drop, mesh);
      }
      if (mesh.userData.crate) {
        mesh.userData.crate.rotation.y = gameTime * 2.8;
        mesh.userData.crate.position.y = 0.42 + Math.sin(gameTime * 4.5) * 0.12;
      }
    }
    for (const [drop, mesh] of this.lootMeshes.entries()) {
      if (!map.lootDrops.includes(drop)) {
        this.worldGroup.remove(mesh);
        this.lootMeshes.delete(drop);
      }
    }

    // 8. Sync Pooled VFX & Update 20 Unique 3D Skill Effects!
    this._syncVFX(map, gameTime);
    this.skillVFX.update(dt);

    // 9. Assign 8 Dynamic PointLights
    this._assignDynamicLights(cx, cz, map, gameTime);

    // 10. Drift 3D Atmospheric Ash
    this._updateAsh(cx, cz, gameTime);

    this._present();
  }

  _syncVFX(map, t) {
    for (let i = 0; i < map.projectiles.length; i++) {
      const pr = map.projectiles[i];
      let m = this.projPool[i];
      if (!m) {
        m = new THREE.Mesh(this.projGeo, new THREE.MeshBasicMaterial({ color: 0xffffff }));
        this.vfxGroup.add(m);
        this.projPool.push(m);
      }
      m.visible = true;
      m.position.set(pr.x * S, 1.05, pr.y * S);
      m.scale.setScalar(Math.max(0.7, pr.radius * 0.17));
      m.material.color.set(pr.color || '#facc15');
    }
    for (let i = map.projectiles.length; i < this.projPool.length; i++) this.projPool[i].visible = false;

    let pIdx = 0, rIdx = 0;
    for (const pt of map.particles) {
      const alpha = Math.max(0, pt.life / pt.maxLife);
      if (pt.ring) {
        let rm = this.ringPool[rIdx];
        if (!rm) {
          rm = new THREE.Mesh(this.ringGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
          rm.rotation.x = -Math.PI / 2;
          this.vfxGroup.add(rm);
          this.ringPool.push(rm);
        }
        rm.visible = true;
        rm.position.set(pt.x * S, 0.12, pt.y * S);
        rm.scale.setScalar(Math.max(0.2, pt.r * S));
        rm.material.color.set(pt.color || '#facc15');
        rm.material.opacity = alpha * 0.85;
        rIdx++;
      } else {
        let pm = this.partPool[pIdx];
        if (!pm) {
          pm = new THREE.Mesh(this.partGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false }));
          this.vfxGroup.add(pm);
          this.partPool.push(pm);
        }
        pm.visible = true;
        pm.position.set(pt.x * S, 0.55 + (1 - alpha) * 1.1, pt.y * S);
        pm.scale.setScalar(Math.max(0.3, pt.size * 0.25 * alpha));
        pm.material.color.set(pt.color || '#fb923c');
        pm.material.opacity = alpha;
        pIdx++;
      }
    }
    for (let i = pIdx; i < this.partPool.length; i++) this.partPool[i].visible = false;
    for (let i = rIdx; i < this.ringPool.length; i++) this.ringPool[i].visible = false;

    for (let i = 0; i < map.acidPools.length; i++) {
      const pool = map.acidPools[i];
      let am = this.acidPoolMeshes[i];
      if (!am) {
        am = new THREE.Mesh(this.acidGeo, new THREE.MeshBasicMaterial({ color: 0xa3e635, transparent: true, opacity: 0.48, blending: THREE.AdditiveBlending, depthWrite: false }));
        am.rotation.x = -Math.PI / 2;
        this.vfxGroup.add(am);
        this.acidPoolMeshes.push(am);
      }
      am.visible = true;
      am.position.set(pool.x * S, 0.05, pool.y * S);
      am.scale.setScalar(pool.radius * S);
    }
    for (let i = map.acidPools.length; i < this.acidPoolMeshes.length; i++) this.acidPoolMeshes[i].visible = false;

    for (let i = 0; i < map.orbs.length; i++) {
      const o = map.orbs[i];
      let om = this.orbPool[i];
      if (!om) {
        om = new THREE.Mesh(this.orbGeo, new THREE.MeshBasicMaterial({ color: 0xffffff }));
        this.vfxGroup.add(om);
        this.orbPool.push(om);
      }
      om.visible = true;
      om.position.set(o.x * S, 0.42 + Math.sin(t * 6 + i) * 0.1, o.y * S);
      om.rotation.y = t * 4;
      om.material.color.setHex(o.kind === 'hp' ? 0xef4444 : 0xeab308);
    }
    for (let i = map.orbs.length; i < this.orbPool.length; i++) this.orbPool[i].visible = false;
  }

  _assignDynamicLights(cx, cz, map, t) {
    const candidates = [];
    for (const sObj of this.shrineMeshes) {
      if (sObj.shrine.used) continue;
      const d = (sObj.wx - cx) ** 2 + (sObj.wz - cz) ** 2;
      if (d < 420) candidates.push({ d, x: sObj.wx, y: 1.5, z: sObj.wz, col: 0xf97316, int: 5.0 + Math.sin(t * 14) * 0.9, dist: 14 });
    }
    for (const lObj of this.lampMeshes) {
      const d = (lObj.wx - cx) ** 2 + (lObj.wz - cz) ** 2;
      if (d < 420) {
        const flick = Math.sin(t * 23 + lObj.seed) > 0.94 ? 0.35 : 1.0;
        candidates.push({ d, x: lObj.wx, y: 3.9, z: lObj.wz, col: 0xfde68a, int: 3.4 * flick, dist: 14 });
      }
    }
    for (const aObj of this.anomalyMeshes) {
      const d = (aObj.wx - cx) ** 2 + (aObj.wz - cz) ** 2;
      if (d < 420) candidates.push({ d, x: aObj.wx, y: 1.2, z: aObj.wz, col: aObj.col, int: 3.2, dist: 11 });
    }
    for (const drop of map.lootDrops) {
      if (drop.item.rarity === 'legendary' || drop.item.rarity === 'godlike' || drop.item.rarity === 'epic') {
        const wx = drop.x * S, wz = drop.y * S;
        const d = (wx - cx) ** 2 + (wz - cz) ** 2;
        if (d < 420) {
          const col = drop.item.rarity === 'godlike' ? 0xef4444 : drop.item.rarity === 'legendary' ? 0xeab308 : 0x3b82f6;
          candidates.push({ d: d * 0.5, x: wx, y: 2.2, z: wz, col, int: 4.2, dist: 12 });
        }
      }
    }
    const px = map.portal.x * S, pz = map.portal.y * S;
    const pd = (px - cx) ** 2 + (pz - cz) ** 2;
    if (pd < 500) {
      candidates.push({ d: pd * 0.4, x: px, y: 2.2, z: pz, col: map.portal.active ? 0x22c55e : 0xef4444, int: 4.8, dist: 14 });
    }

    candidates.sort((a, b) => a.d - b.d);
    for (let i = 0; i < this.lightPool.length; i++) {
      const pl = this.lightPool[i];
      if (i < candidates.length) {
        const c = candidates[i];
        pl.position.set(c.x, c.y, c.z);
        pl.color.setHex(c.col);
        pl.intensity = c.int;
        pl.distance = c.dist;
      } else {
        pl.intensity = 0;
      }
    }
  }

  _updateAsh(cx, cz, t) {
    this.ashPoints.position.set(cx, 0, cz);
    this.ashPoints.rotation.y = t * 0.04;
  }

  // ==================== 3D <-> 2D COORDINATE BRIDGE ====================
  screenToWorld(clientX, clientY) {
    const ndcX = (clientX / window.innerWidth) * 2 - 1;
    const ndcY = -(clientY / window.innerHeight) * 2 + 1;
    this.raycaster.setFromCamera({ x: ndcX, y: ndcY }, this.camera);
    const hit = this.raycaster.ray.intersectPlane(this.groundPlane, this.tmpHit);
    if (!hit) return null;
    return { x: hit.x / S, y: hit.z / S };
  }

  worldToScreen(wx, wy, heightM = 0) {
    this.tmpVec.set(wx * S, heightM, wy * S);
    this.tmpVec.project(this.camera);
    if (this.tmpVec.z > 1) return { x: -9999, y: -9999, visible: false };
    return {
      x: (this.tmpVec.x * 0.5 + 0.5) * window.innerWidth,
      y: (-this.tmpVec.y * 0.5 + 0.5) * window.innerHeight,
      visible: true
    };
  }
}

window.Renderer3D = new StrefarzRenderer3D();
window.Renderer3D.terrainReady = terrainTexturesReady;
window.Renderer3D.onTerrainReady = onTerrainTexturesReady;
window.Renderer3D.precompile = function () {
  try {
    const r = this;
    // Warm up enemy/hero shaders so their first appearance does not compile mid-fight.
    if (!r._warm) {
      r._warm = new THREE.Group();
      for (const k of ['enemy_maruder', 'enemy_monter', 'enemy_skoczek', 'enemy_ogar', 'boss_rzeznik', 'boss_widmo', 'boss_krab7', 'boss_wezel']) {
        try { if (assets3D.isLoaded(k)) { const m = assets3D.instantiate(k); m.position.set(0, -50, 0); r._warm.add(m); } } catch (e) {}
      }
      r.scene.add(r._warm);
    }
    r.renderer.compile(r.scene, r.camera);
    setTimeout(() => { if (r._warm) { r.scene.remove(r._warm); } }, 1500);
  } catch (e) { console.warn('precompile', e); }
};
