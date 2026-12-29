// STREFARZ 3D v0.5 (Next-Gen 2026) — 512×512 Procedural PBR (Albedo, Normal, Roughness) & PMREM IBL
import * as THREE from './lib/three.module.min.js?v=0.6.2';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function seededRand(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

// Convert a grayscale height canvas into a true tangent-space Normal Map (Sobel filter)
function heightToNormalTexture(heightCanvas, strength = 2.6) {
  const w = heightCanvas.width, h = heightCanvas.height;
  const src = heightCanvas.getContext('2d').getImageData(0, 0, w, h).data;
  const nc = makeCanvas(w, h);
  const nctx = nc.getContext('2d');
  const out = nctx.createImageData(w, h);
  const dst = out.data;

  const sample = (x, y) => {
    const wx = (x + w) % w;
    const wy = (y + h) % h;
    return src[(wy * w + wx) * 4] / 255;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const tl = sample(x - 1, y - 1), t = sample(x, y - 1), tr = sample(x + 1, y - 1);
      const l  = sample(x - 1, y),                           r  = sample(x + 1, y);
      const bl = sample(x - 1, y + 1), b = sample(x, y + 1), br = sample(x + 1, y + 1);
      const dx = (tr + 2 * r + br) - (tl + 2 * l + bl);
      const dy = (bl + 2 * b + br) - (tl + 2 * t + tr);
      let nx = -dx * strength;
      let ny = -dy * strength;
      let nz = 1.0;
      const len = Math.hypot(nx, ny, nz) || 1;
      nx /= len; ny /= len; nz /= len;
      const i = (y * w + x) * 4;
      dst[i]     = Math.round((nx * 0.5 + 0.5) * 255);
      dst[i + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      dst[i + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      dst[i + 3] = 255;
    }
  }
  nctx.putImageData(out, 0, 0);
  const tex = new THREE.CanvasTexture(nc);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function createZoneEnvMap(renderer, zoneIdx = 0) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const envScene = new THREE.Scene();

  const configs = [
    { sky: 0x3b4d44, warm: 0xffb86b, cool: 0x62a89c, gnd: 0x161914 },
    { sky: 0x264442, warm: 0xa3e635, cool: 0x38bdf8, gnd: 0x0e1817 },
    { sky: 0x452d2a, warm: 0xf97316, cool: 0x94a3b8, gnd: 0x171214 }
  ];
  const cfg = configs[zoneIdx % configs.length];
  envScene.background = new THREE.Color(cfg.gnd);

  // Soft overhead sky panel
  const topPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 24),
    new THREE.MeshBasicMaterial({ color: cfg.sky, side: THREE.DoubleSide })
  );
  topPanel.position.set(0, 10, 0);
  topPanel.rotation.x = Math.PI / 2;
  envScene.add(topPanel);

  // Warm rim reflection strip (gives metallic armor/weapons crisp 2026 edge glints!)
  const warmStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 6),
    new THREE.MeshBasicMaterial({ color: cfg.warm, side: THREE.DoubleSide })
  );
  warmStrip.position.set(10, 5, 8);
  warmStrip.lookAt(0, 0, 0);
  envScene.add(warmStrip);

  // Cool rim reflection strip
  const coolStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 6),
    new THREE.MeshBasicMaterial({ color: cfg.cool, side: THREE.DoubleSide })
  );
  coolStrip.position.set(-10, 6, -8);
  coolStrip.lookAt(0, 0, 0);
  envScene.add(coolStrip);

  const rt = pmrem.fromScene(envScene, 0.04);
  pmrem.dispose();
  return rt.texture;
}

export function createZoneTextures(zoneIdx) {
  const palettes = [
    {
      floorBase: '#42493f', floorDark: '#262b24', floorLight: '#5a6355',
      rust: '#7a3f22', moss: '#364f2c',
      wallBase: '#50534c', wallTop: '#72766b', wallDark: '#2e302c', accent: '#9a4d26'
    },
    {
      floorBase: '#2f413f', floorDark: '#1b2726', floorLight: '#445c59',
      rust: '#3f5f28', moss: '#4d7c0f',
      wallBase: '#3b504e', wallTop: '#577370', wallDark: '#212e2d', accent: '#65a30d'
    },
    {
      floorBase: '#393842', floorDark: '#222128', floorLight: '#4f4d5b',
      rust: '#853820', moss: '#484854',
      wallBase: '#47454f', wallTop: '#676371', wallDark: '#28262e', accent: '#b45309'
    }
  ];
  const pal = palettes[zoneIdx % palettes.length];
  const rnd = seededRand(2026 + zoneIdx * 131);
  const SZ = 512;

  // ---- 512×512 FLOOR ALBEDO + HEIGHT + ROUGHNESS (Wet/Dry concrete!) ----
  const fc = makeCanvas(SZ, SZ);
  const fctx = fc.getContext('2d');
  const fhc = makeCanvas(SZ, SZ);
  const fhctx = fhc.getContext('2d');
  const frc = makeCanvas(SZ, SZ);
  const frctx = frc.getContext('2d');

  fctx.fillStyle = pal.floorBase; fctx.fillRect(0, 0, SZ, SZ);
  fhctx.fillStyle = '#a0a0a0'; fhctx.fillRect(0, 0, SZ, SZ);
  frctx.fillStyle = '#d8d8d8'; frctx.fillRect(0, 0, SZ, SZ); // mostly rough concrete

  // Multi-slab asphalt/concrete paving with deep expansion seams
  const seams = [0, 256];
  for (const s of seams) {
    fctx.fillStyle = pal.floorDark;
    fctx.fillRect(s, 0, 6, SZ); fctx.fillRect(0, s, SZ, 6);
    fhctx.fillStyle = '#181818';
    fhctx.fillRect(s, 0, 8, SZ); fhctx.fillRect(0, s, SZ, 8);
  }
  // Slab bevel highlights
  fctx.strokeStyle = pal.floorLight; fctx.lineWidth = 2;
  fctx.strokeRect(8, 8, 242, 242); fctx.strokeRect(264, 264, 240, 240);
  fhctx.strokeStyle = '#d0d0d0'; fhctx.lineWidth = 3;
  fhctx.strokeRect(9, 9, 240, 240); fhctx.strokeRect(265, 265, 238, 238);

  // Fine aggregate concrete noise + pebbles
  for (let i = 0; i < 1400; i++) {
    const x = rnd() * SZ, y = rnd() * SZ, r = 1.5 + rnd() * 11;
    const dark = rnd() < 0.5;
    fctx.fillStyle = dark ? pal.floorDark : pal.floorLight;
    fctx.globalAlpha = 0.06 + rnd() * 0.14;
    fctx.beginPath(); fctx.arc(x, y, r, 0, Math.PI * 2); fctx.fill();

    fhctx.fillStyle = dark ? '#707070' : '#c8c8c8';
    fhctx.globalAlpha = 0.18;
    fhctx.beginPath(); fhctx.arc(x, y, r * 0.7, 0, Math.PI * 2); fhctx.fill();
  }

  // Wet damp puddles in Roughness Map (dark roughness = glossy wet reflection!)
  frctx.globalAlpha = 0.65;
  for (let i = 0; i < 18; i++) {
    const x = rnd() * SZ, y = rnd() * SZ, rx = 18 + rnd() * 48, ry = 14 + rnd() * 36;
    const g = frctx.createRadialGradient(x, y, 4, x, y, Math.max(rx, ry));
    g.addColorStop(0, '#282828'); // wet glossy!
    g.addColorStop(1, 'rgba(216,216,216,0)');
    frctx.fillStyle = g;
    frctx.beginPath(); frctx.ellipse(x, y, rx, ry, rnd() * Math.PI, 0, Math.PI * 2); frctx.fill();

    // Slightly darken wet concrete in albedo
    fctx.fillStyle = '#0d100e';
    fctx.globalAlpha = 0.16;
    fctx.beginPath(); fctx.ellipse(x, y, rx * 0.85, ry * 0.85, 0, 0, Math.PI * 2); fctx.fill();
  }

  // Rust & moss stains
  for (let i = 0; i < 65; i++) {
    const x = rnd() * SZ, y = rnd() * SZ, r = 8 + rnd() * 24;
    fctx.fillStyle = rnd() < 0.55 ? pal.rust : pal.moss;
    fctx.globalAlpha = 0.12 + rnd() * 0.16;
    fctx.beginPath(); fctx.arc(x, y, r, 0, Math.PI * 2); fctx.fill();
  }

  // Deep realistic fractures (both Albedo & Normal height)
  fctx.globalAlpha = 0.68; fctx.strokeStyle = '#0c0e0c'; fctx.lineWidth = 2.2;
  fhctx.globalAlpha = 0.9; fhctx.strokeStyle = '#101010'; fhctx.lineWidth = 3.2;
  for (let i = 0; i < 18; i++) {
    let cx = rnd() * SZ, cy = rnd() * SZ;
    fctx.beginPath(); fctx.moveTo(cx, cy);
    fhctx.beginPath(); fhctx.moveTo(cx, cy);
    for (let s = 0; s < 7; s++) {
      cx += (rnd() - 0.5) * 44; cy += (rnd() - 0.5) * 44;
      fctx.lineTo(cx, cy); fhctx.lineTo(cx, cy);
    }
    fctx.stroke(); fhctx.stroke();
  }
  fctx.globalAlpha = 1; fhctx.globalAlpha = 1; frctx.globalAlpha = 1;

  const floorMap = new THREE.CanvasTexture(fc);
  floorMap.colorSpace = THREE.SRGBColorSpace;
  floorMap.wrapS = floorMap.wrapT = THREE.RepeatWrapping;
  floorMap.anisotropy = 4;

  const floorNormal = heightToNormalTexture(fhc, 3.0);
  floorNormal.anisotropy = 4;

  const floorRough = new THREE.CanvasTexture(frc);
  floorRough.wrapS = floorRough.wrapT = THREE.RepeatWrapping;

  // ---- 512×512 WALL ALBEDO + NORMAL (Weathered Soviet Concrete Panels, Exposed Brick & Rust Streaks) ----
  const wc = makeCanvas(SZ, SZ);
  const wctx = wc.getContext('2d');
  const whc = makeCanvas(SZ, SZ);
  const whctx = whc.getContext('2d');

  wctx.fillStyle = pal.wallBase; wctx.fillRect(0, 0, SZ, SZ);
  whctx.fillStyle = '#9c9c9c'; whctx.fillRect(0, 0, SZ, SZ);

  for (let row = 0; row < 8; row++) {
    const y = row * 64;
    wctx.fillStyle = row % 2 === 0 ? pal.wallBase : pal.wallDark;
    wctx.globalAlpha = 0.24; wctx.fillRect(0, y, SZ, 64); wctx.globalAlpha = 1;
    wctx.strokeStyle = '#141514'; wctx.lineWidth = 4;
    wctx.beginPath(); wctx.moveTo(0, y); wctx.lineTo(SZ, y); wctx.stroke();
    whctx.strokeStyle = '#1c1c1c'; whctx.lineWidth = 6;
    whctx.beginPath(); whctx.moveTo(0, y); whctx.lineTo(SZ, y); whctx.stroke();

    const off = (row % 2) * 64;
    for (let x = off; x < SZ; x += 128) {
      wctx.beginPath(); wctx.moveTo(x, y); wctx.lineTo(x, y + 64); wctx.stroke();
      whctx.beginPath(); whctx.moveTo(x, y); whctx.lineTo(x, y + 64); whctx.stroke();
    }
  }

  // Ambient occlusion moisture gradient at base
  const grad = wctx.createLinearGradient(0, 0, 0, SZ);
  grad.addColorStop(0, 'rgba(255,255,255,0.08)');
  grad.addColorStop(0.65, 'rgba(0,0,0,0.06)');
  grad.addColorStop(1, 'rgba(0,0,0,0.58)');
  wctx.fillStyle = grad; wctx.fillRect(0, 0, SZ, SZ);

  // Heavy rust & water streaks
  for (let i = 0; i < 42; i++) {
    const x = rnd() * SZ, h = 60 + rnd() * 240;
    wctx.fillStyle = pal.accent;
    wctx.globalAlpha = 0.14 + rnd() * 0.20;
    wctx.fillRect(x, rnd() * 140, 4 + rnd() * 12, h);
  }
  // Stone pitting
  for (let i = 0; i < 1200; i++) {
    const x = rnd() * SZ, y = rnd() * SZ, s = 2 + rnd() * 5;
    wctx.fillStyle = rnd() < 0.5 ? '#000' : '#fff';
    wctx.globalAlpha = 0.06; wctx.fillRect(x, y, s, s);
    whctx.fillStyle = rnd() < 0.5 ? '#555' : '#ddd';
    whctx.globalAlpha = 0.22; whctx.fillRect(x, y, s, s);
  }
  // Industrial hazard stripe on Zone 2 & occasional markings
  if (zoneIdx === 2) {
    wctx.globalAlpha = 0.52; wctx.fillStyle = '#eab308';
    for (let x = -48; x < SZ + 48; x += 48) {
      wctx.beginPath();
      wctx.moveTo(x, 456); wctx.lineTo(x + 20, 456);
      wctx.lineTo(x + 6, 496); wctx.lineTo(x - 14, 496);
      wctx.closePath(); wctx.fill();
    }
  }
  wctx.globalAlpha = 1; whctx.globalAlpha = 1;

  const wallMap = new THREE.CanvasTexture(wc);
  wallMap.colorSpace = THREE.SRGBColorSpace;
  wallMap.wrapS = wallMap.wrapT = THREE.RepeatWrapping;
  wallMap.anisotropy = 4;

  const wallNormal = heightToNormalTexture(whc, 2.8);
  wallNormal.anisotropy = 4;

  return { floorMap, floorNormal, floorRough, wallMap, wallNormal, pal };
}

export function createGlowTexture(inner = 'rgba(255,255,255,1)', mid = 'rgba(255,255,255,0.45)') {
  const c = makeCanvas(128, 128);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  g.addColorStop(0, inner);
  g.addColorStop(0.35, mid);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function createHazardTexture() {
  const c = makeCanvas(128, 128);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#eab308';
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = '#18181b';
  for (let i = -128; i < 256; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0); ctx.lineTo(i + 16, 0);
    ctx.lineTo(i - 48, 128); ctx.lineTo(i - 64, 128);
    ctx.closePath(); ctx.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
