// STREFARZ 3D — Detailed Articulated 3D Character, Enemy, Boss & Environment Models
import * as THREE from './lib/three.module.min.js';
import { createHazardTexture, createGlowTexture } from './textures3d.js';
const softGlowTex = createGlowTexture('rgba(255,236,170,0.95)', 'rgba(253,186,116,0.35)');

const hazardTex = createHazardTexture();

function mat(color, roughness = 0.72, metalness = 0.18, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
}
function glowMat(color, intensity = 1.8, opacity = 1.0) {
  return new THREE.MeshStandardMaterial({
    color,
    emissive: new THREE.Color(color),
    emissiveIntensity: intensity,
    roughness: 0.25,
    metalness: 0.1,
    transparent: opacity < 1,
    opacity
  });
}
function addMesh(parent, geo, material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, cast = true) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  m.castShadow = cast;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

// ==================== 5 HERO CLASSES (ARTICULATED 3D) ====================
export function buildHeroModel(classId) {
  const root = new THREE.Group();
  const rig = new THREE.Group();
  rig.scale.setScalar(1.18);
  root.add(rig);

  const palettes = {
    szturmowiec: { body: 0x3f4f3a, armor: 0x4b5563, accent: 0xfb923c, visor: 0xfbbf24, metal: 0x64748b },
    zwiadowca:   { body: 0x1f2937, armor: 0x334155, accent: 0x4ade80, visor: 0x38bdf8, metal: 0x475569 },
    technik:     { body: 0x374151, armor: 0xca8a04, accent: 0xfacc15, visor: 0x38bdf8, metal: 0x71717a },
    anomalista:  { body: 0x241935, armor: 0x3b2459, accent: 0xc084fc, visor: 0xe879f9, metal: 0x52525b },
    chemik:      { body: 0x4d5d2b, armor: 0x84a92c, accent: 0xa3e635, visor: 0xbef264, metal: 0x3f3f46 }
  };
  const pal = palettes[classId] || palettes.szturmowiec;

  const mBody = mat(pal.body, 0.82, 0.12);
  const mArmor = mat(pal.armor, 0.45, 0.55);
  const mDark = mat(0x181b1e, 0.78, 0.25);
  const mGun = mat(0x272a30, 0.38, 0.75);
  const mVisor = glowMat(pal.visor, 2.2);
  const mAccent = glowMat(pal.accent, 1.5);

  // Subtle hero selection ring under boots
  const footRing = new THREE.Mesh(
    new THREE.RingGeometry(0.56, 0.68, 28),
    new THREE.MeshBasicMaterial({ color: pal.accent, transparent: true, opacity: 0.42, side: THREE.DoubleSide })
  );
  footRing.rotation.x = -Math.PI / 2;
  footRing.position.y = 0.03;
  root.add(footRing);

  // Legs (articulated pivots at hip y=0.78)
  const legL = new THREE.Group(); legL.position.set(-0.19, 0.78, 0); rig.add(legL);
  const legR = new THREE.Group(); legR.position.set(0.19, 0.78, 0); rig.add(legR);
  for (const leg of [legL, legR]) {
    addMesh(leg, new THREE.CylinderGeometry(0.12, 0.10, 0.46, 8), mBody, 0, -0.22, 0);
    addMesh(leg, new THREE.BoxGeometry(0.18, 0.14, 0.22), mArmor, 0, -0.36, 0.04); // knee pad
    addMesh(leg, new THREE.CylinderGeometry(0.10, 0.09, 0.30, 8), mDark, 0, -0.56, 0);
    addMesh(leg, new THREE.BoxGeometry(0.20, 0.14, 0.34), mDark, 0, -0.71, 0.06); // combat boot
  }

  // Pelvis & Tactical Belt
  addMesh(rig, new THREE.BoxGeometry(0.54, 0.18, 0.34), mDark, 0, 0.82, 0);
  addMesh(rig, new THREE.BoxGeometry(0.12, 0.12, 0.38), mArmor, -0.22, 0.84, 0.02); // belt pouch
  addMesh(rig, new THREE.BoxGeometry(0.12, 0.12, 0.38), mArmor, 0.22, 0.84, 0.02);

  // Torso group (bobs slightly when walking)
  const torso = new THREE.Group(); torso.position.set(0, 0.90, 0); rig.add(torso);
  const isBulky = classId === 'szturmowiec';
  addMesh(torso, new THREE.BoxGeometry(isBulky ? 0.68 : 0.56, 0.62, isBulky ? 0.44 : 0.36), mBody, 0, 0.32, 0);
  // Chest armor plate / vest
  addMesh(torso, new THREE.BoxGeometry(isBulky ? 0.72 : 0.58, 0.46, isBulky ? 0.48 : 0.40), mArmor, 0, 0.36, 0.02);
  // Glowing chest indicator LED
  addMesh(torso, new THREE.BoxGeometry(0.14, 0.06, 0.05), mAccent, 0, 0.46, isBulky ? 0.26 : 0.22, 0, 0, 0, false);

  // Class-specific Backpack / Cloak / Bio-Tanks
  if (classId === 'chemik') {
    const tankGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.52, 10);
    const mAcid = glowMat(0x84cc16, 1.9, 0.88);
    addMesh(torso, tankGeo, mAcid, -0.14, 0.36, -0.28);
    addMesh(torso, tankGeo, mAcid, 0.14, 0.36, -0.28);
    addMesh(torso, new THREE.BoxGeometry(0.42, 0.10, 0.18), mDark, 0, 0.58, -0.27);
    addMesh(torso, new THREE.BoxGeometry(0.42, 0.10, 0.18), mDark, 0, 0.14, -0.27);
  } else if (classId === 'zwiadowca' || classId === 'anomalista') {
    // Stalker cloak / trench tail
    addMesh(torso, new THREE.BoxGeometry(0.58, 0.75, 0.07), mBody, 0, 0.05, -0.22, 0.16, 0, 0);
    addMesh(torso, new THREE.BoxGeometry(0.38, 0.40, 0.18), mDark, 0, 0.36, -0.26);
  } else {
    // Heavy tactical rucksack / generator pack
    addMesh(torso, new THREE.BoxGeometry(0.46, 0.48, 0.24), mDark, 0, 0.36, -0.28);
    addMesh(torso, new THREE.CylinderGeometry(0.06, 0.06, 0.36, 8), mAccent, 0.16, 0.42, -0.36, 0, 0, 0, false);
  }

  // Shoulder Pauldrons
  const pauldronSize = isBulky ? 0.28 : 0.21;
  addMesh(torso, new THREE.SphereGeometry(pauldronSize, 10, 8), mArmor, -0.40, 0.56, 0);
  addMesh(torso, new THREE.SphereGeometry(pauldronSize, 10, 8), mArmor, 0.40, 0.56, 0);

  // Head + Helmet / Hood + Gasmask + Glowing Visor
  const head = new THREE.Group(); head.position.set(0, 0.72, 0); torso.add(head);
  if (classId === 'anomalista' || classId === 'zwiadowca') {
    // Hooded stalker head
    addMesh(head, new THREE.SphereGeometry(0.24, 12, 10), mBody, 0, 0.16, -0.02);
    addMesh(head, new THREE.ConeGeometry(0.25, 0.32, 8), mBody, 0, 0.32, -0.06, -0.25, 0, 0);
    addMesh(head, new THREE.BoxGeometry(0.26, 0.18, 0.20), mDark, 0, 0.12, 0.12); // face mask
  } else {
    // Armored helmet
    addMesh(head, new THREE.SphereGeometry(0.23, 12, 10), mArmor, 0, 0.16, 0);
    addMesh(head, new THREE.CylinderGeometry(0.24, 0.22, 0.14, 10), mDark, 0, 0.08, 0.04); // gasmask base
    // Respirator filter canister
    addMesh(head, new THREE.CylinderGeometry(0.06, 0.06, 0.12, 8), mGun, 0.11, 0.03, 0.20, Math.PI / 2.4, 0, -0.3);
  }
  // Glowing Visor / Goggles
  if (classId === 'zwiadowca') {
    addMesh(head, new THREE.CylinderGeometry(0.055, 0.055, 0.08, 8), mVisor, -0.08, 0.17, 0.20, Math.PI / 2, 0, 0, false);
    addMesh(head, new THREE.CylinderGeometry(0.055, 0.055, 0.08, 8), mVisor, 0.08, 0.17, 0.20, Math.PI / 2, 0, 0, false);
  } else {
    addMesh(head, new THREE.BoxGeometry(0.26, 0.09, 0.08), mVisor, 0, 0.17, 0.20, 0, 0, 0, false);
  }

  // Right Arm + Class Weapon (points along +Z in model local space!)
  const armR = new THREE.Group(); armR.position.set(0.38, 0.48, 0.05); torso.add(armR);
  addMesh(armR, new THREE.CylinderGeometry(0.09, 0.08, 0.44, 8), mBody, 0, -0.10, 0.18, Math.PI / 2.4, 0, 0);

  let muzzle = null;
  if (classId === 'szturmowiec') {
    // Heavy tactical assault shotgun
    addMesh(armR, new THREE.BoxGeometry(0.14, 0.18, 0.78), mGun, 0, -0.10, 0.56);
    addMesh(armR, new THREE.CylinderGeometry(0.045, 0.045, 0.52, 8), mat(0x52525b, 0.3, 0.8), 0, -0.04, 0.86, Math.PI / 2, 0, 0);
    addMesh(armR, new THREE.BoxGeometry(0.10, 0.05, 0.26), mAccent, 0, 0.01, 0.62, 0, 0, 0, false);
    muzzle = new THREE.Vector3(0, -0.04, 1.15);
  } else if (classId === 'zwiadowca') {
    // Long silenced sniper rifle with scope
    addMesh(armR, new THREE.BoxGeometry(0.10, 0.14, 0.88), mGun, 0, -0.08, 0.62);
    addMesh(armR, new THREE.CylinderGeometry(0.032, 0.032, 0.75, 8), mDark, 0, -0.04, 1.18, Math.PI / 2, 0, 0);
    addMesh(armR, new THREE.CylinderGeometry(0.04, 0.04, 0.30, 8), mArmor, 0, 0.05, 0.65, Math.PI / 2, 0, 0); // scope
    muzzle = new THREE.Vector3(0, -0.04, 1.58);
  } else if (classId === 'technik') {
    // Rotary plasma carbine
    addMesh(armR, new THREE.BoxGeometry(0.16, 0.18, 0.68), mArmor, 0, -0.10, 0.52);
    addMesh(armR, new THREE.CylinderGeometry(0.06, 0.06, 0.42, 8), mAccent, 0, -0.08, 0.84, Math.PI / 2, 0, 0, false);
    muzzle = new THREE.Vector3(0, -0.08, 1.08);
  } else if (classId === 'anomalista') {
    // Anomaly emitter staff with glowing purple crystal tip
    addMesh(armR, new THREE.CylinderGeometry(0.04, 0.04, 1.35, 8), mGun, 0, 0.04, 0.46, Math.PI / 3.2, 0, 0);
    addMesh(armR, new THREE.OctahedronGeometry(0.16, 0), mAccent, 0, 0.42, 1.02, 0, 0, 0, false);
    muzzle = new THREE.Vector3(0, 0.42, 1.12);
  } else {
    // Chemik heavy acid sprayer
    addMesh(armR, new THREE.BoxGeometry(0.16, 0.20, 0.72), mGun, 0, -0.10, 0.54);
    addMesh(armR, new THREE.CylinderGeometry(0.075, 0.075, 0.32, 8), mAccent, 0, -0.20, 0.64, Math.PI / 2, 0, 0, false);
    addMesh(armR, new THREE.CylinderGeometry(0.055, 0.04, 0.38, 8), mDark, 0, -0.06, 0.94, Math.PI / 2, 0, 0);
    muzzle = new THREE.Vector3(0, -0.06, 1.16);
  }

  // Muzzle flash star (hidden by default, flashes on attack!)
  const muzzleFlash = addMesh(
    armR,
    new THREE.OctahedronGeometry(0.22, 0),
    glowMat(pal.accent, 3.5, 0.92),
    muzzle.x, muzzle.y, muzzle.z, 0, 0, 0, false
  );
  muzzleFlash.visible = false;

  // Left Arm + Off-hand Gear (Shield / Artifact / Drone)
  const armL = new THREE.Group(); armL.position.set(-0.38, 0.48, 0.04); torso.add(armL);
  addMesh(armL, new THREE.CylinderGeometry(0.085, 0.075, 0.44, 8), mBody, 0, -0.14, 0.14, Math.PI / 3, 0, 0);
  let orbitObj = null;
  if (classId === 'szturmowiec') {
    // Tactical ballistic forearm shield
    addMesh(armL, new THREE.BoxGeometry(0.10, 0.66, 0.48), mArmor, -0.12, -0.14, 0.32, 0, 0.35, 0);
    addMesh(armL, new THREE.BoxGeometry(0.12, 0.12, 0.30), mVisor, -0.13, 0.06, 0.32, 0, 0.35, 0, false);
  } else if (classId === 'anomalista') {
    // Floating glowing artifact orb
    orbitObj = addMesh(armL, new THREE.IcosahedronGeometry(0.16, 0), mVisor, -0.10, 0.05, 0.42, 0, 0, 0, false);
  } else if (classId === 'technik') {
    // Orbiting mini companion drone
    orbitObj = new THREE.Group();
    addMesh(orbitObj, new THREE.SphereGeometry(0.14, 10, 8), mArmor, 0, 0, 0);
    addMesh(orbitObj, new THREE.TorusGeometry(0.20, 0.025, 6, 16), mAccent, 0, 0, 0, Math.PI / 2, 0, 0, false);
    orbitObj.position.set(-0.68, 1.85, -0.2);
    rig.add(orbitObj);
  }

  // Energy Shield bubble (shown when p.shield > 0)
  const shieldMesh = new THREE.Mesh(
    new THREE.SphereGeometry(1.05, 18, 14),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.24, wireframe: true })
  );
  shieldMesh.position.y = 1.05;
  shieldMesh.visible = false;
  root.add(shieldMesh);

  root.userData = {
    type: 'hero',
    classId,
    rig, torso, legL, legR, armR, armL,
    muzzleFlash, orbitObj, shieldMesh, footRing,
    flashTimer: 0
  };
  return root;
}

// ==================== ENEMIES, SIDE BOSSES & ACT 1 BOSS ====================
export function buildEnemyModel(e) {
  const root = new THREE.Group();
  const rig = new THREE.Group();
  root.add(rig);

  const isBoss = e.isBoss;
  const isSide = e.isSideBoss;
  const scale = isBoss ? 1.0 : isSide ? 1.28 : 1.0;

  // Ground target/boss ring
  const ringRadius = isBoss ? 1.75 : isSide ? 1.05 : 0.52;
  const ringCol = isBoss ? 0xef4444 : isSide ? 0xf59e0b : 0xef4444;
  const targetRing = new THREE.Mesh(
    new THREE.RingGeometry(ringRadius * 0.86, ringRadius, 28),
    new THREE.MeshBasicMaterial({ color: ringCol, transparent: true, opacity: isBoss || isSide ? 0.58 : 0.0, side: THREE.DoubleSide })
  );
  targetRing.rotation.x = -Math.PI / 2;
  targetRing.position.y = 0.04;
  root.add(targetRing);

  // Boss Telegraph Danger Ring (expands before special attack)
  let telegraphMesh = null;
  if (isBoss || isSide) {
    telegraphMesh = new THREE.Mesh(
      new THREE.RingGeometry(0.4, isBoss ? 4.4 : 2.9, 32),
      new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.34, side: THREE.DoubleSide })
    );
    telegraphMesh.rotation.x = -Math.PI / 2;
    telegraphMesh.position.y = 0.06;
    telegraphMesh.visible = false;
    root.add(telegraphMesh);
  }

  let parts = {};

  if (e.kind === 'ogar') {
    // ŚLEPY OGAR — Quadruped mutant hound
    const mHide = mat(0x5c3a28, 0.88, 0.05);
    const mBone = mat(0x8a6d56, 0.8, 0.08);
    const mEye = glowMat(0xef4444, 2.5);
    // Body
    addMesh(rig, new THREE.BoxGeometry(0.46, 0.36, 0.96), mHide, 0, 0.54, 0);
    // Rib ridges
    for (let z = -0.22; z <= 0.22; z += 0.14) {
      addMesh(rig, new THREE.BoxGeometry(0.50, 0.10, 0.06), mBone, 0, 0.64, z);
    }
    // Head + jaws
    const head = new THREE.Group(); head.position.set(0, 0.62, 0.54); rig.add(head);
    addMesh(head, new THREE.BoxGeometry(0.32, 0.26, 0.38), mHide, 0, 0, 0.10);
    addMesh(head, new THREE.BoxGeometry(0.22, 0.14, 0.26), mHide, 0, -0.04, 0.34);
    addMesh(head, new THREE.SphereGeometry(0.045, 6, 6), mEye, -0.09, 0.06, 0.28, 0, 0, 0, false);
    addMesh(head, new THREE.SphereGeometry(0.045, 6, 6), mEye, 0.09, 0.06, 0.28, 0, 0, 0, false);
    // 4 articulated legs
    const legs = [];
    const coords = [[-0.20, 0.42, 0.34], [0.20, 0.42, 0.34], [-0.20, 0.42, -0.34], [0.20, 0.42, -0.34]];
    for (const [lx, ly, lz] of coords) {
      const lg = new THREE.Group(); lg.position.set(lx, ly, lz); rig.add(lg);
      addMesh(lg, new THREE.CylinderGeometry(0.075, 0.055, 0.44, 6), mHide, 0, -0.21, 0);
      legs.push(lg);
    }
    // Tail
    addMesh(rig, new THREE.CylinderGeometry(0.04, 0.02, 0.45, 6), mHide, 0, 0.56, -0.60, -0.9, 0, 0);
    parts = { kind: 'quadruped', legs, head };

  } else if (e.kind === 'maruder') {
    // MARUDER KORDONU — Hunched bandit with rifle
    const mCoat = mat(0x3f332c, 0.85, 0.08);
    const mDark = mat(0x1f1d1c, 0.8, 0.2);
    const mGun = mat(0x44403c, 0.4, 0.7);
    const mEye = glowMat(0xf97316, 2.2);
    const legL = new THREE.Group(); legL.position.set(-0.16, 0.68, 0); rig.add(legL);
    const legR = new THREE.Group(); legR.position.set(0.16, 0.68, 0); rig.add(legR);
    for (const lg of [legL, legR]) addMesh(lg, new THREE.CylinderGeometry(0.10, 0.085, 0.68, 7), mDark, 0, -0.34, 0);
    const torso = new THREE.Group(); torso.position.set(0, 0.70, 0); rig.add(torso);
    addMesh(torso, new THREE.BoxGeometry(0.50, 0.58, 0.32), mCoat, 0, 0.28, 0, 0.14, 0, 0);
    addMesh(torso, new THREE.SphereGeometry(0.20, 10, 8), mDark, 0, 0.72, 0.06);
    addMesh(torso, new THREE.BoxGeometry(0.22, 0.07, 0.08), mEye, 0, 0.73, 0.23, 0, 0, 0, false);
    // Rusted rifle
    const armR = new THREE.Group(); armR.position.set(0.30, 0.42, 0.08); torso.add(armR);
    addMesh(armR, new THREE.BoxGeometry(0.09, 0.12, 0.86), mGun, 0, -0.06, 0.42);
    parts = { kind: 'biped', legL, legR, torso, armR };

  } else if (e.kind === 'monter') {
    // ZAINFEKOWANY MONTER — Hulking mutated industrial hazmat worker
    const mSuit = mat(0x3f4f26, 0.78, 0.12);
    const mDark = mat(0x1f241c, 0.85, 0.2);
    const mBoil = glowMat(0x84cc16, 2.2);
    const legL = new THREE.Group(); legL.position.set(-0.22, 0.74, 0); rig.add(legL);
    const legR = new THREE.Group(); legR.position.set(0.22, 0.74, 0); rig.add(legR);
    for (const lg of [legL, legR]) addMesh(lg, new THREE.CylinderGeometry(0.14, 0.12, 0.74, 8), mDark, 0, -0.37, 0);
    const torso = new THREE.Group(); torso.position.set(0, 0.74, 0); rig.add(torso);
    addMesh(torso, new THREE.BoxGeometry(0.76, 0.72, 0.48), mSuit, 0, 0.36, 0, 0.15, 0, 0);
    // Glowing mutagenic boils
    addMesh(torso, new THREE.SphereGeometry(0.15, 8, 8), mBoil, -0.30, 0.62, -0.14, 0, 0, 0, false);
    addMesh(torso, new THREE.SphereGeometry(0.12, 8, 8), mBoil, 0.26, 0.50, -0.22, 0, 0, 0, false);
    addMesh(torso, new THREE.SphereGeometry(0.22, 10, 8), mDark, 0, 0.84, 0.10);
    addMesh(torso, new THREE.BoxGeometry(0.20, 0.08, 0.08), mBoil, 0, 0.84, 0.28, 0, 0, 0, false);
    // Heavy steel wrench/pipe
    const armR = new THREE.Group(); armR.position.set(0.46, 0.50, 0.06); torso.add(armR);
    addMesh(armR, new THREE.CylinderGeometry(0.11, 0.10, 0.55, 8), mSuit, 0, -0.20, 0.14, 0.6, 0, 0);
    addMesh(armR, new THREE.CylinderGeometry(0.055, 0.055, 0.95, 8), mat(0x71717a, 0.35, 0.8), 0, -0.32, 0.52, Math.PI / 2.2, 0, 0);
    parts = { kind: 'biped', legL, legR, torso, armR };

  } else if (e.kind === 'skoczek') {
    // SKOCZEK ANOMALII — Floating eerie anomaly mutant
    const mBody = mat(0x2e1065, 0.35, 0.45);
    const mCore = glowMat(0x38bdf8, 2.5);
    const mViolet = glowMat(0xc084fc, 1.9, 0.85);
    const torso = new THREE.Group(); torso.position.set(0, 1.05, 0); rig.add(torso);
    addMesh(torso, new THREE.ConeGeometry(0.32, 0.88, 7), mBody, 0, 0, 0, Math.PI, 0, 0);
    addMesh(torso, new THREE.OctahedronGeometry(0.20, 0), mCore, 0, 0.15, 0.16, 0, 0, 0, false);
    addMesh(torso, new THREE.SphereGeometry(0.18, 10, 8), mBody, 0, 0.55, 0);
    const ring = addMesh(torso, new THREE.TorusGeometry(0.46, 0.035, 6, 20), mViolet, 0, 0.15, 0, Math.PI / 2, 0, 0, false);
    parts = { kind: 'floater', torso, ring };

  } else if (e.kind === 'rzeznik') {
    // SIDE BOSS: RZEŹNIK Z KOTŁOWNI — Molten furnace juggernaut
    const mIron = mat(0x27272a, 0.45, 0.72);
    const mMolten = glowMat(0xf97316, 2.8);
    const legL = new THREE.Group(); legL.position.set(-0.28, 0.82, 0); rig.add(legL);
    const legR = new THREE.Group(); legR.position.set(0.28, 0.82, 0); rig.add(legR);
    for (const lg of [legL, legR]) addMesh(lg, new THREE.BoxGeometry(0.26, 0.82, 0.28), mIron, 0, -0.41, 0);
    const torso = new THREE.Group(); torso.position.set(0, 0.82, 0); rig.add(torso);
    addMesh(torso, new THREE.BoxGeometry(0.96, 0.92, 0.64), mIron, 0, 0.46, 0);
    // Glowing furnace chest grate
    addMesh(torso, new THREE.BoxGeometry(0.48, 0.44, 0.10), mMolten, 0, 0.46, 0.30, 0, 0, 0, false);
    // Exhaust chimneys on shoulders
    addMesh(torso, new THREE.CylinderGeometry(0.10, 0.12, 0.50, 8), mIron, -0.42, 0.98, -0.14);
    addMesh(torso, new THREE.CylinderGeometry(0.10, 0.12, 0.50, 8), mIron, 0.42, 0.98, -0.14);
    addMesh(torso, new THREE.SphereGeometry(0.26, 10, 8), mIron, 0, 1.06, 0.08);
    addMesh(torso, new THREE.BoxGeometry(0.30, 0.08, 0.10), mMolten, 0, 1.08, 0.30, 0, 0, 0, false);
    // Giant molten cleaver
    const armR = new THREE.Group(); armR.position.set(0.60, 0.62, 0.06); torso.add(armR);
    addMesh(armR, new THREE.BoxGeometry(0.22, 0.58, 0.22), mIron, 0, -0.18, 0.16, 0.7, 0, 0);
    addMesh(armR, new THREE.BoxGeometry(0.08, 0.46, 1.25), mat(0x52525b, 0.3, 0.85), 0, -0.26, 0.76);
    addMesh(armR, new THREE.BoxGeometry(0.09, 0.08, 1.22), mMolten, 0, -0.48, 0.76, 0, 0, 0, false);
    parts = { kind: 'biped', legL, legR, torso, armR };

  } else if (e.kind === 'wezel') {
    // SIDE BOSS: WĘZEŁ-09 — Biomechanical monolith with orbiting rings & crystals
    const mSteel = mat(0x1e293b, 0.35, 0.8);
    const mCyan = glowMat(0x22d3ee, 2.8);
    const mGold = glowMat(0xfacc15, 2.0);
    const torso = new THREE.Group(); torso.position.set(0, 1.45, 0); rig.add(torso);
    addMesh(torso, new THREE.OctahedronGeometry(0.56, 0), mSteel, 0, 0, 0);
    addMesh(torso, new THREE.OctahedronGeometry(0.34, 0), mCyan, 0, 0, 0, 0, 0, 0, false);
    const ring = addMesh(torso, new THREE.TorusGeometry(0.90, 0.06, 8, 28), mGold, 0, 0, 0, Math.PI / 3, 0, 0, false);
    const ring2 = addMesh(torso, new THREE.TorusGeometry(0.76, 0.05, 8, 24), mCyan, 0, 0, 0, -Math.PI / 3, Math.PI / 4, 0, false);
    parts = { kind: 'floater', torso, ring, ring2 };

  } else if (e.kind === 'widmo') {
    // SIDE BOSS: WIDMO TOROWISKA — Spectral rail-stalker with lantern & scythe
    const mCloak = mat(0x18181b, 0.9, 0.1, { transparent: true, opacity: 0.92 });
    const mGhost = glowMat(0x34d399, 2.5);
    const torso = new THREE.Group(); torso.position.set(0, 1.25, 0); rig.add(torso);
    addMesh(torso, new THREE.ConeGeometry(0.52, 1.75, 10), mCloak, 0, -0.20, 0);
    addMesh(torso, new THREE.SphereGeometry(0.24, 10, 8), mCloak, 0, 0.78, 0);
    addMesh(torso, new THREE.BoxGeometry(0.20, 0.07, 0.10), mGhost, 0, 0.80, 0.21, 0, 0, 0, false);
    // Glowing ghost lantern in left hand
    addMesh(torso, new THREE.OctahedronGeometry(0.18, 0), mGhost, -0.56, 0.18, 0.42, 0, 0, 0, false);
    // Rail scythe in right hand
    addMesh(torso, new THREE.CylinderGeometry(0.04, 0.04, 1.8, 8), mat(0x52525b, 0.4, 0.8), 0.48, 0.12, 0.34, 0.3, 0, 0);
    addMesh(torso, new THREE.BoxGeometry(0.06, 0.18, 0.85), mGhost, 0.48, 0.88, 0.72, 0, 0, 0, false);
    const ring = addMesh(torso, new THREE.TorusGeometry(0.68, 0.03, 6, 20), mGhost, 0, -0.82, 0, Math.PI / 2, 0, 0, false);
    parts = { kind: 'floater', torso, ring };

  } else if (e.kind === 'krab7') {
    // ACT 1 BOSS: NADZORCA „KRAB-7” — Massive 6-legged Industrial Spider-Mech!
    const mHull = mat(0x33373d, 0.42, 0.78);
    const mRust = mat(0x5c2b1e, 0.65, 0.55);
    const mHazard = new THREE.MeshStandardMaterial({ map: hazardTex, roughness: 0.6, metalness: 0.35 });
    const mEye = glowMat(0xef4444, 3.6);
    const mAmber = glowMat(0xf59e0b, 2.2);

    const chassis = new THREE.Group(); chassis.position.set(0, 1.35, 0); rig.add(chassis);
    // Heavy octagonal armored dome carapace
    addMesh(chassis, new THREE.CylinderGeometry(1.15, 1.48, 0.78, 8), mHull, 0, 0.10, 0);
    addMesh(chassis, new THREE.CylinderGeometry(1.38, 1.42, 0.24, 8), mHazard, 0, -0.26, 0); // hazard bumper
    addMesh(chassis, new THREE.SphereGeometry(0.95, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), mRust, 0, 0.46, 0);

    // Rotating upper gun turret + giant red cyclops scanner eye
    const turret = new THREE.Group(); turret.position.set(0, 0.52, 0); chassis.add(turret);
    addMesh(turret, new THREE.BoxGeometry(1.25, 0.56, 1.20), mHull, 0, 0.28, 0);
    // Giant glowing red cyclops eye
    addMesh(turret, new THREE.SphereGeometry(0.28, 12, 10), mEye, 0, 0.30, 0.58, 0, 0, 0, false);
    // Twin heavy autocannons
    addMesh(turret, new THREE.CylinderGeometry(0.11, 0.12, 1.55, 8), mat(0x18181b, 0.3, 0.88), -0.68, 0.26, 0.85, Math.PI / 2, 0, 0);
    addMesh(turret, new THREE.CylinderGeometry(0.11, 0.12, 1.55, 8), mat(0x18181b, 0.3, 0.88), 0.68, 0.26, 0.85, Math.PI / 2, 0, 0);
    // Exhaust stacks
    addMesh(turret, new THREE.CylinderGeometry(0.12, 0.14, 0.65, 8), mRust, -0.45, 0.72, -0.45);
    addMesh(turret, new THREE.CylinderGeometry(0.12, 0.14, 0.65, 8), mRust, 0.45, 0.72, -0.45);
    addMesh(turret, new THREE.BoxGeometry(0.32, 0.10, 0.12), mAmber, 0, 0.62, -0.58, 0, 0, 0, false);

    // 6 Articulated Hydraulic Spider Legs
    const spiderLegs = [];
    const legAngles = [-0.85, 0.0, 0.85, Math.PI - 0.85, Math.PI, Math.PI + 0.85];
    for (let i = 0; i < 6; i++) {
      const ang = legAngles[i];
      const hip = new THREE.Group();
      hip.position.set(Math.cos(ang) * 1.15, -0.10, Math.sin(ang) * 1.15);
      hip.rotation.y = -ang;
      chassis.add(hip);
      // Upper hydraulic thigh
      addMesh(hip, new THREE.BoxGeometry(0.95, 0.22, 0.22), mHull, 0.46, 0.20, 0, 0, 0, 0.38);
      // Glowing knee joint
      addMesh(hip, new THREE.SphereGeometry(0.16, 8, 8), mAmber, 0.90, 0.36, 0, 0, 0, 0, false);
      // Lower spiked shin reaching ground
      addMesh(hip, new THREE.CylinderGeometry(0.12, 0.06, 1.75, 7), mRust, 1.24, -0.48, 0, 0, 0, -0.28);
      spiderLegs.push(hip);
    }
    parts = { kind: 'spider', chassis, turret, spiderLegs };
  }

  rig.scale.setScalar(scale);
  root.userData = {
    type: 'enemy',
    kind: e.kind,
    rig,
    parts,
    targetRing,
    telegraphMesh,
    isBoss,
    isSide,
    seed: e.seed || Math.random() * 10
  };
  return root;
}

// ==================== PROCEDURAL 3D ANIMATION ====================
export function animateCharacter(mesh, t, moving, hitFlash = 0, atkPulse = 0) {
  const ud = mesh.userData;
  if (!ud) return;

  if (ud.type === 'hero') {
    const walk = moving ? Math.sin(t * 11) : 0;
    ud.legL.rotation.x = walk * 0.62;
    ud.legR.rotation.x = -walk * 0.62;
    ud.torso.position.y = 0.90 + Math.abs(walk) * 0.055 + Math.sin(t * 3.2) * 0.015;
    ud.armR.rotation.x = -atkPulse * 0.28 + Math.sin(t * 3.2) * 0.03;
    ud.armL.rotation.x = -walk * 0.32;
    if (ud.muzzleFlash) {
      ud.muzzleFlash.visible = atkPulse > 0.35;
      ud.muzzleFlash.rotation.z = t * 24;
    }
    if (ud.orbitObj) {
      if (ud.classId === 'technik') {
        ud.orbitObj.position.set(Math.cos(t * 2.4) * 0.85, 1.85 + Math.sin(t * 4.5) * 0.14, Math.sin(t * 2.4) * 0.85);
        ud.orbitObj.rotation.y = t * 4;
      } else {
        ud.orbitObj.rotation.y = t * 3.5;
        ud.orbitObj.rotation.x = t * 2.2;
      }
    }
    return;
  }

  if (ud.type === 'enemy') {
    const p = ud.parts;
    const ph = t * 8.5 + ud.seed;
    if (p.kind === 'biped') {
      const w = moving ? Math.sin(ph) : 0;
      p.legL.rotation.x = w * 0.58;
      p.legR.rotation.x = -w * 0.58;
      p.torso.position.y = (ud.kind === 'rzeznik' ? 0.82 : 0.72) + Math.abs(w) * 0.05;
      if (p.armR) p.armR.rotation.x = Math.sin(ph * 0.8) * 0.25;
    } else if (p.kind === 'quadruped') {
      const w = moving ? Math.sin(ph * 1.45) : 0;
      p.legs[0].rotation.x = w * 0.75;
      p.legs[1].rotation.x = -w * 0.75;
      p.legs[2].rotation.x = -w * 0.75;
      p.legs[3].rotation.x = w * 0.75;
      ud.rig.position.y = Math.abs(w) * 0.08;
    } else if (p.kind === 'floater') {
      p.torso.position.y = (ud.isSide ? 1.42 : 1.05) + Math.sin(t * 3.4 + ud.seed) * 0.16;
      if (p.ring) p.ring.rotation.z = t * 2.6;
      if (p.ring2) p.ring2.rotation.x = -t * 2.2;
    } else if (p.kind === 'spider') {
      // Alternating tripod mech walk
      p.chassis.position.y = 1.35 + Math.sin(t * 5) * 0.06;
      for (let i = 0; i < p.spiderLegs.length; i++) {
        const leg = p.spiderLegs[i];
        const s = moving ? Math.sin(t * 7.5 + (i % 2 === 0 ? 0 : Math.PI)) : Math.sin(t * 2 + i) * 0.15;
        leg.rotation.z = s * 0.22;
      }
    }
    // Hit flash scale punch
    const punch = hitFlash > 0 ? 1 + hitFlash * 0.55 : 1;
    const baseScale = ud.isBoss ? 1.0 : ud.isSide ? 1.28 : 1.0;
    ud.rig.scale.setScalar(baseScale * punch);
  }
}

// ==================== ENVIRONMENT PROPS & SUMMONS ====================
export function buildWreckProp() {
  const g = new THREE.Group();
  const mRust = mat(0x523125, 0.85, 0.45);
  const mBody = mat(0x3a423e, 0.78, 0.35);
  const mGlass = mat(0x111827, 0.15, 0.85);
  const mTire = mat(0x141517, 0.92, 0.05);

  // Lower chassis
  addMesh(g, new THREE.BoxGeometry(1.65, 0.52, 3.30), mBody, 0, 0.44, 0);
  // Rusted hood & trunk patches
  addMesh(g, new THREE.BoxGeometry(1.56, 0.08, 1.05), mRust, 0, 0.72, 1.05, 0.08, 0, 0);
  // Cabin
  addMesh(g, new THREE.BoxGeometry(1.48, 0.52, 1.48), mBody, 0, 0.92, -0.15);
  addMesh(g, new THREE.BoxGeometry(1.52, 0.34, 1.32), mGlass, 0, 0.92, -0.15);
  // 4 tires
  const tireGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.22, 10);
  for (const [tx, tz] of [[-0.84, 1.02], [0.84, 1.02], [-0.84, -1.02], [0.84, -1.02]]) {
    addMesh(g, tireGeo, mTire, tx, 0.32, tz, 0, 0, Math.PI / 2);
  }
  return g;
}

export function buildLampProp() {
  const g = new THREE.Group();
  const mPole = mat(0x272a2e, 0.55, 0.75);
  const mBulb = glowMat(0xfde68a, 3.2);
  addMesh(g, new THREE.CylinderGeometry(0.18, 0.24, 0.32, 8), mPole, 0, 0.16, 0);
  addMesh(g, new THREE.CylinderGeometry(0.075, 0.10, 4.1, 8), mPole, 0, 2.15, 0);
  // Overhanging arm
  addMesh(g, new THREE.BoxGeometry(0.10, 0.10, 1.05), mPole, 0, 4.12, 0.48, 0.12, 0, 0);
  addMesh(g, new THREE.BoxGeometry(0.34, 0.14, 0.46), mPole, 0, 4.10, 0.96);
  const bulb = addMesh(g, new THREE.BoxGeometry(0.24, 0.08, 0.32), mBulb, 0, 4.02, 0.96, 0, 0, 0, false);
  // Soft volumetric radial light pool on ground
  const pool = new THREE.Mesh(
    new THREE.PlaneGeometry(6.8, 6.8),
    new THREE.MeshBasicMaterial({ map: softGlowTex, transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  pool.rotation.x = -Math.PI / 2;
  pool.position.set(0, 0.03, 0.96);
  g.add(pool);
  g.userData = { bulb, pool };
  return g;
}

export function buildCampfireProp() {
  const g = new THREE.Group();
  const mStone = mat(0x44403c, 0.92, 0.05);
  const mLog = mat(0x291d14, 0.95, 0.02);
  // Stone ring
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    addMesh(g, new THREE.DodecahedronGeometry(0.18, 0), mStone, Math.cos(a) * 0.62, 0.12, Math.sin(a) * 0.62);
  }
  // Crossed charred logs
  addMesh(g, new THREE.CylinderGeometry(0.08, 0.09, 0.95, 7), mLog, 0, 0.14, 0, 0.25, 0.4, Math.PI / 2.2);
  addMesh(g, new THREE.CylinderGeometry(0.08, 0.09, 0.95, 7), mLog, 0, 0.14, 0, -0.25, 1.9, Math.PI / 2.2);
  // Animated 3D Flames
  const flameOuter = addMesh(g, new THREE.ConeGeometry(0.32, 0.95, 7), glowMat(0xf97316, 3.0, 0.88), 0, 0.52, 0, 0, 0, 0, false);
  const flameInner = addMesh(g, new THREE.ConeGeometry(0.18, 0.62, 6), glowMat(0xfef08a, 3.6, 0.94), 0, 0.40, 0, 0, 0, 0, false);
  const glowRing = new THREE.Mesh(
    new THREE.RingGeometry(0.8, 2.2, 24),
    new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false })
  );
  glowRing.rotation.x = -Math.PI / 2;
  glowRing.position.y = 0.03;
  g.add(glowRing);
  g.userData = { flameOuter, flameInner, glowRing };
  return g;
}

export function buildChestProp() {
  const g = new THREE.Group();
  const mOlive = mat(0x365314, 0.72, 0.28);
  const mTrim = mat(0xeab308, 0.45, 0.65);
  addMesh(g, new THREE.BoxGeometry(1.18, 0.54, 0.76), mOlive, 0, 0.27, 0);
  addMesh(g, new THREE.BoxGeometry(0.16, 0.22, 0.80), mTrim, -0.34, 0.34, 0);
  addMesh(g, new THREE.BoxGeometry(0.16, 0.22, 0.80), mTrim, 0.34, 0.34, 0);
  const lid = new THREE.Group();
  lid.position.set(0, 0.54, -0.38);
  addMesh(lid, new THREE.BoxGeometry(1.22, 0.14, 0.80), mOlive, 0, 0.07, 0.38);
  g.add(lid);
  g.userData = { lid };
  return g;
}

export function buildBarrelProp(explosive) {
  const g = new THREE.Group();
  const mBody = explosive ? mat(0x991b1b, 0.52, 0.45) : mat(0x4b5563, 0.68, 0.55);
  const mBand = explosive ? mat(0xfacc15, 0.5, 0.3) : mat(0x27272a, 0.6, 0.6);
  addMesh(g, new THREE.CylinderGeometry(0.38, 0.38, 0.96, 12), mBody, 0, 0.48, 0);
  addMesh(g, new THREE.CylinderGeometry(0.405, 0.405, 0.10, 12), mBand, 0, 0.74, 0);
  addMesh(g, new THREE.CylinderGeometry(0.405, 0.405, 0.10, 12), mBand, 0, 0.24, 0);
  return g;
}

export function buildPortalProp(active) {
  const g = new THREE.Group();
  const col = active ? 0x22c55e : 0xef4444;
  const mRing = glowMat(col, 2.8);
  const base = addMesh(g, new THREE.CylinderGeometry(1.35, 1.55, 0.18, 16), mat(0x27272a, 0.6, 0.7), 0, 0.09, 0);
  const ring1 = addMesh(g, new THREE.TorusGeometry(1.18, 0.09, 10, 28), mRing, 0, 1.55, 0, 0, 0, 0, false);
  const ring2 = addMesh(g, new THREE.TorusGeometry(0.86, 0.06, 8, 24), mRing, 0, 1.55, 0, Math.PI / 3, 0, 0, false);
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.55, 0.95, 5.5, 14, 1, true),
    new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.20, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  beam.position.y = 2.75;
  g.add(beam);
  g.userData = { ring1, ring2, beam, base, active };
  return g;
}

export function buildSummonModel(kind) {
  const g = new THREE.Group();
  const mSteel = mat(0x334155, 0.4, 0.75);
  const mAccent = glowMat(0xfacc15, 2.4);
  if (kind === 'turret') {
    // Tripod + rotating twin-barrel turret
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      addMesh(g, new THREE.CylinderGeometry(0.05, 0.05, 0.75, 6), mSteel, Math.cos(a) * 0.28, 0.30, Math.sin(a) * 0.28, Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4);
    }
    const head = new THREE.Group(); head.position.set(0, 0.76, 0); g.add(head);
    addMesh(head, new THREE.BoxGeometry(0.46, 0.32, 0.56), mSteel, 0, 0, 0);
    addMesh(head, new THREE.CylinderGeometry(0.05, 0.05, 0.65, 8), mat(0x18181b, 0.3, 0.85), -0.11, 0, 0.48, Math.PI / 2, 0, 0);
    addMesh(head, new THREE.CylinderGeometry(0.05, 0.05, 0.65, 8), mat(0x18181b, 0.3, 0.85), 0.11, 0, 0.48, Math.PI / 2, 0, 0);
    addMesh(head, new THREE.SphereGeometry(0.08, 8, 8), mAccent, 0, 0.20, 0.12, 0, 0, 0, false);
    g.userData = { head };
  } else {
    // Hovering combat drone
    const head = new THREE.Group(); head.position.set(0, 1.55, 0); g.add(head);
    addMesh(head, new THREE.SphereGeometry(0.24, 10, 8), mSteel, 0, 0, 0);
    addMesh(head, new THREE.TorusGeometry(0.42, 0.04, 6, 18), mAccent, 0, 0, 0, Math.PI / 2, 0, 0, false);
    g.userData = { head };
  }
  return g;
}

export function buildLootDropModel(colorHex, rarityOrder, slot) {
  const g = new THREE.Group();
  const col = new THREE.Color(colorHex);

  // Spinning 3D pickup object
  const itemMesh = new THREE.Group();
  itemMesh.position.y = 0.55;
  if (slot === 'artifact') {
    addMesh(itemMesh, new THREE.OctahedronGeometry(0.28, 0), glowMat(col, 2.5), 0, 0, 0, 0, 0, 0, false);
  } else if (slot === 'armor') {
    addMesh(itemMesh, new THREE.BoxGeometry(0.46, 0.36, 0.36), mat(col, 0.35, 0.65, { emissive: col, emissiveIntensity: 0.7 }), 0, 0, 0, 0, 0, 0, false);
  } else {
    addMesh(itemMesh, new THREE.BoxGeometry(0.18, 0.18, 0.68), mat(col, 0.35, 0.75, { emissive: col, emissiveIntensity: 0.7 }), 0, 0, 0, 0.3, 0.4, 0, false);
  }
  g.add(itemMesh);

  // Glowing Diablo ground halo
  const halo = new THREE.Mesh(
    new THREE.RingGeometry(0.25, 0.58 + rarityOrder * 0.08, 20),
    new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.55, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = 0.04;
  g.add(halo);

  // Tall vertical Diablo light beam (taller & brighter for Epic/Legendary/Godlike!)
  const beamHeight = [2.2, 3.0, 4.4, 7.0, 9.5][rarityOrder] || 2.5;
  const beamRadius = [0.09, 0.12, 0.17, 0.25, 0.34][rarityOrder] || 0.10;
  const beamOpacity = [0.22, 0.30, 0.42, 0.62, 0.78][rarityOrder] || 0.25;
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(beamRadius * 0.35, beamRadius, beamHeight, 10, 1, true),
    new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: beamOpacity, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  beam.position.y = beamHeight / 2;
  g.add(beam);

  g.userData = { itemMesh, halo, beam, rarityOrder };
  return g;
}
