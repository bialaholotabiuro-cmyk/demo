import * as THREE from 'three';
import { OrbitControls } from 'three/addons/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/CSS2DRenderer.js';
import { COUNTRIES } from './data/countries.js';
import { CONSTELLATIONS, STAR_NAMES_PL } from './data/names-pl.js';

const LS_KEY = 'starmap.flags.v1';
const LS_SEEDED = 'starmap.seeded.v1';
const PC_TO_LY = 3.26156;
const $ = (id) => document.getElementById(id);

// ---------- Narzędzia ----------
const regionNames = (() => { try { return new Intl.DisplayNames(['pl'], { type: 'region' }); } catch { return null; } })();
const countryName = (code, fallback) => {
  if (regionNames && /^[a-z]{2}$/.test(code)) { try { const n = regionNames.of(code.toUpperCase()); if (n && n.toUpperCase() !== code.toUpperCase()) return n; } catch {} }
  return fallback || code.toUpperCase();
};
const COUNTRY_LIST = COUNTRIES.map(([code, name, iso]) => ({ code, name: countryName(code, name), iso }))
  .sort((a, b) => ((b.code === 'pl') - (a.code === 'pl')) || (b.iso - a.iso) || a.name.localeCompare(b.name, 'pl'));
const COUNTRY_BY_CODE = Object.fromEntries(COUNTRY_LIST.map(c => [c.code, c]));
const flagUrl = (code) => `lib/flags/${code}.svg`;
const fmt = (n, d = 1) => n == null ? '—' : n.toLocaleString('pl-PL', { maximumFractionDigits: d, minimumFractionDigits: d });
const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l');

// Wskaźnik barwy B–V -> temperatura (Ballesteros 2012) -> RGB (aproksymacja ciała doskonale czarnego)
function ciToRGB(ci) {
  ci = Math.min(Math.max(ci, -0.4), 2.0);
  const t = 4600 * (1 / (0.92 * ci + 1.7) + 1 / (0.92 * ci + 0.62));
  const k = t / 100; let r, g, b;
  if (k <= 66) { r = 255; g = 99.4708025861 * Math.log(k) - 161.1195681661; }
  else { r = 329.698727446 * Math.pow(k - 60, -0.1332047592); g = 288.1221695283 * Math.pow(k - 60, -0.0755148492); }
  if (k >= 66) b = 255; else if (k <= 19) b = 0; else b = 138.5177312231 * Math.log(k - 10) - 305.0447927307;
  const c = (v) => Math.min(Math.max(v, 0), 255) / 255;
  // lekko desaturujemy, żeby wyglądało naturalniej
  const rr = c(r), gg = c(g), bb = c(b), m = (rr + gg + bb) / 3, s = 0.85;
  return [m + (rr - m) * s, m + (gg - m) * s, m + (bb - m) * s];
}
const rgbCss = ([r, g, b]) => `rgb(${Math.round(r * 255)},${Math.round(g * 255)},${Math.round(b * 255)})`;
const logMap = (r) => 60 * Math.log10(1 + r / 2);

// ---------- Scena ----------
const container = $('scene');
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.setClearColor(0x000000, 0);
container.appendChild(renderer.domElement);

const labelRenderer = new CSS2DRenderer();
labelRenderer.setSize(innerWidth, innerHeight);
Object.assign(labelRenderer.domElement.style, { position: 'absolute', top: '0', left: '0', pointerEvents: 'none' });
container.appendChild(labelRenderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.01, 30000);
const HOME = { pos: new THREE.Vector3(38, 26, 62), target: new THREE.Vector3(0, 0, 0) };
camera.position.copy(HOME.pos);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true; controls.dampingFactor = 0.08;
controls.rotateSpeed = 0.6; controls.zoomSpeed = 1.2; controls.panSpeed = 0.8;
controls.minDistance = 0.3; controls.maxDistance = 6000;
controls.screenSpacePanning = true;
controls.autoRotate = true; controls.autoRotateSpeed = 0.25;

// ---------- Stan ----------
let stars = [];              // obiekty gwiazd
let posReal, posLog, posCur; // Float32Array xyz
let scaleMix = 0, scaleTarget = 0;
let selected = null;
let flags = loadFlags();
const flagObjects = new Map(); // id -> CSS2DObject
const nameObjects = [];
let points, material;

// ---------- Ładowanie danych ----------
const res = await fetch('data/stars.json');
const data = await res.json();
const F = Object.fromEntries(data.fields.map((f, i) => [f, i]));
stars = data.stars.map((row, i) => {
  const proper = row[F.proper];
  const pl = STAR_NAMES_PL[proper];
  return {
    i, id: row[F.id], proper, namePl: pl || proper, desig: row[F.desig],
    // HYG: x -> punkt równonocy, z -> biegun północny. Three.js: oś Y w górę.
    x: row[F.x], y: row[F.z], z: -row[F.y],
    mag: row[F.mag], absmag: row[F.absmag], ci: row[F.ci], dist: row[F.dist], con: row[F.con], spect: row[F.spect],
  };
});
stars.forEach(s => {
  s.label = s.namePl || s.desig;
  s.search = norm([s.namePl, s.proper, s.desig, s.id === 0 ? 'Sol Sun' : ''].filter(Boolean).join(' | '));
});
const byId = new Map(stars.map(s => [s.id, s]));
$('starCount').textContent = stars.length.toLocaleString('pl-PL');


// ---------- Punkty gwiazd (shader) ----------
function buildPoints() {
  const n = stars.length;
  posReal = new Float32Array(n * 3); posLog = new Float32Array(n * 3); posCur = new Float32Array(n * 3);
  const colors = new Float32Array(n * 3), sizes = new Float32Array(n);
  stars.forEach((s, i) => {
    posReal.set([s.x, s.y, s.z], i * 3);
    const r = Math.hypot(s.x, s.y, s.z);
    const k = r > 0 ? logMap(r) / r : 0;
    posLog.set([s.x * k, s.y * k, s.z * k], i * 3);
    const c = ciToRGB(s.ci); s.rgb = c; colors.set(c, i * 3);
    // rozmiar "wewnętrzny" z jasności absolutnej (L^0.25 ~ wizualny promień blasku)
    const lum = Math.pow(10, -0.4 * ((s.absmag ?? 5) - 4.83));
    sizes[i] = Math.min(Math.max(Math.pow(lum, 0.22), 0.35), 9);
  });
  posCur.set(posReal);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(posReal, 3));
  geo.setAttribute('posLog', new THREE.BufferAttribute(posLog, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
  material = new THREE.ShaderMaterial({
    uniforms: { uMix: { value: 0 }, uScale: { value: renderer.getPixelRatio() * innerHeight / 900 }, uTime: { value: 0 } },
    vertexShader: /* glsl */`
      attribute vec3 posLog; attribute vec3 color; attribute float size;
      uniform float uMix; uniform float uScale;
      varying vec3 vColor; varying float vAlpha;
      void main(){
        vec3 p = mix(position, posLog, uMix);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        float d = max(-mv.z, 0.001);
        float px = size * uScale * 260.0 / d;
        vAlpha = clamp(px / 1.6, 0.18, 1.0);
        gl_PointSize = clamp(px, 1.6, 42.0 * uScale);
        vColor = color;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */`
      varying vec3 vColor; varying float vAlpha;
      void main(){
        vec2 c = gl_PointCoord - 0.5;
        float r = length(c) * 2.0;
        if (r > 1.0) discard;
        float core = smoothstep(0.35, 0.0, r);
        float glow = pow(1.0 - r, 2.2);
        vec3 col = mix(vColor, vec3(1.0), core * 0.75);
        gl_FragColor = vec4(col * (glow * 0.9 + core), (glow + core) * vAlpha);
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  points = new THREE.Points(geo, material);
  points.frustumCulled = false;
  scene.add(points);

  // delikatne tło: odległe "pyłki" na dużej sferze
  const bg = new Float32Array(3000 * 3);
  for (let i = 0; i < 3000; i++) {
    const u = Math.random() * 2 - 1, t = Math.random() * Math.PI * 2, R = 9000;
    const s = Math.sqrt(1 - u * u); bg.set([R * s * Math.cos(t), R * u, R * s * Math.sin(t)], i * 3);
  }
  const bgGeo = new THREE.BufferGeometry(); bgGeo.setAttribute('position', new THREE.BufferAttribute(bg, 3));
  scene.add(new THREE.Points(bgGeo, new THREE.PointsMaterial({ color: 0x5566aa, size: 1, sizeAttenuation: false, transparent: true, opacity: 0.35, depthWrite: false })));
}

// ---------- Okręgi odległości wokół Słońca ----------
const rings = [];
function buildRings() {
  const seg = 128, pts = [];
  for (let i = 0; i <= seg; i++) { const a = i / seg * Math.PI * 2; pts.push(new THREE.Vector3(Math.cos(a), 0, Math.sin(a))); }
  const geo = new THREE.BufferGeometry().setFromPoints(pts);
  [10, 50, 100, 250, 500, 1000].forEach(r => {
    const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0x4a62b0, transparent: true, opacity: 0.18, depthWrite: false }));
    line.userData.r = r; scene.add(line);
    const el = document.createElement('div'); el.className = 'lbl-root';
    el.innerHTML = `<span class="star-name" style="color:rgba(120,145,220,.55);font-size:10px">${r} pc · ${Math.round(r * PC_TO_LY).toLocaleString('pl-PL')} lat św.</span>`;
    const lbl = new CSS2DObject(el); scene.add(lbl);
    rings.push({ line, lbl, r });
  });
  updateRings();
}
function updateRings() {
  rings.forEach(({ line, lbl, r }) => {
    const R = THREE.MathUtils.lerp(r, logMap(r), scaleMix);
    line.scale.setScalar(R); lbl.position.set(R * 0.7071, 0, R * 0.7071);
  });
}

// ---------- Etykiety ----------
function starPos(s, out = new THREE.Vector3()) { return out.fromArray(posCur, s.i * 3); }

function buildNameLabels() {
  stars.filter(s => s.proper && (s.mag < 1.6 || s.id === 0 || s.proper === 'Polaris')).forEach(s => {
    const el = document.createElement('div'); el.className = 'lbl-root';
    const span = document.createElement('span'); span.className = 'star-name'; span.textContent = s.namePl;
    el.appendChild(span);
    const o = new CSS2DObject(el); starPos(s, o.position); o.userData.star = s;
    scene.add(o); nameObjects.push(o);
  });
}

function flagTagEl(f) {
  const tag = document.createElement('div');
  tag.className = 'flag-tag' + (f.type === 'custom' ? ' custom' : '');
  if (f.type === 'country') {
    const img = document.createElement('img'); img.src = flagUrl(f.code); img.alt = f.code; tag.appendChild(img);
    const t = document.createElement('span'); t.textContent = f.text || COUNTRY_BY_CODE[f.code]?.name || f.code.toUpperCase(); tag.appendChild(t);
  } else {
    tag.style.color = f.color || '#ff4d6d';
    const chip = document.createElement('i'); chip.className = 'chip'; chip.style.background = f.color || '#ff4d6d'; tag.appendChild(chip);
    const t = document.createElement('span'); t.style.color = '#fff'; t.textContent = f.text || 'Flaga'; tag.appendChild(t);
  }
  if (f.desc) tag.title = f.desc;
  return tag;
}

function renderFlag(id) {
  const old = flagObjects.get(id);
  if (old) { scene.remove(old); old.element.remove(); flagObjects.delete(id); }
  const f = flags[id], s = byId.get(Number(id));
  if (!f || !s) return;
  const root = document.createElement('div'); root.className = 'lbl-root';
  const pin = document.createElement('div'); pin.className = 'flag-pin';
  const tag = flagTagEl(f);
  if (selected === s) tag.classList.add('selected');
  tag.addEventListener('pointerdown', e => e.stopPropagation());
  tag.addEventListener('click', e => { e.stopPropagation(); selectStar(s); });
  root.append(pin, tag);
  const o = new CSS2DObject(root); starPos(s, o.position); o.userData.star = s;
  scene.add(o); flagObjects.set(String(id), o);
}
function renderAllFlags() { Object.keys(flags).forEach(renderFlag); }

// znacznik zaznaczenia
const selEl = document.createElement('div'); selEl.className = 'lbl-root'; selEl.innerHTML = '<div class="sel-ring"></div>';
const selObj = new CSS2DObject(selEl); selObj.visible = false; scene.add(selObj);

// ---------- Flagi: zapis ----------
function loadFlags() {
  try { const o = JSON.parse(localStorage.getItem(LS_KEY) || '{}'); return o && typeof o === 'object' ? o : {}; } catch { return {}; }
}
function saveFlags() {
  try { localStorage.setItem(LS_KEY, JSON.stringify(flags)); } catch (e) { toast('Nie udało się zapisać w localStorage: ' + e.message); }
  updateFlagUI();
}
function seedDemoFlags() {
  if (localStorage.getItem(LS_SEEDED) || Object.keys(flags).length) return;
  const find = (p) => stars.find(s => s.proper === p);
  const now = new Date().toISOString();
  const demo = [
    ['Sirius', { type: 'country', code: 'pl', text: 'Polska', desc: 'Najjaśniejsza gwiazda nocnego nieba — przykładowa flaga.' }],
    ['Polaris', { type: 'custom', text: 'Baza Alfa', color: '#ffd166', desc: 'Przykład własnej flagi z tekstem i kolorem.' }],
    ['Betelgeuse', { type: 'country', code: 'de', text: '', desc: 'Czerwony nadolbrzym w Orionie.' }],
    ['Vega', { type: 'custom', text: 'Ekspedycja #2', color: '#4dd4ff', desc: '' }],
  ];
  demo.forEach(([p, f]) => { const s = find(p); if (s) flags[s.id] = { ...f, star: s.label, created: now, updated: now }; });
  localStorage.setItem(LS_SEEDED, '1');
  saveFlags(); renderAllFlags();
  setTimeout(() => toast('Dodano 4 przykładowe flagi — możesz je edytować lub usunąć.'), 1200);
}

// ---------- Wybór gwiazdy ----------
const panel = $('panel');
let editMode = 'country', editCountry = 'pl';

function selectStar(s, { fly = false } = {}) {
  if (selected && flagObjects.get(String(selected.id))) flagObjects.get(String(selected.id)).element.querySelector('.flag-tag')?.classList.remove('selected');
  selected = s;
  if (!s) { panel.hidden = true; selObj.visible = false; return; }
  controls.autoRotate = false;
  starPos(s, selObj.position); selObj.visible = true;
  flagObjects.get(String(s.id))?.element.querySelector('.flag-tag')?.classList.add('selected');
  $('starName').textContent = s.namePl || s.desig;
  $('starDesig').textContent = [s.proper && s.namePl !== s.proper ? s.proper : null, s.proper ? s.desig : null, `HYG ${s.id}`].filter(Boolean).join(' · ');
  const sw = $('starSwatch'); sw.style.background = rgbCss(s.rgb); sw.style.color = rgbCss(s.rgb);
  $('fDist').textContent = s.id === 0 ? '0 (to nasze Słońce)' : `${fmt(s.dist * PC_TO_LY, s.dist < 10 ? 2 : 0)} lat św. (${fmt(s.dist, s.dist < 10 ? 2 : 1)} pc)`;
  $('fCon').textContent = s.con ? `${CONSTELLATIONS[s.con] || s.con} (${s.con})` : '—';
  $('fMag').textContent = fmt(s.mag, 2); $('fAbs').textContent = fmt(s.absmag, 2);
  $('fSpect').textContent = s.spect || '—'; $('fCi').textContent = fmt(s.ci, 2);
  // edytor flagi
  const f = flags[s.id];
  $('flagTitle').textContent = f ? 'Edytuj flagę' : 'Przypisz flagę';
  $('btnDeleteFlag').hidden = !f;
  $('btnSaveFlag').textContent = f ? 'Zapisz zmiany' : 'Zapisz flagę';
  setMode(f?.type || 'country');
  editCountry = f?.type === 'country' ? f.code : (editCountry || 'pl');
  $('customText').value = f?.type === 'custom' ? (f.text || '') : '';
  $('customColor').value = f?.type === 'custom' ? (f.color || '#ff4d6d') : $('customColor').value;
  $('flagDesc').value = f?.desc || '';
  $('countryFilter').value = ''; renderCountryGrid();
  updatePreview();
  panel.hidden = false; if (innerWidth < 760) $('flagList').hidden = true;
  $('countryGrid').querySelector('.on')?.scrollIntoView({ block: 'nearest' });
  if (fly) flyTo(s);
}

function setMode(m) {
  editMode = m;
  document.querySelectorAll('.seg button').forEach(b => b.classList.toggle('on', b.dataset.mode === m));
  $('modeCountry').hidden = m !== 'country'; $('modeCustom').hidden = m !== 'custom';
  updatePreview();
}
document.querySelectorAll('.seg button').forEach(b => b.addEventListener('click', () => setMode(b.dataset.mode)));

function renderCountryGrid() {
  const q = norm($('countryFilter').value.trim());
  const grid = $('countryGrid'); grid.innerHTML = '';
  const frag = document.createDocumentFragment();
  COUNTRY_LIST.filter(c => !q || norm(c.name).includes(q) || c.code === q).forEach(c => {
    const b = document.createElement('button'); b.type = 'button'; b.title = c.name; b.dataset.code = c.code;
    if (c.code === editCountry) b.classList.add('on');
    const img = document.createElement('img'); img.loading = 'lazy'; img.src = flagUrl(c.code); img.alt = '';
    const sp = document.createElement('span'); sp.textContent = c.name;
    b.append(img, sp);
    b.addEventListener('click', () => { editCountry = c.code; grid.querySelectorAll('.on').forEach(x => x.classList.remove('on')); b.classList.add('on'); updatePreview(); });
    frag.appendChild(b);
  });
  grid.appendChild(frag);
  grid.querySelector('.on')?.scrollIntoView({ block: 'nearest' });
}
$('countryFilter').addEventListener('input', renderCountryGrid);

function currentDraft() {
  return editMode === 'country'
    ? { type: 'country', code: editCountry, text: '', desc: $('flagDesc').value.trim() }
    : { type: 'custom', text: $('customText').value.trim() || 'Flaga', color: $('customColor').value, desc: $('flagDesc').value.trim() };
}
function updatePreview() { const p = $('flagPreview'); p.innerHTML = ''; if (editCountry || editMode === 'custom') p.appendChild(flagTagEl(currentDraft())); }
['customText', 'customColor', 'flagDesc'].forEach(id => $(id).addEventListener('input', updatePreview));

const PRESETS = ['#ff4d6d', '#ffd166', '#06d6a0', '#4dd4ff', '#7aa2ff', '#b38cff', '#ff8fab', '#ffffff'];
document.querySelector('.presets').append(...PRESETS.map(c => {
  const i = document.createElement('i'); i.style.background = c; i.title = c;
  i.addEventListener('click', () => { $('customColor').value = c; updatePreview(); }); return i;
}));

$('btnSaveFlag').addEventListener('click', () => {
  if (!selected) return;
  const d = currentDraft();
  if (d.type === 'country' && !COUNTRY_BY_CODE[d.code]) { toast('Wybierz kraj z listy.'); return; }
  const now = new Date().toISOString(), prev = flags[selected.id];
  flags[selected.id] = { ...d, star: selected.label, created: prev?.created || now, updated: now };
  saveFlags(); renderFlag(String(selected.id)); selectStar(selected);
  toast(prev ? 'Zaktualizowano flagę.' : `Flaga przypisana do: ${selected.label}`);
});
$('btnDeleteFlag').addEventListener('click', () => {
  if (!selected || !flags[selected.id]) return;
  if (!confirm(`Usunąć flagę z gwiazdy „${selected.label}”?`)) return;
  delete flags[selected.id]; saveFlags(); renderFlag(String(selected.id)); selectStar(selected);
  toast('Flaga usunięta.');
});
$('panelClose').addEventListener('click', () => selectStar(null));
$('btnFocus').addEventListener('click', () => selected && flyTo(selected));

// ---------- Lista flag ----------
function updateFlagUI() {
  const ids = Object.keys(flags);
  $('flagCount').textContent = ids.length;
  const ul = $('flagItems'); ul.innerHTML = '';
  if (!ids.length) { const li = document.createElement('li'); li.className = 'empty'; li.textContent = 'Brak flag. Kliknij gwiazdę i przypisz pierwszą!'; ul.appendChild(li); return; }
  ids.map(id => [id, flags[id], byId.get(Number(id))]).filter(x => x[2])
    .sort((a, b) => (b[1].updated || '').localeCompare(a[1].updated || ''))
    .forEach(([id, f, s]) => {
      const li = document.createElement('li');
      const meta = document.createElement('div'); meta.className = 'meta';
      const b = document.createElement('b'); b.textContent = s.label;
      const sp = document.createElement('span'); sp.textContent = f.desc || `${fmt(s.dist * PC_TO_LY, 0)} lat św.`;
      meta.append(b, sp);
      const tag = flagTagEl(f); tag.style.position = 'static'; tag.style.pointerEvents = 'none';
      li.append(tag, meta);
      li.addEventListener('click', () => selectStar(s, { fly: true }));
      ul.appendChild(li);
    });
}
$('btnFlags').addEventListener('click', () => { const fl = $('flagList'); fl.hidden = !fl.hidden; if (!fl.hidden && innerWidth < 760) panel.hidden = true; });
$('flagListClose').addEventListener('click', () => $('flagList').hidden = true);
$('btnClearAll').addEventListener('click', () => {
  if (!Object.keys(flags).length) return;
  if (!confirm('Usunąć wszystkie flagi? Tej operacji nie można cofnąć (chyba że masz eksport JSON).')) return;
  const ids = Object.keys(flags); flags = {}; saveFlags(); ids.forEach(renderFlag); if (selected) selectStar(selected);
  toast('Usunięto wszystkie flagi.');
});

// ---------- Eksport / import ----------
$('btnExport').addEventListener('click', () => {
  const payload = { app: 'mapa-gwiazd-3d', version: 1, exported: new Date().toISOString(), catalog: 'HYG v4.1',
    flags: Object.entries(flags).map(([id, f]) => ({ starId: Number(id), ...f })) };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
  a.download = `flagi-gwiazd-${new Date().toISOString().slice(0, 10)}.json`; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  toast(`Wyeksportowano flagi (${payload.flags.length}).`);
});
$('btnImport').addEventListener('click', () => $('fileImport').click());
$('fileImport').addEventListener('change', async (e) => {
  const file = e.target.files[0]; e.target.value = '';
  if (!file) return;
  try { importFlags(JSON.parse(await file.text())); } catch (err) { toast('Błąd importu: ' + err.message); }
});
function importFlags(obj) {
  const list = Array.isArray(obj) ? obj : Array.isArray(obj?.flags) ? obj.flags : null;
  if (!list) throw new Error('nieprawidłowy format pliku');
  let ok = 0, skipped = 0;
  const clean = (v, n) => typeof v === 'string' ? v.slice(0, n) : '';
  for (const it of list) {
    const s = byId.get(Number(it?.starId));
    const valid = s && (it.type === 'country' ? COUNTRY_BY_CODE[it.code] : it.type === 'custom');
    if (!valid) { skipped++; continue; }
    const f = { type: it.type, desc: clean(it.desc, 500), star: s.label, created: clean(it.created, 40) || new Date().toISOString(), updated: clean(it.updated, 40) || new Date().toISOString() };
    if (it.type === 'country') { f.code = it.code; f.text = clean(it.text, 24); }
    else { f.text = clean(it.text, 24) || 'Flaga'; f.color = /^#[0-9a-f]{6}$/i.test(it.color) ? it.color : '#ff4d6d'; }
    flags[s.id] = f; renderFlag(String(s.id)); ok++;
  }
  saveFlags(); if (selected) selectStar(selected);
  toast(`Zaimportowano: ${ok}${skipped ? `, pominięto: ${skipped}` : ''}.`);
}
window.__starmap = { importFlags, get flags() { return flags; }, stars, selectStar, flyTo: (s) => flyTo(s) };

// ---------- Wyszukiwarka ----------
const searchEl = $('search'), resultsEl = $('results');
let results = [], activeIdx = 0;
searchEl.addEventListener('input', () => {
  const q = norm(searchEl.value.trim());
  if (q.length < 1) { resultsEl.hidden = true; return; }
  const scored = [];
  for (const s of stars) {
    const idx = s.search.indexOf(q);
    if (idx < 0) continue;
    const named = s.proper ? 0 : 1;
    scored.push([named, idx === 0 || s.search.includes('| ' + q) ? 0 : 1, s.mag, s]);
    if (scored.length > 4000) break;
  }
  scored.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);
  results = scored.slice(0, 12).map(x => x[3]); activeIdx = 0; renderResults();
});
function renderResults() {
  resultsEl.innerHTML = '';
  if (!results.length) { const li = document.createElement('li'); li.innerHTML = '<span class="muted">Brak wyników</span>'; resultsEl.appendChild(li); }
  results.forEach((s, i) => {
    const li = document.createElement('li'); if (i === activeIdx) li.classList.add('active');
    const a = document.createElement('span'); a.textContent = s.namePl || s.desig;
    const b = document.createElement('span'); b.className = 'muted';
    b.textContent = `${s.proper ? s.desig + ' · ' : ''}${s.id === 0 ? '' : fmt(s.dist * PC_TO_LY, 0) + ' lat św.'}`;
    li.append(a, b);
    li.addEventListener('mousedown', (e) => { e.preventDefault(); pickResult(s); });
    resultsEl.appendChild(li);
  });
  resultsEl.hidden = false;
}
function pickResult(s) { resultsEl.hidden = true; searchEl.value = s.namePl || s.desig; searchEl.blur(); selectStar(s, { fly: true }); }
searchEl.addEventListener('keydown', (e) => {
  if (resultsEl.hidden || !results.length) return;
  if (e.key === 'ArrowDown') { activeIdx = (activeIdx + 1) % results.length; renderResults(); e.preventDefault(); }
  else if (e.key === 'ArrowUp') { activeIdx = (activeIdx - 1 + results.length) % results.length; renderResults(); e.preventDefault(); }
  else if (e.key === 'Enter') { pickResult(results[activeIdx]); }
  else if (e.key === 'Escape') { resultsEl.hidden = true; }
});
searchEl.addEventListener('blur', () => setTimeout(() => resultsEl.hidden = true, 150));

// ---------- Animacja kamery ----------
let tween = null;
const easeInOut = (t) => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
function flyTo(s) {
  const target = starPos(s);
  const dir = camera.position.clone().sub(controls.target).normalize();
  const distTo = THREE.MathUtils.clamp(scaleMix > 0.5 ? 10 : Math.max(6, Math.min(25, s.dist * 0.08)), 4, 40);
  animateCamera(target, target.clone().add(dir.multiplyScalar(distTo)));
}
function animateCamera(toTarget, toPos, ms = 1600) {
  controls.autoRotate = false;
  tween = { t0: performance.now(), ms, fromT: controls.target.clone(), fromP: camera.position.clone(), toT: toTarget.clone(), toP: toPos.clone() };
}
$('btnReset').addEventListener('click', () => { animateCamera(HOME.target, HOME.pos.clone().multiplyScalar(scaleMix > 0.5 ? 0.6 : 1)); });

// ---------- Przełączniki ----------
$('btnNames').addEventListener('click', (e) => {
  const on = e.currentTarget.classList.toggle('on');
  nameObjects.forEach(o => o.visible = on);
});
$('btnScale').addEventListener('click', (e) => {
  const on = e.currentTarget.classList.toggle('on');
  scaleTarget = on ? 1 : 0;
  toast(on ? 'Skala logarytmiczna: odległe gwiazdy przybliżone, łatwiej objąć całość.' : 'Rzeczywiste odległości (1 jednostka = 1 parsek).');
});

// ---------- Klikanie / najechanie (picking w przestrzeni ekranu) ----------
const tmp = new THREE.Vector3();
function pickAt(cx, cy, radius = 14) {
  const rect = renderer.domElement.getBoundingClientRect();
  const w = rect.width, h = rect.height, mx = cx - rect.left, my = cy - rect.top;
  let best = null, bestScore = Infinity;
  const camPos = camera.position;
  for (let i = 0; i < stars.length; i++) {
    tmp.fromArray(posCur, i * 3);
    const dCam = tmp.distanceTo(camPos);
    tmp.project(camera);
    if (tmp.z < -1 || tmp.z > 1) continue;
    const sx = (tmp.x + 1) / 2 * w, sy = (1 - tmp.y) / 2 * h;
    const d = Math.hypot(sx - mx, sy - my);
    if (d > radius) continue;
    // preferuj bliższe kursorowi, a przy remisie jaśniejsze / bliższe kamerze
    const score = d + Math.log10(dCam + 1) * 2 - (stars[i].proper ? 3 : 0);
    if (score < bestScore) { bestScore = score; best = stars[i]; }
  }
  return best;
}
let down = null;
renderer.domElement.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; controls.autoRotate = false; tween = null; });
renderer.domElement.addEventListener('pointerup', (e) => {
  if (!down) return;
  const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y); down = null;
  if (moved > 5 || e.button !== 0) return;
  const s = pickAt(e.clientX, e.clientY, e.pointerType === 'touch' ? 24 : 14);
  if (s) selectStar(s);
});
renderer.domElement.addEventListener('dblclick', (e) => { const s = pickAt(e.clientX, e.clientY); if (s) selectStar(s, { fly: true }); });
const tooltip = $('tooltip'); let hoverRaf = 0;
renderer.domElement.addEventListener('pointermove', (e) => {
  if (e.buttons || hoverRaf) return;
  hoverRaf = requestAnimationFrame(() => {
    hoverRaf = 0;
    const s = pickAt(e.clientX, e.clientY, 10);
    if (s) { tooltip.textContent = `${s.namePl || s.desig}${s.id ? ' · ' + fmt(s.dist * PC_TO_LY, 0) + ' lat św.' : ''}`; tooltip.style.left = e.clientX + 'px'; tooltip.style.top = e.clientY + 'px'; tooltip.hidden = false; renderer.domElement.style.cursor = 'pointer'; }
    else { tooltip.hidden = true; renderer.domElement.style.cursor = ''; }
  });
});
renderer.domElement.addEventListener('pointerleave', () => tooltip.hidden = true);
addEventListener('keydown', (e) => {
  if (e.target.matches('input,textarea')) return;
  if (e.key === 'Escape') selectStar(null);
  if (e.key === '/') { e.preventDefault(); searchEl.focus(); }
});

// ---------- Toast ----------
let toastTimer;
function toast(msg) { const t = $('toast'); t.textContent = msg; t.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => t.hidden = true, 3200); }

// ---------- Pętla ----------
function applyScaleMix() {
  const n = stars.length, m = scaleMix;
  for (let i = 0; i < n * 3; i++) posCur[i] = posReal[i] + (posLog[i] - posReal[i]) * m;
  material.uniforms.uMix.value = m;
  for (const o of [...flagObjects.values(), ...nameObjects]) starPos(o.userData.star, o.position);
  if (selected) starPos(selected, selObj.position);
  updateRings();
}
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight); labelRenderer.setSize(innerWidth, innerHeight);
  material.uniforms.uScale.value = renderer.getPixelRatio() * innerHeight / 900;
});
setTimeout(() => { $('hint').style.opacity = 0; }, 9000);

// ---------- Start ----------
buildPoints();
buildRings();
buildNameLabels();
renderAllFlags();
seedDemoFlags();
updateFlagUI();

let last = performance.now();
renderer.setAnimationLoop((now) => {
  const dt = Math.min((now - last) / 1000, 0.1); last = now;
  if (Math.abs(scaleTarget - scaleMix) > 1e-4) {
    const prev = scaleMix;
    scaleMix += (scaleTarget - scaleMix) * Math.min(dt * 3.5, 1);
    if (Math.abs(scaleTarget - scaleMix) < 0.002) scaleMix = scaleTarget;
    // utrzymaj kamerę przy zaznaczonej gwieździe
    if (selected) {
      const before = new THREE.Vector3().fromArray(posReal, selected.i * 3).lerp(new THREE.Vector3().fromArray(posLog, selected.i * 3), prev);
      const after = new THREE.Vector3().fromArray(posReal, selected.i * 3).lerp(new THREE.Vector3().fromArray(posLog, selected.i * 3), scaleMix);
      const delta = after.sub(before);
      if (controls.target.distanceTo(before) < 1e-3 || controls.target.distanceTo(before) < 0.5) { controls.target.add(delta); camera.position.add(delta); }
    }
    applyScaleMix();
  }
  if (tween) {
    const t = Math.min((now - tween.t0) / tween.ms, 1), k = easeInOut(t);
    controls.target.lerpVectors(tween.fromT, tween.toT, k);
    camera.position.lerpVectors(tween.fromP, tween.toP, k);
    if (t >= 1) tween = null;
  }
  controls.update(dt);
  renderer.render(scene, camera);
  labelRenderer.render(scene, camera);
});
$('loading').classList.add('done');
