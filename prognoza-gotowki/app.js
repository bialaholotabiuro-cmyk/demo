/* Demo: Panel właściciela i prognoza gotówki na 13 tygodni.
   Wszystkie dane są fikcyjne i liczone względem bieżącej daty. Bez backendu. */
(function () {
  'use strict';

  var STORE_KEY = 'demo-prognoza-gotowki-v1';
  var ACCOUNTS = {
    erste: { id: 'erste', name: 'Konto Erste (przykład)', opening: 184500 },
    pekao: { id: 'pekao', name: 'Konto Pekao (przykład)', opening: 96200 }
  };
  var HISTORY_DAYS = 30;   // historia transakcji: od dziś-30
  var OPENING_OFFSET = -31; // saldo otwarcia na koniec dnia dziś-31
  var WEEKS = 13;

  // ---------- daty (lokalne, bez UTC) ----------
  function d0(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
  var TODAY = d0(new Date());
  function addDays(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); }
  function addMonths(d, n) { return new Date(d.getFullYear(), d.getMonth() + n, 1); }
  function diffDays(a, b) { return Math.round((d0(a) - d0(b)) / 86400000); }
  function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function parseIso(s) { var p = String(s).split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]); }
  function fromOffset(n) { return addDays(TODAY, n); }
  function fmtDate(d) { return String(d.getDate()).padStart(2, '0') + '.' + String(d.getMonth() + 1).padStart(2, '0') + '.' + d.getFullYear(); }
  function fmtShort(d) { return String(d.getDate()).padStart(2, '0') + '.' + String(d.getMonth() + 1).padStart(2, '0'); }
  var DOW = ['niedz.', 'pon.', 'wt.', 'śr.', 'czw.', 'pt.', 'sob.'];
  function mondayOf(d) { var w = (d.getDay() + 6) % 7; return addDays(d, -w); }
  function monthDay(year, monthIdx, day) {
    var last = new Date(year, monthIdx + 1, 0).getDate();
    var d = new Date(year, monthIdx, Math.min(day, last));
    // przesunięcie z weekendu na następny dzień roboczy
    if (d.getDay() === 6) d = addDays(d, 2);
    if (d.getDay() === 0) d = addDays(d, 1);
    return d;
  }

  var PLN = new Intl.NumberFormat('pl-PL', { style: 'currency', currency: 'PLN', minimumFractionDigits: 2 });
  var PLN0 = new Intl.NumberFormat('pl-PL', { style: 'currency', currency: 'PLN', maximumFractionDigits: 0 });
  function money(n) { return PLN.format(n); }
  function money0(n) { return PLN0.format(n); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function parseAmount(s) {
    if (typeof s === 'number') return s;
    var t = String(s).trim().replace(/\s|\u00a0/g, '').replace(/zł|PLN/gi, '');
    if (t.indexOf(',') >= 0) t = t.replace(/\./g, '').replace(',', '.');
    var n = Number(t);
    return isFinite(n) ? n : NaN;
  }
  function round2(n) { return Math.round(n * 100) / 100; }

  // ---------- dane przykładowe (deterministyczne, względem dziś) ----------
  // transakcje historyczne: [przesunięcie dni, konto, opis, kontrahent, kwota]
  var SEED_TX = [
    [-30, 'erste', 'Zapłata za fakturę FV/112/2026', 'Hurtownia Alfa (przykład)', 18450.00],
    [-29, 'pekao', 'Zapłata za fakturę FV/115/2026', 'Dystrybucja Beta (przykład)', 9870.50],
    [-28, 'erste', 'Paliwo — karta flotowa', 'Stacja paliw (przykład)', -12340.18],
    [-27, 'erste', 'Opłaty drogowe e-TOLL', 'Operator opłat (przykład)', -3210.40],
    [-26, 'pekao', 'Zapłata za fakturę FV/118/2026', 'Centrum Logistyczne Gamma (przykład)', 14200.00],
    [-24, 'erste', 'Serwis ciągnika — przegląd', 'Serwis pojazdów (przykład)', -4860.00],
    [-23, 'erste', 'Zapłata za fakturę FV/121/2026', 'Hurtownia Alfa (przykład)', 22100.00],
    [-22, 'pekao', 'Ubezpieczenie floty — składka', 'Ubezpieczyciel (przykład)', -6450.00],
    [-21, 'erste', 'Paliwo — karta flotowa', 'Stacja paliw (przykład)', -11890.65],
    [-20, 'pekao', 'Zapłata za fakturę FV/124/2026', 'Market Delta (przykład)', 7650.00],
    [-19, 'erste', 'Wynagrodzenia kierowców', 'Lista płac (przykład)', -52300.00],
    [-17, 'erste', 'Zapłata za fakturę FV/127/2026', 'Dystrybucja Beta (przykład)', 16320.00],
    [-16, 'pekao', 'Zakup opon', 'Serwis opon (przykład)', -8920.00],
    [-15, 'erste', 'Opłaty drogowe e-TOLL', 'Operator opłat (przykład)', -2980.75],
    [-14, 'erste', 'Paliwo — karta flotowa', 'Stacja paliw (przykład)', -13110.22],
    [-13, 'pekao', 'Zapłata za fakturę FV/130/2026', 'Centrum Logistyczne Gamma (przykład)', 19480.00],
    [-12, 'erste', 'Zapłata za fakturę FV/133/2026', 'Hurtownia Alfa (przykład)', 12750.00],
    [-10, 'erste', 'Składki ZUS', 'ZUS (przykład)', -14870.33],
    [-9, 'pekao', 'Zapłata za fakturę FV/136/2026', 'Market Delta (przykład)', 8340.00],
    [-8, 'erste', 'Paliwo — karta flotowa', 'Stacja paliw (przykład)', -12640.90],
    [-7, 'erste', 'Zapłata za fakturę FV/139/2026', 'Dystrybucja Beta (przykład)', 24900.00],
    [-6, 'pekao', 'Czynsz bazy transportowej', 'Wynajmujący (przykład)', -7800.00],
    [-5, 'erste', 'Opłaty drogowe e-TOLL', 'Operator opłat (przykład)', -3415.10],
    [-4, 'erste', 'Zapłata za fakturę FV/142/2026', 'Centrum Logistyczne Gamma (przykład)', 15600.00],
    [-3, 'pekao', 'Zapłata za fakturę FV/145/2026', 'Hurtownia Alfa (przykład)', 11200.00],
    [-2, 'erste', 'Paliwo — karta flotowa', 'Stacja paliw (przykład)', -12075.44],
    [-1, 'erste', 'Zapłata za fakturę FV/148/2026', 'Market Delta (przykład)', 6890.00],
    [0, 'pekao', 'Zapłata za fakturę FV/150/2026', 'Dystrybucja Beta (przykład)', 9450.00]
  ];

  // planowane pozycje bazowe (względem dziś)
  var SEED_PLAN = [
    [2, 'in', 'erste', 'Faktura FV/151/2026 — termin płatności', 21300],
    [4, 'out', 'erste', 'Paliwo — karta flotowa (rozliczenie)', 12400],
    [6, 'in', 'pekao', 'Faktura FV/153/2026 — termin płatności', 13750],
    [8, 'out', 'erste', 'Wynagrodzenia kierowców', 52800],
    [9, 'in', 'erste', 'Faktura FV/155/2026 — termin płatności', 18900],
    [11, 'out', 'erste', 'Opłaty drogowe e-TOLL', 3300],
    [13, 'in', 'pekao', 'Faktura FV/158/2026 — termin płatności', 9600],
    [16, 'in', 'erste', 'Faktura FV/160/2026 — termin płatności', 22400],
    [18, 'out', 'erste', 'Paliwo — karta flotowa (rozliczenie)', 12800],
    [21, 'out', 'erste', 'Składki ZUS', 14870.33],
    [23, 'in', 'pekao', 'Faktura FV/163/2026 — termin płatności', 14800],
    [25, 'out', 'pekao', 'Czynsz bazy transportowej', 7800],
    [27, 'out', 'erste', 'Podatek VAT', 18600],
    [30, 'in', 'erste', 'Faktura FV/166/2026 — termin płatności', 19750],
    [32, 'out', 'erste', 'Paliwo — karta flotowa (rozliczenie)', 12100],
    [36, 'in', 'erste', 'Faktura FV/169/2026 — termin płatności', 16800],
    [38, 'out', 'erste', 'Wynagrodzenia kierowców', 52800],
    [41, 'in', 'pekao', 'Faktura FV/172/2026 — termin płatności', 12300],
    [44, 'out', 'pekao', 'Ubezpieczenie floty — składka', 6450],
    [46, 'in', 'erste', 'Faktura FV/175/2026 — termin płatności', 20500],
    [49, 'out', 'erste', 'Paliwo — karta flotowa (rozliczenie)', 12500],
    [52, 'out', 'erste', 'Składki ZUS', 14870.33],
    [55, 'in', 'pekao', 'Faktura FV/178/2026 — termin płatności', 13900],
    [56, 'out', 'pekao', 'Czynsz bazy transportowej', 7800],
    [58, 'out', 'erste', 'Podatek VAT', 17400],
    [60, 'in', 'erste', 'Faktura FV/181/2026 — termin płatności', 23100],
    [63, 'out', 'erste', 'Paliwo — karta flotowa (rozliczenie)', 12300],
    [67, 'in', 'erste', 'Faktura FV/184/2026 — termin płatności', 17600],
    [69, 'out', 'erste', 'Wynagrodzenia kierowców', 52800],
    [72, 'in', 'pekao', 'Faktura FV/187/2026 — termin płatności', 10800],
    [76, 'in', 'erste', 'Faktura FV/190/2026 — termin płatności', 19200],
    [77, 'out', 'erste', 'Paliwo — karta flotowa (rozliczenie)', 12600],
    [81, 'out', 'erste', 'Składki ZUS', 14870.33],
    [83, 'in', 'pekao', 'Faktura FV/193/2026 — termin płatności', 15400],
    [86, 'out', 'pekao', 'Czynsz bazy transportowej', 7800],
    [87, 'out', 'erste', 'Podatek VAT', 16900]
  ];

  // rejestr zobowiązań
  var OBLIGATIONS = [
    { id: 'L1', kind: 'Leasing', name: 'Leasing ciągnika siodłowego (umowa L/2024/018)', lender: 'Leasingodawca A (przykład)', account: 'erste', amount: 7850.00, day: 10, match: 'LEASING L/2024/018' },
    { id: 'L2', kind: 'Leasing', name: 'Leasing naczepy chłodniczej (umowa L/2025/044)', lender: 'Leasingodawca A (przykład)', account: 'erste', amount: 4320.00, day: 15, match: 'LEASING L/2025/044' },
    { id: 'L3', kind: 'Leasing', name: 'Leasing samochodu dostawczego (umowa L/2025/091)', lender: 'Leasingodawca B (przykład)', account: 'pekao', amount: 2980.00, day: 20, match: 'LEASING L/2025/091' },
    { id: 'K1', kind: 'Kredyt', name: 'Kredyt inwestycyjny na rozbudowę floty', lender: 'Bank (przykład)', account: 'erste', amount: 12400.00, day: 5, match: 'RATA KREDYTU K/INV' },
    { id: 'P1', kind: 'Pożyczka', name: 'Pożyczka obrotowa', lender: 'Pożyczkodawca (przykład)', account: 'pekao', amount: 5600.00, day: 25, match: 'RATA POZYCZKI P/OBR' }
  ];

  // ---------- stan ----------
  function defaultState() {
    return { threshold: 150000, role: 'owner', view: 'week', imported: [], manual: [], links: {}, edits: {} };
  }
  var state = load();
  function load() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (raw) return Object.assign(defaultState(), JSON.parse(raw));
    } catch (e) { /* brak dostępu do localStorage — działamy w pamięci */ }
    return defaultState();
  }
  function save() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) { /* ignoruj */ }
  }

  // ---------- model ----------
  function obligations() {
    return OBLIGATIONS.map(function (o) {
      var e = state.edits[o.id];
      return Object.assign({}, o, e ? { amount: e.amount } : {});
    });
  }

  // harmonogram rat: od miesiąca początku historii do końca horyzontu prognozy
  function installments() {
    var list = [];
    var start = addMonths(fromOffset(OPENING_OFFSET), 0);
    var end = addDays(mondayOf(TODAY), WEEKS * 7 - 1);
    obligations().forEach(function (o) {
      var m = new Date(start.getFullYear(), start.getMonth(), 1);
      while (m <= end) {
        var due = monthDay(m.getFullYear(), m.getMonth(), o.day);
        if (due >= fromOffset(OPENING_OFFSET) && due <= addDays(end, 5)) {
          list.push({
            id: o.id + '-' + due.getFullYear() + '-' + String(due.getMonth() + 1).padStart(2, '0'),
            oblId: o.id, obl: o, due: due, amount: o.amount, account: o.account
          });
        }
        m = addMonths(m, 1);
      }
    });
    return list;
  }

  /* Raty z terminem wcześniejszym niż dziś są zapłacone: trafiają do historii jako transakcje
     (opis zawiera numer umowy) i są parowane automatycznie. Przykładowy wyciąg CSV zawiera płatności
     przed terminem, które po imporcie rozliczają najbliższe nadchodzące raty. */
  function settledHistory(existing) {
    var out = [];
    installments().forEach(function (r) {
      if (r.due < TODAY && diffDays(r.due, TODAY) >= OPENING_OFFSET) {
        out.push({ id: 'hist-' + r.id, date: r.due, account: r.account, desc: r.obl.match + ' — rata ' + fmtShort(r.due), party: r.obl.lender, amount: -r.amount, source: 'historia' });
      }
    });
    return out;
  }

  function transactions() {
    var txs = SEED_TX.map(function (t, i) {
      return { id: 'seed-' + i, date: fromOffset(t[0]), account: t[1], desc: t[2], party: t[3], amount: t[4], source: 'historia' };
    });
    settledHistory(txs).forEach(function (t) { txs.push(t); });
    state.imported.forEach(function (t) {
      txs.push({ id: t.id, date: parseIso(t.date), account: t.account, desc: t.desc, party: t.party, amount: t.amount, source: 'import', settles: t.settles || null });
    });
    txs.sort(function (a, b) { return a.date - b.date || a.id.localeCompare(b.id); });
    return txs;
  }

  /* PAROWANIE RAT Z TRANSAKCJAMI
     1) ręczne powiązania (state.links) mają pierwszeństwo,
     2) automatycznie: transakcja wychodząca z tego samego konta, której opis zawiera numer umowy,
        o kwocie zgodnej z ratą (±1 zł) i dacie w oknie ±10 dni od terminu raty.
     Każda transakcja może rozliczyć tylko jedną ratę. */
  function pairInstallments(rates, txs) {
    var used = {};
    var txById = {};
    txs.forEach(function (t) { txById[t.id] = t; });
    rates.forEach(function (r) { r.tx = null; r.linkType = null; });
    rates.forEach(function (r) {
      var manual = state.links[r.id];
      if (manual && txById[manual] && !used[manual]) { r.tx = txById[manual]; r.linkType = 'ręczne'; used[manual] = true; }
      if (manual === 'none') r.linkType = 'odłączone';
    });
    // 2) automatycznie po numerze umowy w opisie
    rates.forEach(function (r) {
      if (r.tx || r.linkType === 'odłączone') return;
      var best = null, bestDist = Infinity;
      txs.forEach(function (t) {
        if (used[t.id] || t.amount >= 0 || t.account !== r.account) return;
        if (String(t.desc).toUpperCase().indexOf(r.obl.match) < 0) return;
        if (Math.abs(Math.abs(t.amount) - r.amount) > 1) return;
        var dist = Math.abs(diffDays(t.date, r.due));
        if (dist <= 10 && dist < bestDist) { best = t; bestDist = dist; }
      });
      if (best) { r.tx = best; r.linkType = 'automatyczne'; used[best.id] = true; }
    });
    // po parowaniu automatycznym: jawne wskazanie w wyciągu trafia do najbliższej jeszcze NIEROZLICZONEJ raty
    // 3) jawne wskazanie w wyciągu (kolumna „rozlicza_zobowiazanie”): transakcja rozlicza najbliższą
    //    nierozliczoną ratę wskazanego zobowiązania, o ile kwota się zgadza (±1 zł)
    rates.forEach(function (r) {
      if (r.tx || r.linkType === 'odłączone') return;
      var t = txs.find(function (t) { return !used[t.id] && t.settles === r.oblId && t.amount < 0 && Math.abs(Math.abs(t.amount) - r.amount) <= 1; });
      if (t) { r.tx = t; r.linkType = 'wskazane w wyciągu'; used[t.id] = true; }
    });
    var byTx = {};
    rates.forEach(function (r) { if (r.tx) byTx[r.tx.id] = r; });
    return byTx;
  }

  function plannedItems() {
    var items = SEED_PLAN.map(function (p, i) {
      return { id: 'plan-' + i, date: fromOffset(p[0]), type: p[1], account: p[2], desc: p[3], amount: p[4], manual: false };
    });
    state.manual.forEach(function (p) {
      items.push({ id: p.id, date: parseIso(p.date), type: p.type, account: p.account, desc: p.desc, amount: p.amount, manual: true });
    });
    return items;
  }

  function buildModel() {
    var txs = transactions();
    var rates = installments();
    var rateByTx = pairInstallments(rates, txs);
    var plans = plannedItems();

    // salda kont = saldo otwarcia + wszystkie wykonane transakcje
    var balances = { erste: ACCOUNTS.erste.opening, pekao: ACCOUNTS.pekao.opening };
    txs.forEach(function (t) { balances[t.account] = round2(balances[t.account] + t.amount); });
    var total = round2(balances.erste + balances.pekao);

    // przyszłe przepływy planu
    var flows = []; // {date, amount(+/-), kind:'plan'|'rata', ref}
    plans.forEach(function (p) {
      flows.push({ date: p.date, amount: p.type === 'in' ? p.amount : -p.amount, kind: 'plan', ref: p });
    });
    rates.forEach(function (r) {
      // KLUCZOWE: rata powiązana z transakcją bankową NIE trafia do planu — jest już w wykonaniu (liczona raz)
      if (r.tx) return;
      if (r.due > addDays(mondayOf(TODAY), WEEKS * 7 - 1)) return;
      flows.push({ date: r.due, amount: -r.amount, kind: 'rata', ref: r });
    });

    // kubełki dzienne od poniedziałku bieżącego tygodnia przez 13 tygodni
    var start = mondayOf(TODAY);
    var days = [];
    for (var i = 0; i < WEEKS * 7; i++) {
      days.push({ date: addDays(start, i), inExec: 0, outExec: 0, inPlan: 0, outPlan: 0 });
    }
    var end = days[days.length - 1].date;
    function idx(d) { var k = diffDays(d, start); return k >= 0 && k < days.length ? k : -1; }

    // saldo na początek okresu prognozy = saldo otwarcia + transakcje przed poniedziałkiem
    var opening = ACCOUNTS.erste.opening + ACCOUNTS.pekao.opening;
    txs.forEach(function (t) {
      if (t.date < start) { opening += t.amount; return; }
      var k = idx(t.date);
      if (k < 0) return;
      if (t.amount >= 0) days[k].inExec += t.amount; else days[k].outExec += -t.amount;
    });
    flows.forEach(function (f) {
      if (f.date > end) return;
      var eff = f.date < TODAY ? TODAY : f.date; // zaległe, nierozliczone plany liczymy od dziś
      var k = idx(eff);
      if (k < 0) return;
      if (f.amount >= 0) days[k].inPlan += f.amount; else days[k].outPlan += -f.amount;
    });
    var bal = opening;
    days.forEach(function (d) {
      d.net = d.inExec - d.outExec + d.inPlan - d.outPlan;
      bal += d.net;
      d.endBal = round2(bal);
      d.past = d.date < TODAY;
    });

    var weeks = [];
    for (var w = 0; w < WEEKS; w++) {
      var slice = days.slice(w * 7, w * 7 + 7);
      var agg = { from: slice[0].date, to: slice[6].date, inExec: 0, outExec: 0, inPlan: 0, outPlan: 0 };
      slice.forEach(function (d) { agg.inExec += d.inExec; agg.outExec += d.outExec; agg.inPlan += d.inPlan; agg.outPlan += d.outPlan; });
      agg.net = agg.inExec - agg.outExec + agg.inPlan - agg.outPlan;
      agg.endBal = slice[6].endBal;
      agg.nr = w + 1;
      weeks.push(agg);
    }

    return { txs: txs, rates: rates, rateByTx: rateByTx, plans: plans, flows: flows, balances: balances, total: total, days: days, weeks: weeks, start: start, end: end, opening: opening };
  }

  // ---------- render ----------
  var $ = function (id) { return document.getElementById(id); };
  var chart = null;
  var model = null;

  function render() {
    model = buildModel();
    var isAdmin = state.role === 'admin';
    document.body.classList.toggle('is-admin', isAdmin);
    document.querySelectorAll('.role-btn').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.role === state.role)); });
    $('roleNote').hidden = !isAdmin;
    $('thresholdOwner').hidden = isAdmin;
    $('thresholdAdmin').hidden = !isAdmin;
    if (document.activeElement !== $('thresholdInput')) $('thresholdInput').value = state.threshold;
    document.querySelectorAll('.seg-btn').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.view === state.view)); });

    renderBalances();
    renderAlert();
    renderUpcoming();
    renderChart();
    renderForecastTable();
    renderObligations(isAdmin);
    renderManual();
    renderTransactions();
  }

  function renderBalances() {
    var m = model;
    var minDay = m.days.reduce(function (a, b) { return b.endBal < a.endBal ? b : a; }, m.days[0]);
    var html = '<div class="stat total"><div class="label">Saldo łączne (dziś)</div><div class="value">' + money(m.total) + '</div><div class="sub">wg wykonanych transakcji z wyciągów</div></div>';
    ['erste', 'pekao'].forEach(function (a) {
      html += '<div class="stat"><div class="label">' + ACCOUNTS[a].name + '</div><div class="value">' + money(m.balances[a]) + '</div><div class="sub">saldo otwarcia ' + money0(ACCOUNTS[a].opening) + '</div></div>';
    });
    var low = minDay.endBal < state.threshold;
    html += '<div class="stat' + (low ? ' low' : '') + '"><div class="label">Najniższe saldo w 13 tygodniach</div><div class="value ' + (low ? 'neg' : '') + '">' + money(minDay.endBal) + '</div><div class="sub">' + fmtDate(minDay.date) + ' · próg ' + money0(state.threshold) + '</div></div>';
    $('balanceCards').innerHTML = html;
  }

  function renderAlert() {
    var thr = state.threshold;
    var below = model.days.filter(function (d) { return d.endBal < thr; });
    var box = $('alertBox');
    if (!below.length) {
      box.className = 'alert ok';
      var minDay = model.days.reduce(function (a, b) { return b.endBal < a.endBal ? b : a; }, model.days[0]);
      box.innerHTML = '<strong>Brak alertu.</strong> W ciągu 13 tygodni prognozowane saldo nie spada poniżej progu ' + money(thr) + '. Najniższy poziom: ' + money(minDay.endBal) + ' (' + fmtDate(minDay.date) + ').';
    } else {
      var minD = below.reduce(function (a, b) { return b.endBal < a.endBal ? b : a; }, below[0]);
      box.className = 'alert warn';
      box.innerHTML = '<strong>Alert:</strong> prognozowane saldo spada poniżej progu ' + money(thr) + ' od <strong>' + fmtDate(below[0].date) + '</strong>. Najniższy poziom: <strong>' + money(minD.endBal) + '</strong> (' + fmtDate(minD.date) + '), czyli ' + money(thr - minD.endBal) + ' poniżej progu. Dni poniżej progu: ' + below.length + '.';
    }
  }

  function renderUpcoming() {
    var to = addDays(TODAY, 14);
    var pays = model.flows.filter(function (f) { return f.amount < 0 && (f.date < TODAY || f.date <= to); })
      .sort(function (a, b) { return a.date - b.date; });
    var sum = 0;
    var rows = pays.map(function (f) {
      sum += -f.amount;
      var overdue = f.date < TODAY;
      var desc = f.kind === 'rata' ? f.ref.obl.name : f.ref.desc;
      var acc = f.kind === 'rata' ? f.ref.account : f.ref.account;
      return '<tr><td>' + fmtDate(f.date) + (overdue ? ' <span class="badge overdue">zaległa</span>' : '') + '</td><td>' + esc(desc) + (f.kind === 'rata' ? ' <span class="badge kind">rata</span>' : '') + '</td><td>' + ACCOUNTS[acc].name + '</td><td class="num neg">' + money(-f.amount) + '</td></tr>';
    }).join('');
    $('upcomingTable').querySelector('tbody').innerHTML = rows || '<tr><td colspan="4" class="muted">Brak płatności w ciągu 14 dni.</td></tr>';
    $('upcomingSum').textContent = pays.length + ' poz. · razem ' + money(sum);

    var ins = model.flows.filter(function (f) { return f.amount > 0 && f.date <= to; }).sort(function (a, b) { return a.date - b.date; });
    $('upcomingInflows').innerHTML = ins.map(function (f) {
      return '<li><span>' + fmtShort(f.date) + ' · ' + esc(f.ref.desc) + '</span><span class="amt pos">+' + money(f.amount) + '</span></li>';
    }).join('') || '<li class="muted">Brak planowanych wpływów.</li>';
  }

  function renderChart() {
    var weekly = state.view === 'week';
    var labels, data, futureFrom;
    if (weekly) {
      labels = model.weeks.map(function (w) { return 'T' + w.nr + ' ' + fmtShort(w.from); });
      data = model.weeks.map(function (w) { return w.endBal; });
      futureFrom = 0;
    } else {
      labels = model.days.map(function (d) { return fmtShort(d.date); });
      data = model.days.map(function (d) { return d.endBal; });
    }
    var thr = state.threshold;
    $('chartHint').textContent = weekly
      ? 'Saldo łączne na koniec każdego z 13 tygodni (wykonanie + plan).'
      : 'Saldo łączne na koniec każdego dnia w horyzoncie 13 tygodni (wykonanie + plan).';
    if (typeof Chart === 'undefined') {
      $('chartHint').textContent = 'Nie udało się wczytać biblioteki wykresu (Chart.js z CDN). Tabela prognozy poniżej działa bez niej.';
      return;
    }
    var todayIdx = diffDays(TODAY, model.start);
    var cfg = {
      type: 'line',
      data: {
        labels: labels,
        datasets: [
          {
            label: weekly ? 'Saldo na koniec tygodnia' : 'Saldo na koniec dnia',
            data: data, borderColor: '#1d4468', backgroundColor: 'rgba(29,68,104,.10)', fill: true, tension: 0.25,
            pointRadius: weekly ? 4 : 2, pointBackgroundColor: data.map(function (v) { return v < thr ? '#c0392b' : '#1d4468'; }),
            segment: weekly ? undefined : {
              borderColor: function (ctx) { return ctx.p1DataIndex <= todayIdx ? '#9fb3c8' : '#1d4468'; }
            }
          },
          {
            label: 'Próg alertu', data: labels.map(function () { return thr; }),
            borderColor: '#c0392b', borderDash: [6, 4], pointRadius: 0, borderWidth: 2, fill: false
          }
        ]
      },
      options: {
        responsive: true, maintainAspectRatio: false, animation: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: { position: 'bottom', labels: { boxWidth: 14 } },
          tooltip: { callbacks: { label: function (c) { return c.dataset.label + ': ' + money(c.parsed.y); } } }
        },
        scales: {
          y: { ticks: { callback: function (v) { return money0(v); } } },
          x: { ticks: { maxRotation: 0, autoSkip: true, maxTicksLimit: weekly ? 13 : 14 } }
        }
      }
    };
    if (chart) { chart.destroy(); }
    chart = new Chart($('chart').getContext('2d'), cfg);
  }

  function renderForecastTable() {
    var weekly = state.view === 'week';
    $('periodHead').textContent = weekly ? 'Tydzień' : 'Dzień';
    var thr = state.threshold;
    var rows;
    function cells(r) {
      return '<td class="num">' + (r.inExec ? money(r.inExec) : '—') + '</td><td class="num">' + (r.inPlan ? money(r.inPlan) : '—') + '</td>' +
        '<td class="num">' + (r.outExec ? money(r.outExec) : '—') + '</td><td class="num">' + (r.outPlan ? money(r.outPlan) : '—') + '</td>' +
        '<td class="num ' + (r.net < 0 ? 'neg' : 'pos') + '">' + money(r.net) + '</td>' +
        '<td class="num"><strong>' + money(r.endBal) + '</strong></td>';
    }
    if (weekly) {
      rows = model.weeks.map(function (w) {
        var cls = (w.endBal < thr ? ' below' : '') + (w.nr === 1 ? ' current' : '');
        return '<tr class="' + cls.trim() + '"><td>T' + w.nr + ' · ' + fmtShort(w.from) + '–' + fmtDate(w.to) + '</td>' + cells(w) + '</tr>';
      }).join('');
    } else {
      rows = model.days.map(function (d) {
        var cls = (d.endBal < thr ? ' below' : '') + (diffDays(d.date, TODAY) === 0 ? ' current' : '') + (d.past ? ' past' : '');
        return '<tr class="' + cls.trim() + '"><td>' + DOW[d.date.getDay()] + ' ' + fmtDate(d.date) + '</td>' + cells(d) + '</tr>';
      }).join('');
    }
    $('forecastTable').querySelector('tbody').innerHTML = rows;
  }

  function renderObligations(isAdmin) {
    $('oblEditNote').textContent = isAdmin ? 'Rola Administracja: rejestr tylko do odczytu' : 'Rola Właściciel: można zmienić kwotę raty i ręcznie powiązać lub odłączyć ratę';
    var horizonEnd = model.end;
    var settledCount = 0, plannedSum = 0, settledSum = 0;
    var html = obligations().map(function (o) {
      var rs = model.rates.filter(function (r) { return r.oblId === o.id; });
      var rows = rs.map(function (r) {
        var status;
        if (r.tx) {
          settledCount++; settledSum += r.amount;
          status = '<span class="badge settled">rozliczona — liczona raz</span> <span class="muted">transakcja z ' + fmtDate(r.tx.date) + ' (' + money(r.tx.amount) + ', parowanie ' + r.linkType + ')</span>';
        } else if (r.due < TODAY) {
          status = '<span class="badge overdue">zaległa — w planie od dziś</span>';
          plannedSum += r.amount;
        } else {
          status = '<span class="badge planned">planowana — w prognozie</span>';
          if (r.due <= horizonEnd) plannedSum += r.amount;
        }
        var action = '';
        if (!isAdmin) {
          if (r.tx) action = '<button type="button" class="btn-link" data-unlink="' + r.id + '">Odłącz</button>';
          else {
            var cands = candidateTx(r);
            if (cands.length) {
              action = '<select data-link="' + r.id + '" aria-label="Powiąż ratę z transakcją"><option value="">Powiąż z transakcją…</option>' +
                cands.map(function (t) { return '<option value="' + t.id + '">' + fmtDate(t.date) + ' · ' + esc(t.desc) + ' · ' + money(t.amount) + '</option>'; }).join('') + '</select>';
            }
          }
        }
        return '<tr><td>' + fmtDate(r.due) + '</td><td class="num">' + money(r.amount) + '</td><td>' + status + '</td><td>' + action + '</td></tr>';
      }).join('');
      var edit = isAdmin ? '' :
        '<span class="obl-actions"><label class="muted" for="edit-' + o.id + '">Kwota raty:</label><input type="text" id="edit-' + o.id + '" inputmode="decimal" value="' + o.amount.toFixed(2).replace('.', ',') + '"><button type="button" class="btn btn-secondary" data-edit="' + o.id + '">Zapisz</button></span>';
      return '<div class="obl"><div class="obl-head"><div><div class="obl-title"><span class="badge kind">' + o.kind + '</span> ' + esc(o.name) + '</div>' +
        '<div class="obl-meta">' + esc(o.lender) + ' · ' + ACCOUNTS[o.account].name + ' · rata ' + money(o.amount) + ' · płatna do ' + o.day + '. dnia miesiąca</div></div>' + edit + '</div>' +
        '<div class="table-wrap"><table class="tbl"><thead><tr><th>Termin raty</th><th class="num">Kwota</th><th>Status</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div></div>';
    }).join('');
    $('obligations').innerHTML = html;

    // kontrola braku podwójnego liczenia: suma rat rozliczonych w wykonaniu vs. plan
    $('pairingSummary').innerHTML = '<strong>Kontrola parowania:</strong> raty rozliczone transakcją bankową: <strong>' + settledCount + '</strong> (' + money(settledSum) + ') — ujęte w saldzie jako wykonane wydatki i <u>pominięte</u> w planie. ' +
      'Raty nierozliczone w horyzoncie prognozy: <strong>' + money(plannedSum) + '</strong> — ujęte w planowanych wydatkach. ' +
      'Suma planowanych wydatków z tytułu rat w prognozie: <strong>' + money(plannedRatesInForecast()) + '</strong>.';
  }

  function plannedRatesInForecast() {
    var s = 0;
    model.days.forEach(function () {});
    model.flows.forEach(function (f) {
      if (f.kind !== 'rata') return;
      var eff = f.date < TODAY ? TODAY : f.date;
      if (eff >= model.start && eff <= model.end) s += -f.amount;
    });
    return round2(s);
  }

  function candidateTx(r) {
    var linked = {};
    model.rates.forEach(function (x) { if (x.tx) linked[x.tx.id] = true; });
    return model.txs.filter(function (t) {
      return !linked[t.id] && t.amount < 0 && t.account === r.account && Math.abs(diffDays(t.date, r.due)) <= 10;
    });
  }

  function renderManual() {
    var list = state.manual.slice().sort(function (a, b) { return a.date.localeCompare(b.date); });
    $('manualList').innerHTML = list.map(function (p) {
      return '<li><span>' + fmtDate(parseIso(p.date)) + ' · ' + esc(p.desc) + ' · ' + ACCOUNTS[p.account].name + '</span><span class="amt ' + (p.type === 'in' ? 'pos' : 'neg') + '">' + (p.type === 'in' ? '+' : '−') + money(p.amount) +
        ' <button type="button" class="btn-danger-link" data-del="' + p.id + '">usuń</button></span></li>';
    }).join('') || '<li class="muted">Brak pozycji dodanych ręcznie.</li>';
  }

  function renderTransactions() {
    var rows = model.txs.slice().reverse().map(function (t) {
      var r = model.rateByTx[t.id];
      return '<tr><td>' + fmtDate(t.date) + '</td><td>' + ACCOUNTS[t.account].name + '</td><td>' + esc(t.desc) + (t.source === 'import' ? ' <span class="badge kind">import CSV</span>' : '') + '</td><td>' + esc(t.party || '') + '</td>' +
        '<td class="num ' + (t.amount < 0 ? 'neg' : 'pos') + '">' + money(t.amount) + '</td><td>' + (r ? '<span class="badge settled">rata ' + r.oblId + ' — liczona raz</span>' : '') + '</td></tr>';
    }).join('');
    $('txTable').querySelector('tbody').innerHTML = rows;
    $('txCount').textContent = model.txs.length + ' transakcji · w tym z importu: ' + state.imported.length;
  }

  // ---------- import CSV ----------
  function parseCsv(text) {
    text = text.replace(/^\uFEFF/, '');
    var lines = text.split(/\r?\n/).filter(function (l) { return l.trim() !== ''; });
    if (!lines.length) throw new Error('Plik jest pusty.');
    var sep = (lines[0].match(/;/g) || []).length >= (lines[0].match(/,/g) || []).length ? ';' : ',';
    function split(line) {
      var out = [], cur = '', q = false;
      for (var i = 0; i < line.length; i++) {
        var c = line[i];
        if (c === '"') { if (q && line[i + 1] === '"') { cur += '"'; i++; } else q = !q; }
        else if (c === sep && !q) { out.push(cur); cur = ''; }
        else cur += c;
      }
      out.push(cur);
      return out.map(function (s) { return s.trim(); });
    }
    var header = split(lines[0]).map(function (h) { return h.toLowerCase(); });
    var col = function (names) { for (var i = 0; i < names.length; i++) { var k = header.indexOf(names[i]); if (k >= 0) return k; } return -1; };
    var ci = { date: col(['data', 'data operacji', 'date']), account: col(['konto', 'rachunek', 'account']), desc: col(['opis', 'tytuł', 'tytul', 'opis operacji']), party: col(['kontrahent', 'nadawca/odbiorca', 'odbiorca']), amount: col(['kwota', 'amount']), settles: col(['rozlicza_zobowiazanie']) };
    if (ci.date < 0 || ci.amount < 0) throw new Error('Brak wymaganych kolumn „data” i „kwota”.');
    var rows = [], errors = [];
    for (var i = 1; i < lines.length; i++) {
      var f = split(lines[i]);
      var rawDate = f[ci.date] || '';
      var date = null;
      var m = rawDate.match(/^D([+-]\d+)?$/i);
      if (m) date = fromOffset(m[1] ? parseInt(m[1], 10) : 0);
      else if (/^\d{4}-\d{2}-\d{2}$/.test(rawDate)) date = parseIso(rawDate);
      else if (/^\d{2}\.\d{2}\.\d{4}$/.test(rawDate)) { var p = rawDate.split('.'); date = new Date(+p[2], +p[1] - 1, +p[0]); }
      var amount = parseAmount(f[ci.amount]);
      var accRaw = (ci.account >= 0 ? f[ci.account] : '').toLowerCase();
      var account = accRaw.indexOf('pekao') >= 0 ? 'pekao' : (accRaw.indexOf('erste') >= 0 ? 'erste' : null);
      if (!date || isNaN(date.getTime()) || isNaN(amount) || !account) { errors.push(i + 1); continue; }
      rows.push({ date: iso(date), account: account, desc: ci.desc >= 0 ? f[ci.desc] : '', party: ci.party >= 0 ? f[ci.party] : '', amount: round2(amount), settles: ci.settles >= 0 ? (f[ci.settles] || '').toUpperCase() : '' });
    }
    return { rows: rows, errors: errors };
  }

  function importRows(parsed, label) {
    var existing = {};
    state.imported.forEach(function (t) { existing[t.key] = true; });
    var before = buildModel();
    var settledBefore = before.rates.filter(function (r) { return r.tx; }).length;
    var added = 0, dup = 0;
    parsed.rows.forEach(function (r) {
      var key = [r.date, r.account, r.desc, r.amount.toFixed(2)].join('|');
      if (existing[key]) { dup++; return; }
      existing[key] = true;
      state.imported.push(Object.assign({ id: 'imp-' + Math.random().toString(36).slice(2, 10), key: key }, r));
      added++;
    });
    save();
    render();
    var settledAfter = model.rates.filter(function (r) { return r.tx; }).length;
    var newly = model.rates.filter(function (r) { return r.tx && r.tx.source === 'import'; });
    var box = $('importResult');
    box.innerHTML = '<div class="box"><strong>' + esc(label) + ':</strong> wczytano ' + parsed.rows.length + ' wierszy, dodano ' + added + ' transakcji' +
      (dup ? ', pominięto ' + dup + ' już zaimportowanych (duplikaty)' : '') +
      (parsed.errors.length ? ', błędne wiersze: ' + parsed.errors.join(', ') : '') + '.<br>' +
      'Raty rozliczone przed importem: ' + settledBefore + ', po imporcie: ' + settledAfter + '.' +
      (newly.length ? '<br>Powiązane z importem: ' + newly.map(function (r) { return esc(r.obl.name) + ' (termin ' + fmtDate(r.due) + ') — <span class="badge settled">rozliczona — liczona raz</span>'; }).join('; ') + '.' : '') +
      '</div>';
  }

  function showImportError(msg) {
    $('importResult').innerHTML = '<div class="box err">' + esc(msg) + '</div>';
  }

  // ---------- zdarzenia ----------
  document.querySelectorAll('.role-btn').forEach(function (b) {
    b.addEventListener('click', function () { state.role = b.dataset.role; save(); render(); });
  });
  document.querySelectorAll('.seg-btn').forEach(function (b) {
    b.addEventListener('click', function () { state.view = b.dataset.view; save(); render(); });
  });
  $('thresholdInput').addEventListener('input', function () {
    var v = parseAmount(this.value);
    if (isNaN(v) || v < 0) return;
    state.threshold = v; save();
    renderBalances(); renderAlert(); renderChart(); renderForecastTable();
  });
  $('resetBtn').addEventListener('click', function () {
    state = defaultState();
    try { localStorage.removeItem(STORE_KEY); } catch (e) {}
    $('importResult').innerHTML = '';
    $('planMsg').textContent = '';
    render();
  });
  $('loadSampleBtn').addEventListener('click', function () {
    fetch('przyklad-wyciag.csv').then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.text();
    }).then(function (t) { importRows(parseCsv(t), 'Przykładowy wyciąg'); })
      .catch(function (e) { showImportError('Nie udało się wczytać przykładowego wyciągu: ' + e.message + '. Jeśli otwierasz plik lokalnie (file://), użyj przycisku „Wybierz własny plik CSV”.'); });
  });
  $('fileInput').addEventListener('change', function () {
    var f = this.files && this.files[0];
    if (!f) return;
    var input = this;
    f.text().then(function (t) { importRows(parseCsv(t), f.name); }).catch(function (e) { showImportError('Błąd pliku: ' + e.message); })
      .then(function () { input.value = ''; });
  });
  $('planForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var amount = parseAmount($('planAmount').value);
    var date = $('planDate').value;
    var desc = $('planDesc').value.trim();
    var msg = $('planMsg');
    if (isNaN(amount) || amount <= 0) { msg.className = 'form-msg err'; msg.textContent = 'Podaj kwotę większą od zera.'; return; }
    if (!date) { msg.className = 'form-msg err'; msg.textContent = 'Podaj termin.'; return; }
    if (!desc) { msg.className = 'form-msg err'; msg.textContent = 'Podaj opis.'; return; }
    state.manual.push({ id: 'man-' + Date.now().toString(36), type: $('planType').value, amount: round2(amount), date: date, account: $('planAccount').value, desc: desc });
    save(); render();
    msg.className = 'form-msg ok'; msg.textContent = 'Dodano do prognozy.';
    $('planAmount').value = ''; $('planDesc').value = '';
  });
  $('manualList').addEventListener('click', function (e) {
    var id = e.target && e.target.dataset && e.target.dataset.del;
    if (!id) return;
    state.manual = state.manual.filter(function (p) { return p.id !== id; });
    save(); render();
  });
  $('obligations').addEventListener('click', function (e) {
    var t = e.target;
    if (state.role === 'admin') return;
    if (t.dataset && t.dataset.unlink) { state.links[t.dataset.unlink] = 'none'; save(); render(); }
    if (t.dataset && t.dataset.edit) {
      var inp = $('edit-' + t.dataset.edit);
      var v = parseAmount(inp.value);
      if (isNaN(v) || v <= 0) { inp.focus(); return; }
      state.edits[t.dataset.edit] = { amount: round2(v) };
      save(); render();
    }
  });
  $('obligations').addEventListener('change', function (e) {
    var t = e.target;
    if (state.role === 'admin' || !t.dataset || !t.dataset.link || !t.value) return;
    state.links[t.dataset.link] = t.value;
    save(); render();
  });

  // ---------- start ----------
  $('todayLabel').textContent = 'Dziś: ' + DOW[TODAY.getDay()] + ' ' + fmtDate(TODAY);
  $('planDate').value = iso(addDays(TODAY, 7));
  render();

  // dostęp do modelu dla testów
  window.__demoModel = function () { return buildModel(); };
})();
