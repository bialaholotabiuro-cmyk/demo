// STREFARZ 3D (Alpha v0.4) — Full Three.js WebGL Isometric 3D Engine
import * as THREE from './lib/three.module.min.js';
import { createZoneTextures, createGlowTexture } from './textures3d.js';
import {
  buildHeroModel,
  buildEnemyModel,
  animateCharacter,
  buildWreckProp,
  buildLampProp,
  buildCampfireProp,
  buildChestProp,
  buildBarrelProp,
  buildPortalProp,
  buildSummonModel,
  buildLootDropModel
} from './models3d.js';

const TILE_PX = 48;
const S = 1 / 24; // 48px tile === 2.0 meters in 3D world
const TILE_M = TILE_PX * S; // 2.0m

const ZONE_ATMOS = [
  { bg: 0x0a0e0b, fog: 0x0b100c, fogDensity: 0.015, dirCol: 0xfff0d4, dirInt: 2.15, hemiSky: 0x8aa89c, hemiGnd: 0x363b30 },
  { bg: 0x070d0d, fog: 0x081211, fogDensity: 0.016, dirCol: 0xc2f0e8, dirInt: 1.95, hemiSky: 0x629690, hemiGnd: 0x243330 },
  { bg: 0x0c090a, fog: 0x100b0c, fogDensity: 0.015, dirCol: 0xffd5b0, dirInt: 2.10, hemiSky: 0x96766e, hemiGnd: 0x332b30 }
];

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
    this.renderer.toneMappingExposure = 1.62;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0a0e0b);
    this.scene.fog = new THREE.FogExp2(0x0b100c, 0.022);

    this.camera = new THREE.PerspectiveCamera(39, window.innerWidth / window.innerHeight, 0.5, 140);
    this.zoomLevels = [1.0, 0.72, 1.28];
    this.zoomIdx = 0;
    this.currentZoom = 1.0;

    this.raycaster = new THREE.Raycaster();
    this.groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    this.tmpVec = new THREE.Vector3();
    this.tmpHit = new THREE.Vector3();

    // Lighting rig
    this.hemiLight = new THREE.HemisphereLight(0x8aa89c, 0x363b30, 1.55);
    this.scene.add(this.hemiLight);

    this.dirLight = new THREE.DirectionalLight(0xbfd4c8, 1.15);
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

    // Hero headlamp / local visibility light
    this.heroLight = new THREE.PointLight(0xffe9c4, 7.5, 22, 1.15);
    this.heroLight.position.set(0, 3.0, 0);
    this.scene.add(this.heroLight);

    // Dynamic pooled point lights for campfires, lamps, anomalies, explosions, legendary drops
    this.lightPool = [];
    for (let i = 0; i < 8; i++) {
      const pl = new THREE.PointLight(0xffffff, 0, 12, 1.6);
      pl.visible = false;
      this.scene.add(pl);
      this.lightPool.push(pl);
    }

    // Scene Groups
    this.worldGroup = new THREE.Group();
    this.scene.add(this.worldGroup);

    this.titleGroup = new THREE.Group();
    this.scene.add(this.titleGroup);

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

    // Pooled VFX meshes (projectiles, particles, shockwave rings, acid pools, orbs)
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
    this.ashCount = 260;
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
      size: 0.16,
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

    window.addEventListener('resize', () => this.resize());
  }

  resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    this.renderer.setSize(w, h);
  }

  toggleZoom() {
    this.zoomIdx = (this.zoomIdx + 1) % this.zoomLevels.length;
    return this.zoomLevels[this.zoomIdx];
  }

  triggerAttackPulse() {
    this.atkPulse = 1.0;
  }

  // ==================== LIVE 3D TITLE DIORAMA ====================
  _buildTitleDiorama() {
    const tex = createZoneTextures(0);
    tex.floorMap.repeat.set(8, 8);
    tex.floorBump.repeat.set(8, 8);
    const gnd = new THREE.Mesh(
      new THREE.PlaneGeometry(34, 34),
      new THREE.MeshStandardMaterial({ map: tex.floorMap, bumpMap: tex.floorBump, bumpScale: 0.06, roughness: 0.88, metalness: 0.1 })
    );
    gnd.rotation.x = -Math.PI / 2;
    gnd.receiveShadow = true;
    this.titleGroup.add(gnd);

    // Ruined background walls & pillars
    const wMat = new THREE.MeshStandardMaterial({ map: tex.wallMap, roughness: 0.85, metalness: 0.15 });
    for (let i = -3; i <= 3; i++) {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(2.2, 3.0 + (i % 2) * 0.5, 1.0), wMat);
      wall.position.set(i * 2.2, 1.5, -5.2);
      wall.castShadow = true;
      wall.receiveShadow = true;
      this.titleGroup.add(wall);
    }
    const wreck = buildWreckProp();
    wreck.position.set(-4.2, 0, -2.1);
    wreck.rotation.y = 0.55;
    this.titleGroup.add(wreck);

    const lamp = buildLampProp();
    lamp.position.set(3.8, 0, -2.6);
    lamp.rotation.y = -0.8;
    this.titleGroup.add(lamp);

    this.titleCampfire = buildCampfireProp();
    this.titleCampfire.position.set(1.5, 0, 0.9);
    this.titleGroup.add(this.titleCampfire);

    const barrel1 = buildBarrelProp(true);
    barrel1.position.set(-2.3, 0, -3.4);
    this.titleGroup.add(barrel1);
    const barrel2 = buildBarrelProp(false);
    barrel2.position.set(-1.5, 0, -3.7);
    this.titleGroup.add(barrel2);
  }

  renderTitle(classId, t) {
    this.worldGroup.visible = false;
    this.titleGroup.visible = true;

    if (this.titleHeroClass !== classId) {
      if (this.titleHeroMesh) this.titleGroup.remove(this.titleHeroMesh);
      this.titleHeroClass = classId;
      this.titleHeroMesh = buildHeroModel(classId);
      this.titleHeroMesh.position.set(-0.3, 0, 0.1);
      this.titleHeroMesh.rotation.y = 0.35;
      this.titleGroup.add(this.titleHeroMesh);
    }

    if (this.titleHeroMesh) {
      animateCharacter(this.titleHeroMesh, t, false, 0, 0);
      this.titleHeroMesh.rotation.y = 0.35 + Math.sin(t * 0.45) * 0.25;
    }

    // Animate title campfire
    const cf = this.titleCampfire.userData;
    cf.flameOuter.scale.set(1 + Math.sin(t * 14) * 0.12, 1 + Math.cos(t * 17) * 0.16, 1 + Math.sin(t * 13) * 0.12);
    cf.flameInner.scale.set(1 + Math.cos(t * 18) * 0.14, 1 + Math.sin(t * 21) * 0.18, 1);

    // Lighting for title diorama
    this.scene.background.setHex(0x090d0a);
    this.scene.fog.color.setHex(0x090d0a);
    this.scene.fog.density = 0.032;

    this.dirLight.position.set(8, 14, 10);
    this.dirLight.target.position.set(0, 0, 0);
    this.heroLight.color.setHex(0xf97316);
    this.heroLight.intensity = 9.5 + Math.sin(t * 15) * 1.1;
    this.heroLight.position.set(1.5, 1.4, 0.9);

    for (const pl of this.lightPool) pl.visible = false;
    this.lightPool[0].visible = true;
    this.lightPool[0].color.setHex(0xfde68a);
    this.lightPool[0].intensity = 2.8;
    this.lightPool[0].position.set(3.2, 3.8, -2.0);

    // Orbit camera gently around the diorama
    const ang = Math.sin(t * 0.22) * 0.32;
    this.camera.position.set(Math.sin(ang) * 9.5, 5.4, Math.cos(ang) * 9.5);
    this.camera.lookAt(0, 1.25, -0.5);

    this._updateAsh(0, 0, t);
    this.renderer.render(this.scene, this.camera);
  }

  // ==================== BUILD 104×104 3D LEVEL ====================
  buildLevel(map) {
    this.currentMapRef = map;
    this._clearWorld();

    const atmos = ZONE_ATMOS[map.zoneIdx % ZONE_ATMOS.length];
    this.scene.background.setHex(atmos.bg);
    this.scene.fog.color.setHex(atmos.fog);
    this.scene.fog.density = atmos.fogDensity;
    this.dirLight.color.setHex(atmos.dirCol);
    this.dirLight.intensity = atmos.dirInt;
    this.hemiLight.color.setHex(atmos.hemiSky);
    this.hemiLight.groundColor.setHex(atmos.hemiGnd);

    const tex = createZoneTextures(map.zoneIdx);
    const H = map.grid.length;
    const W = map.grid[0].length;

    // Count walkable floors, pillars, and visible border walls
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
          // Only instantiate walls adjacent to walkable tiles (huge perf win!)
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

    // 1. Instanced Floor Slabs
    const floorGeo = new THREE.BoxGeometry(TILE_M, 0.2, TILE_M);
    const floorMat = new THREE.MeshStandardMaterial({
      map: tex.floorMap,
      bumpMap: tex.floorBump,
      bumpScale: 0.05,
      roughness: 0.86,
      metalness: 0.12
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

    // 2. Instanced 3D Soviet Concrete Walls + Top Parapet Trim
    const wallH = 2.65;
    const wallGeo = new THREE.BoxGeometry(TILE_M, wallH, TILE_M);
    const wallMat = new THREE.MeshStandardMaterial({
      map: tex.wallMap,
      roughness: 0.84,
      metalness: 0.16
    });
    const wallInst = new THREE.InstancedMesh(wallGeo, wallMat, wallCoords.length);
    wallInst.castShadow = true;
    wallInst.receiveShadow = true;

    const capGeo = new THREE.BoxGeometry(TILE_M + 0.10, 0.22, TILE_M + 0.10);
    const capMat = new THREE.MeshStandardMaterial({ color: tex.pal.wallTop, roughness: 0.78, metalness: 0.22 });
    const capInst = new THREE.InstancedMesh(capGeo, capMat, wallCoords.length);
    capInst.receiveShadow = true;

    for (let i = 0; i < wallCoords.length; i++) {
      const [tx, ty] = wallCoords[i];
      dummy.position.set((tx + 0.5) * TILE_M, wallH / 2, (ty + 0.5) * TILE_M);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      wallInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set((tx + 0.5) * TILE_M, wallH + 0.10, (ty + 0.5) * TILE_M);
      dummy.updateMatrix();
      capInst.setMatrixAt(i, dummy.matrix);
    }
    wallInst.instanceMatrix.needsUpdate = true;
    capInst.instanceMatrix.needsUpdate = true;
    this.worldGroup.add(wallInst);
    this.worldGroup.add(capInst);

    // 3. Instanced Concrete Pillars
    if (pillarCoords.length > 0) {
      const pilGeo = new THREE.BoxGeometry(1.08, 3.1, 1.08);
      const pilInst = new THREE.InstancedMesh(pilGeo, wallMat, pillarCoords.length);
      pilInst.castShadow = true;
      pilInst.receiveShadow = true;
      for (let i = 0; i < pillarCoords.length; i++) {
        const [tx, ty] = pillarCoords[i];
        dummy.position.set((tx + 0.5) * TILE_M, 1.55, (ty + 0.5) * TILE_M);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        pilInst.setMatrixAt(i, dummy.matrix);
      }
      pilInst.instanceMatrix.needsUpdate = true;
      this.worldGroup.add(pilInst);
    }

    // 4. Static Environmental Props (Wrecks, Lamps, Radioactive Puddles, Rubble)
    for (const pr of map.props) {
      const wx = pr.x * S, wz = pr.y * S;
      if (pr.kind === 'wreck') {
        const m = buildWreckProp();
        m.position.set(wx, 0, wz);
        m.rotation.y = pr.rot || 0;
        this.worldGroup.add(m);
      } else if (pr.kind === 'lamp') {
        const m = buildLampProp();
        m.position.set(wx, 0, wz);
        m.rotation.y = (pr.seed || 0) * 1.3;
        this.worldGroup.add(m);
        this.lampMeshes.push({ mesh: m, wx, wz, seed: pr.seed || 0 });
      } else if (pr.kind === 'puddle') {
        const rad = (pr.r || 22) * S;
        const pCol = map.zoneIdx === 1 ? 0x84cc16 : map.zoneIdx === 2 ? 0x38bdf8 : 0x65a30d;
        const pMesh = new THREE.Mesh(
          new THREE.CircleGeometry(rad, 16),
          new THREE.MeshStandardMaterial({
            color: pCol, emissive: new THREE.Color(pCol), emissiveIntensity: 0.65,
            roughness: 0.15, metalness: 0.4, transparent: true, opacity: 0.58
          })
        );
        pMesh.rotation.x = -Math.PI / 2;
        pMesh.position.set(wx, 0.025, wz);
        this.worldGroup.add(pMesh);
      } else if (pr.kind === 'debris') {
        const dg = new THREE.Group();
        dg.position.set(wx, 0, wz);
        dg.rotation.y = pr.rot || 0;
        const rMat = new THREE.MeshStandardMaterial({ color: 0x3f433e, roughness: 0.92, metalness: 0.08 });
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
      const m = buildCampfireProp();
      m.position.set(sh.x * S, 0, sh.y * S);
      this.worldGroup.add(m);
      this.shrineMeshes.push({ mesh: m, shrine: sh, wx: sh.x * S, wz: sh.y * S });
    }

    // 6. Secret Stash Chests
    for (const ch of map.chests) {
      const m = buildChestProp();
      m.position.set(ch.x * S, 0, ch.y * S);
      this.worldGroup.add(m);
      this.chestMeshes.set(ch, m);
    }

    // 7. Destructible Barrels
    for (const bar of map.barrels) {
      const m = buildBarrelProp(bar.explosive);
      m.position.set(bar.x * S, 0, bar.y * S);
      this.worldGroup.add(m);
      this.barrelMeshes.set(bar, m);
    }

    // 8. Anomalies
    for (const an of map.anomalies) {
      const col = an.kind === 'acid' ? 0x84cc16 : an.kind === 'fire' ? 0xf97316 : 0x38bdf8;
      const rad = an.radius * S;
      const g = new THREE.Group();
      g.position.set(an.x * S, 0.04, an.y * S);
      const disc = new THREE.Mesh(
        new THREE.CircleGeometry(rad, 24),
        new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.22, depthWrite: false })
      );
      disc.rotation.x = -Math.PI / 2;
      g.add(disc);
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(rad * 0.86, rad, 24),
        new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.72, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.02;
      g.add(ring);
      this.worldGroup.add(g);
      this.anomalyMeshes.push({ group: g, ring, an, col, wx: an.x * S, wz: an.y * S });
    }

    // 9. Exit Portal
    this.portalMesh = buildPortalProp(map.portal.active);
    this.portalMesh.position.set(map.portal.x * S, 0, map.portal.y * S);
    this.worldGroup.add(this.portalMesh);

    // Reset dynamic pools & VFX group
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

    const p = state.player;
    const px = p.x * S;
    const pz = p.y * S;

    // 1. Sync Hero 3D Model
    if (!this.heroMesh || this.heroClassId !== p.classId) {
      if (this.heroMesh) this.worldGroup.remove(this.heroMesh);
      this.heroClassId = p.classId;
      this.heroMesh = buildHeroModel(p.classId);
      this.worldGroup.add(this.heroMesh);
    }
    this.heroMesh.position.set(px, 0, pz);
    // In game.js angle=0 is +X, angle=PI/2 is +Y (+Z in 3D). Model forward is +Z, so rotation.y = PI/2 - angle!
    this.heroMesh.rotation.y = Math.PI / 2 - p.angle;
    const moving = Math.hypot(p.x - this.prevPlayerPos.x, p.y - this.prevPlayerPos.y) > 0.35;
    this.prevPlayerPos.x = p.x;
    this.prevPlayerPos.y = p.y;
    if (this.atkPulse > 0) this.atkPulse = Math.max(0, this.atkPulse - 0.14);
    animateCharacter(this.heroMesh, gameTime, moving, 0, this.atkPulse);
    this.heroMesh.userData.shieldMesh.visible = p.shield > 0;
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

    // Shadow light follows hero cleanly
    this.dirLight.position.set(px + 11, 22, pz + 9);
    this.dirLight.target.position.set(px, 0, pz);
    this.heroLight.color.setHex(0xffe8c8);
    this.heroLight.intensity = 7.5;
    this.heroLight.position.set(px, 3.0, pz);

    // 3. Sync Enemies
    const activeEnemyIds = new Set();
    for (const e of map.enemies) {
      const ex = e.x * S, ez = e.y * S;
      // Only keep/update 3D models within ~30m of camera for 60fps on giant 104x104 maps!
      const distSq = (ex - cx) * (ex - cx) + (ez - cz) * (ez - cz);
      if (distSq > 950) {
        const old = this.enemyMeshes.get(e.id);
        if (old) old.visible = false;
        continue;
      }
      activeEnemyIds.add(e.id);
      let mesh = this.enemyMeshes.get(e.id);
      if (!mesh) {
        mesh = buildEnemyModel(e);
        this.worldGroup.add(mesh);
        this.enemyMeshes.set(e.id, mesh);
      }
      mesh.visible = true;
      mesh.position.set(ex, 0, ez);
      mesh.rotation.y = Math.PI / 2 - e.angle;
      animateCharacter(mesh, gameTime, e.aggro && e.stunTimer <= 0, e.hitFlash, 0);

      // Highlight current target ring
      const ud = mesh.userData;
      ud.targetRing.material.opacity = (map.currentTarget === e) ? 0.85 : (e.isBoss || e.isSideBoss ? 0.55 : 0.0);
      if (ud.telegraphMesh) {
        ud.telegraphMesh.visible = e.specialTelegraph > 0;
        if (e.specialTelegraph > 0) {
          const prog = 1 - Math.min(1, e.specialTelegraph / 0.85);
          ud.telegraphMesh.scale.setScalar(0.35 + prog * 0.65);
          ud.telegraphMesh.material.opacity = 0.25 + prog * 0.45;
        }
      }
    }
    // Remove dead enemy meshes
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
      mesh.userData.lid.rotation.x = ch.opened ? -1.85 : 0;
    }
    for (const sObj of this.shrineMeshes) {
      const ud = sObj.mesh.userData;
      const active = !sObj.shrine.used;
      ud.flameOuter.visible = active;
      ud.flameInner.visible = active;
      ud.glowRing.visible = active;
      if (active) {
        ud.flameOuter.scale.set(1 + Math.sin(gameTime * 14) * 0.14, 1 + Math.cos(gameTime * 16) * 0.18, 1);
        ud.flameInner.scale.set(1 + Math.cos(gameTime * 18) * 0.14, 1 + Math.sin(gameTime * 20) * 0.16, 1);
      }
    }
    if (this.portalMesh) {
      const pu = this.portalMesh.userData;
      pu.ring1.rotation.z = gameTime * 1.4;
      pu.ring2.rotation.y = -gameTime * 2.0;
      if (pu.active !== map.portal.active) {
        pu.active = map.portal.active;
        const c = pu.active ? 0x22c55e : 0xef4444;
        pu.ring1.material.color.setHex(c);
        pu.ring1.material.emissive.setHex(c);
        pu.ring2.material.color.setHex(c);
        pu.ring2.material.emissive.setHex(c);
        pu.beam.material.color.setHex(c);
      }
    }

    // 5. Sync Anomalies & Lamps
    for (const ao of this.anomalyMeshes) {
      const sc = 1 + Math.sin(ao.an.pulse) * 0.08;
      ao.ring.scale.setScalar(sc);
    }

    // 6. Sync Summons (Turrets & Drones)
    for (const s of map.summons) {
      let mesh = this.summonMeshes.get(s);
      if (!mesh) {
        mesh = buildSummonModel(s.kind);
        this.worldGroup.add(mesh);
        this.summonMeshes.set(s, mesh);
      }
      mesh.position.set(s.x * S, 0, s.y * S);
      if (mesh.userData.head) mesh.userData.head.rotation.y = gameTime * 2.5;
    }
    for (const [s, mesh] of this.summonMeshes.entries()) {
      if (!map.summons.includes(s)) {
        this.worldGroup.remove(mesh);
        this.summonMeshes.delete(s);
      }
    }

    // 7. Sync 3D Diablo Loot Drops & Tall Light Beams
    for (const drop of map.lootDrops) {
      let mesh = this.lootMeshes.get(drop);
      if (!mesh) {
        const orderMap = { common: 0, uncommon: 1, epic: 2, legendary: 3, godlike: 4 };
        const ord = orderMap[drop.item.rarity] ?? 0;
        const colMap = { common: '#9ca3af', uncommon: '#22c55e', epic: '#3b82f6', legendary: '#eab308', godlike: '#ef4444' };
        mesh = buildLootDropModel(colMap[drop.item.rarity] || '#9ca3af', ord, drop.item.slot);
        mesh.position.set(drop.x * S, 0, drop.y * S);
        this.worldGroup.add(mesh);
        this.lootMeshes.set(drop, mesh);
      }
      mesh.userData.itemMesh.rotation.y = gameTime * 2.6;
      mesh.userData.itemMesh.position.y = 0.55 + Math.sin(gameTime * 4.2) * 0.12;
      mesh.userData.halo.scale.setScalar(1 + Math.sin(gameTime * 5) * 0.10);
    }
    for (const [drop, mesh] of this.lootMeshes.entries()) {
      if (!map.lootDrops.includes(drop)) {
        this.worldGroup.remove(mesh);
        this.lootMeshes.delete(drop);
      }
    }

    // 8. Sync Pooled VFX: Projectiles, Particles, Shockwave Rings, Acid Pools, Orbs
    this._syncVFX(map, gameTime);

    // 9. Assign 8 Dynamic PointLights to Closest Glowing Sources
    this._assignDynamicLights(cx, cz, map, gameTime);

    // 10. Drift 3D Atmospheric Ash around Camera
    this._updateAsh(cx, cz, gameTime);

    this.renderer.render(this.scene, this.camera);
  }

  _syncVFX(map, t) {
    // Projectiles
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
      m.scale.setScalar(Math.max(0.65, pr.radius * 0.16));
      m.material.color.set(pr.color || '#facc15');
    }
    for (let i = map.projectiles.length; i < this.projPool.length; i++) this.projPool[i].visible = false;

    // Particles & Shockwave Rings
    let pIdx = 0, rIdx = 0;
    for (const pt of map.particles) {
      const alpha = Math.max(0, pt.life / pt.maxLife);
      if (pt.ring) {
        let rm = this.ringPool[rIdx];
        if (!rm) {
          rm = new THREE.Mesh(this.ringGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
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
          pm = new THREE.Mesh(this.partGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 1 }));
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

    // Acid pools
    for (let i = 0; i < map.acidPools.length; i++) {
      const pool = map.acidPools[i];
      let am = this.acidPoolMeshes[i];
      if (!am) {
        am = new THREE.Mesh(this.acidGeo, new THREE.MeshBasicMaterial({ color: 0x84cc16, transparent: true, opacity: 0.42, depthWrite: false }));
        am.rotation.x = -Math.PI / 2;
        this.vfxGroup.add(am);
        this.acidPoolMeshes.push(am);
      }
      am.visible = true;
      am.position.set(pool.x * S, 0.05, pool.y * S);
      am.scale.setScalar(pool.radius * S);
    }
    for (let i = map.acidPools.length; i < this.acidPoolMeshes.length; i++) this.acidPoolMeshes[i].visible = false;

    // Health / Scrap Orbs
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
      if (d < 420) candidates.push({ d, x: sObj.wx, y: 1.5, z: sObj.wz, col: 0xf97316, int: 4.5 + Math.sin(t * 14) * 0.8, dist: 14 });
    }
    for (const lObj of this.lampMeshes) {
      const d = (lObj.wx - cx) ** 2 + (lObj.wz - cz) ** 2;
      if (d < 420) {
        const flick = Math.sin(t * 23 + lObj.seed) > 0.94 ? 0.35 : 1.0;
        candidates.push({ d, x: lObj.wx, y: 3.9, z: lObj.wz, col: 0xfde68a, int: 3.0 * flick, dist: 13 });
      }
    }
    for (const aObj of this.anomalyMeshes) {
      const d = (aObj.wx - cx) ** 2 + (aObj.wz - cz) ** 2;
      if (d < 420) candidates.push({ d, x: aObj.wx, y: 1.2, z: aObj.wz, col: aObj.col, int: 2.8, dist: 10 });
    }
    for (const drop of map.lootDrops) {
      if (drop.item.rarity === 'legendary' || drop.item.rarity === 'godlike' || drop.item.rarity === 'epic') {
        const wx = drop.x * S, wz = drop.y * S;
        const d = (wx - cx) ** 2 + (wz - cz) ** 2;
        if (d < 420) {
          const col = drop.item.rarity === 'godlike' ? 0xef4444 : drop.item.rarity === 'legendary' ? 0xeab308 : 0x3b82f6;
          candidates.push({ d: d * 0.5, x: wx, y: 2.2, z: wz, col, int: 3.8, dist: 11 });
        }
      }
    }
    const px = map.portal.x * S, pz = map.portal.y * S;
    const pd = (px - cx) ** 2 + (pz - cz) ** 2;
    if (pd < 500) {
      candidates.push({ d: pd * 0.4, x: px, y: 2.2, z: pz, col: map.portal.active ? 0x22c55e : 0xef4444, int: 4.5, dist: 14 });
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
