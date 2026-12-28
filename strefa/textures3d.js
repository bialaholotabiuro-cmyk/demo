// STREFARZ 3D — Procedural PBR Canvas Textures (Albedo, Bump, Glow)
import * as THREE from './lib/three.module.min.js';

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

export function createZoneTextures(zoneIdx) {
  const palettes = [
    // 0: Zardzewiałe Bloki (warm concrete, ochre rust, dry moss)
    {
      floorBase: '#464d42', floorDark: '#2b3029', floorLight: '#5e6858',
      rust: '#5d3420', moss: '#2d3f26',
      wallBase: '#575952', wallTop: '#787b70', wallDark: '#353732', accent: '#9a4d26'
    },
    // 1: Kanały Chłodnicze (wet slate concrete, toxic slime, cold steel)
    {
      floorBase: '#334543', floorDark: '#1f2c2b', floorLight: '#475f5c',
      rust: '#334d28', moss: '#3f6212',
      wallBase: '#415755', wallTop: '#5e7a77', wallDark: '#263433', accent: '#65a30d'
    },
    // 2: Zajezdnia „Wschód” (oil-stained tarmac, heavy steel, scorched rust)
    {
      floorBase: '#3d3c46', floorDark: '#26252c', floorLight: '#545260',
      rust: '#662b1c', moss: '#3f3f46',
      wallBase: '#4d4a54', wallTop: '#6d6876', wallDark: '#2e2c33', accent: '#b45309'
    }
  ];
  const pal = palettes[zoneIdx % palettes.length];
  const rnd = seededRand(1337 + zoneIdx * 97);

  // ---- FLOOR ALBEDO + BUMP ----
  const fc = makeCanvas(256, 256);
  const fctx = fc.getContext('2d');
  fctx.fillStyle = pal.floorBase;
  fctx.fillRect(0, 0, 256, 256);

  // Concrete slab grid
  fctx.strokeStyle = pal.floorDark;
  fctx.lineWidth = 4;
  fctx.strokeRect(2, 2, 252, 252);
  fctx.lineWidth = 2;
  fctx.beginPath();
  fctx.moveTo(128, 0); fctx.lineTo(128, 256);
  fctx.moveTo(0, 128); fctx.lineTo(256, 128);
  fctx.stroke();

  // Subtle slab bevel highlight
  fctx.strokeStyle = pal.floorLight;
  fctx.lineWidth = 1.5;
  fctx.strokeRect(5, 5, 120, 120);
  fctx.strokeRect(131, 131, 120, 120);

  // Grime & weathered patches
  for (let i = 0; i < 420; i++) {
    const x = rnd() * 256, y = rnd() * 256;
    const r = 2 + rnd() * 14;
    fctx.fillStyle = rnd() < 0.5 ? pal.floorDark : pal.floorLight;
    fctx.globalAlpha = 0.08 + rnd() * 0.14;
    fctx.beginPath(); fctx.arc(x, y, r, 0, Math.PI * 2); fctx.fill();
  }
  // Rust & moss stains
  for (let i = 0; i < 36; i++) {
    const x = rnd() * 256, y = rnd() * 256;
    const r = 6 + rnd() * 18;
    fctx.fillStyle = rnd() < 0.55 ? pal.rust : pal.moss;
    fctx.globalAlpha = 0.12 + rnd() * 0.14;
    fctx.beginPath(); fctx.arc(x, y, r, 0, Math.PI * 2); fctx.fill();
  }
  // Fine cracks
  fctx.globalAlpha = 0.55;
  fctx.strokeStyle = '#0e100e';
  fctx.lineWidth = 1.5;
  for (let i = 0; i < 10; i++) {
    let cx = rnd() * 256, cy = rnd() * 256;
    fctx.beginPath(); fctx.moveTo(cx, cy);
    for (let s = 0; s < 5; s++) {
      cx += (rnd() - 0.5) * 34;
      cy += (rnd() - 0.5) * 34;
      fctx.lineTo(cx, cy);
    }
    fctx.stroke();
  }
  fctx.globalAlpha = 1;

  const floorMap = new THREE.CanvasTexture(fc);
  floorMap.colorSpace = THREE.SRGBColorSpace;
  floorMap.wrapS = floorMap.wrapT = THREE.RepeatWrapping;

  // Floor Bump Map
  const fbc = makeCanvas(256, 256);
  const fbctx = fbc.getContext('2d');
  fbctx.fillStyle = '#808080';
  fbctx.fillRect(0, 0, 256, 256);
  fbctx.strokeStyle = '#202020';
  fbctx.lineWidth = 4;
  fbctx.strokeRect(2, 2, 252, 252);
  fbctx.beginPath();
  fbctx.moveTo(128, 0); fbctx.lineTo(128, 256);
  fbctx.moveTo(0, 128); fbctx.lineTo(256, 128);
  fbctx.stroke();
  for (let i = 0; i < 500; i++) {
    const v = Math.floor(85 + rnd() * 90);
    fbctx.fillStyle = `rgb(${v},${v},${v})`;
    fbctx.fillRect(rnd() * 256, rnd() * 256, 2 + rnd() * 5, 2 + rnd() * 5);
  }
  const floorBump = new THREE.CanvasTexture(fbc);
  floorBump.wrapS = floorBump.wrapT = THREE.RepeatWrapping;

  // ---- WALL ALBEDO (Soviet concrete panel + bricks + rust streaks) ----
  const wc = makeCanvas(256, 256);
  const wctx = wc.getContext('2d');
  wctx.fillStyle = pal.wallBase;
  wctx.fillRect(0, 0, 256, 256);

  // Horizontal weathered panel courses
  for (let row = 0; row < 4; row++) {
    const y = row * 64;
    wctx.fillStyle = row % 2 === 0 ? pal.wallBase : pal.wallDark;
    wctx.globalAlpha = 0.25;
    wctx.fillRect(0, y, 256, 64);
    wctx.globalAlpha = 1;
    wctx.strokeStyle = '#121312';
    wctx.lineWidth = 3;
    wctx.beginPath(); wctx.moveTo(0, y); wctx.lineTo(256, y); wctx.stroke();
    // Vertical mortar joints
    const off = (row % 2) * 64;
    for (let x = off; x < 256; x += 128) {
      wctx.beginPath(); wctx.moveTo(x, y); wctx.lineTo(x, y + 64); wctx.stroke();
    }
  }
  // Base dark moisture gradient
  const grad = wctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, 'rgba(255,255,255,0.06)');
  grad.addColorStop(0.65, 'rgba(0,0,0,0.08)');
  grad.addColorStop(1, 'rgba(0,0,0,0.52)');
  wctx.fillStyle = grad;
  wctx.fillRect(0, 0, 256, 256);

  // Vertical rust drips
  for (let i = 0; i < 24; i++) {
    const x = rnd() * 256;
    const h = 40 + rnd() * 140;
    wctx.fillStyle = pal.accent;
    wctx.globalAlpha = 0.16 + rnd() * 0.18;
    wctx.fillRect(x, rnd() * 80, 3 + rnd() * 8, h);
  }
  // Fine stone grit
  for (let i = 0; i < 400; i++) {
    wctx.fillStyle = rnd() < 0.5 ? '#000' : '#fff';
    wctx.globalAlpha = 0.06;
    wctx.fillRect(rnd() * 256, rnd() * 256, 3, 3);
  }
  // Occasional hazard stripe near bottom
  if (zoneIdx === 2) {
    wctx.globalAlpha = 0.42;
    wctx.fillStyle = '#ca8a04';
    for (let x = -32; x < 288; x += 32) {
      wctx.beginPath();
      wctx.moveTo(x, 226); wctx.lineTo(x + 14, 226);
      wctx.lineTo(x + 4, 248); wctx.lineTo(x - 10, 248);
      wctx.closePath(); wctx.fill();
    }
  }
  wctx.globalAlpha = 1;

  const wallMap = new THREE.CanvasTexture(wc);
  wallMap.colorSpace = THREE.SRGBColorSpace;
  wallMap.wrapS = wallMap.wrapT = THREE.RepeatWrapping;

  return { floorMap, floorBump, wallMap, pal };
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
