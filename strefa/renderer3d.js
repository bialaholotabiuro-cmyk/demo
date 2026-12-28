// STREFARZ 3D (Alpha v0.5 — Next-Gen 2026) — Three.js WebGL PBR + UnrealBloomPass + 20 Unique Skill VFX
import * as THREE from './lib/three.module.min.js';
import { EffectComposer } from './lib/post/EffectComposer.js';
import { RenderPass } from './lib/post/RenderPass.js';
import { UnrealBloomPass } from './lib/post/UnrealBloomPass.js';
import { OutputPass } from './lib/post/OutputPass.js';
import { createZoneTextures, createZoneEnvMap, createGlowTexture, createHazardTexture } from './textures3d.js';
import {
  createHeroModel,
  applyHeroSkillAnimation,
  createEnemyModel,
  createPropModel,
  createAnomalyModel,
  createLootPillar
} from './models3d.js';
import { SkillVFXManager } from './vfx3d.js';

const TILE_PX = 48;
const S = 1 / 24; // 48px tile === 2.0 meters in 3D world
const TILE_M = TILE_PX * S; // 2.0m

const ZONE_ATMOS = [
  { bg: 0x090e0b, fog: 0x0a100c, fogDensity: 0.015, dirCol: 0xfff0d4, dirInt: 2.25, hemiSky: 0x8fb3a5, hemiGnd: 0x363c31 },
  { bg: 0x060d0d, fog: 0x071212, fogDensity: 0.016, dirCol: 0xc2f2ea, dirInt: 2.05, hemiSky: 0x62a09a, hemiGnd: 0x223330 },
  { bg: 0x0c080a, fog: 0x100a0c, fogDensity: 0.015, dirCol: 0xffd5b0, dirInt: 2.18, hemiSky: 0x9b7970, hemiGnd: 0x332a30 }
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

function animateChar(mesh, t, moving, hitFlash, atkPulse) {
  const ud = mesh.userData;
  if (!ud || !ud.body) return;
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

class StrefarzRenderer3D {
  constructor() {
    this.canvas = document.getElementById('glCanvas');
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: 'high-performance'
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.48;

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

    // Lighting rig
    this.hemiLight = new THREE.HemisphereLight(0x8fb3a5, 0x363c31, 1.45);
    this.scene.add(this.hemiLight);

    this.dirLight = new THREE.DirectionalLight(0xfff0d4, 2.2);
    this.dirLight.castShadow = true;
    this.dirLight.shadow.mapSize.width = 1024;
    this.dirLight.shadow.mapSize.height = 1024;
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
    for (let i = 0; i < 8; i++) {
      const pl = new THREE.PointLight(0xffffff, 0, 13, 1.5);
      pl.visible = false;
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

    // Build Live 3D Title Diorama
    this.titleHeroClass = null;
    this.titleHeroMesh = null;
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

  resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    this.renderer.setSize(w, h);
    if (this.composer) this.composer.setSize(w, h);
    if (this.bloomPass) this.bloomPass.setSize(w, h);
  }

  toggleZoom() {
    this.zoomIdx = (this.zoomIdx + 1) % this.zoomLevels.length;
    return this.zoomLevels[this.zoomIdx];
  }

  triggerAttackPulse() {
    this.atkPulse = 1.0;
  }

  // Trigger one of the 20 unique 3D skill animations + bloom VFX!
  triggerSkillVFX(classId, skillIdx, heroX, heroY, angle, targets = []) {
    this.skillVFX.triggerSkill(classId, skillIdx, heroX, heroY, angle, targets);
    if (this.heroMesh && this.heroMesh.userData) {
      const dur = skillIdx === 3 ? 0.85 : 0.48;
      this.heroMesh.userData.skillAnim = { key: `${classId}_${skillIdx}`, life: dur, max: dur };
    }
  }

  _present() {
    if (this.useBloom && this.composer) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }

  // ==================== LIVE 3D TITLE DIORAMA ====================
  _buildTitleDiorama() {
    const tex = createZoneTextures(0);
    tex.floorMap.repeat.set(8, 8);
    tex.floorNormal.repeat.set(8, 8);
    tex.floorRough.repeat.set(8, 8);
    const gnd = new THREE.Mesh(
      new THREE.PlaneGeometry(34, 34),
      new THREE.MeshStandardMaterial({
        map: tex.floorMap,
        normalMap: tex.floorNormal,
        normalScale: new THREE.Vector2(1.15, 1.15),
        roughnessMap: tex.floorRough,
        roughness: 0.92,
        metalness: 0.14
      })
    );
    gnd.rotation.x = -Math.PI / 2;
    gnd.receiveShadow = true;
    this.titleGroup.add(gnd);

    const wMat = new THREE.MeshStandardMaterial({
      map: tex.wallMap,
      normalMap: tex.wallNormal,
      normalScale: new THREE.Vector2(1.1, 1.1),
      roughness: 0.82,
      metalness: 0.18
    });
    for (let i = -3; i <= 3; i++) {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(2.2, 3.0 + (i % 2) * 0.5, 1.0), wMat);
      wall.position.set(i * 2.2, 1.5, -5.2);
      wall.castShadow = true;
      wall.receiveShadow = true;
      this.titleGroup.add(wall);
    }
    const wreck = createPropModel('wreck', this.hazardTex, this.glowTex);
    wreck.position.set(-4.2, 0, -2.1);
    wreck.rotation.y = 0.55;
    this.titleGroup.add(wreck);

    const lamp = createPropModel('lamp', this.hazardTex, this.glowTex);
    lamp.position.set(3.8, 0, -2.6);
    lamp.rotation.y = -0.8;
    this.titleGroup.add(lamp);

    this.titleCampfire = createPropModel('campfire', this.hazardTex, this.glowTex);
    this.titleCampfire.position.set(1.5, 0, 0.9);
    this.titleGroup.add(this.titleCampfire);

    const barrel1 = createPropModel('barrel_explosive', this.hazardTex, this.glowTex);
    barrel1.position.set(-2.3, 0, -3.4);
    this.titleGroup.add(barrel1);
    const barrel2 = createPropModel('barrel', this.hazardTex, this.glowTex);
    barrel2.position.set(-1.5, 0, -3.7);
    this.titleGroup.add(barrel2);
  }

  renderTitle(classId, t) {
    this.worldGroup.visible = false;
    this.titleGroup.visible = true;
    this.scene.environment = this._getEnvMap(0);

    if (this.titleHeroClass !== classId) {
      if (this.titleHeroMesh) this.titleGroup.remove(this.titleHeroMesh);
      this.titleHeroClass = classId;
      this.titleHeroMesh = attachHeroShield(createHeroModel(classId));
      this.titleHeroMesh.position.set(-0.3, 0, 0.1);
      this.titleHeroMesh.rotation.y = 0.35;
      this.titleGroup.add(this.titleHeroMesh);
    }

    if (this.titleHeroMesh) {
      animateChar(this.titleHeroMesh, t, false, 0, 0);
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

    for (const pl of this.lightPool) pl.visible = false;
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

    // 1. Instanced 512×512 PBR Wet/Dry Floor Slabs (Albedo + Normal + Roughness)
    const floorGeo = new THREE.BoxGeometry(TILE_M, 0.2, TILE_M);
    const floorMat = new THREE.MeshStandardMaterial({
      map: tex.floorMap,
      normalMap: tex.floorNormal,
      normalScale: new THREE.Vector2(1.2, 1.2),
      roughnessMap: tex.floorRough,
      roughness: 0.92,
      metalness: 0.16,
      envMapIntensity: 1.4
    });
    const floorInst = new THREE.InstancedMesh(floorGeo, floorMat, floorCoords.length);
    floorInst.receiveShadow = true;
    for (let i = 0; i < floorCoords.length; i++) {
      const [tx, ty] = floorCoords[i];
      dummy.position.set((tx + 0.5) * TILE_M, -0.1, (ty + 0.5) * TILE_M);
      dummy.rotation.set(0, ((tx * 7 + ty * 13) % 4) * (Math.PI / 2), 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      floorInst.setMatrixAt(i, dummy.matrix);
    }
    floorInst.instanceMatrix.needsUpdate = true;
    this.worldGroup.add(floorInst);

    // 2. Instanced 512×512 PBR Concrete Walls + Beveled Steel Parapet Cap
    const wallH = 2.75;
    const wallGeo = new THREE.BoxGeometry(TILE_M, wallH, TILE_M);
    const wallMat = new THREE.MeshStandardMaterial({
      map: tex.wallMap,
      normalMap: tex.wallNormal,
      normalScale: new THREE.Vector2(1.25, 1.25),
      roughness: 0.80,
      metalness: 0.20,
      envMapIntensity: 1.25
    });
    const wallInst = new THREE.InstancedMesh(wallGeo, wallMat, wallCoords.length);
    wallInst.castShadow = true;
    wallInst.receiveShadow = true;

    const capGeo = new THREE.BoxGeometry(TILE_M + 0.14, 0.24, TILE_M + 0.14);
    const capMat = new THREE.MeshStandardMaterial({ color: tex.pal.wallTop, roughness: 0.45, metalness: 0.55, envMapIntensity: 1.4 });
    const capInst = new THREE.InstancedMesh(capGeo, capMat, wallCoords.length);
    capInst.receiveShadow = true;

    for (let i = 0; i < wallCoords.length; i++) {
      const [tx, ty] = wallCoords[i];
      dummy.position.set((tx + 0.5) * TILE_M, wallH / 2, (ty + 0.5) * TILE_M);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      wallInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set((tx + 0.5) * TILE_M, wallH + 0.11, (ty + 0.5) * TILE_M);
      dummy.updateMatrix();
      capInst.setMatrixAt(i, dummy.matrix);
    }
    wallInst.instanceMatrix.needsUpdate = true;
    capInst.instanceMatrix.needsUpdate = true;
    this.worldGroup.add(wallInst);
    this.worldGroup.add(capInst);

    // 3. Instanced Reinforced Concrete Pillars + Steel Base Plinths
    if (pillarCoords.length > 0) {
      const pilGeo = new THREE.BoxGeometry(1.06, 3.2, 1.06);
      const pilInst = new THREE.InstancedMesh(pilGeo, wallMat, pillarCoords.length);
      pilInst.castShadow = true;
      pilInst.receiveShadow = true;

      const baseGeo = new THREE.BoxGeometry(1.28, 0.32, 1.28);
      const baseInst = new THREE.InstancedMesh(baseGeo, capMat, pillarCoords.length);
      baseInst.receiveShadow = true;

      for (let i = 0; i < pillarCoords.length; i++) {
        const [tx, ty] = pillarCoords[i];
        dummy.position.set((tx + 0.5) * TILE_M, 1.6, (ty + 0.5) * TILE_M);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        pilInst.setMatrixAt(i, dummy.matrix);

        dummy.position.set((tx + 0.5) * TILE_M, 0.16, (ty + 0.5) * TILE_M);
        dummy.updateMatrix();
        baseInst.setMatrixAt(i, dummy.matrix);
      }
      pilInst.instanceMatrix.needsUpdate = true;
      baseInst.instanceMatrix.needsUpdate = true;
      this.worldGroup.add(pilInst);
      this.worldGroup.add(baseInst);
    }

    // 4. Static Environmental Props
    for (const pr of map.props) {
      const wx = pr.x * S, wz = pr.y * S;
      if (pr.kind === 'wreck') {
        const m = createPropModel('wreck', this.hazardTex, this.glowTex);
        m.position.set(wx, 0, wz);
        m.rotation.y = pr.rot || 0;
        this.worldGroup.add(m);
      } else if (pr.kind === 'lamp') {
        const m = createPropModel('lamp', this.hazardTex, this.glowTex);
        m.position.set(wx, 0, wz);
        m.rotation.y = (pr.seed || 0) * 1.3;
        this.worldGroup.add(m);
        this.lampMeshes.push({ mesh: m, wx, wz, seed: pr.seed || 0 });
      } else if (pr.kind === 'puddle') {
        const rad = (pr.r || 22) * S;
        const pCol = map.zoneIdx === 1 ? 0x84cc16 : map.zoneIdx === 2 ? 0x38bdf8 : 0x65a30d;
        const pMesh = new THREE.Mesh(
          new THREE.CircleGeometry(rad, 18),
          new THREE.MeshStandardMaterial({
            color: pCol, emissive: new THREE.Color(pCol), emissiveIntensity: 1.15,
            roughness: 0.08, metalness: 0.65, transparent: true, opacity: 0.62
          })
        );
        pMesh.rotation.x = -Math.PI / 2;
        pMesh.position.set(wx, 0.025, wz);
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

    // 5. Campfire Shrines
    for (const sh of map.shrines) {
      const m = createPropModel('campfire', this.hazardTex, this.glowTex);
      m.position.set(sh.x * S, 0, sh.y * S);
      this.worldGroup.add(m);
      this.shrineMeshes.push({ mesh: m, shrine: sh, wx: sh.x * S, wz: sh.y * S });
    }

    // 6. Secret Stash Chests
    for (const ch of map.chests) {
      const m = createPropModel('chest', this.hazardTex, this.glowTex);
      m.position.set(ch.x * S, 0, ch.y * S);
      this.worldGroup.add(m);
      this.chestMeshes.set(ch, m);
    }

    // 7. Destructible Barrels
    for (const bar of map.barrels) {
      const m = createPropModel(bar.explosive ? 'barrel_explosive' : 'barrel', this.hazardTex, this.glowTex);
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
      if (ch !== this.vfxGroup) {
        ch.traverse(obj => {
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
    if (this.currentMapRef !== map) {
      this.buildLevel(map);
    }
    this.titleGroup.visible = false;
    this.worldGroup.visible = true;

    const dt = Math.min(0.05, Math.max(0.001, gameTime - (this.lastTime || gameTime)));
    this.lastTime = gameTime;

    const p = state.player;
    const px = p.x * S;
    const pz = p.y * S;

    // 1. Sync Hero 3D Model + Per-Skill Cast Animation!
    if (!this.heroMesh || this.heroClassId !== p.classId) {
      if (this.heroMesh) this.worldGroup.remove(this.heroMesh);
      this.heroClassId = p.classId;
      this.heroMesh = attachHeroShield(createHeroModel(p.classId));
      this.worldGroup.add(this.heroMesh);
    }
    this.heroMesh.position.set(px, 0, pz);
    this.heroMesh.rotation.y = Math.PI / 2 - p.angle;
    const moving = Math.hypot(p.x - this.prevPlayerPos.x, p.y - this.prevPlayerPos.y) > 0.35;
    this.prevPlayerPos.x = p.x;
    this.prevPlayerPos.y = p.y;
    if (this.atkPulse > 0) this.atkPulse = Math.max(0, this.atkPulse - 0.14);

    if (!applyHeroSkillAnimation(this.heroMesh, dt)) {
      animateChar(this.heroMesh, gameTime, moving, 0, this.atkPulse);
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
    this.heroLight.color.setHex(0xffe8c8);
    this.heroLight.intensity = 8.0;
    this.heroLight.position.set(px, 3.0, pz);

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
      if (!mesh) {
        mesh = attachEnemyDecor(createEnemyModel(e.kind, e.isSideBoss, e.isBoss), e);
        this.worldGroup.add(mesh);
        this.enemyMeshes.set(e.id, mesh);
      }
      mesh.visible = true;
      mesh.position.set(ex, 0, ez);
      mesh.rotation.y = Math.PI / 2 - e.angle;
      animateChar(mesh, gameTime, e.aggro && e.stunTimer <= 0, e.hitFlash, 0);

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
    for (const [id, mesh] of this.enemyMeshes.entries()) {
      if (!map.enemies.some(en => en.id === id)) {
        this.worldGroup.remove(mesh);
        this.enemyMeshes.delete(id);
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
      if (mesh.userData.lid) mesh.userData.lid.rotation.x = ch.opened ? -1.85 : 0;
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
        pl.visible = true;
        pl.position.set(c.x, c.y, c.z);
        pl.color.setHex(c.col);
        pl.intensity = c.int;
        pl.distance = c.dist;
      } else {
        pl.visible = false;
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
