import * as THREE from 'three';
import { OrbitControls } from 'three/addons/OrbitControls.js';

const PLN = new Intl.NumberFormat('pl-PL', {
  style: 'currency',
  currency: 'PLN',
  maximumFractionDigits: 0,
});
const M = new Intl.NumberFormat('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const RAL = {
  '7016': { hex: 0x383e42, name: 'RAL 7016 antracytowy' },
  '9005': { hex: 0x0a0a0a, name: 'RAL 9005 czarny intensywny' },
  '9016': { hex: 0xf6f6f6, name: 'RAL 9016 biały komunikacyjny' },
  '8017': { hex: 0x45322e, name: 'RAL 8017 brąz czekoladowy' },
};

const ROOF_LABEL = {
  lamele: 'Lamele',
  blacha: 'Dach pełny (blacha)',
  poliweglan: 'Poliwęglan',
};

/** Cennik przykładowy — wyłącznie na potrzeby dema, nie jest ofertą handlową. */
const CENNIK = {
  baza: 2800,
  stawkaM2: { lamele: 920, blacha: 760, poliweglan: 840 },
  progWysokosci: 2.5,
  nadwyzkaZa10cm: 160,
  kolorDopłata: { '8017': 180 },
};

const POST = 0.12;
const BEAM = 0.12;
const FOOT = 0.22;

const els = {
  viewport: document.getElementById('viewport'),
  width: document.getElementById('width'),
  depth: document.getElementById('depth'),
  height: document.getElementById('height'),
  angle: document.getElementById('angle'),
  valWidth: document.getElementById('valWidth'),
  valDepth: document.getElementById('valDepth'),
  valHeight: document.getElementById('valHeight'),
  valAngle: document.getElementById('valAngle'),
  angleLabel: document.getElementById('angleLabel'),
  priceChip: document.getElementById('priceChip'),
  priceTotal: document.getElementById('priceTotal'),
  breakdown: document.getElementById('breakdown'),
  btnPdf: document.getElementById('btnPdf'),
  pdfStatus: document.getElementById('pdfStatus'),
  inquiry: document.getElementById('inquiry'),
  formStatus: document.getElementById('formStatus'),
};

const unitBox = new THREE.BoxGeometry(1, 1, 1);

const mats = {
  frame: new THREE.MeshStandardMaterial({ color: RAL['7016'].hex, metalness: 0.55, roughness: 0.38 }),
  roof: new THREE.MeshStandardMaterial({ color: RAL['7016'].hex, metalness: 0.4, roughness: 0.5 }),
  poly: new THREE.MeshStandardMaterial({
    color: 0xb9d3e6,
    metalness: 0.12,
    roughness: 0.18,
    transparent: true,
    opacity: 0.42,
  }),
  foot: new THREE.MeshStandardMaterial({ color: 0x3a3a3a, metalness: 0.7, roughness: 0.35 }),
  pad: new THREE.MeshStandardMaterial({ color: 0x9aa09a, roughness: 0.92, metalness: 0.05 }),
  ground: new THREE.MeshStandardMaterial({ color: 0xb7c0b0, roughness: 1, metalness: 0 }),
};

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xcfd4ce);
scene.fog = new THREE.Fog(0xcfd4ce, 18, 42);

const hemi = new THREE.HemisphereLight(0xeef3f8, 0x8a8070, 0.7);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff6ea, 1.35);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.bias = -0.0008;
sun.shadow.normalBias = 0.03;
scene.add(sun);
scene.add(sun.target);
scene.add(new THREE.AmbientLight(0xffffff, 0.22));

const ground = new THREE.Mesh(new THREE.CircleGeometry(22, 48), mats.ground);
ground.rotation.x = -Math.PI / 2;
ground.position.y = 0;
ground.receiveShadow = true;
scene.add(ground);

const model = new THREE.Group();
scene.add(model);

const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 80);
camera.position.set(6.2, 3.6, 6.8);

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  alpha: false,
  powerPreference: 'high-performance',
  preserveDrawingBuffer: true,
});
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
els.viewport.insertBefore(renderer.domElement, els.viewport.firstChild);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.minPolarAngle = 0.18;
controls.maxPolarAngle = Math.PI / 2 - 0.08;
controls.minDistance = 3;
controls.maxDistance = 18;
controls.target.set(0, 1.3, 0);
controls.update();

function cfg() {
  const roof = document.querySelector('input[name="roof"]:checked')?.value || 'lamele';
  const ral = document.querySelector('input[name="ral"]:checked')?.value || '7016';
  return {
    width: Number(els.width.value),
    depth: Number(els.depth.value),
    height: Number(els.height.value),
    angle: Number(els.angle.value),
    roof,
    ral,
  };
}

function addBox(mat, x, y, z, w, h, d, rotX = 0, rotZ = 0) {
  const mesh = new THREE.Mesh(unitBox, mat);
  mesh.position.set(x, y, z);
  mesh.rotation.set(rotX, 0, rotZ);
  mesh.scale.set(w, h, d);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  model.add(mesh);
  return mesh;
}

function clearModel() {
  while (model.children.length) model.remove(model.children[0]);
}

function postPositions(width, depth) {
  const hx = width / 2 - POST / 2;
  const hz = depth / 2 - POST / 2;
  const pts = [
    [-hx, -hz],
    [hx, -hz],
    [-hx, hz],
    [hx, hz],
  ];
  if (width >= 4.4) {
    pts.push([0, -hz], [0, hz]);
  }
  if (depth >= 4.2) {
    pts.push([-hx, 0], [hx, 0]);
  }
  return pts;
}

function build(p) {
  clearModel();

  const color = RAL[p.ral].hex;
  mats.frame.color.setHex(color);
  mats.roof.color.setHex(color);
  const polyTint = new THREE.Color(color).lerp(new THREE.Color(0xc5def0), 0.72);
  mats.poly.color.copy(polyTint);

  const w = p.width;
  const d = p.depth;
  const h = p.height;
  const padW = w + 1.0;
  const padD = d + 1.0;
  addBox(mats.pad, 0, 0.03, 0, padW, 0.06, padD);

  const posts = postPositions(w, d);
  for (const [x, z] of posts) {
    addBox(mats.foot, x, 0.07, z, FOOT, 0.06, FOOT);
    addBox(mats.frame, x, h / 2, z, POST, h, POST);
  }

  const beamY = h + BEAM / 2;
  addBox(mats.frame, 0, beamY, d / 2 - POST / 2, w, BEAM, POST);
  addBox(mats.frame, 0, beamY, -(d / 2 - POST / 2), w, BEAM, POST);
  addBox(mats.frame, w / 2 - POST / 2, beamY, 0, POST, BEAM, d - 2 * POST);
  addBox(mats.frame, -(w / 2 - POST / 2), beamY, 0, POST, BEAM, d - 2 * POST);
  if (w >= 4.4) addBox(mats.frame, 0, beamY, 0, POST, BEAM, d - 2 * POST);

  const topY = h + BEAM;
  const rad = THREE.MathUtils.degToRad(p.angle);

  if (p.roof === 'lamele') {
    const slatW = 0.14;
    const slatThick = 0.036;
    const gap = 0.04;
    const pitch = slatW + gap;
    const innerW = w - POST * 2 - 0.02;
    const n = Math.max(4, Math.round(innerW / pitch));
    const start = -((n - 1) * pitch) / 2;
    const innerD = d - POST * 2;
    const slatLen = Math.max(0.8, (innerD - slatThick * Math.sin(Math.abs(rad))) / Math.max(0.2, Math.cos(rad)));
    const y = topY + (slatThick / 2) * Math.cos(rad);
    for (let i = 0; i < n; i++) {
      const x = start + i * pitch;
      addBox(mats.roof, x, y, 0, slatW, slatThick, slatLen, rad, 0);
    }
  } else {
    const coverMat = p.roof === 'poliweglan' ? mats.poly : mats.roof;
    const rise = Math.tan(rad) * d;
    const len = Math.sqrt(d * d + rise * rise);
    const midY = topY + 0.025 + rise / 2;
    addBox(coverMat, 0, midY, 0, w - 0.02, 0.04, len, -rad, 0);
    const rafterH = 0.08;
    addBox(mats.frame, w / 2 - POST / 2, midY - 0.04, 0, 0.06, rafterH, len, -rad, 0);
    addBox(mats.frame, -(w / 2 - POST / 2), midY - 0.04, 0, 0.06, rafterH, len, -rad, 0);
    addBox(mats.frame, 0, topY + rise + 0.04, -(d / 2 - 0.03), w, 0.08, 0.06);
  }

  sun.position.set(w * 0.9 + 3, h + 8, d * 0.6 + 3);
  sun.target.position.set(0, h * 0.5, 0);
  const s = Math.max(w, d, h) + 2;
  const sc = sun.shadow.camera;
  sc.left = -s;
  sc.right = s;
  sc.top = s;
  sc.bottom = -s;
  sc.near = 1;
  sc.far = 28;
  sc.updateProjectionMatrix();
  controls.target.set(0, Math.min(h * 0.55 + 0.4, 1.8), 0);
}

function quote(p) {
  const area = p.width * p.depth;
  const stawka = CENNIK.stawkaM2[p.roof];
  const powierzchnia = Math.round(area * stawka);
  const extraH = Math.max(0, p.height - CENNIK.progWysokosci);
  const wysokosc = Math.round((extraH / 0.1) * CENNIK.nadwyzkaZa10cm);
  const kolor = CENNIK.kolorDopłata[p.ral] || 0;
  const total = CENNIK.baza + powierzchnia + wysokosc + kolor;
  return {
    area,
    stawka,
    items: [
      { label: 'Cena bazowa konstrukcji', value: CENNIK.baza },
      { label: `Powierzchnia ${M.format(area)} m² × ${PLN.format(stawka)}`, value: powierzchnia },
      { label: extraH > 0
        ? `Dopłata za wysokość powyżej ${M.format(CENNIK.progWysokosci)} m`
        : `Wysokość do ${M.format(CENNIK.progWysokosci)} m (bez dopłaty)`,
        value: wysokosc, muted: wysokosc === 0 },
      { label: kolor
        ? `Dopłata za kolor ${RAL[p.ral].name}`
        : `Kolor ${RAL[p.ral].name}`,
        value: kolor, muted: kolor === 0 },
    ],
    total,
  };
}

function setStatus(el, text, kind) {
  el.textContent = text;
  el.className = 'status' + (kind ? ' ' + kind : '');
}

function syncUi() {
  const p = cfg();
  els.valWidth.textContent = `${M.format(p.width)} m`;
  els.valDepth.textContent = `${M.format(p.depth)} m`;
  els.valHeight.textContent = `${M.format(p.height)} m`;
  els.valAngle.textContent = `${p.angle}°`;
  els.angleLabel.textContent = p.roof === 'lamele' ? 'Kąt nachylenia lameli' : 'Kąt dachu';
  els.width.setAttribute('aria-valuetext', `${M.format(p.width)} metra`);
  const q = quote(p);
  const price = PLN.format(q.total);
  els.priceChip.textContent = price;
  els.priceTotal.textContent = price;
  els.breakdown.innerHTML = q.items.map((it) =>
    `<li class="${it.muted ? 'muted' : ''}"><span>${it.label}</span><span>${PLN.format(it.value)}</span></li>`
  ).join('');
  return { p, q };
}

function refresh() {
  const { p, q } = syncUi();
  build(p);
  return { p, q };
}

['width', 'depth', 'height', 'angle'].forEach((id) => {
  els[id].addEventListener('input', refresh);
});
document.querySelectorAll('input[name="roof"], input[name="ral"]').forEach((el) => {
  el.addEventListener('change', refresh);
});

function resize() {
  const rect = els.viewport.getBoundingClientRect();
  const w = Math.max(1, Math.round(rect.width));
  const h = Math.max(1, Math.round(rect.height));
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(w, h, false);
}
window.addEventListener('resize', resize);
if (typeof ResizeObserver !== 'undefined') {
  new ResizeObserver(resize).observe(els.viewport);
}

function tick() {
  controls.update();
  renderer.render(scene, camera);
  requestAnimationFrame(tick);
}

function boxCorners(box) {
  const min = box.min;
  const max = box.max;
  return [
    new THREE.Vector3(min.x, min.y, min.z),
    new THREE.Vector3(min.x, min.y, max.z),
    new THREE.Vector3(min.x, max.y, min.z),
    new THREE.Vector3(min.x, max.y, max.z),
    new THREE.Vector3(max.x, min.y, min.z),
    new THREE.Vector3(max.x, min.y, max.z),
    new THREE.Vector3(max.x, max.y, min.z),
    new THREE.Vector3(max.x, max.y, max.z),
  ];
}

function fitOrtho(cam, box, aspect, padding = 1.18) {
  const cx = box.getCenter(new THREE.Vector3());
  cam.updateMatrixWorld();
  const te = cam.matrixWorld.elements;
  const right = new THREE.Vector3(te[0], te[1], te[2]).normalize();
  const up = new THREE.Vector3(te[4], te[5], te[6]).normalize();
  let maxR = 0;
  let maxU = 0;
  for (const pt of boxCorners(box)) {
    const dx = pt.x - cx.x;
    const dy = pt.y - cx.y;
    const dz = pt.z - cx.z;
    maxR = Math.max(maxR, Math.abs(dx * right.x + dy * right.y + dz * right.z));
    maxU = Math.max(maxU, Math.abs(dx * up.x + dy * up.y + dz * up.z));
  }
  maxR *= padding;
  maxU *= padding;
  if (maxR / maxU > aspect) maxU = maxR / aspect;
  else maxR = maxU * aspect;
  cam.left = -maxR;
  cam.right = maxR;
  cam.top = maxU;
  cam.bottom = -maxU;
  cam.near = 0.1;
  cam.far = 80;
  cam.updateProjectionMatrix();
}

function captureView(kind) {
  const w = 900;
  const h = 560;
  const aspect = w / h;
  const prev = new THREE.Vector2();
  renderer.getSize(prev);
  const prevPr = renderer.getPixelRatio();
  renderer.setPixelRatio(1);
  renderer.setSize(w, h, false);

  const box = new THREE.Box3().setFromObject(model);
  const center = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());
  const dist = Math.max(size.x, size.y, size.z) * 2 + 4;

  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 80);
  if (kind === 'front') {
    cam.position.set(center.x, center.y, center.z + dist);
    cam.up.set(0, 1, 0);
  } else if (kind === 'side') {
    cam.position.set(center.x + dist, center.y, center.z);
    cam.up.set(0, 1, 0);
  } else {
    cam.position.set(center.x, center.y + dist, center.z);
    cam.up.set(0, 0, -1);
  }
  cam.lookAt(center);
  fitOrtho(cam, box, aspect);

  const prevBg = scene.background;
  const prevFog = scene.fog;
  scene.background = new THREE.Color(0xffffff);
  scene.fog = null;
  ground.visible = false;
  renderer.render(scene, cam);
  const dataUrl = renderer.domElement.toDataURL('image/jpeg', 0.86);
  ground.visible = true;
  scene.background = prevBg;
  scene.fog = prevFog;
  renderer.setPixelRatio(prevPr);
  renderer.setSize(prev.x, prev.y, false);
  renderer.render(scene, camera);
  return dataUrl;
}

let fontCache = null;
async function loadPdfFonts() {
  if (fontCache) return fontCache;
  const toB64 = async (url) => {
    const buf = await fetch(url).then((r) => {
      if (!r.ok) throw new Error('Nie udało się wczytać fontu');
      return r.arrayBuffer();
    });
    const bytes = new Uint8Array(buf);
    let bin = '';
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    return btoa(bin);
  };
  fontCache = {
    regular: await toB64('lib/fonts/LiberationSans-Regular.ttf'),
    bold: await toB64('lib/fonts/LiberationSans-Bold.ttf'),
  };
  return fontCache;
}

async function generatePdf() {
  if (!window.jspdf?.jsPDF) throw new Error('Biblioteka jsPDF nie jest gotowa');
  const { p, q } = syncUi();
  const fonts = await loadPdfFonts();
  const views = {
    front: captureView('front'),
    side: captureView('side'),
    top: captureView('top'),
  };

  const doc = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' });
  doc.addFileToVFS('LiberationSans-Regular.ttf', fonts.regular);
  doc.addFileToVFS('LiberationSans-Bold.ttf', fonts.bold);
  doc.addFont('LiberationSans-Regular.ttf', 'LSans', 'normal');
  doc.addFont('LiberationSans-Bold.ttf', 'LSans', 'bold');
  doc.setFont('LSans', 'normal');

  const left = 16;
  const right = 194;
  let y = 16;

  doc.setFillColor(26, 26, 26);
  doc.rect(0, 0, 210, 28, 'F');
  doc.setTextColor(243, 234, 216);
  doc.setFont('LSans', 'bold');
  doc.setFontSize(15);
  doc.text('Specyfikacja konfiguracji wiaty / pergoli', left, 12);
  doc.setFont('LSans', 'normal');
  doc.setFontSize(9);
  doc.text('DEMO — ceny przykładowe. Dokument nie stanowi oferty handlowej.', left, 19);
  y = 36;

  doc.setTextColor(26, 26, 26);
  doc.setFont('LSans', 'bold');
  doc.setFontSize(11);
  doc.text('Parametry', left, y);
  y += 7;
  doc.setFont('LSans', 'normal');
  doc.setFontSize(10);
  const today = new Date().toLocaleString('pl-PL', { dateStyle: 'long', timeStyle: 'short' });
  const rows = [
    ['Data', today],
    ['Szerokość', `${M.format(p.width)} m`],
    ['Głębokość (długość)', `${M.format(p.depth)} m`],
    ['Wysokość słupów', `${M.format(p.height)} m`],
    ['Kąt dachu / lameli', `${p.angle}°`],
    ['Rodzaj dachu', ROOF_LABEL[p.roof]],
    ['Kolor konstrukcji', RAL[p.ral].name],
    ['Powierzchnia rzutu', `${M.format(q.area)} m²`],
  ];
  for (const [k, v] of rows) {
    doc.setTextColor(92, 87, 78);
    doc.text(k, left, y);
    doc.setTextColor(26, 26, 26);
    doc.text(v, left + 70, y);
    y += 6;
  }

  y += 3;
  doc.setFont('LSans', 'bold');
  doc.setFontSize(11);
  doc.text('Cena orientacyjna (przykład)', left, y);
  y += 7;
  doc.setFont('LSans', 'normal');
  doc.setFontSize(10);
  for (const it of q.items) {
    doc.text(it.label, left, y);
    doc.text(PLN.format(it.value), right, y, { align: 'right' });
    y += 6;
  }
  doc.setDrawColor(200, 190, 175);
  doc.line(left, y - 2, right, y - 2);
  doc.setFont('LSans', 'bold');
  doc.setFontSize(12);
  doc.text('Razem (przykład)', left, y + 5);
  doc.text(PLN.format(q.total), right, y + 5, { align: 'right' });
  y += 14;

  doc.setFont('LSans', 'bold');
  doc.setFontSize(11);
  doc.text('Rzuty bryły', left, y);
  y += 4;
  const labels = [
    ['front', 'Przód'],
    ['side', 'Bok'],
    ['top', 'Góra'],
  ];
  const imgW = 56;
  const imgH = 35;
  const gap = 5;
  labels.forEach(([key, label], i) => {
    const x = left + i * (imgW + gap);
    doc.setFont('LSans', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(92, 87, 78);
    doc.text(label, x, y + 4);
    doc.setDrawColor(220, 214, 204);
    doc.rect(x, y + 6, imgW, imgH);
    doc.addImage(views[key], 'JPEG', x + 0.6, y + 6.6, imgW - 1.2, imgH - 1.2);
  });
  y += imgH + 16;

  doc.setTextColor(92, 87, 78);
  doc.setFont('LSans', 'normal');
  doc.setFontSize(8);
  const footer = 'Cennik użyty w tym dokumencie jest przykładowy i służy wyłącznie prezentacji konfiguratora. Wartości nie są ofertą. Generowane lokalnie w przeglądarce — nic nie zostało wysłane.';
  doc.text(doc.splitTextToSize(footer, 178), left, Math.max(y, 275));

  const fname = `specyfikacja-pergola-${p.width.toFixed(1)}x${p.depth.toFixed(1)}x${p.height.toFixed(1)}.pdf`;
  const blob = doc.output('blob');
  doc.save(fname);
  return { blob, filename: fname, bytes: blob.size };
}

els.btnPdf.addEventListener('click', async () => {
  els.btnPdf.disabled = true;
  setStatus(els.pdfStatus, 'Generowanie PDF…', '');
  try {
    const res = await generatePdf();
    setStatus(els.pdfStatus, `Pobrano plik ${res.filename} (${Math.round(res.bytes / 1024)} kB).`, 'ok');
  } catch (err) {
    console.error(err);
    setStatus(els.pdfStatus, 'Nie udało się wygenerować PDF. Spróbuj ponownie.', 'err');
  } finally {
    els.btnPdf.disabled = false;
  }
});

const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const phoneRe = /^[+]?[\d\s()-]{7,20}$/;

els.inquiry.addEventListener('submit', (ev) => {
  ev.preventDefault();
  const form = ev.currentTarget;
  const name = form.name.value.trim();
  const email = form.email.value.trim();
  const phone = form.phone.value.trim();
  let ok = true;

  const mark = (field, valid) => {
    field.classList.toggle('is-invalid', !valid);
    if (!valid) ok = false;
  };
  mark(form.name, name.length >= 2);
  mark(form.email, emailRe.test(email));
  mark(form.phone, phone === '' || phoneRe.test(phone));

  if (!ok) {
    setStatus(els.formStatus, 'Uzupełnij poprawnie wymagane pola (imię i nazwisko oraz e-mail).', 'err');
    return;
  }
  setStatus(els.formStatus, 'To jest demo — zapytanie nie zostało wysłane. W docelowej wersji poszłoby do biura handlowego.', 'ok');
});

function modelSize() {
  const box = new THREE.Box3().setFromObject(model);
  const size = box.getSize(new THREE.Vector3());
  return { x: size.x, y: size.y, z: size.z, minY: box.min.y, maxY: box.max.y };
}

window.__pergolaDemo = {
  getConfig: () => {
    const { p, q } = syncUi();
    return { ...p, price: q.total, area: q.area, size: modelSize() };
  },
  setWidth: (v) => {
    els.width.value = String(v);
    els.width.dispatchEvent(new Event('input'));
    return window.__pergolaDemo.getConfig();
  },
  setDepth: (v) => {
    els.depth.value = String(v);
    els.depth.dispatchEvent(new Event('input'));
    return window.__pergolaDemo.getConfig();
  },
  setRoof: (v) => {
    const radio = document.querySelector(`input[name="roof"][value="${v}"]`);
    if (radio) {
      radio.checked = true;
      radio.dispatchEvent(new Event('change', { bubbles: true }));
    }
    return window.__pergolaDemo.getConfig();
  },
  generatePdf: () => generatePdf(),
};

refresh();
resize();
tick();
