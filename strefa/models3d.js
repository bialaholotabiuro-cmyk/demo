// STREFARZ 3D v0.5 (Next-Gen 2026) — Sculpted PBR 3D Models & Per-Skill Hero Cast Animations
import * as THREE from './lib/three.module.min.js?v=0.6.2';

function mat(color, roughness = 0.48, metalness = 0.25, emissive = 0x000000, emissiveIntensity = 0) {
  return new THREE.MeshStandardMaterial({
    color, roughness, metalness, emissive, emissiveIntensity, envMapIntensity: 1.35
  });
}

function addShadow(obj, cast = true, recv = true) {
  obj.traverse((c) => {
    if (c.isMesh) {
      c.castShadow = cast;
      c.receiveShadow = recv;
    }
  });
  return obj;
}

// ==================== HERO MODELS (5 SCULPTED 2026 STALKER CLASSES) ====================
export function createHeroModel(classId) {
  const configs = {
    szturmowiec: { coat: 0x5c3620, armor: 0x3b424c, visor: 0xff8c2b, accent: 0xf97316, pack: 0x3d2e22, scale: 1.08 },
    zwiadowca:   { coat: 0x224a34, armor: 0x26312d, visor: 0x4ade80, accent: 0x22c55e, pack: 0x1d3528, scale: 0.98 },
    technik:     { coat: 0x61501f, armor: 0x3f434a, visor: 0xfacc15, accent: 0xfacc15, pack: 0x4a3d1a, scale: 1.02 },
    anomalista:  { coat: 0x43245c, armor: 0x2a243b, visor: 0xe879f9, accent: 0xc084fc, pack: 0x301b45, scale: 1.00 },
    chemik:      { coat: 0x2f541d, armor: 0x2a3326, visor: 0xbef264, accent: 0xa3e635, pack: 0x457322, scale: 1.02 }
  };
  const cfg = configs[classId] || configs.szturmowiec;
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const armorMat = mat(cfg.armor, 0.26, 0.78);
  const coatMat  = mat(cfg.coat, 0.62, 0.14);
  const darkMat  = mat(0x181c22, 0.35, 0.72);
  const glowMat  = mat(cfg.visor, 0.12, 0.2, cfg.visor, 2.8);

  // Sculpted armored boots + capsule legs
  const legGeo = new THREE.CapsuleGeometry(0.115, 0.36, 6, 12);
  const bootGeo = new THREE.CapsuleGeometry(0.13, 0.14, 5, 10);
  const leftLeg = new THREE.Group();
  const ll = new THREE.Mesh(legGeo, coatMat); ll.position.y = -0.22;
  const lb = new THREE.Mesh(bootGeo, darkMat); lb.position.set(0, -0.46, 0.05); lb.rotation.x = Math.PI / 2;
  leftLeg.add(ll, lb); leftLeg.position.set(-0.18, 0.54, 0);

  const rightLeg = new THREE.Group();
  const rl = new THREE.Mesh(legGeo, coatMat); rl.position.y = -0.22;
  const rb = new THREE.Mesh(bootGeo, darkMat); rb.position.set(0, -0.46, 0.05); rb.rotation.x = Math.PI / 2;
  rightLeg.add(rl, rb); rightLeg.position.set(0.18, 0.54, 0);
  body.add(leftLeg, rightLeg);

  // Sculpted chest / tactical exo-torso
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.34, 8, 16), coatMat);
  torso.scale.set(1.05, 1.0, 0.76);
  torso.position.y = 0.94;
  body.add(torso);

  // Beveled metallic chest rig + glowing tactical core
  const chestPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.27, 0.44, 8), armorMat);
  chestPlate.scale.set(1.05, 1, 0.78);
  chestPlate.position.set(0, 1.0, 0.04);
  body.add(chestPlate);

  const chestCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), glowMat);
  chestCore.position.set(0, 1.03, 0.27);
  body.add(chestCore);

  // Sculpted curved pauldrons (shoulders)
  const padGeo = new THREE.SphereGeometry(0.19, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.65);
  const padL = new THREE.Mesh(padGeo, armorMat); padL.position.set(-0.40, 1.18, 0); padL.rotation.z = 0.45;
  const padR = new THREE.Mesh(padGeo, armorMat); padR.position.set(0.40, 1.18, 0); padR.rotation.z = -0.45;
  body.add(padL, padR);

  // Tactical backpack / class rig
  const pack = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.24, 6, 12), mat(cfg.pack, 0.42, 0.55));
  pack.position.set(0, 1.0, -0.28);
  body.add(pack);
  const packStrip = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.28, 0.06), glowMat);
  packStrip.position.set(0, 1.02, -0.49);
  body.add(packStrip);

  // Sculpted Helmet + Glowing Curved Panoramic Visor + Respirator Filters
  const headGroup = new THREE.Group();
  headGroup.position.y = 1.48;
  const helm = new THREE.Mesh(new THREE.SphereGeometry(0.27, 16, 14), armorMat);
  helm.scale.set(1.0, 1.05, 1.08);
  const visor = new THREE.Mesh(
    new THREE.SphereGeometry(0.265, 14, 10, -Math.PI * 0.34, Math.PI * 0.68, Math.PI * 0.32, Math.PI * 0.28),
    glowMat
  );
  visor.position.z = 0.03;
  const filterL = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.14, 10), darkMat);
  filterL.rotation.x = Math.PI / 2.2; filterL.position.set(-0.12, -0.10, 0.24);
  const filterR = filterL.clone(); filterR.position.x = 0.12;
  headGroup.add(helm, visor, filterL, filterR);
  body.add(headGroup);

  // Sculpted arms + 2026 detailed class weapon with emissive energy conduit + laser sight
  const rightArm = new THREE.Group();
  rightArm.position.set(0.38, 1.06, 0.06);
  const rArmMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.34, 6, 10), coatMat);
  rArmMesh.rotation.x = Math.PI / 2.4; rArmMesh.position.set(0, -0.05, 0.22);
  rightArm.add(rArmMesh);

  const gunMat = mat(0x272b33, 0.22, 0.88);
  let weaponMesh = new THREE.Group();

  if (classId === 'szturmowiec') {
    const rec = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.19, 0.72), gunMat);
    const bar1 = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.62, 10), darkMat);
    bar1.rotation.x = Math.PI / 2; bar1.position.set(-0.04, 0.04, 0.44);
    const bar2 = bar1.clone(); bar2.position.x = 0.04;
    const coil = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.05, 0.32), glowMat);
    coil.position.set(0, 0.11, 0.12);
    weaponMesh.add(rec, bar1, bar2, coil);
    weaponMesh.position.set(0, -0.08, 0.45);
  } else if (classId === 'zwiadowca') {
    const rec = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.15, 0.96), gunMat);
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.036, 0.92, 10), darkMat);
    bar.rotation.x = Math.PI / 2; bar.position.set(0, 0.03, 0.75);
    const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.042, 0.34, 10), glowMat);
    scope.rotation.x = Math.PI / 2; scope.position.set(0, 0.14, 0.1);
    // Subtle green tactical laser sight line!
    const laser = new THREE.Mesh(
      new THREE.CylinderGeometry(0.008, 0.008, 4.5, 4),
      new THREE.MeshBasicMaterial({ color: 0x4ade80, transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    laser.rotation.x = Math.PI / 2; laser.position.set(0, 0.03, 3.2);
    weaponMesh.add(rec, bar, scope, laser);
    weaponMesh.position.set(0, -0.05, 0.48);
  } else if (classId === 'technik') {
    const rec = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.17, 0.62), gunMat);
    const coil = new THREE.Mesh(new THREE.TorusGeometry(0.10, 0.026, 8, 16), glowMat);
    coil.position.set(0, 0.02, 0.36);
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.55, 6), mat(0x94a3b8, 0.2, 0.9));
    ant.position.set(-0.22, 0.52, -0.32);
    const antTip = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), glowMat);
    antTip.position.set(-0.22, 0.80, -0.32);
    body.add(ant, antTip);
    weaponMesh.add(rec, coil);
    weaponMesh.position.set(0, -0.06, 0.42);
  } else if (classId === 'anomalista') {
    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.05, 1.38, 10), gunMat);
    staff.rotation.x = Math.PI / 3.2; staff.position.set(0, 0.12, 0.44);
    const orb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.17, 1), glowMat);
    orb.position.set(0, 0.52, 0.86);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.022, 8, 20), glowMat);
    ring.position.copy(orb.position);
    weaponMesh.add(staff, orb, ring);
    weaponMesh.userData.orb = orb;
    weaponMesh.userData.ring = ring;
  } else {
    const tankL = new THREE.Mesh(new THREE.CapsuleGeometry(0.10, 0.36, 6, 12), glowMat);
    tankL.position.set(-0.14, 1.05, -0.44);
    const tankR = tankL.clone(); tankR.position.x = 0.14;
    body.add(tankL, tankR);
    const rec = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.18, 0.65), gunMat);
    const noz = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.035, 0.44, 10), glowMat);
    noz.rotation.x = Math.PI / 2; noz.position.set(0, 0, 0.46);
    weaponMesh.add(rec, noz);
    weaponMesh.position.set(0, -0.06, 0.42);
  }
  rightArm.add(weaponMesh);
  body.add(rightArm);

  const leftArm = new THREE.Group();
  leftArm.position.set(-0.38, 1.06, 0.06);
  const lArmMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.34, 6, 10), coatMat);
  lArmMesh.rotation.x = Math.PI / 3; lArmMesh.position.set(0, -0.06, 0.20);
  leftArm.add(lArmMesh);
  body.add(leftArm);

  // Sleek glowing ground ring
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.56, 0.72, 32),
    new THREE.MeshBasicMaterial({ color: cfg.accent, side: THREE.DoubleSide, transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.05;
  root.add(ring);

  body.scale.setScalar(cfg.scale);
  root.userData = {
    body, leftLeg, rightLeg, rightArm, leftArm, headGroup, weaponMesh, ring,
    skillAnim: null // { key, life, max }
  };
  return addShadow(root);
}

// Per-skill physical body animation for the Hero!
export function applyHeroSkillAnimation(heroMesh, dt) {
  const ud = heroMesh.userData;
  if (!ud || !ud.skillAnim) return false;
  ud.skillAnim.life -= dt;
  const t = Math.min(1, 1 - ud.skillAnim.life / ud.skillAnim.max);
  const pulse = Math.sin(t * Math.PI);
  const key = ud.skillAnim.key;

  // Reset base offsets before applying anim
  ud.body.position.y = 0;
  ud.body.rotation.set(0, 0, 0);
  ud.rightArm.rotation.set(0, 0, 0);
  ud.leftArm.rotation.set(0, 0, 0);

  if (key === 'szturmowiec_0' || key === 'zwiadowca_0' || key === 'chemik_0') {
    // Heavy weapon recoil kickback
    ud.body.rotation.x = -pulse * 0.34;
    ud.rightArm.rotation.x = -pulse * 0.55;
  } else if (key === 'szturmowiec_1') {
    // Forward armored charge lunge
    ud.body.rotation.x = pulse * 0.45;
    ud.body.position.y = pulse * 0.25;
  } else if (key === 'szturmowiec_3') {
    // 360° whirlwind barrage spin!
    ud.body.rotation.y = t * Math.PI * 2;
    ud.rightArm.rotation.x = -0.35;
  } else if (key === 'zwiadowca_2') {
    // Agile airborne backflip dash!
    ud.body.position.y = pulse * 0.95;
    ud.body.rotation.x = -t * Math.PI * 2;
  } else if (key === 'zwiadowca_3') {
    // Rapid-fire vibration burst
    ud.rightArm.rotation.x = -0.25 + Math.sin(t * 36) * 0.16;
    ud.body.rotation.x = -0.18;
  } else if (key === 'anomalista_3' || key === 'anomalista_1' || key === 'technik_3') {
    // Levitating ultimate cast!
    ud.body.position.y = pulse * 0.85;
    ud.rightArm.rotation.x = -pulse * 1.15;
    ud.leftArm.rotation.x = -pulse * 1.15;
  } else if (key === 'technik_0' || key === 'technik_1') {
    // Tactical crouch-deploy
    ud.body.position.y = -pulse * 0.28;
    ud.body.rotation.x = pulse * 0.35;
    ud.rightArm.rotation.x = pulse * 0.65;
  } else {
    // Heroic buff/cast arm raise
    ud.body.position.y = pulse * 0.22;
    ud.leftArm.rotation.x = -pulse * 1.05;
    ud.rightArm.rotation.x = -pulse * 0.6;
  }

  if (ud.skillAnim.life <= 0) {
    ud.body.position.y = 0;
    ud.body.rotation.set(0, 0, 0);
    ud.rightArm.rotation.set(0, 0, 0);
    ud.leftArm.rotation.set(0, 0, 0);
    ud.skillAnim = null;
  }
  return true;
}

// ==================== ENEMY & BOSS 3D MODELS ====================
export function createEnemyModel(kind, isSideBoss = false, isActBoss = false) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  if (isActBoss || kind === 'krab') {
    const hullMat = mat(0x454a54, 0.24, 0.85);
    const darkMat = mat(0x1f232b, 0.3, 0.8);
    const glowMat = mat(0xff3b3b, 0.1, 0.2, 0xff2222, 3.2);

    const chassis = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.38, 0.88, 10), hullMat);
    chassis.position.y = 1.15;
    body.add(chassis);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.95, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.6), darkMat);
    dome.position.y = 1.56;
    body.add(dome);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 12), glowMat);
    eye.position.set(0, 1.48, 1.02);
    body.add(eye);
    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.24, 14), glowMat);
    core.position.set(0, 2.15, 0);
    body.add(core);

    const cannonL = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 1.3, 10), darkMat);
    cannonL.rotation.x = Math.PI / 2; cannonL.position.set(-0.98, 1.25, 0.92);
    const cannonR = cannonL.clone(); cannonR.position.x = 0.98;
    body.add(cannonL, cannonR);

    const legs = [];
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2 + Math.PI / 6;
      const leg = new THREE.Group();
      leg.position.set(Math.cos(ang) * 1.15, 1.0, Math.sin(ang) * 1.15);
      leg.rotation.y = -ang;
      const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.95, 6, 10), hullMat);
      upper.position.set(0.55, 0.2, 0); upper.rotation.z = -1.1;
      const lower = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 1.15, 6, 10), darkMat);
      lower.position.set(1.08, -0.5, 0); lower.rotation.z = 0.16;
      leg.add(upper, lower);
      body.add(leg);
      legs.push(leg);
    }
    const bossRing = new THREE.Mesh(
      new THREE.RingGeometry(1.75, 2.08, 36),
      new THREE.MeshBasicMaterial({ color: 0xef4444, side: THREE.DoubleSide, transparent: true, opacity: 0.78, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    bossRing.rotation.x = -Math.PI / 2; bossRing.position.y = 0.06;
    root.add(bossRing);
    root.userData = { body, legs, eye, core, bossRing };
    return addShadow(root);
  }

  if (isSideBoss) {
    const pal = kind === 'rzeznik'
      ? { base: 0x6e2424, armor: 0x3b2828, glow: 0xff5722 }
      : kind === 'wezel'
      ? { base: 0x3b2663, armor: 0x26263d, glow: 0xe879f9 }
      : { base: 0x164a47, armor: 0x1e2c33, glow: 0x2dd4bf };
    const mainM = mat(pal.base, 0.45, 0.35);
    const armM  = mat(pal.armor, 0.25, 0.82);
    const gM    = mat(pal.glow, 0.12, 0.2, pal.glow, 3.0);

    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.55, 0.65, 8, 16), mainM);
    torso.position.y = 1.25;
    const shoulders = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.68, 0.38, 8), armM);
    shoulders.position.y = 1.68;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 12), armM);
    head.position.y = 2.15;
    const eyes = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.11, 0.18), gM);
    eyes.position.set(0, 2.17, 0.24);

    const leftLeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.55, 6, 10), armM);
    leftLeg.position.set(-0.28, 0.46, 0);
    const rightLeg = leftLeg.clone(); rightLeg.position.x = 0.28;
    const leftArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.68, 6, 10), mainM);
    leftArm.position.set(-0.75, 1.22, 0.14);
    const rightArm = leftArm.clone(); rightArm.position.x = 0.75;

    if (kind === 'rzeznik') {
      const cleaver = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.58, 1.25), mat(0xcbd5e1, 0.18, 0.92));
      cleaver.position.set(0.84, 1.05, 0.76);
      body.add(cleaver);
    } else if (kind === 'wezel') {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.06, 10, 28), gM);
      ring.position.y = 1.45;
      body.add(ring);
      root.userData.orbitRing = ring;
    } else {
      const aura = new THREE.Mesh(new THREE.ConeGeometry(0.85, 1.65, 12, 1, true), new THREE.MeshBasicMaterial({ color: pal.glow, transparent: true, opacity: 0.35, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
      aura.position.y = 0.95;
      body.add(aura);
    }

    body.add(torso, shoulders, head, eyes, leftLeg, rightLeg, leftArm, rightArm);
    const sbRing = new THREE.Mesh(
      new THREE.RingGeometry(1.0, 1.26, 32),
      new THREE.MeshBasicMaterial({ color: 0xf59e0b, side: THREE.DoubleSide, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    sbRing.rotation.x = -Math.PI / 2; sbRing.position.y = 0.05;
    root.add(sbRing);
    root.userData = { ...root.userData, body, leftLeg, rightLeg, leftArm, rightArm, bossRing: sbRing };
    return addShadow(root);
  }

  if (kind === 'hound') {
    const furM = mat(0x6e472f, 0.72, 0.08);
    const darkM = mat(0x3b2416, 0.8, 0.05);
    const eyeM = mat(0xff3b3b, 0.1, 0.2, 0xff2222, 2.8);
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.56, 6, 12), furM);
    torso.rotation.x = Math.PI / 2; torso.position.set(0, 0.5, 0);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), darkM);
    head.scale.set(0.95, 0.9, 1.25); head.position.set(0, 0.62, 0.48);
    const eyes = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.06, 0.08), eyeM);
    eyes.position.set(0, 0.66, 0.66);
    const fl = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.28, 5, 8), darkM); fl.position.set(-0.18, 0.24, 0.28);
    const fr = fl.clone(); fr.position.x = 0.18;
    const bl = fl.clone(); bl.position.set(-0.18, 0.24, -0.28);
    const br = fl.clone(); br.position.set(0.18, 0.24, -0.28);
    body.add(torso, head, eyes, fl, fr, bl, br);
    root.userData = { body, leftLeg: fl, rightLeg: fr, backL: bl, backR: br };
    return addShadow(root);
  }

  if (kind === 'jumper') {
    const gM = mat(0xe879f9, 0.12, 0.25, 0xc084fc, 2.8);
    const shell = new THREE.Mesh(new THREE.IcosahedronGeometry(0.45, 1), mat(0x4c1d95, 0.28, 0.65, 0x7e22ce, 1.0));
    shell.position.y = 0.98;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.055, 8, 22), gM);
    ring.position.y = 0.98;
    body.add(shell, ring);
    root.userData = { body, shell, orbitRing: ring };
    return addShadow(root);
  }

  const isBrute = kind === 'brute';
  const sc = isBrute ? 1.24 : 0.98;
  const clothM = mat(isBrute ? 0x5c2f2f : 0x544b3c, 0.68, 0.18);
  const armM   = mat(isBrute ? 0x3b3d47 : 0x2a2e35, 0.30, 0.72);
  const eyeM   = mat(isBrute ? 0xa3e635 : 0xf97316, 0.1, 0.2, isBrute ? 0xa3e635 : 0xf97316, 2.6);

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.34, 6, 12), clothM);
  torso.position.y = 0.94;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), armM);
  head.position.y = 1.44;
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.08, 0.12), eyeM);
  visor.position.set(0, 1.46, 0.18);
  const leftLeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.10, 0.34, 5, 8), armM); leftLeg.position.set(-0.16, 0.34, 0);
  const rightLeg = leftLeg.clone(); rightLeg.position.x = 0.16;
  const leftArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.34, 5, 8), clothM); leftArm.position.set(-0.36, 0.94, 0.12);
  const rightArm = leftArm.clone(); rightArm.position.x = 0.36;

  if (!isBrute) {
    const gun = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.11, 0.66), mat(0x1f2329, 0.25, 0.85));
    gun.position.set(0.36, 0.94, 0.48);
    body.add(gun);
  }
  body.add(torso, head, visor, leftLeg, rightLeg, leftArm, rightArm);
  body.scale.setScalar(sc);
  root.userData = { body, leftLeg, rightLeg, leftArm, rightArm };
  return addShadow(root);
}

// ==================== ENVIRONMENT PROPS ====================
export function createPropModel(type, hazardTex, glowTex) {
  const g = new THREE.Group();
  if (type === 'wreck') {
    const rustM = mat(0x7c4327, 0.62, 0.48);
    const darkM = mat(0x1e2024, 0.55, 0.62);
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.66, 1.45), rustM);
    chassis.position.y = 0.48;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.56, 1.32), mat(0x5d3b29, 0.65, 0.45));
    cabin.position.set(-0.12, 1.04, 0);
    g.add(chassis, cabin);
    const wGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.22, 14);
    wGeo.rotateX(Math.PI / 2);
    for (const [wx, wz] of [[-0.85, 0.72], [0.85, 0.72], [-0.85, -0.72], [0.85, -0.72]]) {
      const w = new THREE.Mesh(wGeo, darkM);
      w.position.set(wx, 0.32, wz);
      g.add(w);
    }
    return addShadow(g);
  }

  if (type === 'lamp') {
    const poleM = mat(0x4b5563, 0.35, 0.78);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.11, 3.8, 10), poleM);
    pole.position.y = 1.9;
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 1.0, 8), poleM);
    arm.rotation.z = Math.PI / 2.6; arm.position.set(0.45, 3.65, 0);
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 12, 10),
      mat(0xfff3c4, 0.1, 0.1, 0xffc864, 3.6)
    );
    bulb.position.set(0.86, 3.50, 0);
    // Volumetric-style glowing light cone!
    const volCone = new THREE.Mesh(
      new THREE.ConeGeometry(1.9, 3.5, 16, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xffc864, transparent: true, opacity: 0.038, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false })
    );
    volCone.position.set(0.86, 1.75, 0);
    g.add(pole, arm, bulb, volCone);

    if (glowTex) {
      const pool = new THREE.Mesh(
        new THREE.PlaneGeometry(5.6, 5.6),
        new THREE.MeshBasicMaterial({ map: glowTex, color: 0xffbe66, transparent: true, opacity: 0.38, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      pool.rotation.x = -Math.PI / 2; pool.position.set(0.75, 0.04, 0);
      g.add(pool);
      g.userData.pool = pool;
    }
    return addShadow(g, true, false);
  }

  if (type === 'campfire') {
    const stoneM = mat(0x52525b, 0.9, 0.05);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const st = new THREE.Mesh(new THREE.DodecahedronGeometry(0.19, 0), stoneM);
      st.position.set(Math.cos(a) * 0.56, 0.13, Math.sin(a) * 0.56);
      g.add(st);
    }
    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.36, 0.95, 8),
      mat(0xff9800, 0.1, 0, 0xff5722, 3.4)
    );
    flame.position.y = 0.52;
    const inner = new THREE.Mesh(
      new THREE.ConeGeometry(0.19, 0.62, 7),
      mat(0xfef08a, 0.1, 0, 0xfef08a, 3.8)
    );
    inner.position.y = 0.42;
    g.add(flame, inner);
    if (glowTex) {
      const pool = new THREE.Mesh(
        new THREE.PlaneGeometry(4.8, 4.8),
        new THREE.MeshBasicMaterial({ map: glowTex, color: 0xff7b29, transparent: true, opacity: 0.48, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      pool.rotation.x = -Math.PI / 2; pool.position.y = 0.04;
      g.add(pool);
    }
    g.userData = { flame, inner };
    return g;
  }

  if (type === 'chest') {
    const boxM = mat(0x3f4f38, 0.52, 0.38);
    const trimM = mat(0xcbd5e1, 0.25, 0.85);
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.52, 0.68), boxM);
    base.position.y = 0.26;
    const lid = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.16, 0.70), trimM);
    lid.position.y = 0.58;
    const latch = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.08), mat(0xfacc15, 0.15, 0.8, 0xfacc15, 2.4));
    latch.position.set(0, 0.46, 0.36);
    g.add(base, lid, latch);
    g.userData = { lid, latch };
    return addShadow(g);
  }

  if (type === 'barrel_explosive' || type === 'barrel') {
    const isExp = type === 'barrel_explosive';
    const b = new THREE.Mesh(
      new THREE.CylinderGeometry(0.36, 0.36, 0.96, 14),
      mat(isExp ? 0xb91c1c : 0x57534e, 0.4, 0.55, isExp ? 0xef4444 : 0x000000, isExp ? 0.55 : 0)
    );
    b.position.y = 0.48;
    g.add(b);
    if (isExp && hazardTex) {
      const band = new THREE.Mesh(
        new THREE.CylinderGeometry(0.372, 0.372, 0.22, 14),
        new THREE.MeshStandardMaterial({ map: hazardTex, roughness: 0.45, metalness: 0.3 })
      );
      band.position.y = 0.5;
      g.add(band);
    }
    return addShadow(g);
  }

  if (type === 'portal') {
    const ringM = mat(0x22d3ee, 0.1, 0.3, 0x06b6d4, 3.2);
    const outer = new THREE.Mesh(new THREE.TorusGeometry(1.22, 0.11, 12, 32), ringM);
    outer.position.y = 1.38;
    const inner = new THREE.Mesh(
      new THREE.CircleGeometry(1.08, 28),
      new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.48, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })
    );
    inner.position.y = 1.38;
    g.add(outer, inner);
    g.userData = { outer, inner };
    return g;
  }

  if (type === 'turret') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.46, 0.32, 10), mat(0x3f434a, 0.3, 0.85));
    base.position.y = 0.16;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.32, 0.56), mat(0xeab308, 0.32, 0.65));
    head.position.y = 0.56;
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.72, 8), mat(0x181c22, 0.22, 0.9));
    bar.rotation.x = Math.PI / 2; bar.position.set(0, 0.56, 0.54);
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), mat(0x4ade80, 0.1, 0, 0x4ade80, 3.0));
    led.position.set(0, 0.76, 0);
    g.add(base, head, bar, led);
    g.userData = { head, bar };
    return addShadow(g);
  }

  if (type === 'drone') {
    const body = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 1), mat(0x60a5fa, 0.2, 0.85, 0x3b82f6, 1.8));
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.40, 0.032, 8, 22), mat(0xfacc15, 0.15, 0.5, 0xfacc15, 2.4));
    ring.rotation.x = Math.PI / 2;
    g.add(body, ring);
    g.position.y = 1.85;
    return g;
  }

  return g;
}

export function createAnomalyModel(kind) {
  const colors = { electro: 0x38bdf8, acid: 0xa3e635, burner: 0xf97316 };
  const c = colors[kind] || 0xc084fc;
  const g = new THREE.Group();
  const disc = new THREE.Mesh(
    new THREE.RingGeometry(0.4, 1.48, 32),
    new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide, transparent: true, opacity: 0.56, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  disc.rotation.x = -Math.PI / 2; disc.position.y = 0.06;
  const core = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.32, 1),
    mat(c, 0.1, 0.2, c, 3.2)
  );
  core.position.y = 0.72;
  g.add(disc, core);
  g.userData = { disc, core };
  return g;
}

export function createLootPillar(rarity) {
  const colors = { common: 0x9ca3af, uncommon: 0x22c55e, epic: 0x3b82f6, legendary: 0xfacc15, godlike: 0xff2e2e };
  const c = colors[rarity] || 0x9ca3af;
  const g = new THREE.Group();
  const crate = new THREE.Mesh(
    new THREE.OctahedronGeometry(rarity === 'godlike' || rarity === 'legendary' ? 0.34 : 0.24, 0),
    mat(c, 0.16, 0.65, c, rarity === 'common' ? 0.45 : 2.6)
  );
  crate.position.y = 0.36;
  g.add(crate);

  if (rarity !== 'common') {
    const h = rarity === 'godlike' ? 7.0 : rarity === 'legendary' ? 5.6 : rarity === 'epic' ? 3.8 : 2.4;
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.28, h, 12, 1, true),
      new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: rarity === 'godlike' || rarity === 'legendary' ? 0.68 : 0.42, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    beam.position.y = h / 2 + 0.08;
    g.add(beam);
    g.userData.beam = beam;
  }
  g.userData.crate = crate;
  return g;
}
