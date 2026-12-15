(() => {
'use strict';

/* ---------- Dane (przykładowe) ---------- */
const STORE_KEY = 'demo-materac-ceny-v1';
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const STD_SIZES = [[80,200],[90,200],[100,200],[120,200],[140,200],[160,200],[180,200],[200,200]];
const LIMITS = { wMin: 60, wMax: 220, lMin: 120, lMax: 220 };
const MAX_LAYERS = 12;
const WARN_HEIGHT = 40;

const MATERIALS = [
  { id:'t25',     name:'Pianka T25',                           label:'T25',       kind:'foam',   thick:range(2,10), rate:8,  sur:5,  fill:'#f3e4a1', pat:'p-t25' },
  { id:'hr35',    name:'Pianka HR35 (wysokoelastyczna)',       label:'HR35',      kind:'foam',   thick:range(2,10), rate:12, sur:5,  fill:'#f6b99d', pat:'p-hr35' },
  { id:'visco',   name:'Pianka VISCO (termoelastyczna)',       label:'VISCO',     kind:'foam',   thick:range(2,10), rate:22, sur:8,  fill:'#c3aedd', pat:'p-visco' },
  { id:'purtex',  name:'Pianka PURTEX (lateksowa)',            label:'PURTEX',    kind:'foam',   thick:range(2,10), rate:30, sur:10, fill:'#d6ecb8', pat:'p-purtex' },
  { id:'masuj',   name:'Pianka masująca (profilowana)',        label:'Masująca',  kind:'wave',   thick:[5],         rate:14, sur:8,  fill:'#f0a3c2', pat:null },
  { id:'kostka',  name:'Pianka KOSTKA',                        label:'KOSTKA',    kind:'foam',   thick:[5],         rate:12, sur:8,  fill:'#9bd3cb', pat:'p-kostka' },
  { id:'kokos',   name:'Mata kokosowa',                        label:'Kokos',     kind:'coco',   thick:[1,2,3],     rate:28, sur:12, fill:'#b99363', pat:'p-kokos' },
  { id:'pocket12',name:'Sprężyny kieszeniowe POCKET – 12 cm',  label:'POCKET 12', kind:'spring', thick:[12],        rate:14, sur:25, fill:'#dde3e8', pat:'p-spring' },
  { id:'pocket18',name:'Sprężyny kieszeniowe POCKET – 18 cm',  label:'POCKET 18', kind:'spring', thick:[18],        rate:14, sur:25, fill:'#dde3e8', pat:'p-spring' },
  { id:'filc',    name:'Filc ochronny',                        label:'Filc',      kind:'felt',   thick:[1],         rate:3,  sur:3,  fill:'#8d8d86', pat:'p-felt' }
];
const MAT = Object.fromEntries(MATERIALS.map(m => [m.id, m]));
const COVERS = [
  { id:'fala',   name:'FALA',             color:'#5b9bb8', price:90 },
  { id:'aloe',   name:'ALOE VERA',        color:'#7fb77e', price:120 },
  { id:'silver', name:'SILVER',           color:'#b3b8c2', price:140 },
  { id:'ice',    name:'ICE',              color:'#a9dbee', price:130 },
  { id:'tencel', name:'TENCEL',           color:'#e3d3b0', price:160 },
  { id:'black',  name:'Czarny pokrowiec', color:'#1f1f22', price:85 }
];
const COV = Object.fromEntries(COVERS.map(c => [c.id, c]));

const defaultPrices = () => ({
  mat: Object.fromEntries(MATERIALS.map(m => [m.id, { rate: m.rate, sur: m.sur }])),
  cover: Object.fromEntries(COVERS.map(c => [c.id, c.price]))
});

/* ---------- Stan ---------- */
let uidCounter = 0;
const newUid = () => 'L' + (++uidCounter);
const state = {
  sizeMode: 'std', stdIdx: 5,
  customW: 150, customL: 200,
  layers: [],
  cover: 'fala',
  prices: loadPrices()
};
function exampleLayers() {
  return [['visco',3],['hr35',2],['pocket18',18],['t25',3]].map(([mat,t]) => ({ uid:newUid(), mat, t }));
}
state.layers = exampleLayers();

function loadPrices() {
  const d = defaultPrices();
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return d;
    const p = JSON.parse(raw);
    const ok = v => typeof v === 'number' && isFinite(v) && v >= 0;
    for (const m of MATERIALS) {
      const x = p && p.mat && p.mat[m.id];
      if (x && ok(x.rate)) d.mat[m.id].rate = x.rate;
      if (x && ok(x.sur)) d.mat[m.id].sur = x.sur;
    }
    for (const c of COVERS) if (p && p.cover && ok(p.cover[c.id])) d.cover[c.id] = p.cover[c.id];
  } catch (e) { /* brak dostępu do localStorage */ }
  return d;
}

/* ---------- Pomocnicze ---------- */
const $ = (s, r = document) => r.querySelector(s);
const fmtMoney = new Intl.NumberFormat('pl-PL', { style: 'currency', currency: 'PLN' });
const money = n => fmtMoney.format(n);
const num = (n, d = 2) => n.toLocaleString('pl-PL', { minimumFractionDigits: d, maximumFractionDigits: d });
const r2 = n => Math.round((n + Number.EPSILON) * 100) / 100;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;' }[c]));
const SVGNS = 'http://www.w3.org/2000/svg';
const svgEl = (tag, attrs = {}) => { const e = document.createElementNS(SVGNS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };
const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const lockSvg = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';

/* ---------- Model: lista wyświetlana (z automatycznym filcem) ---------- */
// Warstwy użytkownika są w state.layers (od góry do dołu). Filc wymagany przy
// sprężynach nie jest przechowywany — jest wyliczany, więc zawsze „idzie” ze
// sprężynami (przesuwanie) i znika razem z nimi (usunięcie).
function buildDisplay() {
  const out = [];
  for (const l of state.layers) {
    const m = MAT[l.mat];
    if (m.kind === 'spring') {
      if (!(out.length && out[out.length - 1].forced)) out.push({ uid:'f:' + l.uid + ':a', mat:'filc', t:1, forced:true, owner:l.uid });
      out.push({ uid:l.uid, mat:l.mat, t:l.t, forced:false });
      out.push({ uid:'f:' + l.uid + ':b', mat:'filc', t:1, forced:true, owner:l.uid });
    } else {
      out.push({ uid:l.uid, mat:l.mat, t:l.t, forced:false });
    }
  }
  return out;
}

function currentSize() {
  if (state.sizeMode === 'std') { const [w, l] = STD_SIZES[state.stdIdx]; return { w, l, valid:true }; }
  const w = state.customW, l = state.customL;
  const okW = Number.isInteger(w) && w >= LIMITS.wMin && w <= LIMITS.wMax;
  const okL = Number.isInteger(l) && l >= LIMITS.lMin && l <= LIMITS.lMax;
  return { w, l, valid: okW && okL, okW, okL };
}

function computePrice() {
  const disp = buildDisplay();
  const size = currentSize();
  const height = disp.reduce((s, d) => s + d.t, 0);
  const res = { disp, size, height, lines: [], cover: null, total: null, area: null };
  if (!size.valid) return res;
  const area = (size.w / 100) * (size.l / 100);
  res.area = area;
  let total = 0;
  for (const d of disp) {
    const p = state.prices.mat[d.mat];
    const mc = r2(p.rate * area * d.t);
    const sur = r2(p.sur);
    const sub = r2(mc + sur);
    total += sub;
    res.lines.push({ d, rate: p.rate, mc, sur, sub });
  }
  const cp = state.prices.cover[state.cover];
  res.cover = { name: COV[state.cover].name, rate: cp, sub: r2(cp * area) };
  total += res.cover.sub;
  res.total = r2(total);
  return res;
}

/* ---------- Rozmiar ---------- */
function renderSizeChips() {
  const box = $('#sizeChips');
  box.innerHTML = '';
  STD_SIZES.forEach(([w, l], i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'chip';
    b.textContent = w + '×' + l;
    b.setAttribute('aria-pressed', String(state.sizeMode === 'std' && state.stdIdx === i));
    b.addEventListener('click', () => { state.sizeMode = 'std'; state.stdIdx = i; renderSizeChips(); refresh({ list:false }); });
    box.appendChild(b);
  });
  const c = document.createElement('button');
  c.type = 'button'; c.className = 'chip'; c.id = 'chipCustom';
  c.textContent = 'Własny rozmiar';
  c.setAttribute('aria-pressed', String(state.sizeMode === 'custom'));
  c.addEventListener('click', () => { state.sizeMode = 'custom'; renderSizeChips(); refresh({ list:false }); });
  box.appendChild(c);
  $('#customBox').hidden = state.sizeMode !== 'custom';
}
function readCustomInputs() {
  const parse = el => { const v = el.value.trim().replace(',', '.'); const n = Number(v); return v !== '' && isFinite(n) ? n : NaN; };
  state.customW = parse($('#inW')); state.customL = parse($('#inL'));
  refresh({ list:false });
}
function renderSizeMsg() {
  const s = currentSize(), el = $('#sizeMsg');
  const msgs = [];
  if (state.sizeMode === 'custom') {
    if (!s.okW) msgs.push('Szerokość musi być liczbą całkowitą od ' + LIMITS.wMin + ' do ' + LIMITS.wMax + ' cm.');
    if (!s.okL) msgs.push('Długość musi być liczbą całkowitą od ' + LIMITS.lMin + ' do ' + LIMITS.lMax + ' cm.');
    $('#inW').classList.toggle('bad', !s.okW);
    $('#inL').classList.toggle('bad', !s.okL);
    $('#inW').setAttribute('aria-invalid', String(!s.okW));
    $('#inL').setAttribute('aria-invalid', String(!s.okL));
  }
  el.hidden = msgs.length === 0;
  el.textContent = msgs.join(' ');
}

/* ---------- Warstwy (lista) ---------- */
function renderLayerList(focusSel) {
  const ul = $('#layerList');
  const disp = buildDisplay();
  ul.innerHTML = '';
  const userCount = state.layers.length;
  disp.forEach(d => {
    const m = MAT[d.mat];
    const li = document.createElement('li');
    li.className = 'lrow' + (d.forced ? ' forced' : '');
    li.dataset.uid = d.uid;
    const sw = '<span class="swatch" style="background:' + m.fill + '"></span>';
    if (d.forced) {
      li.innerHTML =
        '<span class="lock" title="Filc wymagany konstrukcyjnie przy sprężynach POCKET — nie można go usunąć" role="img" aria-label="Zablokowany">' + lockSvg + '</span>' + sw +
        '<div class="lname">' + esc(m.name) + '<small>dodany automatycznie (sprężyny POCKET) — zablokowany</small></div>' +
        '<div class="lthick">1 cm (stała)</div><div class="lbtns"></div>';
    } else {
      const idx = state.layers.findIndex(l => l.uid === d.uid);
      let thick;
      if (m.thick.length === 1) thick = '<span>' + m.thick[0] + ' cm (stała)</span>';
      else thick = '<select class="tsel" aria-label="Grubość: ' + esc(m.label) + '">' +
        m.thick.map(t => '<option value="' + t + '"' + (t === d.t ? ' selected' : '') + '>' + t + ' cm</option>').join('') + '</select>';
      li.innerHTML =
        '<span class="handle" role="button" tabindex="-1" aria-label="Przeciągnij, aby zmienić kolejność: ' + esc(m.label) + '" title="Przeciągnij">⋮⋮</span>' + sw +
        '<div class="lname">' + esc(m.name) + '</div>' +
        '<div class="lthick">' + thick + '</div>' +
        '<div class="lbtns">' +
        '<button type="button" class="ib up" aria-label="Przesuń w górę: ' + esc(m.label) + '"' + (idx === 0 ? ' disabled' : '') + '>↑</button>' +
        '<button type="button" class="ib down" aria-label="Przesuń w dół: ' + esc(m.label) + '"' + (idx === userCount - 1 ? ' disabled' : '') + '>↓</button>' +
        '<button type="button" class="ib del" aria-label="Usuń warstwę: ' + esc(m.label) + '">✕</button></div>';
      li.querySelector('.up').addEventListener('click', () => moveBy(d.uid, -1, 'up'));
      li.querySelector('.down').addEventListener('click', () => moveBy(d.uid, 1, 'down'));
      li.querySelector('.del').addEventListener('click', () => removeLayer(d.uid));
      const sel = li.querySelector('.tsel');
      if (sel) sel.addEventListener('change', () => {
        const l = state.layers.find(x => x.uid === d.uid); l.t = Number(sel.value); refresh({ list:false });
        announce(m.label + ': grubość ' + l.t + ' cm.');
      });
      initDrag(li.querySelector('.handle'), li, d.uid);
    }
    ul.appendChild(li);
  });
  $('#layerEmpty').hidden = disp.length > 0;
  $('#addBtn').disabled = state.layers.length >= MAX_LAYERS;
  if (focusSel) { const f = ul.querySelector(focusSel); if (f && !f.disabled) f.focus(); }
}

function moveBy(uid, dir, which) {
  const i = state.layers.findIndex(l => l.uid === uid), j = i + dir;
  if (j < 0 || j >= state.layers.length) return;
  [state.layers[i], state.layers[j]] = [state.layers[j], state.layers[i]];
  refresh({ focus: '[data-uid="' + uid + '"] .' + which });
  if (!document.activeElement || document.activeElement === document.body || document.activeElement.disabled) {
    const alt = $('[data-uid="' + uid + '"] .' + (which === 'up' ? 'down' : 'up')); if (alt && !alt.disabled) alt.focus();
  }
  announce('Zmieniono kolejność warstw.');
}
function removeLayer(uid) {
  const i = state.layers.findIndex(l => l.uid === uid);
  if (i < 0) return;
  const m = MAT[state.layers[i].mat];
  const hadSpring = m.kind === 'spring';
  state.layers.splice(i, 1);
  const next = state.layers[Math.min(i, state.layers.length - 1)];
  refresh({ focus: next ? '[data-uid="' + next.uid + '"] .del' : '#addBtn' });
  if (!next) $('#addBtn').focus();
  announce('Usunięto warstwę: ' + m.label + (hadSpring ? '. Wymuszony filc został usunięty razem ze sprężynami.' : '.'));
}
function addLayer() {
  if (state.layers.length >= MAX_LAYERS) return;
  const id = $('#addMat').value, m = MAT[id];
  const t = Number($('#addT').value) || m.thick[0];
  state.layers.push({ uid:newUid(), mat:id, t });
  refresh({});
  announce('Dodano warstwę: ' + m.label + ' ' + t + ' cm' + (m.kind === 'spring' ? ' (automatycznie dodano filc nad i pod sprężynami)' : '') + '.');
}
function fillAddThick() {
  const m = MAT[$('#addMat').value], sel = $('#addT');
  const keep = Number(sel.value);
  sel.innerHTML = m.thick.map(t => '<option value="' + t + '">' + t + ' cm' + (m.thick.length === 1 ? ' (stała)' : '') + '</option>').join('');
  sel.disabled = m.thick.length === 1;
  if (m.thick.includes(keep)) sel.value = String(keep);
  else if (m.thick.length > 1) sel.value = String(m.thick.includes(3) ? 3 : m.thick[0]);
}

/* ---------- Przeciąganie (mysz + dotyk, Pointer Events) ---------- */
function initDrag(handle, li, uid) {
  let active = false, pos = 0, rowsCache = [];
  const rows = () => [...$('#layerList').children];
  function calcPos(y) {
    const rs = rows();
    for (let i = 0; i < rs.length; i++) { const b = rs[i].getBoundingClientRect(); if (y < b.top + b.height / 2) return i; }
    return rs.length;
  }
  function mark(p) {
    rowsCache.forEach(r => r.classList.remove('drop-before', 'drop-after'));
    if (p < rowsCache.length) rowsCache[p].classList.add('drop-before');
    else if (rowsCache.length) rowsCache[rowsCache.length - 1].classList.add('drop-after');
  }
  function end(apply) {
    if (!active) return;
    active = false;
    li.classList.remove('dragging');
    rowsCache.forEach(r => r.classList.remove('drop-before', 'drop-after'));
    if (apply) moveToDisplayPos(uid, pos);
  }
  handle.addEventListener('pointerdown', e => {
    if (e.button !== undefined && e.button !== 0) return;
    e.preventDefault();
    active = true; rowsCache = rows(); li.classList.add('dragging');
    try { handle.setPointerCapture(e.pointerId); } catch (_) {}
    pos = calcPos(e.clientY); mark(pos);
  });
  handle.addEventListener('pointermove', e => {
    if (!active) return;
    pos = calcPos(e.clientY); mark(pos);
    if (e.clientY < 60) window.scrollBy(0, -12); else if (e.clientY > window.innerHeight - 60) window.scrollBy(0, 12);
  });
  handle.addEventListener('pointerup', () => end(true));
  handle.addEventListener('pointercancel', () => end(false));
  handle.addEventListener('lostpointercapture', () => end(false));
}
function moveToDisplayPos(uid, pos) {
  const disp = buildDisplay();
  let cnt = 0;
  for (let i = 0; i < pos && i < disp.length; i++) if (!disp[i].forced && disp[i].uid !== uid) cnt++;
  const from = state.layers.findIndex(l => l.uid === uid);
  if (from < 0) return;
  const [it] = state.layers.splice(from, 1);
  state.layers.splice(cnt, 0, it);
  if (cnt !== from) announce('Zmieniono kolejność warstw.');
  refresh({});
}

/* ---------- Pokrowiec ---------- */
function renderCovers() {
  const box = $('#coverList');
  box.innerHTML = '';
  COVERS.forEach(c => {
    const lab = document.createElement('label');
    lab.className = 'cover-opt';
    lab.innerHTML = '<input type="radio" name="cover" value="' + c.id + '"' + (state.cover === c.id ? ' checked' : '') + '>' +
      '<span class="dot" style="background:' + c.color + '"></span><span><b>' + esc(c.name) + '</b><small class="cp"></small></span>';
    lab.querySelector('input').addEventListener('change', () => { state.cover = c.id; refresh({ list:false }); announce('Pokrowiec: ' + c.name + '.'); });
    box.appendChild(lab);
  });
  updateCoverPrices();
}
function updateCoverPrices() {
  $('#coverList').querySelectorAll('.cover-opt').forEach((lab, i) => {
    lab.querySelector('.cp').textContent = num(state.prices.cover[COVERS[i].id]) + ' zł/m²';
  });
}

/* ---------- Podsumowanie / cena ---------- */
function renderSummary() {
  const p = computePrice();
  const sizeTxt = p.size.valid ? p.size.w + '×' + p.size.l + ' cm' : '—';
  $('#kHeight').textContent = p.height + ' cm';
  $('#mHeight').textContent = p.height + ' cm';
  $('#kSize').textContent = sizeTxt;
  const priceTxt = p.total === null ? '—' : money(p.total);
  $('#kPrice').textContent = priceTxt;
  $('#mPrice').textContent = priceTxt;
  const warn = $('#layerWarn');
  const w = [];
  if (p.height > WARN_HEIGHT) w.push('Wysokość ' + p.height + ' cm przekracza typowy zakres (do ' + WARN_HEIGHT + ' cm) — w realnym zamówieniu wymagałaby konsultacji.');
  if (state.layers.length >= MAX_LAYERS) w.push('Osiągnięto limit ' + MAX_LAYERS + ' warstw.');
  if (!state.layers.length) w.push('Materac bez warstw — cena obejmuje tylko pokrowiec.');
  warn.hidden = !w.length; warn.textContent = w.join(' ');
  renderSizeMsg();

  const bd = $('#breakdown');
  if (p.total === null) { bd.innerHTML = '<p class="hint">Popraw wymiary, aby zobaczyć rozbicie ceny.</p>'; return; }
  let h = '<p class="hint" style="margin:0 0 .4rem">Powierzchnia: ' + num(p.area) + ' m² (' + p.size.w + '×' + p.size.l + ' cm)</p>' +
    '<table><thead><tr><th>Pozycja</th><th>Grub.</th><th>Materiał</th><th>Dopłata</th><th>Razem</th></tr></thead><tbody>';
  p.lines.forEach(L => {
    const m = MAT[L.d.mat];
    h += '<tr><td>' + esc(m.label) + (L.d.forced ? ' <span class="muted">(auto)</span>' : '') + '</td><td>' + L.d.t + ' cm</td><td>' + num(L.mc) + '</td><td>' + num(L.sur) + '</td><td>' + num(L.sub) + '</td></tr>';
  });
  h += '<tr><td>Pokrowiec ' + esc(p.cover.name) + '</td><td colspan="2" class="muted">' + num(p.cover.rate) + ' zł/m² × ' + num(p.area) + ' m²</td><td></td><td>' + num(p.cover.sub) + '</td></tr>';
  h += '</tbody><tfoot><tr><td colspan="4">Razem</td><td>' + money(p.total) + '</td></tr></tfoot></table>' +
    '<p class="hint">Materiał = cena za m² za 1 cm × powierzchnia × grubość. Kwoty w zł.</p>';
  bd.innerHTML = h;
}

function specText() {
  const p = computePrice();
  const lines = ['Konfigurator materaca — DEMO (dane przykładowe)', 'Rozmiar: ' + (p.size.valid ? p.size.w + '×' + p.size.l + ' cm (tolerancja ±3 cm)' : 'niepoprawny'), 'Warstwy (od góry do dołu):'];
  p.disp.forEach((d, i) => lines.push('  ' + (i + 1) + '. ' + MAT[d.mat].name + ' — ' + d.t + ' cm' + (d.forced ? ' (filc automatyczny)' : '')));
  lines.push('Wysokość całkowita: ' + p.height + ' cm', 'Pokrowiec: ' + COV[state.cover].name, 'Cena: ' + (p.total === null ? '—' : money(p.total)));
  return lines.join('\n');
}

let announceTimer = 0;
function announce(msg) {
  const el = $('#secDesc');
  clearTimeout(announceTimer);
  announceTimer = setTimeout(() => { el.textContent = msg; }, 50);
}

/* ---------- Wizualizacja SVG ---------- */
const X0 = 64, SLICE_W = 290, XR = X0 + SLICE_W, Y0 = 44, MAXPX = 320, LABEL_X = 376;
const vis = new Map();
let raf = 0, lastT = 0, firstVis = true;
const gLayers = () => $('#layersG'), gLabels = () => $('#labelsG');

function makeEntry(d, snap, y, h) {
  const m = MAT[d.mat];
  const g = svgEl('g'), base = m.kind === 'wave' ? svgEl('path') : svgEl('rect'), pat = m.kind === 'wave' ? null : (m.pat ? svgEl('rect') : null);
  base.setAttribute('fill', m.fill);
  base.setAttribute('stroke', 'rgba(0,0,0,.35)'); base.setAttribute('stroke-width', '1');
  g.appendChild(base);
  if (pat) { pat.setAttribute('fill', 'url(#' + m.pat + ')'); pat.setAttribute('pointer-events', 'none'); g.appendChild(pat); }
  gLayers().appendChild(g);
  const lg = svgEl('g'), lead = svgEl('polyline', { class:'lead' }), txt = svgEl('text', { class:'lbl', x:LABEL_X });
  txt.setAttribute('dominant-baseline', 'middle');
  lg.appendChild(lead); lg.appendChild(txt); gLabels().appendChild(lg);
  return { uid:d.uid, mat:d.mat, g, base, pat, lg, lead, txt, c:{ y, h: snap ? h : 0 }, t:{ y, h }, dead:false, h0:h, op:1, lastLabel:'' };
}

function setTargets(disp) {
  let y = 0;
  const seen = new Set();
  disp.forEach(d => {
    seen.add(d.uid);
    let e = vis.get(d.uid);
    if (!e || e.dead) {
      if (e) { e.g.remove(); e.lg.remove(); vis.delete(d.uid); }
      e = makeEntry(d, firstVis || reduceMotion, y, d.t);
      vis.set(d.uid, e);
    }
    e.t.y = y; e.t.h = d.t; e.h0 = d.t; e.mat = d.mat;
    y += d.t;
  });
  vis.forEach(e => { if (!seen.has(e.uid) && !e.dead) { e.dead = true; e.h0 = Math.max(e.c.h, 0.01); e.t.h = 0; } });
  firstVis = false;
  if (reduceMotion) vis.forEach(e => { e.c.y = e.t.y; e.c.h = e.t.h; });
  startAnim();
}
function startAnim() { if (!raf) { lastT = performance.now(); raf = requestAnimationFrame(frame); } }
function frame(now) {
  raf = 0;
  const dt = Math.min(now - lastT, 64); lastT = now;
  const k = 1 - Math.exp(-dt / 95);
  let settled = true;
  vis.forEach((e, uid) => {
    for (const p of ['y', 'h']) {
      const d = e.t[p] - e.c[p];
      if (Math.abs(d) < 0.004) e.c[p] = e.t[p]; else { e.c[p] += d * k; settled = false; }
    }
    if (e.dead && e.c.h <= 0.02) { e.g.remove(); e.lg.remove(); vis.delete(uid); }
  });
  draw();
  if (!settled) raf = requestAnimationFrame(frame);
}

function zigzag(x, yt, yb) {
  const pts = []; let i = 0;
  for (let y = yt; y < yb - 0.1; y += 9, i++) pts.push([x + (i % 2 ? 5 : -5), y]);
  pts.push([x, yb]);
  return pts;
}

function draw() {
  let total = 0;
  vis.forEach(e => { total = Math.max(total, e.c.y + e.c.h); });
  const k = Math.min(8, MAXPX / Math.max(total, 1));
  const yt = Y0, yb = Y0 + total * k;
  const py = cm => Y0 + cm * k;

  // przycięcie i obrys pokrowca
  const zz = zigzag(XR, yt, yb);
  const zzPath = zz.map(p => 'L' + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
  $('#clipPathEl').setAttribute('d', 'M' + X0 + ' ' + yt + ' L' + XR + ' ' + yt + ' ' + zzPath + ' L' + X0 + ' ' + yb + ' Z');
  const cc = COV[state.cover];
  const r = Math.min(14, Math.max(4, (yb - yt) / 2));
  const o = 3;
  const cd = total > 0.01
    ? 'M' + XR + ' ' + (yt - o) + ' L' + (X0 + r) + ' ' + (yt - o) + ' Q' + (X0 - o) + ' ' + (yt - o) + ' ' + (X0 - o) + ' ' + (yt - o + r) + ' L' + (X0 - o) + ' ' + (yb + o - r) + ' Q' + (X0 - o) + ' ' + (yb + o) + ' ' + (X0 + r) + ' ' + (yb + o) + ' L' + XR + ' ' + (yb + o)
    : 'M' + X0 + ' ' + (yt) + ' L' + XR + ' ' + yt;
  const cover = $('#coverPath');
  cover.setAttribute('d', cd); cover.setAttribute('stroke', cc.color);
  $('#stitchPath').setAttribute('d', cd);
  $('#stitchPath').setAttribute('stroke', cc.id === 'black' ? 'rgba(255,255,255,.45)' : (cc.id === 'tencel' ? 'rgba(90,70,30,.45)' : 'rgba(255,255,255,.75)'));
  $('#cutEdge').setAttribute('d', total > 0.01 ? 'M' + zz.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' L') : '');

  // warstwy
  const labels = [];
  vis.forEach(e => {
    const y = py(e.c.y), h = Math.max(0, e.c.h * k);
    const m = MAT[e.mat];
    const op = e.dead ? Math.min(1, e.c.h / e.h0) : (e.t.h > 0 ? Math.min(1, e.c.h / e.t.h) : 1);
    e.g.setAttribute('opacity', op.toFixed(2));
    if (m.kind === 'wave') {
      const amp = Math.min(h * 0.32, 9), per = 30;
      let d = 'M' + (X0 - 2) + ' ' + (y + h) + ' L' + (X0 - 2) + ' ' + (y + amp);
      for (let x = X0 - 2; x <= XR + 12; x += 3) d += ' L' + x + ' ' + (y + amp * (1 - Math.sin(((x - X0) / per) * 2 * Math.PI)) / 2).toFixed(1);
      d += ' L' + (XR + 12) + ' ' + (y + h) + ' Z';
      e.base.setAttribute('d', d);
    } else {
      e.base.setAttribute('x', X0 - 2); e.base.setAttribute('width', SLICE_W + 14);
      e.base.setAttribute('y', y.toFixed(2)); e.base.setAttribute('height', h.toFixed(2));
      if (e.pat) {
        e.pat.setAttribute('x', X0 - 2); e.pat.setAttribute('width', SLICE_W + 14);
        e.pat.setAttribute('y', y.toFixed(2)); e.pat.setAttribute('height', h.toFixed(2));
      }
    }
    if (!(e.dead && e.c.h < 0.05)) labels.push({ e, ideal: y + h / 2, op });
  });

  // etykiety (unikanie nakładania)
  labels.sort((a, b) => a.ideal - b.ideal);
  let prev = -1e9;
  labels.forEach(L => { L.y = Math.max(L.ideal, prev + 17); prev = L.y; });
  const limit = 380;
  for (let i = labels.length - 1; i >= 0; i--) {
    const maxY = i === labels.length - 1 ? limit : labels[i + 1].y - 17;
    if (labels[i].y > maxY) labels[i].y = maxY;
  }
  labels.forEach(L => {
    const e = L.e, m = MAT[e.mat];
    const t = Math.round(e.t.h > 0 ? e.t.h : e.h0);
    const text = m.label + ' · ' + t + ' cm';
    if (e.lastLabel !== text) { e.txt.textContent = text; e.lastLabel = text; }
    e.txt.setAttribute('y', L.y.toFixed(1));
    e.lead.setAttribute('points', (XR + 6) + ',' + L.ideal.toFixed(1) + ' ' + (LABEL_X - 14) + ',' + L.ideal.toFixed(1) + ' ' + (LABEL_X - 6) + ',' + L.y.toFixed(1));
    e.lg.setAttribute('opacity', L.op.toFixed(2));
  });

  // linijka (cm)
  let rs = '', ticks = '';
  const n = Math.floor(total + 0.001);
  for (let c = 0; c <= n; c++) {
    const yy = py(c).toFixed(1), big = c % 5 === 0;
    ticks += 'M' + (big ? 38 : 43) + ' ' + yy + ' L48 ' + yy + ' ';
    if (big && (c === 0 || k * 5 >= 24 || c % 10 === 0)) rs += '<text x="34" y="' + (py(c) + 4).toFixed(1) + '">' + c + '</text>';
  }
  $('#ruler').innerHTML = '<path d="' + ticks + 'M48 ' + yt + ' L48 ' + yb.toFixed(1) + '"/>' + rs;

  const s = currentSize();
  $('#caption').textContent = 'Przekrój poprzeczny — grubości w skali' + (s.valid ? ', szerokość ' + s.w + ' cm pokazana skrótowo' : '');
  $('#coverLabel').textContent = 'Pokrowiec: ' + cc.name;
}

/* ---------- Panel cen ---------- */
let saveTimer = 0;
function renderAdmin() {
  const tm = $('#tblMat');
  let h = '<thead><tr><th>Materiał</th><th>Grubości (cm)</th><th>Cena za m² za 1 cm (zł)</th><th>Dopłata za warstwę (zł)</th></tr></thead><tbody>';
  MATERIALS.forEach(m => {
    const th = m.thick.length === 1 ? m.thick[0] + ' (stała)' : m.thick[0] + '–' + m.thick[m.thick.length - 1];
    h += '<tr><td>' + esc(m.name) + '</td><td>' + th + '</td>' +
      '<td><input type="number" min="0" step="0.01" inputmode="decimal" data-k="mat" data-id="' + m.id + '" data-f="rate" aria-label="Cena za m² za 1 cm: ' + esc(m.label) + '" value="' + state.prices.mat[m.id].rate + '"></td>' +
      '<td><input type="number" min="0" step="0.01" inputmode="decimal" data-k="mat" data-id="' + m.id + '" data-f="sur" aria-label="Dopłata za warstwę: ' + esc(m.label) + '" value="' + state.prices.mat[m.id].sur + '"></td></tr>';
  });
  tm.innerHTML = h + '</tbody>';
  const tc = $('#tblCover');
  h = '<thead><tr><th>Pokrowiec</th><th>Cena za m² (zł)</th></tr></thead><tbody>';
  COVERS.forEach(c => {
    h += '<tr><td>' + esc(c.name) + '</td><td><input type="number" min="0" step="0.01" inputmode="decimal" data-k="cover" data-id="' + c.id + '" aria-label="Cena za m²: ' + esc(c.name) + '" value="' + state.prices.cover[c.id] + '"></td></tr>';
  });
  tc.innerHTML = h + '</tbody>';
}
function onAdminInput(e) {
  const inp = e.target;
  if (!(inp instanceof HTMLInputElement) || !inp.dataset.k) return;
  const v = Number(inp.value.replace(',', '.'));
  const good = inp.value.trim() !== '' && isFinite(v) && v >= 0;
  inp.classList.toggle('bad', !good);
  if (!good) { $('#saveMsg').textContent = 'Niepoprawna wartość — cena musi być liczbą ≥ 0 (niezapisano).'; return; }
  if (inp.dataset.k === 'mat') state.prices.mat[inp.dataset.id][inp.dataset.f] = v;
  else state.prices.cover[inp.dataset.id] = v;
  clearTimeout(saveTimer);
  saveTimer = setTimeout(savePrices, 200);
  updateCoverPrices(); renderSummary();
}
function savePrices() {
  const t = new Date().toLocaleTimeString('pl-PL');
  try { localStorage.setItem(STORE_KEY, JSON.stringify(state.prices)); $('#saveMsg').textContent = 'Zapisano w localStorage (' + t + ').'; }
  catch (e) { $('#saveMsg').textContent = 'Nie można zapisać w localStorage (zmiany działają do odświeżenia strony).'; }
}
function resetPrices() {
  state.prices = defaultPrices();
  try { localStorage.removeItem(STORE_KEY); } catch (e) {}
  renderAdmin(); updateCoverPrices(); renderSummary();
  $('#saveMsg').textContent = 'Przywrócono ceny domyślne.';
}

/* ---------- Odświeżanie ---------- */
function refresh(opts = {}) {
  if (opts.list !== false) renderLayerList(opts.focus);
  renderSummary();
  setTargets(buildDisplay());
  draw();
}

/* ---------- Zakładki ---------- */
function showTab(name) {
  const k = name === 'konf';
  $('#tab-konf').hidden = !k; $('#tab-admin').hidden = k;
  [['konf', $('#tabbtn-konf')], ['admin', $('#tabbtn-admin')]].forEach(([n, b]) => { b.setAttribute('aria-selected', String(n === name)); b.tabIndex = n === name ? 0 : -1; });
  if (k) { renderSummary(); draw(); }
}

/* ---------- Start ---------- */
function init() {
  $('#addMat').innerHTML = MATERIALS.map(m => '<option value="' + m.id + '">' + esc(m.name) + '</option>').join('');
  $('#addMat').addEventListener('change', fillAddThick);
  fillAddThick();
  $('#addBtn').addEventListener('click', addLayer);
  $('#resetExample').addEventListener('click', () => { state.layers = exampleLayers(); refresh({}); announce('Wczytano przykład.'); });
  $('#clearAll').addEventListener('click', () => { state.layers = []; refresh({}); announce('Wyczyszczono warstwy.'); });
  $('#inW').addEventListener('input', readCustomInputs);
  $('#inL').addEventListener('input', readCustomInputs);
  $('#tabbtn-konf').addEventListener('click', () => showTab('konf'));
  $('#tabbtn-admin').addEventListener('click', () => showTab('admin'));
  $('.tabs').addEventListener('keydown', e => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { const n = $('#tabbtn-konf').getAttribute('aria-selected') === 'true' ? 'admin' : 'konf'; showTab(n); $('#tabbtn-' + n).focus(); }
  });
  $('#tblMat').addEventListener('input', onAdminInput);
  $('#tblCover').addEventListener('input', onAdminInput);
  $('#resetPrices').addEventListener('click', resetPrices);
  $('#copySpec').addEventListener('click', async () => {
    const msg = $('#copyMsg');
    try { await navigator.clipboard.writeText(specText()); msg.textContent = 'Skopiowano specyfikację.'; }
    catch (e) { msg.textContent = 'Nie udało się skopiować (przeglądarka zablokowała schowek).'; }
  });
  $('#inW').value = state.customW; $('#inL').value = state.customL;
  renderSizeChips(); renderCovers(); renderAdmin();
  refresh({});
}
init();
})();
