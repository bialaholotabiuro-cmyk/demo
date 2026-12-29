// STREFARZ 3D v0.5 (Next-Gen 2026) — 20 Unique 3D Skill Animations & Bloom VFX
import * as THREE from './lib/three.module.min.js?v=0.6.3';

const S = 1 / 24;
const wx = (x) => x * S;
const wz = (y) => y * S;

function makeBeam(p1, p2, radius, color, opacity = 0.95) {
  const dir = new THREE.Vector3().subVectors(p2, p1);
  const len = Math.max(0.05, dir.length());
  const geo = new THREE.CylinderGeometry(radius, radius, len, 6, 1, true);
  const mat = new THREE.MeshBasicMaterial({
    color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.copy(p1).addScaledVector(dir, 0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  return mesh;
}

function makeJaggedLightning(p1, p2, color, segments = 7, jitter = 0.35) {
  const pts = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const p = new THREE.Vector3().lerpVectors(p1, p2, t);
    if (i > 0 && i < segments) {
      p.x += (Math.random() - 0.5) * jitter;
      p.y += (Math.random() - 0.5) * jitter * 0.7;
      p.z += (Math.random() - 0.5) * jitter;
    }
    pts.push(p);
  }
  const geo = new THREE.BufferGeometry().setFromPoints(pts);
  const mat = new THREE.LineBasicMaterial({
    color, transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false
  });
  const group = new THREE.Group();
  group.add(new THREE.Line(geo, mat));
  // Thick glowing core segments for bloom
  for (let i = 0; i < pts.length - 1; i++) {
    group.add(makeBeam(pts[i], pts[i + 1], 0.045, color, 0.9));
  }
  return group;
}

function makeRing(rInner, rOuter, color, opacity = 0.9) {
  const m = new THREE.Mesh(
    new THREE.RingGeometry(rInner, rOuter, 32),
    new THREE.MeshBasicMaterial({
      color, transparent: true, opacity, side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending, depthWrite: false
    })
  );
  m.rotation.x = -Math.PI / 2;
  return m;
}

export class SkillVFXManager {
  constructor(scene) {
    this.scene = scene;
    this.effects = [];
    this.flashLight = new THREE.PointLight(0xffffff, 0, 14, 1.4);
    this.flashLight.position.set(0, 2, 0);
    this.scene.add(this.flashLight);
    this.flashLife = 0;
    this.flashMax = 0.35;
    this.flashIntensity = 0;
  }

  triggerFlash(x, z, color, intensity = 9, dur = 0.35) {
    this.flashLight.color.setHex(color);
    this.flashLight.position.set(x, 1.9, z);
    this.flashIntensity = intensity;
    this.flashLife = dur;
    this.flashMax = dur;
  }

  addEffect(group, dur, onUpdate) {
    this.scene.add(group);
    this.effects.push({ group, life: dur, max: dur, onUpdate });
  }

  // Called by game.js on EVERY skill cast — 20 unique 3D signatures!
  triggerSkill(classId, skillIdx, heroX, heroY, angle, targets = []) {
    const hx = wx(heroX), hz = wz(heroY);
    const dx = Math.cos(angle), dz = Math.sin(angle);
    const key = `${classId}_${skillIdx}`;

    switch (key) {
      // ==================== 1. SZTURMOWIEC ====================
      case 'szturmowiec_0': { // Ołów z Bliska — Molten Buckshot Fan + Shell Casings
        this.triggerFlash(hx + dx * 1.2, hz + dz * 1.2, 0xff7b29, 10, 0.28);
        const g = new THREE.Group();
        g.position.set(hx, 1.15, hz);
        // Blazing cone blast
        const cone = new THREE.Mesh(
          new THREE.ConeGeometry(1.5, 4.2, 16, 1, true),
          new THREE.MeshBasicMaterial({ color: 0xff9f43, transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false })
        );
        cone.rotation.z = Math.PI / 2;
        cone.rotation.y = -angle;
        cone.position.set(dx * 2.1, 0, dz * 2.1);
        g.add(cone);
        // 7 incandescent tracer streaks
        const streaks = [];
        for (let i = 0; i < 7; i++) {
          const a = angle + (i - 3) * 0.14;
          const p1 = new THREE.Vector3(Math.cos(a) * 0.6, 0, Math.sin(a) * 0.6);
          const p2 = new THREE.Vector3(Math.cos(a) * 5.2, (Math.random() - 0.5) * 0.35, Math.sin(a) * 5.2);
          const b = makeBeam(p1, p2, 0.055, i % 2 ? 0xfff3b0 : 0xff6b2b, 0.95);
          g.add(b); streaks.push(b);
        }
        // Brass casings ejecting sideways
        const casings = [];
        for (let i = 0; i < 4; i++) {
          const c = new THREE.Mesh(
            new THREE.CylinderGeometry(0.03, 0.03, 0.12, 6),
            new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.9, roughness: 0.2, emissive: 0xca8a04, emissiveIntensity: 0.6 })
          );
          c.userData = { vx: -dz * (2 + Math.random() * 2), vy: 2.5 + Math.random() * 2, vz: dx * (2 + Math.random() * 2) };
          g.add(c); casings.push(c);
        }
        this.addEffect(g, 0.45, (t, dt) => {
          cone.scale.set(1 + t * 0.7, 1 + t * 0.3, 1 + t * 0.7);
          cone.material.opacity = (1 - t) * 0.75;
          for (const s of streaks) s.material.opacity = Math.max(0, 1 - t * 1.6);
          for (const c of casings) {
            c.position.x += c.userData.vx * dt;
            c.position.y += c.userData.vy * dt;
            c.position.z += c.userData.vz * dt;
            c.userData.vy -= 11 * dt;
            c.rotation.x += 12 * dt;
          }
        });
        break;
      }

      case 'szturmowiec_1': { // Pancerne Natarcie — Kinetic V-Plow & Ground Fissure
        this.triggerFlash(hx + dx * 2, hz + dz * 2, 0xf97316, 11, 0.4);
        const g = new THREE.Group();
        g.position.set(hx, 0.12, hz);
        const plow = new THREE.Group();
        plow.rotation.y = -angle;
        const wingMat = new THREE.MeshBasicMaterial({ color: 0xff8c2b, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false });
        const w1 = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.3, 0.14), wingMat);
        w1.position.set(0.9, 0.8, -0.65); w1.rotation.y = 0.55;
        const w2 = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.3, 0.14), wingMat);
        w2.position.set(0.9, 0.8, 0.65); w2.rotation.y = -0.55;
        plow.add(w1, w2);
        g.add(plow);
        const ring = makeRing(0.4, 0.85, 0xff5722, 0.9);
        ring.position.set(dx * 3.5, 0.05, dz * 3.5);
        g.add(ring);
        this.addEffect(g, 0.55, (t) => {
          plow.position.set(dx * t * 5.2, 0, dz * t * 5.2);
          wingMat.opacity = (1 - t) * 0.85;
          const rs = 1 + t * 4.5;
          ring.scale.set(rs, rs, 1);
          ring.material.opacity = (1 - t) * 0.85;
        });
        break;
      }

      case 'szturmowiec_2': { // Tarcza Kordonu — Geodesic Hex Energy Aegis Dome
        this.triggerFlash(hx, hz, 0x38bdf8, 10, 0.5);
        const g = new THREE.Group();
        g.position.set(hx, 1.1, hz);
        const dome = new THREE.Mesh(
          new THREE.IcosahedronGeometry(1.65, 1),
          new THREE.MeshBasicMaterial({ color: 0x38bdf8, wireframe: true, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false })
        );
        const inner = new THREE.Mesh(
          new THREE.SphereGeometry(1.55, 20, 14),
          new THREE.MeshBasicMaterial({ color: 0x0ea5e9, transparent: true, opacity: 0.28, blending: THREE.AdditiveBlending, depthWrite: false })
        );
        const wave = makeRing(0.8, 1.15, 0x7dd3fc, 0.95);
        wave.position.y = -0.98;
        g.add(dome, inner, wave);
        this.addEffect(g, 1.15, (t, dt) => {
          dome.rotation.y += dt * 2.4;
          dome.rotation.x += dt * 0.9;
          const s = 0.7 + Math.min(1, t * 4) * 0.4;
          dome.scale.setScalar(s); inner.scale.setScalar(s);
          dome.material.opacity = (1 - t) * 0.95;
          inner.material.opacity = (1 - t) * 0.3;
          const ws = 1 + t * 4.2;
          wave.scale.set(ws, ws, 1);
          wave.material.opacity = Math.max(0, 1 - t * 1.5);
        });
        break;
      }

      case 'szturmowiec_3': { // Ogień Zaporowy (ULT) — 360° Flame Pillars & Double Fire Ring
        this.triggerFlash(hx, hz, 0xff4500, 16, 0.85);
        const g = new THREE.Group();
        g.position.set(hx, 0.1, hz);
        const pillars = [];
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2;
          const dist = 2.4 + (i % 2) * 1.8;
          const p = new THREE.Mesh(
            new THREE.ConeGeometry(0.58, 3.8, 10, 1, true),
            new THREE.MeshBasicMaterial({ color: i % 2 ? 0xff6b00 : 0xffcc00, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false })
          );
          p.position.set(Math.cos(a) * dist, 1.8, Math.sin(a) * dist);
          g.add(p); pillars.push(p);
        }
        const ring1 = makeRing(0.6, 1.25, 0xff4500, 0.95);
        const ring2 = makeRing(0.4, 0.75, 0xfef08a, 0.95);
        ring2.position.y = 0.6;
        g.add(ring1, ring2);
        this.addEffect(g, 0.95, (t, dt) => {
          g.rotation.y += dt * 3.8;
          const s = 1 + t * 5.8;
          ring1.scale.set(s, s, 1); ring1.material.opacity = (1 - t);
          ring2.scale.set(s * 0.85, s * 0.85, 1); ring2.material.opacity = (1 - t);
          for (let i = 0; i < pillars.length; i++) {
            const p = pillars[i];
            p.scale.set(1 + t * 0.7, Math.sin(t * Math.PI) * 1.35 + 0.1, 1 + t * 0.7);
            p.material.opacity = (1 - t) * 0.95;
          }
        });
        break;
      }

      // ==================== 2. ZWIADOWCA ====================
      case 'zwiadowca_0': { // Strzał w Szczelinę — Blinding Emerald Railgun Beam + Plasma Rings
        this.triggerFlash(hx + dx * 2, hz + dz * 2, 0x4ade80, 12, 0.35);
        const g = new THREE.Group();
        const p1 = new THREE.Vector3(hx + dx * 0.5, 1.2, hz + dz * 0.5);
        const p2 = new THREE.Vector3(hx + dx * 15.5, 1.2, hz + dz * 15.5);
        const core = makeBeam(p1, p2, 0.08, 0xffffff, 1.0);
        const outer = makeBeam(p1, p2, 0.24, 0x22c55e, 0.75);
        g.add(core, outer);
        const rings = [];
        for (let i = 1; i <= 5; i++) {
          const r = new THREE.Mesh(
            new THREE.TorusGeometry(0.32, 0.04, 8, 20),
            new THREE.MeshBasicMaterial({ color: 0x86efac, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false })
          );
          r.position.lerpVectors(p1, p2, i * 0.17);
          r.lookAt(p2);
          g.add(r); rings.push(r);
        }
        this.addEffect(g, 0.48, (t) => {
          core.material.opacity = Math.max(0, 1 - t * 1.7);
          outer.material.opacity = (1 - t) * 0.75;
          const sc = 1 + t * 2.2;
          for (const r of rings) { r.scale.setScalar(sc); r.material.opacity = (1 - t) * 0.9; }
        });
        break;
      }

      case 'zwiadowca_1': { // Znak Łowcy — Tactical Sonar Sweep + Floating 3D Target Reticles
        this.triggerFlash(hx, hz, 0x22c55e, 9, 0.45);
        const g = new THREE.Group();
        const sonar = makeRing(0.5, 0.95, 0x4ade80, 0.9);
        sonar.position.set(hx, 0.14, hz);
        g.add(sonar);
        const reticles = [];
        for (const tgt of targets.slice(0, 10)) {
          const rg = new THREE.Group();
          rg.position.set(wx(tgt.x), 2.35, wz(tgt.y));
          const r1 = new THREE.Mesh(
            new THREE.RingGeometry(0.35, 0.48, 4),
            new THREE.MeshBasicMaterial({ color: 0xef4444, side: THREE.DoubleSide, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false })
          );
          r1.rotation.x = -Math.PI / 2;
          const pin = makeBeam(new THREE.Vector3(0, -1.9, 0), new THREE.Vector3(0, 0, 0), 0.03, 0x4ade80, 0.65);
          rg.add(r1, pin);
          g.add(rg); reticles.push(rg);
        }
        this.addEffect(g, 1.05, (t, dt) => {
          const s = 1 + t * 9.5;
          sonar.scale.set(s, s, 1);
          sonar.material.opacity = Math.max(0, 1 - t * 1.4);
          for (const rg of reticles) {
            rg.rotation.y += dt * 5;
            rg.position.y = 2.2 + Math.sin(t * 10) * 0.2;
            rg.children[0].material.opacity = (1 - t);
            rg.children[1].material.opacity = (1 - t) * 0.65;
          }
        });
        break;
      }

      case 'zwiadowca_2': { // Cień Zgliszczy — Holographic Decoy Silhouette & Smoke Vortex
        this.triggerFlash(hx, hz, 0x2dd4bf, 8, 0.35);
        const g = new THREE.Group();
        g.position.set(hx, 0, hz);
        const holoMat = new THREE.MeshBasicMaterial({ color: 0x2dd4bf, wireframe: true, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
        const decoy = new THREE.Mesh(new THREE.CapsuleGeometry(0.34, 0.9, 6, 12), holoMat);
        decoy.position.y = 1.0;
        g.add(decoy);
        const puffs = [];
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          const pf = new THREE.Mesh(
            new THREE.IcosahedronGeometry(0.42, 1),
            new THREE.MeshBasicMaterial({ color: 0x5eead4, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false })
          );
          pf.position.set(Math.cos(a) * 0.6, 0.5 + (i % 3) * 0.35, Math.sin(a) * 0.6);
          g.add(pf); puffs.push({ m: pf, a });
        }
        this.addEffect(g, 0.9, (t, dt) => {
          decoy.rotation.y += dt * 4;
          holoMat.opacity = (1 - t) * 0.9;
          for (const p of puffs) {
            p.a += dt * 4;
            p.m.position.x = Math.cos(p.a) * (0.6 + t * 2.1);
            p.m.position.z = Math.sin(p.a) * (0.6 + t * 2.1);
            p.m.position.y += dt * 1.2;
            p.m.scale.setScalar(1 + t * 1.4);
            p.m.material.opacity = (1 - t) * 0.45;
          }
        });
        break;
      }

      case 'zwiadowca_3': { // Seria Przebijająca (ULT) — 5 Staggered Hyper-Velocity Plasma Lances
        this.triggerFlash(hx + dx * 2, hz + dz * 2, 0x4ade80, 15, 0.65);
        const g = new THREE.Group();
        const lances = [];
        for (let i = 0; i < 5; i++) {
          const a = angle + (i - 2) * 0.11;
          const p1 = new THREE.Vector3(hx + Math.cos(a) * 0.5, 1.15 + (i % 2) * 0.15, hz + Math.sin(a) * 0.5);
          const p2 = new THREE.Vector3(hx + Math.cos(a) * 16.5, 1.15, hz + Math.sin(a) * 16.5);
          const b1 = makeBeam(p1, p2, 0.065, 0xffffff, 0.95);
          const b2 = makeBeam(p1, p2, 0.20, 0x10b981, 0.72);
          g.add(b1, b2);
          lances.push({ b1, b2, delay: i * 0.08 });
        }
        this.addEffect(g, 0.78, (t) => {
          for (const l of lances) {
            const lt = Math.max(0, (t - l.delay) / (1 - l.delay));
            const op = lt <= 0 ? 0 : Math.max(0, 1 - lt * 1.3);
            l.b1.material.opacity = op;
            l.b2.material.opacity = op * 0.75;
          }
        });
        break;
      }

      // ==================== 3. TECHNIK ====================
      case 'technik_0': { // Wieżyczka MK-I — Holographic Blueprint Drop-Beam
        this.triggerFlash(hx + dx * 1.8, hz + dz * 1.8, 0xfacc15, 10, 0.55);
        const g = new THREE.Group();
        g.position.set(hx + dx * 1.8, 0.08, hz + dz * 1.8);
        const cyl = new THREE.Mesh(
          new THREE.CylinderGeometry(0.95, 0.95, 4.5, 16, 1, true),
          new THREE.MeshBasicMaterial({ color: 0xfacc15, wireframe: true, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false })
        );
        cyl.position.y = 2.25;
        const scanRing = makeRing(0.75, 1.05, 0xfef08a, 0.95);
        g.add(cyl, scanRing);
        this.addEffect(g, 0.75, (t, dt) => {
          cyl.rotation.y += dt * 4;
          cyl.material.opacity = (1 - t) * 0.85;
          scanRing.position.y = (1 - t) * 3.8;
          scanRing.material.opacity = (1 - t) * 0.95;
        });
        break;
      }

      case 'technik_1': { // Mina EMP — Electromagnetic Collapse Dome + Ground Lightning
        this.triggerFlash(hx + dx * 2.5, hz + dz * 2.5, 0x38bdf8, 13, 0.5);
        const cx = hx + dx * 2.5, cz = hz + dz * 2.5;
        const g = new THREE.Group();
        g.position.set(cx, 0.15, cz);
        const dome = new THREE.Mesh(
          new THREE.SphereGeometry(1.0, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2),
          new THREE.MeshBasicMaterial({ color: 0x38bdf8, wireframe: true, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false })
        );
        const ring = makeRing(0.5, 1.0, 0xfacc15, 0.95);
        g.add(dome, ring);
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          g.add(makeJaggedLightning(new THREE.Vector3(0, 0.4, 0), new THREE.Vector3(Math.cos(a) * 4.8, 0.25, Math.sin(a) * 4.8), 0x7dd3fc, 5, 0.45));
        }
        this.addEffect(g, 0.65, (t) => {
          const s = 0.5 + t * 4.8;
          dome.scale.setScalar(s);
          dome.material.opacity = (1 - t) * 0.9;
          ring.scale.set(s * 1.1, s * 1.1, 1);
          ring.material.opacity = (1 - t);
        });
        break;
      }

      case 'technik_2': { // Dron Zwiadowczy — Golden-Cyan Nanite Repair Helix
        this.triggerFlash(hx, hz, 0xfacc15, 9, 0.55);
        const g = new THREE.Group();
        g.position.set(hx, 0.1, hz);
        const orbs = [];
        for (let i = 0; i < 14; i++) {
          const o = new THREE.Mesh(
            new THREE.OctahedronGeometry(0.14, 0),
            new THREE.MeshBasicMaterial({ color: i % 2 ? 0xfacc15 : 0x38bdf8, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false })
          );
          g.add(o); orbs.push({ m: o, phase: (i / 14) * Math.PI * 2, strand: i % 2 });
        }
        const base = makeRing(0.9, 1.25, 0xfacc15, 0.85);
        g.add(base);
        this.addEffect(g, 1.0, (t) => {
          for (const o of orbs) {
            const a = o.phase + t * 9 + o.strand * Math.PI;
            o.m.position.set(Math.cos(a) * 1.1, t * 2.8 + (o.phase / (Math.PI * 2)) * 0.8, Math.sin(a) * 1.1);
            o.m.material.opacity = (1 - t);
          }
          base.material.opacity = (1 - t) * 0.85;
        });
        break;
      }

      case 'technik_3': { // Przeciążenie Obwodu (ULT) — Sky-Strike Tesla Coil Overdrive
        this.triggerFlash(hx, hz, 0x60a5fa, 18, 0.8);
        const g = new THREE.Group();
        const sky = new THREE.Vector3(hx, 14, hz);
        const center = new THREE.Vector3(hx, 1.2, hz);
        g.add(makeJaggedLightning(sky, center, 0xfef08a, 9, 0.75));
        const count = Math.max(8, Math.min(12, targets.length || 8));
        for (let i = 0; i < count; i++) {
          let dest;
          if (targets[i]) dest = new THREE.Vector3(wx(targets[i].x), 1.0, wz(targets[i].y));
          else {
            const a = (i / count) * Math.PI * 2;
            dest = new THREE.Vector3(hx + Math.cos(a) * 6.5, 0.5, hz + Math.sin(a) * 6.5);
          }
          g.add(makeJaggedLightning(center, dest, i % 2 ? 0x38bdf8 : 0xfacc15, 6, 0.55));
        }
        const wave = makeRing(0.8, 1.6, 0x38bdf8, 0.95);
        wave.position.set(hx, 0.15, hz);
        g.add(wave);
        this.addEffect(g, 0.75, (t) => {
          const s = 1 + t * 6.8;
          wave.scale.set(s, s, 1); wave.material.opacity = (1 - t);
          g.visible = t < 0.75 || Math.floor(t * 24) % 2 === 0;
        });
        break;
      }

      // ==================== 4. ANOMALISTA ====================
      case 'anomalista_0': { // Wyładowanie Elektro — True 3D Chained Violet-White Lightning
        this.triggerFlash(hx, hz, 0xc084fc, 12, 0.45);
        const g = new THREE.Group();
        let prev = new THREE.Vector3(hx, 1.35, hz);
        const chain = targets.slice(0, 5);
        if (!chain.length) {
          chain.push({ x: heroX + dx * 170, y: heroY + dz * 170 });
        }
        for (const tgt of chain) {
          const next = new THREE.Vector3(wx(tgt.x), 1.1, wz(tgt.y));
          g.add(makeJaggedLightning(prev, next, 0xd8b4fe, 7, 0.48));
          const node = new THREE.Mesh(
            new THREE.SphereGeometry(0.32, 10, 8),
            new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false })
          );
          node.position.copy(next);
          g.add(node);
          prev = next;
        }
        this.addEffect(g, 0.52, (t) => {
          g.scale.setScalar(1);
          g.traverse((o) => { if (o.material) o.material.opacity = Math.max(0, 1 - t * 1.4); });
        });
        break;
      }

      case 'anomalista_1': { // Fala Grawitacyjna — Singularity Collapse + 3 Stacked Torus Shockwaves
        this.triggerFlash(hx, hz, 0xa855f7, 13, 0.6);
        const g = new THREE.Group();
        g.position.set(hx, 0.85, hz);
        const core = new THREE.Mesh(
          new THREE.SphereGeometry(0.65, 16, 14),
          new THREE.MeshBasicMaterial({ color: 0x1e1b4b, transparent: true, opacity: 0.95 })
        );
        const tori = [];
        for (let i = 0; i < 3; i++) {
          const tor = new THREE.Mesh(
            new THREE.TorusGeometry(0.8 + i * 0.3, 0.08, 10, 32),
            new THREE.MeshBasicMaterial({ color: i === 1 ? 0xe879f9 : 0x9333ea, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false })
          );
          tor.rotation.x = Math.PI / 2;
          tor.position.y = (i - 1) * 0.35;
          g.add(tor); tori.push(tor);
        }
        g.add(core);
        this.addEffect(g, 0.7, (t) => {
          core.scale.setScalar(Math.max(0.05, 1.3 - t * 1.6));
          for (let i = 0; i < tori.length; i++) {
            const s = 1 + t * (5.2 + i * 0.9);
            tori[i].scale.set(s, s, 1);
            tori[i].material.opacity = (1 - t) * 0.9;
          }
        });
        break;
      }

      case 'anomalista_2': { // Płaszcz Izotopowy — 3 Gyroscopic Atomic Radiation Rings
        this.triggerFlash(hx, hz, 0xe879f9, 10, 0.6);
        const g = new THREE.Group();
        g.position.set(hx, 1.15, hz);
        const rings = [];
        for (let i = 0; i < 3; i++) {
          const r = new THREE.Mesh(
            new THREE.TorusGeometry(1.35, 0.055, 8, 32),
            new THREE.MeshBasicMaterial({ color: i === 0 ? 0xe879f9 : (i === 1 ? 0x38bdf8 : 0xc084fc), transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false })
          );
          r.rotation.set(i * 1.05, i * 0.8, 0);
          g.add(r); rings.push(r);
        }
        this.addEffect(g, 1.25, (t, dt) => {
          rings[0].rotation.x += dt * 4.5; rings[0].rotation.y += dt * 2.2;
          rings[1].rotation.y += dt * 5.0; rings[1].rotation.z += dt * 2.8;
          rings[2].rotation.z += dt * 4.2; rings[2].rotation.x -= dt * 3.1;
          for (const r of rings) r.material.opacity = (1 - t) * 0.95;
        });
        break;
      }

      case 'anomalista_3': { // Rozbłysk Emisji (ULT) — Sky-Piercing Crimson-Violet Emission Pillar
        this.triggerFlash(hx, hz, 0xf43f5e, 20, 0.95);
        const g = new THREE.Group();
        g.position.set(hx, 0.1, hz);
        const pillar = new THREE.Mesh(
          new THREE.CylinderGeometry(1.1, 2.2, 18, 20, 1, true),
          new THREE.MeshBasicMaterial({ color: 0xe11d48, transparent: true, opacity: 0.88, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false })
        );
        pillar.position.y = 9;
        const innerPillar = new THREE.Mesh(
          new THREE.CylinderGeometry(0.45, 0.9, 18, 16, 1, true),
          new THREE.MeshBasicMaterial({ color: 0xf5d0fe, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false })
        );
        innerPillar.position.y = 9;
        const dome = new THREE.Mesh(
          new THREE.SphereGeometry(1.2, 22, 14, 0, Math.PI * 2, 0, Math.PI / 2),
          new THREE.MeshBasicMaterial({ color: 0xc084fc, transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false })
        );
        const wave = makeRing(0.8, 2.0, 0xf43f5e, 0.98);
        g.add(pillar, innerPillar, dome, wave);
        this.addEffect(g, 1.05, (t, dt) => {
          pillar.rotation.y += dt * 4;
          pillar.scale.set(1 + t * 1.4, 1, 1 + t * 1.4);
          pillar.material.opacity = (1 - t) * 0.9;
          innerPillar.material.opacity = Math.max(0, 1 - t * 1.3);
          const s = 1 + t * 6.5;
          dome.scale.setScalar(s * 0.85); dome.material.opacity = (1 - t) * 0.72;
          wave.scale.set(s, s, 1); wave.material.opacity = (1 - t);
        });
        break;
      }

      // ==================== 5. CHEMIK ====================
      case 'chemik_0': { // Kwasowy Rozpylacz — High-Pressure Volumetric Acid Spray + Droplets
        this.triggerFlash(hx + dx * 2, hz + dz * 2, 0xa3e635, 10, 0.4);
        const g = new THREE.Group();
        g.position.set(hx, 1.05, hz);
        const cone = new THREE.Mesh(
          new THREE.ConeGeometry(1.85, 5.2, 16, 1, true),
          new THREE.MeshBasicMaterial({ color: 0x84cc16, transparent: true, opacity: 0.58, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false })
        );
        cone.rotation.z = Math.PI / 2; cone.rotation.y = -angle;
        cone.position.set(dx * 2.6, 0, dz * 2.6);
        g.add(cone);
        const drops = [];
        for (let i = 0; i < 18; i++) {
          const a = angle + (Math.random() - 0.5) * 0.68;
          const sp = 5 + Math.random() * 6;
          const d = new THREE.Mesh(
            new THREE.SphereGeometry(0.11 + Math.random() * 0.08, 6, 6),
            new THREE.MeshBasicMaterial({ color: i % 2 ? 0xbef264 : 0x4ade80, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false })
          );
          d.userData = { vx: Math.cos(a) * sp, vy: 1 + Math.random() * 1.5, vz: Math.sin(a) * sp };
          g.add(d); drops.push(d);
        }
        this.addEffect(g, 0.55, (t, dt) => {
          cone.material.opacity = (1 - t) * 0.6;
          for (const d of drops) {
            d.position.x += d.userData.vx * dt;
            d.position.y += d.userData.vy * dt;
            d.position.z += d.userData.vz * dt;
            d.userData.vy -= 5.5 * dt;
            d.material.opacity = (1 - t);
          }
        });
        break;
      }

      case 'chemik_1': { // Chmura Skażenia — Swirling Bio-Toxic Gas Vortex & Bubbling Pool
        const cx = hx + dx * 3.0, cz = hz + dz * 3.0;
        this.triggerFlash(cx, cz, 0x65a30d, 10, 0.65);
        const g = new THREE.Group();
        g.position.set(cx, 0.1, cz);
        const pool = makeRing(0.1, 2.8, 0x84cc16, 0.55);
        g.add(pool);
        const clouds = [];
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2;
          const dist = 0.6 + (i % 3) * 0.85;
          const c = new THREE.Mesh(
            new THREE.DodecahedronGeometry(0.55 + Math.random() * 0.25, 1),
            new THREE.MeshBasicMaterial({ color: i % 2 ? 0xa3e635 : 0x22c55e, transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending, depthWrite: false })
          );
          c.position.set(Math.cos(a) * dist, 0.5 + (i % 3) * 0.45, Math.sin(a) * dist);
          g.add(c); clouds.push(c);
        }
        this.addEffect(g, 1.3, (t, dt) => {
          g.rotation.y += dt * 1.4;
          pool.material.opacity = (1 - t) * 0.55;
          for (const c of clouds) {
            c.position.y += dt * 0.65;
            c.scale.setScalar(1 + t * 0.7);
            c.material.opacity = (1 - t) * 0.45;
          }
        });
        break;
      }

      case 'chemik_2': { // Zastrzyk Stymulantu — Emerald Bio-Adrenaline Healing Pillar
        this.triggerFlash(hx, hz, 0x4ade80, 11, 0.6);
        const g = new THREE.Group();
        g.position.set(hx, 0.08, hz);
        const aura = new THREE.Mesh(
          new THREE.CylinderGeometry(1.15, 1.15, 3.2, 18, 1, true),
          new THREE.MeshBasicMaterial({ color: 0x4ade80, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false })
        );
        aura.position.y = 1.6;
        g.add(aura);
        const motes = [];
        for (let i = 0; i < 16; i++) {
          const a = (i / 16) * Math.PI * 2;
          const m = new THREE.Mesh(
            new THREE.BoxGeometry(0.14, 0.34, 0.14),
            new THREE.MeshBasicMaterial({ color: 0xd9f99d, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false })
          );
          m.position.set(Math.cos(a) * 0.95, (i / 16) * 1.2, Math.sin(a) * 0.95);
          g.add(m); motes.push(m);
        }
        this.addEffect(g, 0.95, (t, dt) => {
          g.rotation.y += dt * 3.2;
          aura.material.opacity = (1 - t) * 0.55;
          for (const m of motes) { m.position.y += dt * 2.5; m.material.opacity = (1 - t); }
        });
        break;
      }

      case 'chemik_3': { // Katalizator Toksyn (ULT) — Acid Geysers + Life-Drain Beams to Chemist
        this.triggerFlash(hx, hz, 0xa3e635, 16, 0.85);
        const g = new THREE.Group();
        const heroPos = new THREE.Vector3(hx, 1.2, hz);
        const list = targets.length ? targets.slice(0, 10) : [
          { x: heroX + 120, y: heroY }, { x: heroX - 120, y: heroY },
          { x: heroX, y: heroY + 120 }, { x: heroX, y: heroY - 120 }
        ];
        const geysers = [];
        for (const tgt of list) {
          const tx = wx(tgt.x), tz = wz(tgt.y);
          const gey = new THREE.Mesh(
            new THREE.CylinderGeometry(0.22, 0.85, 5.5, 10, 1, true),
            new THREE.MeshBasicMaterial({ color: 0xa3e635, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false })
          );
          gey.position.set(tx, 2.75, tz);
          g.add(gey); geysers.push(gey);
          // Life-drain beam back to Chemist!
          const drain = makeBeam(new THREE.Vector3(tx, 1.1, tz), heroPos, 0.06, 0x4ade80, 0.85);
          g.add(drain);
        }
        const wave = makeRing(0.8, 1.8, 0xa3e635, 0.95);
        wave.position.set(hx, 0.14, hz);
        g.add(wave);
        this.addEffect(g, 0.9, (t) => {
          const s = 1 + t * 5.8;
          wave.scale.set(s, s, 1); wave.material.opacity = (1 - t);
          for (const gey of geysers) {
            gey.scale.set(1 + t * 0.8, Math.sin(t * Math.PI) * 1.3 + 0.1, 1 + t * 0.8);
            gey.material.opacity = (1 - t) * 0.9;
          }
          g.traverse((o) => { if (o.material && o !== wave && !geysers.includes(o)) o.material.opacity = (1 - t) * 0.85; });
        });
        break;
      }
    }
  }

  update(dt) {
    if (this.flashLife > 0) {
      this.flashLife = Math.max(0, this.flashLife - dt);
      this.flashLight.intensity = this.flashIntensity * (this.flashLife / this.flashMax);
    }
    for (let i = this.effects.length - 1; i >= 0; i--) {
      const e = this.effects[i];
      e.life -= dt;
      const t = Math.min(1, 1 - e.life / e.max);
      if (e.onUpdate) e.onUpdate(t, dt);
      if (e.life <= 0) {
        this.scene.remove(e.group);
        e.group.traverse((o) => {
          if (o.geometry) o.geometry.dispose();
          if (o.material) o.material.dispose();
        });
        this.effects.splice(i, 1);
      }
    }
  }

  clear() {
    for (const e of this.effects) this.scene.remove(e.group);
    this.effects.length = 0;
    this.flashLight.intensity = 0;
    this.flashLife = 0;
  }
}
