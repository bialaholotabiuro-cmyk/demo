// STREFARZ v0.2 — Top-Down Real-Time Post-Apo ARPG (Diablo × STALKER)
(() => {
  'use strict';

  const TILE = window.Sprites.TILE;
  const MAP_W = 64;
  const MAP_H = 64;
  const SAVE_KEY = 'strefarz_arpg_v2_save';

  // ==================== DATA & BALANCE (v0.2) ====================
  const RARITIES = {
    common:    { id: 'common',    namePl: 'Szary',     label: 'Common',    color: '#9ca3af', mult: 1.0,  affixes: [0, 1], passives: 0, order: 0 },
    uncommon:  { id: 'uncommon',  namePl: 'Zielony',   label: 'Uncommon',  color: '#22c55e', mult: 1.25, affixes: [1, 2], passives: 0, order: 1 },
    epic:      { id: 'epic',      namePl: 'Niebieski', label: 'Epic',      color: '#3b82f6', mult: 1.6,  affixes: [2, 3], passives: 0, order: 2 },
    legendary: { id: 'legendary', namePl: 'Złoty',     label: 'Legendary', color: '#eab308', mult: 2.15, affixes: [3, 4], passives: 1, order: 3 },
    godlike:   { id: 'godlike',   namePl: 'Czerwony',  label: 'Godlike',   color: '#ef4444', mult: 2.9,  affixes: [4, 4], passives: 2, order: 4 }
  };

  const DIFFICULTIES = [
    {
      id: 'zwiad', name: 'Zwiad (Normal)', short: 'Zwiad',
      hpMult: 1.0, dmgMult: 1.0, xpMult: 1.0, mobDropChance: 0.18,
      normalWeights:   { common: 78.0, uncommon: 19.5, epic: 2.5,  legendary: 0,    godlike: 0 },
      sideBossWeights: { common: 0,    uncommon: 66.0, epic: 30.0, legendary: 4.0,  godlike: 0 },
      actBossWeights:  { common: 0,    uncommon: 19.5, epic: 70.0, legendary: 10.0, godlike: 0.5 },
      sideBossItems: 1, actBossItems: 2, sideBossChance: 0.80
    },
    {
      id: 'skazenie', name: 'Skażenie (Koszmar)', short: 'Skażenie',
      hpMult: 2.2, dmgMult: 1.7, xpMult: 1.8, mobDropChance: 0.20,
      normalWeights:   { common: 62.0, uncommon: 30.0, epic: 8.0,  legendary: 0,    godlike: 0 },
      sideBossWeights: { common: 0,    uncommon: 36.0, epic: 51.0, legendary: 12.0, godlike: 1.0 },
      actBossWeights:  { common: 0,    uncommon: 0,    epic: 72.0, legendary: 25.0, godlike: 3.0 },
      sideBossItems: 2, actBossItems: 2, sideBossChance: 0.90
    },
    {
      id: 'emisja', name: 'Emisja (Piekło)', short: 'Emisja',
      hpMult: 4.8, dmgMult: 2.9, xpMult: 3.0, mobDropChance: 0.22,
      normalWeights:   { common: 45.0, uncommon: 40.0, epic: 15.0, legendary: 0,    godlike: 0 },
      sideBossWeights: { common: 0,    uncommon: 0,    epic: 72.0, legendary: 23.0, godlike: 5.0 },
      actBossWeights:  { common: 0,    uncommon: 0,    epic: 55.0, legendary: 37.0, godlike: 8.0 },
      sideBossItems: 2, actBossItems: 3, sideBossChance: 1.0
    },
    {
      id: 'jadro', name: 'Jądro Strefy (Inferno)', short: 'Jądro',
      hpMult: 9.5, dmgMult: 4.6, xpMult: 5.0, mobDropChance: 0.22,
      normalWeights:   { common: 30.0, uncommon: 45.0, epic: 25.0, legendary: 0,    godlike: 0 },
      sideBossWeights: { common: 0,    uncommon: 0,    epic: 56.0, legendary: 34.0, godlike: 10.0 },
      actBossWeights:  { common: 0,    uncommon: 0,    epic: 42.0, legendary: 44.0, godlike: 14.0 },
      sideBossItems: 2, actBossItems: 3, sideBossChance: 1.0
    }
  ];

  const ZONES = [
    { id: 0, name: 'Zardzewiałe Bloki',   sub: 'Ruiny osiedla za kordonem',          boss: false },
    { id: 1, name: 'Kanały Chłodnicze',   sub: 'Podziemne tunele z anomaliami',      boss: false },
    { id: 2, name: 'Zajezdnia „Wschód”',  sub: 'Hala transformatorów — Boss Aktu 1', boss: true }
  ];

  const CLASSES = [
    {
      id: 'szturmowiec', name: 'Szturmowiec', color: '#fb923c',
      role: 'Strzelby, ciężki pancerz, DMG skalowany z pancerza',
      baseHp: 155, baseAtk: 21, baseArm: 14, baseCrit: 12, speed: 178, atkCd: 0.42, range: 260,
      skills: [
        { name: 'Ołów z Bliska',    icon: '💥', cd: 3.5, cost: 18, desc: 'Salwa 7 śrucin w stożku (+DMG z pancerza)' },
        { name: 'Pancerne Natarcie',icon: '⚡', cd: 5.5, cost: 22, desc: 'Szarża do przodu, ogłusza i miażdży wrogów' },
        { name: 'Tarcza Kordonu',   icon: '🛡', cd: 9.0, cost: 28, desc: 'Tarcza pochłaniająca obrażenia + impuls' },
        { name: 'Ogień Zaporowy',   icon: '🔥', cd: 12.0,cost: 38, desc: '360° nawałnica ognia wokół bohatera' }
      ]
    },
    {
      id: 'zwiadowca', name: 'Zwiadowca', color: '#4ade80',
      role: 'Snajper, wysokie krytyki, przebicie i uniki',
      baseHp: 118, baseAtk: 26, baseArm: 7, baseCrit: 28, speed: 212, atkCd: 0.46, range: 400,
      skills: [
        { name: 'Strzał w Szczelinę', icon: '🎯', cd: 3.0, cost: 16, desc: 'Przebijający pocisk snajperski (wysoki kryt)' },
        { name: 'Znak Łowcy',         icon: '👁', cd: 6.0, cost: 20, desc: 'Oznacza pobliskich wrogów (+30% DMG, kradzież HP)' },
        { name: 'Cień Zgliszczy',     icon: '💨', cd: 7.0, cost: 22, desc: 'Odskok + 2.5s kamuflażu i boost szybkości' },
        { name: 'Seria Przebijająca', icon: '⚔', cd: 11.0,cost: 35, desc: '5 ultraszybkich strzałów przebijających' }
      ]
    },
    {
      id: 'technik', name: 'Technik', color: '#facc15',
      role: 'Wieżyczki, miny EMP, drony i wsparcie sprzętu',
      baseHp: 132, baseAtk: 19, baseArm: 11, baseCrit: 14, speed: 188, atkCd: 0.32, range: 310,
      skills: [
        { name: 'Wieżyczka MK-I',      icon: '🔫', cd: 6.5, cost: 24, desc: 'Stawia automatyczną wieżyczkę na 14s' },
        { name: 'Mina EMP',            icon: '💣', cd: 5.0, cost: 20, desc: 'Wybucha falą EMP i ogłusza hordę' },
        { name: 'Dron Zwiadowczy',     icon: '🛸', cd: 9.0, cost: 26, desc: 'Dron osłaniający + naprawa pancerza' },
        { name: 'Przeciążenie Obwodu', icon: '⚡', cd: 12.5,cost: 38, desc: 'Masowe wyładowanie EMP we wszystkich w zasięgu' }
      ]
    },
    {
      id: 'anomalista', name: 'Anomalista', color: '#c084fc',
      role: 'Artefakty, AoE i bonus mocy z napromieniowania',
      baseHp: 122, baseAtk: 23, baseArm: 8, baseCrit: 18, speed: 195, atkCd: 0.36, range: 330,
      skills: [
        { name: 'Wyładowanie Elektro', icon: '⚡', cd: 3.2, cost: 18, desc: 'Łańcuch błyskawic skaczący między 5 wrogami' },
        { name: 'Fala Grawitacyjna',   icon: '🌀', cd: 5.5, cost: 22, desc: 'Odrzuca i miażdży wrogów falą kinetyczną' },
        { name: 'Płaszcz Izotopowy',   icon: '☢', cd: 8.5, cost: 25, desc: 'Tarcza + ładuje radiację (+DMG)' },
        { name: 'Rozbłysk Emisji',     icon: '☄', cd: 13.0,cost: 42, desc: 'Potężna nova Emisji skalowana z radiacją' }
      ]
    },
    {
      id: 'chemik', name: 'Chemik', color: '#a3e635',
      role: 'Kwas/trucizny DoT i samoleczenie z obrażeń',
      baseHp: 136, baseAtk: 20, baseArm: 10, baseCrit: 15, speed: 192, atkCd: 0.35, range: 295,
      skills: [
        { name: 'Kwasowy Rozpylacz',   icon: '🧪', cd: 3.0, cost: 16, desc: 'Kwasowy stożek nakładający truciznę' },
        { name: 'Chmura Skażenia',     icon: '☁', cd: 6.0, cost: 24, desc: 'Toksyczna strefa na ziemi zadająca DoT' },
        { name: 'Zastrzyk Stymulantu', icon: '💉', cd: 8.5, cost: 22, desc: 'Natychmiastowe leczenie + przyspieszenie' },
        { name: 'Katalizator Toksyn',  icon: '☣', cd: 12.0,cost: 36, desc: 'Detonuje trucizny na wszystkich wrogach + leczy' }
      ]
    }
  ];

  const ITEM_BASES = {
    common:    { weapon: 'Zardzewiały Dwurur',      armor: 'Płaszcz Zwiadowcy',          artifact: 'Odłamek Kwarcu' },
    uncommon:  { weapon: 'Strzelba Kordonu',        armor: 'Kombinezon „Świt”',          artifact: 'Bursztyn Radiacyjny' },
    epic:      { weapon: 'Karabin „Sokolnik”',      armor: 'Egzoszkielet Serii 3',       artifact: 'Serce Elektro' },
    legendary: { weapon: '„Gromowładny” MK-IV',     armor: 'Pancerz Likwidatora „Młot”', artifact: 'Łza Emisji' },
    godlike:   { weapon: '„Kataklizm” (Prot. 00)',  armor: 'Skafander Jądra „Kronsztad”',artifact: 'Krwawy Rdzeń Anomalii' }
  };

  const PREFIXES = ['Wzmocniony', 'Skażony', 'Precyzyjny', 'Izotopowy', 'Kordonowy', 'Anomalny'];
  const SUFFIXES = ['Przebicia', 'Ocalałego', 'Emisji', 'Łowcy', 'Wysokiego Napięcia', 'Jądra'];
  const PASSIVES = [
    '+12% kradzieży życia przy trafieniu krytycznym',
    'Co 5. atak wyzwala wyładowanie Elektro AoE',
    '+18% obrażeń przeciwko Bossom i Side Bossom',
    'Zabójstwo przywraca 8% HP i 12 Energii',
    'Tarcza awaryjna przy spadku poniżej 30% HP',
    'Pociski mają 25% szans na nałożenie kwasu'
  ];

  const SIDE_BOSSES = [
    { kind: 'rzeznik', name: 'Rzeźnik z Kotłowni', hp: 310, dmg: 22, spd: 112, radius: 24, range: 44, ranged: false },
    { kind: 'wezel',   name: 'Węzeł-09',           hp: 290, dmg: 19, spd: 102, radius: 24, range: 260, ranged: true },
    { kind: 'widmo',   name: 'Widmo Torowiska',    hp: 265, dmg: 21, spd: 138, radius: 22, range: 210, ranged: true }
  ];
  const SIDE_AFFIXES = ['Napromieniowany', 'Pancerny', 'Furia', 'Regeneracja', 'Wampiryzm', 'Anomalia EMP'];

  // ==================== WEB AUDIO SYNTH ====================
  const SFX = (() => {
    let ctx = null;
    let muted = false;
    function ensure() {
      if (muted) return null;
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) ctx = new AC();
      }
      if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
      return ctx;
    }
    function tone(freq, dur, type = 'triangle', vol = 0.08, endFreq = null) {
      const c = ensure();
      if (!c) return;
      const now = c.currentTime;
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + dur);
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(now);
      osc.stop(now + dur);
    }
    return {
      toggle() { muted = !muted; return muted; },
      isMuted() { return muted; },
      shoot(cls) {
        if (cls === 'szturmowiec') tone(140, 0.11, 'sawtooth', 0.09, 42);
        else if (cls === 'zwiadowca') tone(620, 0.12, 'square', 0.06, 120);
        else if (cls === 'anomalista') tone(480, 0.10, 'sine', 0.07, 760);
        else if (cls === 'chemik') tone(260, 0.09, 'triangle', 0.07, 150);
        else tone(340, 0.08, 'square', 0.05, 160);
      },
      hit(crit) { tone(crit ? 520 : 190, crit ? 0.12 : 0.06, crit ? 'sawtooth' : 'triangle', crit ? 0.08 : 0.04, 70); },
      skill() { tone(320, 0.18, 'sawtooth', 0.08, 680); },
      explode() { tone(95, 0.28, 'sawtooth', 0.12, 24); },
      loot(rarity) {
        if (rarity === 'godlike') {
          tone(523, 0.35, 'sine', 0.12); setTimeout(() => tone(659, 0.35, 'sine', 0.12), 90); setTimeout(() => tone(1046, 0.55, 'triangle', 0.14), 190);
        } else if (rarity === 'legendary') {
          tone(440, 0.28, 'triangle', 0.11); setTimeout(() => tone(660, 0.38, 'triangle', 0.11), 110);
        } else if (rarity === 'epic') {
          tone(587, 0.22, 'sine', 0.08, 880);
        } else {
          tone(420, 0.09, 'sine', 0.05, 520);
        }
      },
      levelUp() {
        tone(392, 0.2, 'triangle', 0.1);
        setTimeout(() => tone(523, 0.22, 'triangle', 0.1), 110);
        setTimeout(() => tone(659, 0.35, 'triangle', 0.11), 220);
      }
    };
  })();

  // ==================== GAME STATE ====================
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const miniCanvas = document.getElementById('minimapCanvas');
  const miniCtx = miniCanvas.getContext('2d');

  let W = window.innerWidth;
  let H = window.innerHeight;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  function resize() {
    W = window.innerWidth;
    H = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(W * dpr);
    canvas.height = Math.floor(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener('resize', resize);
  resize();

  let state = null; // Active run + persistent hero state
  let map = null;   // Current floor map & entities
  let paused = true;
  let running = false;
  let lastTime = 0;
  let gameTime = 0;
  let selectedClassId = 'szturmowiec';
  let selectedMode = 'solo';
  let selectedDiffIdx = 0;
  let selectedBagItemId = null;
  let bannerTimer = 0;
  let toastTimer = 0;
  let screenShake = 0;

  // Input state
  const keys = {};
  const mouse = { x: W / 2, y: H / 2, down: false, active: false };
  let attackHeld = false;
  const joy = { active: false, id: null, startX: 0, startY: 0, curX: 0, curY: 0, dx: 0, dy: 0 };

  // ==================== LOOT GENERATOR ====================
  function rollWeighted(weights) {
    let total = 0;
    for (const k in weights) total += weights[k];
    let r = Math.random() * total;
    for (const k in weights) {
      r -= weights[k];
      if (r <= 0) return k;
    }
    return 'common';
  }

  function generateItem(sourceType, diffIdx, heroLvl) {
    const diff = DIFFICULTIES[diffIdx] || DIFFICULTIES[0];
    let weights = diff.normalWeights;
    if (sourceType === 'side_boss') weights = diff.sideBossWeights;
    else if (sourceType === 'act_boss') weights = diff.actBossWeights;

    let rarityId = rollWeighted(weights);
    // HARD SAFETY RULE: Non-bosses can NEVER drop Legendary or Godlike!
    if (sourceType !== 'side_boss' && sourceType !== 'act_boss') {
      if (rarityId === 'legendary' || rarityId === 'godlike') rarityId = 'epic';
    }

    const rInfo = RARITIES[rarityId];
    const slots = ['weapon', 'armor', 'artifact'];
    const slot = slots[Math.floor(Math.random() * slots.length)];
    const baseName = ITEM_BASES[rarityId][slot];

    const lvlScale = 1 + (heroLvl - 1) * 0.14 + diffIdx * 0.35;
    const m = rInfo.mult * lvlScale;

    let name = baseName;
    if (rInfo.order >= 1 && Math.random() < 0.75) {
      name = PREFIXES[Math.floor(Math.random() * PREFIXES.length)] + ' ' + name;
    }
    if (rInfo.order >= 2 && Math.random() < 0.75) {
      name = name + ' ' + SUFFIXES[Math.floor(Math.random() * SUFFIXES.length)];
    }

    const stats = { atk: 0, arm: 0, hp: 0, crit: 0, spd: 0 };
    if (slot === 'weapon') {
      stats.atk = Math.round((8 + Math.random() * 5) * m);
      stats.crit = Math.round((1 + Math.random() * 3) * rInfo.mult);
    } else if (slot === 'armor') {
      stats.arm = Math.round((4 + Math.random() * 3) * m);
      stats.hp = Math.round((22 + Math.random() * 14) * m);
    } else {
      stats.atk = Math.round((4 + Math.random() * 3) * m);
      stats.hp = Math.round((14 + Math.random() * 10) * m);
      stats.crit = Math.round((2 + Math.random() * 3) * rInfo.mult);
    }

    // Extra affixes based on rarity
    const affixCount = rInfo.affixes[0] + Math.floor(Math.random() * (rInfo.affixes[1] - rInfo.affixes[0] + 1));
    const statKeys = ['atk', 'arm', 'hp', 'crit', 'spd'];
    for (let i = 0; i < affixCount; i++) {
      const k = statKeys[Math.floor(Math.random() * statKeys.length)];
      if (k === 'hp') stats.hp += Math.round((10 + Math.random() * 8) * m * 0.6);
      else if (k === 'atk') stats.atk += Math.round((3 + Math.random() * 3) * m * 0.55);
      else if (k === 'arm') stats.arm += Math.round((2 + Math.random() * 2) * m * 0.55);
      else if (k === 'crit') stats.crit += Math.round(1 + Math.random() * 2.5 * rInfo.mult);
      else if (k === 'spd') stats.spd += Math.round(4 + Math.random() * 6 * rInfo.mult);
    }

    const passives = [];
    for (let p = 0; p < rInfo.passives; p++) {
      const cand = PASSIVES[Math.floor(Math.random() * PASSIVES.length)];
      if (!passives.includes(cand)) passives.push(cand);
    }

    return {
      id: 'it_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6),
      name,
      slot,
      rarity: rarityId,
      rarityPl: rInfo.namePl,
      color: rInfo.color,
      stats,
      passives,
      value: Math.round(14 * rInfo.mult * lvlScale)
    };
  }

  // ==================== HERO STATS ====================
  function getClassDef(id) {
    return CLASSES.find(c => c.id === id) || CLASSES[0];
  }

  function calcHeroStats(s) {
    const cls = getClassDef(s.classId);
    const lvl = s.level;
    let maxHp = cls.baseHp + (lvl - 1) * 18;
    let atk = cls.baseAtk + (lvl - 1) * 3.5;
    let arm = cls.baseArm + (lvl - 1) * 1.4;
    let crit = cls.baseCrit;
    let spd = cls.speed;

    for (const slot of ['weapon', 'armor', 'artifact']) {
      const it = s.equipped[slot];
      if (!it) continue;
      maxHp += it.stats.hp || 0;
      atk += it.stats.atk || 0;
      arm += it.stats.arm || 0;
      crit += it.stats.crit || 0;
      spd += it.stats.spd || 0;
    }

    // Szturmowiec passive: armor scales damage
    if (s.classId === 'szturmowiec') atk += arm * 0.45;
    // Solo mode gives slight self-sustain/damage balance
    if (s.mode === 'solo') atk *= 1.06;

    return {
      maxHp: Math.round(maxHp),
      atk: Math.round(atk),
      arm: Math.round(arm),
      crit: Math.min(75, Math.round(crit)),
      spd: Math.min(310, Math.round(spd)),
      atkCd: cls.atkCd,
      range: cls.range
    };
  }

  // ==================== PROCEDURAL 64x64 DUNGEON GENERATOR ====================
  function generateFloor(zoneIdx, diffIdx) {
    const diff = DIFFICULTIES[diffIdx] || DIFFICULTIES[0];
    const grid = Array.from({ length: MAP_H }, () => new Uint8Array(MAP_W)); // 0=wall, 1=floor, 2=pillar
    const floorVar = Array.from({ length: MAP_H }, () => new Uint8Array(MAP_W));
    const explored = Array.from({ length: MAP_H }, () => new Uint8Array(MAP_W));

    const rooms = [];
    const targetRooms = 15 + Math.floor(Math.random() * 4); // 15–18 rooms

    for (let attempt = 0; attempt < 260 && rooms.length < targetRooms; attempt++) {
      const rw = 5 + Math.floor(Math.random() * 6); // 5..10
      const rh = 5 + Math.floor(Math.random() * 5); // 5..9
      const rx = 2 + Math.floor(Math.random() * (MAP_W - rw - 4));
      const ry = 2 + Math.floor(Math.random() * (MAP_H - rh - 4));

      let overlap = false;
      for (const r of rooms) {
        if (rx < r.x + r.w + 2 && rx + rw + 2 > r.x && ry < r.y + r.h + 2 && ry + rh + 2 > r.y) {
          overlap = true;
          break;
        }
      }
      if (overlap) continue;

      const room = {
        x: rx, y: ry, w: rw, h: rh,
        cx: Math.floor(rx + rw / 2),
        cy: Math.floor(ry + rh / 2),
        type: 'combat'
      };
      rooms.push(room);

      for (let y = ry; y < ry + rh; y++) {
        for (let x = rx; x < rx + rw; x++) {
          grid[y][x] = 1;
          floorVar[y][x] = Math.floor(Math.random() * 6);
        }
      }
    }

    // Connect rooms with wide 3-tile corridors (MST-like chain + extra loops for Diablo feel)
    function carveCorridor(x1, y1, x2, y2) {
      let cx = x1, cy = y1;
      const horizFirst = Math.random() < 0.5;
      const carveBrush = (bx, by) => {
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const nx = bx + dx, ny = by + dy;
            if (nx > 1 && nx < MAP_W - 2 && ny > 1 && ny < MAP_H - 2) {
              grid[ny][nx] = 1;
              if (floorVar[ny][nx] === 0) floorVar[ny][nx] = Math.floor(Math.random() * 6);
            }
          }
        }
      };
      if (horizFirst) {
        while (cx !== x2) { carveBrush(cx, cy); cx += cx < x2 ? 1 : -1; }
        while (cy !== y2) { carveBrush(cx, cy); cy += cy < y2 ? 1 : -1; }
      } else {
        while (cy !== y2) { carveBrush(cx, cy); cy += cy < y2 ? 1 : -1; }
        while (cx !== x2) { carveBrush(cx, cy); cx += cx < x2 ? 1 : -1; }
      }
      carveBrush(x2, y2);
    }

    for (let i = 1; i < rooms.length; i++) {
      // Connect to nearest already-connected room
      let best = 0, bestD = Infinity;
      for (let j = 0; j < i; j++) {
        const d = Math.hypot(rooms[i].cx - rooms[j].cx, rooms[i].cy - rooms[j].cy);
        if (d < bestD) { bestD = d; best = j; }
      }
      carveCorridor(rooms[i].cx, rooms[i].cy, rooms[best].cx, rooms[best].cy);
    }
    // Add 3 extra loop corridors so exploration feels open
    for (let k = 0; k < 3 && rooms.length > 4; k++) {
      const a = rooms[Math.floor(Math.random() * rooms.length)];
      const b = rooms[Math.floor(Math.random() * rooms.length)];
      if (a !== b) carveCorridor(a.cx, a.cy, b.cx, b.cy);
    }

    // Assign special rooms by distance from start room (rooms[0])
    const startRoom = rooms[0];
    startRoom.type = 'start';

    const byDist = rooms.slice(1).sort((a, b) =>
      Math.hypot(b.cx - startRoom.cx, b.cy - startRoom.cy) - Math.hypot(a.cx - startRoom.cx, a.cy - startRoom.cy)
    );

    const exitRoom = byDist[0];
    exitRoom.type = zoneIdx === 2 ? 'act_boss' : 'exit';

    let sideBossRoom = null;
    if (byDist[1] && Math.random() <= diff.sideBossChance) {
      sideBossRoom = byDist[1];
      sideBossRoom.type = 'side_boss';
    }

    const shrineRoom = byDist[Math.floor(byDist.length * 0.5)] || null;
    if (shrineRoom && shrineRoom.type === 'combat') shrineRoom.type = 'shrine';

    const stashRoom = byDist[2] || null;
    if (stashRoom && stashRoom.type === 'combat') stashRoom.type = 'stash';

    // Add cover pillars in larger combat rooms
    for (const r of rooms) {
      if (r.type === 'combat' && r.w >= 7 && r.h >= 7) {
        const px = r.x + 2, py = r.y + 2;
        const px2 = r.x + r.w - 3, py2 = r.y + r.h - 3;
        grid[py][px] = 2;
        grid[py2][px2] = 2;
      }
    }

    // Populate props: barrels, anomalies, campfires, secret stash, exit portal
    const barrels = [];
    const anomalies = [];
    const chests = [];
    const shrines = [];

    for (const r of rooms) {
      if (r.type === 'start') continue;
      if (r.type === 'shrine') {
        shrines.push({ x: (r.cx + 0.5) * TILE, y: (r.cy + 0.5) * TILE, used: false });
      }
      if (r.type === 'stash') {
        chests.push({ x: (r.cx + 0.5) * TILE, y: (r.cy + 0.5) * TILE, opened: false });
      }
      // 2-3 destructible barrels per room
      const bCount = 1 + Math.floor(Math.random() * 3);
      for (let i = 0; i < bCount; i++) {
        const bx = (r.x + 1 + Math.random() * (r.w - 2)) * TILE;
        const by = (r.y + 1 + Math.random() * (r.h - 2)) * TILE;
        barrels.push({
          x: bx, y: by, hp: 25, maxHp: 25,
          explosive: Math.random() < 0.42
        });
      }
      // Anomaly hazard in some rooms
      if (r.type === 'combat' && Math.random() < 0.35) {
        anomalies.push({
          x: (r.x + 1.5 + Math.random() * (r.w - 3)) * TILE,
          y: (r.y + 1.5 + Math.random() * (r.h - 3)) * TILE,
          radius: 34 + Math.random() * 14,
          kind: zoneIdx === 1 ? 'acid' : zoneIdx === 2 ? 'fire' : 'electro',
          pulse: Math.random() * 6
        });
      }
    }

    // Populate HORDES of enemies (18–24 packs, 3–5 mobs each = ~60–85 enemies!)
    const enemies = [];
    const mobTemplates = [
      { kind: 'ogar',    name: 'Ślepy Ogar',          hp: 58,  dmg: 11, spd: 146, radius: 13, range: 32,  ranged: false, xp: 18 },
      { kind: 'maruder', name: 'Maruder Kordonu',     hp: 74,  dmg: 13, spd: 108, radius: 14, range: 235, ranged: true,  xp: 22 },
      { kind: 'monter',  name: 'Zainfekowany Monter', hp: 118, dmg: 17, spd: 90,  radius: 17, range: 38,  ranged: false, xp: 28 },
      { kind: 'skoczek', name: 'Skoczek Anomalii',    hp: 82,  dmg: 15, spd: 132, radius: 14, range: 190, ranged: true,  xp: 26 }
    ];

    const zoneScale = 1 + zoneIdx * 0.28;
    let idSeq = 1;

    function spawnMob(tpl, x, y, extra = {}) {
      const hp = Math.round(tpl.hp * zoneScale * diff.hpMult * (extra.hpBonus || 1));
      const dmg = Math.round(tpl.dmg * zoneScale * diff.dmgMult * (extra.dmgBonus || 1));
      enemies.push({
        id: idSeq++,
        kind: tpl.kind,
        name: tpl.name,
        x, y,
        hp, maxHp: hp,
        dmg,
        spd: tpl.spd,
        radius: tpl.radius,
        range: tpl.range,
        ranged: tpl.ranged,
        xp: Math.round((tpl.xp || 90) * zoneScale * diff.xpMult),
        angle: Math.random() * Math.PI * 2,
        atkTimer: 0.4 + Math.random() * 0.6,
        hitFlash: 0,
        poisonTimer: 0,
        poisonDps: 0,
        markedTimer: 0,
        stunTimer: 0,
        seed: Math.random() * 10,
        isSideBoss: !!extra.isSideBoss,
        isBoss: !!extra.isBoss,
        affix: extra.affix || '',
        specialCd: 3.5,
        aggro: false
      });
    }

    for (const r of rooms) {
      if (r.type === 'start' || r.type === 'shrine') continue;
      const packs = r.type === 'combat' ? (1 + (r.w * r.h > 42 ? 1 : 0)) : 1;
      for (let p = 0; p < packs; p++) {
        const count = 3 + Math.floor(Math.random() * 3); // 3..5 per pack
        for (let i = 0; i < count; i++) {
          const tpl = mobTemplates[Math.floor(Math.random() * mobTemplates.length)];
          const ex = (r.x + 1 + Math.random() * (r.w - 2)) * TILE;
          const ey = (r.y + 1 + Math.random() * (r.h - 2)) * TILE;
          spawnMob(tpl, ex, ey);
        }
      }
    }

    // Spawn Rare Side Boss
    if (sideBossRoom) {
      const sb = SIDE_BOSSES[Math.floor(Math.random() * SIDE_BOSSES.length)];
      const affix = SIDE_AFFIXES[Math.floor(Math.random() * SIDE_AFFIXES.length)];
      spawnMob(
        { ...sb, xp: 150 },
        (sideBossRoom.cx + 0.5) * TILE,
        (sideBossRoom.cy + 0.5) * TILE,
        {
          isSideBoss: true,
          affix,
          hpBonus: affix === 'Pancerny' ? 1.35 : 1.0,
          dmgBonus: affix === 'Furia' ? 1.25 : 1.0
        }
      );
    }

    // Spawn Act 1 Boss in Zone 3
    if (zoneIdx === 2) {
      spawnMob(
        { kind: 'krab7', name: 'Nadzorca „Krab-7”', hp: 720, dmg: 28, spd: 96, radius: 34, range: 260, ranged: true, xp: 420 },
        (exitRoom.cx + 0.5) * TILE,
        (exitRoom.cy + 0.5) * TILE,
        { isBoss: true, affix: 'Boss Aktu 1' }
      );
    }

    const portal = {
      x: (exitRoom.cx + 0.5) * TILE,
      y: (exitRoom.cy + 0.5) * TILE,
      active: zoneIdx !== 2 // In Zone 3, opens once Krab-7 dies
    };

    const playerStart = {
      x: (startRoom.cx + 0.5) * TILE,
      y: (startRoom.cy + 0.5) * TILE
    };

    return {
      zoneIdx,
      diffIdx,
      grid,
      floorVar,
      explored,
      rooms,
      barrels,
      anomalies,
      chests,
      shrines,
      enemies,
      totalEnemies: enemies.length,
      kills: 0,
      portal,
      playerStart,
      projectiles: [],
      particles: [],
      decals: [],
      floats: [],
      summons: [], // Technik turrets & drones
      acidPools: [], // Chemik acid clouds
      lootDrops: [],
      orbs: [], // Health globes & scrap orbs
      bossAnnounced: false,
      sideBossAnnounced: false
    };
  }

  // ==================== COLLISION HELPERS ====================
  function isSolidTile(tx, ty) {
    if (!map) return true;
    if (tx < 0 || ty < 0 || tx >= MAP_W || ty >= MAP_H) return true;
    return map.grid[ty][tx] !== 1;
  }

  function moveWithCollision(ent, vx, vy, dt) {
    const r = ent.radius || 13;
    const nx = ent.x + vx * dt;
    if (
      !isSolidTile(Math.floor((nx - r) / TILE), Math.floor((ent.y - r) / TILE)) &&
      !isSolidTile(Math.floor((nx + r) / TILE), Math.floor((ent.y - r) / TILE)) &&
      !isSolidTile(Math.floor((nx - r) / TILE), Math.floor((ent.y + r) / TILE)) &&
      !isSolidTile(Math.floor((nx + r) / TILE), Math.floor((ent.y + r) / TILE))
    ) {
      ent.x = nx;
    }
    const ny = ent.y + vy * dt;
    if (
      !isSolidTile(Math.floor((ent.x - r) / TILE), Math.floor((ny - r) / TILE)) &&
      !isSolidTile(Math.floor((ent.x + r) / TILE), Math.floor((ny - r) / TILE)) &&
      !isSolidTile(Math.floor((ent.x - r) / TILE), Math.floor((ny + r) / TILE)) &&
      !isSolidTile(Math.floor((ent.x + r) / TILE), Math.floor((ny + r) / TILE))
    ) {
      ent.y = ny;
    }
  }

  function hasLineOfSight(x1, y1, x2, y2) {
    const dist = Math.hypot(x2 - x1, y2 - y1);
    const steps = Math.ceil(dist / 24);
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const tx = Math.floor((x1 + (x2 - x1) * t) / TILE);
      const ty = Math.floor((y1 + (y2 - y1) * t) / TILE);
      if (isSolidTile(tx, ty)) return false;
    }
    return true;
  }

  // ==================== VISUAL EFFECTS ====================
  function addFloat(x, y, text, color = '#fff', size = 13) {
    map.floats.push({ x, y, text, color, size, vy: -38, life: 0.85, maxLife: 0.85 });
  }

  function addParticles(x, y, color, count = 8, speed = 110, size = 3) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = speed * (0.35 + Math.random() * 0.85);
      map.particles.push({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        color,
        size: size * (0.6 + Math.random() * 0.8),
        life: 0.28 + Math.random() * 0.32,
        maxLife: 0.6
      });
    }
  }

  function addRing(x, y, maxR, color) {
    map.particles.push({ ring: true, x, y, r: 8, maxR, color, life: 0.32, maxLife: 0.32 });
  }

  function showBanner(text, color = '#fde047') {
    const el = document.getElementById('eventBanner');
    el.textContent = text;
    el.style.color = color;
    el.classList.remove('hidden');
    bannerTimer = 3.2;
  }

  function showToast(text, color = '#e7ece8') {
    const el = document.getElementById('lootToast');
    el.textContent = text;
    el.style.color = color;
    el.classList.remove('hidden');
    toastTimer = 2.4;
  }

  // ==================== COMBAT & SKILLS ====================
  function damageEnemy(e, rawDmg, isCrit = false, opts = {}) {
    if (e.hp <= 0) return;
    let dmg = rawDmg;
    if (e.markedTimer > 0) dmg *= 1.3;
    if (e.affix === 'Pancerny') dmg *= 0.82;
    if (state.player.classId === 'anomalista') {
      dmg *= (1 + state.player.rad * 0.006);
    }
    dmg = Math.max(1, Math.round(dmg));

    e.hp -= dmg;
    e.hitFlash = 0.1;
    e.aggro = true;
    SFX.hit(isCrit);

    addFloat(e.x + (Math.random() - 0.5) * 14, e.y - e.radius - 6, isCrit ? dmg + '!' : '' + dmg, isCrit ? '#fde047' : (opts.color || '#ffffff'), isCrit ? 17 : 13);
    addParticles(e.x, e.y, opts.bloodColor || '#991b1b', isCrit ? 10 : 5, isCrit ? 140 : 90, 3);
    if (isCrit) screenShake = Math.max(screenShake, 4);

    // Lifesteal for Zwiadowca on crits or Chemik DoT
    const p = state.player;
    const stats = calcHeroStats(state);
    if ((p.classId === 'zwiadowca' && isCrit) || opts.lifesteal) {
      const heal = Math.max(2, Math.round(dmg * 0.12));
      p.hp = Math.min(stats.maxHp, p.hp + heal);
    }
    if (opts.poison) {
      e.poisonTimer = 4.5;
      e.poisonDps = Math.max(e.poisonDps, Math.round(stats.atk * 0.45));
    }
    if (opts.stun) {
      e.stunTimer = Math.max(e.stunTimer, opts.stun);
    }

    if (e.hp <= 0) {
      onEnemyKilled(e);
    }
  }

  function onEnemyKilled(e) {
    map.kills++;
    const p = state.player;
    const diff = DIFFICULTIES[map.diffIdx];

    // Persistent ground blood/oil splatter
    if (map.decals.length < 220) {
      map.decals.push({
        x: e.x, y: e.y,
        r: e.radius * (0.9 + Math.random() * 0.6),
        color: e.kind === 'wezel' || e.kind === 'krab7' ? 'rgba(20, 22, 24, 0.55)' : 'rgba(95, 16, 16, 0.48)'
      });
    }
    addParticles(e.x, e.y, e.isBoss ? '#f97316' : '#b91c1c', e.isBoss ? 32 : 12, 160, 4);

    // Grant XP & check level up
    state.xp += e.xp;
    while (state.xp >= state.xpNext) {
      state.xp -= state.xpNext;
      state.level++;
      state.xpNext = Math.round(state.xpNext * 1.38);
      const ns = calcHeroStats(state);
      p.hp = ns.maxHp;
      p.en = 100;
      SFX.levelUp();
      addRing(p.x, p.y, 90, '#facc15');
      showBanner(`POZIOM W GÓRĘ! POZIOM ${state.level}`, '#fde047');
    }

    // Drop scrap orb + occasional health globe
    const scrapAmt = e.isBoss ? 140 : e.isSideBoss ? 55 : (5 + Math.floor(Math.random() * 8));
    map.orbs.push({ x: e.x + (Math.random() - 0.5) * 18, y: e.y + (Math.random() - 0.5) * 18, kind: 'scrap', amount: scrapAmt });
    if (Math.random() < (e.isSideBoss || e.isBoss ? 1.0 : 0.14)) {
      map.orbs.push({ x: e.x + (Math.random() - 0.5) * 20, y: e.y + (Math.random() - 0.5) * 20, kind: 'hp', amount: 0.18 });
    }

    // STRICT LOOT DROP RULES (v0.2)
    if (e.isBoss) {
      for (let i = 0; i < diff.actBossItems; i++) {
        spawnLootDrop(e.x + (i - 0.5) * 34, e.y + (Math.random() - 0.5) * 24, generateItem('act_boss', map.diffIdx, state.level));
      }
      map.portal.active = true;
      screenShake = 12;
      SFX.explode();
      showBanner('NADZORCA „KRAB-7” POKONANY! WEJDŹ W PORTAL', '#4ade80');
      if (map.diffIdx + 1 > state.maxUnlockedDiff && map.diffIdx + 1 < DIFFICULTIES.length) {
        state.maxUnlockedDiff = map.diffIdx + 1;
      }
      saveGame();
    } else if (e.isSideBoss) {
      for (let i = 0; i < diff.sideBossItems; i++) {
        spawnLootDrop(e.x + (i - 0.3) * 28, e.y + (Math.random() - 0.5) * 20, generateItem('side_boss', map.diffIdx, state.level));
      }
      screenShake = 8;
      showBanner(`SIDE BOSS POKONANY: ${e.name.toUpperCase()}`, '#eab308');
      saveGame();
    } else if (Math.random() < diff.mobDropChance) {
      spawnLootDrop(e.x, e.y, generateItem('normal', map.diffIdx, state.level));
    }
  }

  function spawnLootDrop(x, y, item) {
    map.lootDrops.push({
      x, y,
      z: 18,
      vz: 110,
      item,
      seed: Math.random() * 10
    });
    SFX.loot(item.rarity);
    if (item.rarity === 'godlike') {
      showBanner(`GODLIKE DROP: ${item.name}!`, '#ef4444');
      screenShake = 10;
    } else if (item.rarity === 'legendary') {
      showBanner(`LEGENDARNY DROP: ${item.name}!`, '#eab308');
      screenShake = 6;
    }
  }

  function findNearestTarget(maxRange) {
    const p = state.player;
    let best = null, bestD = maxRange;
    for (const e of map.enemies) {
      if (e.hp <= 0) continue;
      const d = Math.hypot(e.x - p.x, e.y - p.y);
      if (d < bestD && hasLineOfSight(p.x, p.y, e.x, e.y)) {
        bestD = d;
        best = e;
      }
    }
    return best;
  }

  function fireProjectile(x, y, angle, speed, dmg, crit, color, opts = {}) {
    map.projectiles.push({
      fromPlayer: !opts.enemy,
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      dmg, crit, color,
      pierce: opts.pierce || 0,
      radius: opts.radius || 4,
      life: opts.life || 0.9,
      poison: !!opts.poison,
      stun: opts.stun || 0,
      hitIds: new Set()
    });
  }

  function doPrimaryAttack() {
    const p = state.player;
    if (p.atkTimer > 0) return;
    const stats = calcHeroStats(state);
    p.atkTimer = stats.atkCd;
    p.recoil = 6;
    SFX.shoot(p.classId);

    const crit = Math.random() * 100 < stats.crit;
    const dmg = stats.atk * (crit ? 1.85 : 1.0);
    const a = p.angle;
    const mx = p.x + Math.cos(a) * 18;
    const my = p.y + Math.sin(a) * 18;

    addParticles(mx, my, '#fde68a', 4, 90, 2.5);

    if (p.classId === 'szturmowiec') {
      // 5-pellet shotgun spread
      for (let i = -2; i <= 2; i++) {
        fireProjectile(mx, my, a + i * 0.11, 560, dmg * 0.34, crit, '#fb923c', { life: 0.45, radius: 3.5 });
      }
    } else if (p.classId === 'zwiadowca') {
      fireProjectile(mx, my, a, 840, dmg * 1.15, crit, '#4ade80', { life: 0.65, radius: 4, pierce: 1 });
    } else if (p.classId === 'anomalista') {
      p.rad = Math.min(100, p.rad + 4);
      fireProjectile(mx, my, a, 540, dmg * 1.02, crit, '#c084fc', { life: 0.7, radius: 5.5 });
    } else if (p.classId === 'chemik') {
      fireProjectile(mx, my, a, 490, dmg * 0.85, crit, '#a3e635', { life: 0.65, radius: 5, poison: true });
    } else {
      // Technik fast twin pulse
      fireProjectile(mx, my, a - 0.04, 620, dmg * 0.56, crit, '#facc15', { life: 0.55, radius: 3.5 });
      fireProjectile(mx, my, a + 0.04, 620, dmg * 0.56, crit, '#facc15', { life: 0.55, radius: 3.5 });
    }
  }

  function useSkill(idx) {
    if (!state || !map || paused) return;
    const p = state.player;
    const cls = getClassDef(p.classId);
    const sk = cls.skills[idx];
    if (!sk) return;
    if (p.skillCds[idx] > 0) return;
    if (p.en < sk.cost) {
      showToast('Za mało Energii!', '#38bdf8');
      return;
    }

    const stats = calcHeroStats(state);
    p.en -= sk.cost;
    p.skillCds[idx] = sk.cd;
    SFX.skill();

    const a = p.angle;
    const crit = Math.random() * 100 < stats.crit + 12;

    if (p.classId === 'szturmowiec') {
      if (idx === 0) {
        // Ołów z Bliska
        for (let i = -3; i <= 3; i++) {
          fireProjectile(p.x, p.y, a + i * 0.12, 600, stats.atk * 0.68, crit, '#fb923c', { life: 0.45, radius: 4.5 });
        }
        screenShake = 5;
      } else if (idx === 1) {
        // Pancerne Natarcie — dash forward + stun AoE
        moveWithCollision(p, Math.cos(a) * 1400, Math.sin(a) * 1400, 0.08);
        addRing(p.x, p.y, 95, '#fb923c');
        for (const e of map.enemies) {
          if (e.hp > 0 && Math.hypot(e.x - p.x, e.y - p.y) < 105) {
            damageEnemy(e, stats.atk * 1.9, crit, { stun: 1.4 });
          }
        }
        screenShake = 7;
      } else if (idx === 2) {
        // Tarcza Kordonu
        p.shield = Math.round(stats.maxHp * (state.mode === 'coop' ? 0.55 : 0.42));
        addRing(p.x, p.y, 70, '#38bdf8');
        addFloat(p.x, p.y - 24, `+${p.shield} TARCZY`, '#38bdf8', 13);
      } else if (idx === 3) {
        // Ogień Zaporowy — 360 burst
        for (let i = 0; i < 18; i++) {
          fireProjectile(p.x, p.y, (i / 18) * Math.PI * 2, 520, stats.atk * 1.25, crit, '#f97316', { life: 0.6, radius: 5 });
        }
        addRing(p.x, p.y, 140, '#f97316');
        screenShake = 8;
      }
    } else if (p.classId === 'zwiadowca') {
      if (idx === 0) {
        fireProjectile(p.x, p.y, a, 980, stats.atk * 2.5, true, '#4ade80', { life: 0.75, radius: 5, pierce: 4 });
        screenShake = 5;
      } else if (idx === 1) {
        addRing(p.x, p.y, 240, '#4ade80');
        for (const e of map.enemies) {
          if (e.hp > 0 && Math.hypot(e.x - p.x, e.y - p.y) < 250) {
            e.markedTimer = 7.0;
          }
        }
        addFloat(p.x, p.y - 24, 'ZNAK ŁOWCY!', '#4ade80', 13);
      } else if (idx === 2) {
        p.stealthTimer = 2.6;
        moveWithCollision(p, -Math.cos(a) * 1100, -Math.sin(a) * 1100, 0.08);
        addParticles(p.x, p.y, '#94a3b8', 14, 120, 4);
      } else if (idx === 3) {
        for (let i = 0; i < 5; i++) {
          setTimeout(() => {
            if (!state || !map || paused) return;
            fireProjectile(p.x, p.y, p.angle + (Math.random() - 0.5) * 0.08, 900, stats.atk * 1.45, Math.random() < 0.6, '#86efac', { life: 0.7, radius: 4, pierce: 2 });
            SFX.shoot('zwiadowca');
          }, i * 75);
        }
      }
    } else if (p.classId === 'technik') {
      if (idx === 0) {
        // Wieżyczka MK-I
        map.summons.push({ kind: 'turret', x: p.x + Math.cos(a) * 26, y: p.y + Math.sin(a) * 26, life: 14, cd: 0.2, dmg: stats.atk * 0.72 });
        addRing(p.x + Math.cos(a) * 26, p.y + Math.sin(a) * 26, 40, '#facc15');
      } else if (idx === 1) {
        // Mina EMP
        addRing(p.x, p.y, 130, '#38bdf8');
        for (const e of map.enemies) {
          if (e.hp > 0 && Math.hypot(e.x - p.x, e.y - p.y) < 140) {
            damageEnemy(e, stats.atk * 1.65, crit, { stun: 2.0, color: '#38bdf8' });
          }
        }
        screenShake = 6;
      } else if (idx === 2) {
        // Dron Zwiadowczy + naprawa
        map.summons.push({ kind: 'drone', x: p.x, y: p.y - 24, life: 12, cd: 0.3, dmg: stats.atk * 0.55 });
        p.shield = Math.min(stats.maxHp * 0.5, p.shield + Math.round(stats.maxHp * 0.28));
        addFloat(p.x, p.y - 26, 'DRON AKTYWNY', '#facc15', 12);
      } else if (idx === 3) {
        // Przeciążenie Obwodu
        addRing(p.x, p.y, 220, '#facc15');
        for (const e of map.enemies) {
          if (e.hp > 0 && Math.hypot(e.x - p.x, e.y - p.y) < 230) {
            damageEnemy(e, stats.atk * 2.4, crit, { stun: 1.6, color: '#facc15' });
          }
        }
        screenShake = 9;
      }
    } else if (p.classId === 'anomalista') {
      if (idx === 0) {
        // Wyładowanie Elektro — hits up to 5 nearby enemies
        p.rad = Math.min(100, p.rad + 14);
        const hits = map.enemies
          .filter(e => e.hp > 0 && Math.hypot(e.x - p.x, e.y - p.y) < 260)
          .sort((u, v) => Math.hypot(u.x - p.x, u.y - p.y) - Math.hypot(v.x - p.x, v.y - p.y))
          .slice(0, 5);
        for (const e of hits) {
          damageEnemy(e, stats.atk * 1.6, crit, { color: '#c084fc', stun: 0.5 });
          addParticles(e.x, e.y, '#c084fc', 8, 120, 3);
        }
        addRing(p.x, p.y, 180, '#c084fc');
      } else if (idx === 1) {
        // Fala Grawitacyjna — knockback + dmg
        p.rad = Math.min(100, p.rad + 12);
        addRing(p.x, p.y, 150, '#a855f7');
        for (const e of map.enemies) {
          const d = Math.hypot(e.x - p.x, e.y - p.y);
          if (e.hp > 0 && d < 155) {
            damageEnemy(e, stats.atk * 1.75, crit, { color: '#e879f9' });
            const ang = Math.atan2(e.y - p.y, e.x - p.x);
            moveWithCollision(e, Math.cos(ang) * 900, Math.sin(ang) * 900, 0.08);
          }
        }
      } else if (idx === 2) {
        p.rad = Math.min(100, p.rad + 25);
        p.shield = Math.round(stats.maxHp * 0.36);
        addRing(p.x, p.y, 85, '#a3e635');
        addFloat(p.x, p.y - 24, `RAD ${p.rad}% + TARCZA`, '#a3e635', 12);
      } else if (idx === 3) {
        // Rozbłysk Emisji
        const bonus = 1 + p.rad * 0.014;
        addRing(p.x, p.y, 240, '#e879f9');
        for (const e of map.enemies) {
          if (e.hp > 0 && Math.hypot(e.x - p.x, e.y - p.y) < 250) {
            damageEnemy(e, stats.atk * 2.5 * bonus, true, { color: '#e879f9' });
          }
        }
        p.rad = Math.max(0, p.rad - 45);
        screenShake = 10;
      }
    } else if (p.classId === 'chemik') {
      if (idx === 0) {
        for (let i = -2; i <= 2; i++) {
          fireProjectile(p.x, p.y, a + i * 0.14, 480, stats.atk * 0.72, crit, '#a3e635', { life: 0.5, radius: 5, poison: true });
        }
      } else if (idx === 1) {
        map.acidPools.push({ x: p.x + Math.cos(a) * 85, y: p.y + Math.sin(a) * 85, radius: 78, life: 6.5, tick: 0, dps: stats.atk * 0.75 });
      } else if (idx === 2) {
        const heal = Math.round(stats.maxHp * 0.36);
        p.hp = Math.min(stats.maxHp, p.hp + heal);
        addRing(p.x, p.y, 70, '#4ade80');
        addFloat(p.x, p.y - 24, `+${heal} HP`, '#4ade80', 14);
      } else if (idx === 3) {
        // Katalizator Toksyn
        let totalHeal = 0;
        addRing(p.x, p.y, 230, '#84cc16');
        for (const e of map.enemies) {
          if (e.hp > 0 && Math.hypot(e.x - p.x, e.y - p.y) < 240) {
            const mult = e.poisonTimer > 0 ? 2.7 : 1.5;
            damageEnemy(e, stats.atk * mult, crit, { color: '#a3e635', poison: true, lifesteal: true });
            totalHeal += 10;
          }
        }
        p.hp = Math.min(stats.maxHp, p.hp + Math.min(Math.round(stats.maxHp * 0.35), totalHeal));
        screenShake = 7;
      }
    }
  }

  function useMedkit() {
    if (!state || !map || paused) return;
    if (state.medkits <= 0) {
      showToast('Brak apteczek! Kup u Borysa w Bazie (B)', '#f87171');
      return;
    }
    const stats = calcHeroStats(state);
    if (state.player.hp >= stats.maxHp) return;
    state.medkits--;
    const heal = Math.round(stats.maxHp * 0.45);
    state.player.hp = Math.min(stats.maxHp, state.player.hp + heal);
    addRing(state.player.x, state.player.y, 60, '#4ade80');
    addFloat(state.player.x, state.player.y - 24, `+${heal} HP`, '#4ade80', 15);
    SFX.loot('epic');
  }

  // ==================== UPDATE LOOP ====================
  function update(dt) {
    if (!state || !map || paused) return;
    gameTime += dt;
    const p = state.player;
    const stats = calcHeroStats(state);

    if (bannerTimer > 0) {
      bannerTimer -= dt;
      if (bannerTimer <= 0) document.getElementById('eventBanner').classList.add('hidden');
    }
    if (toastTimer > 0) {
      toastTimer -= dt;
      if (toastTimer <= 0) document.getElementById('lootToast').classList.add('hidden');
    }
    if (screenShake > 0) screenShake = Math.max(0, screenShake - dt * 24);

    // Cooldowns & regen
    p.atkTimer = Math.max(0, p.atkTimer - dt);
    p.recoil = Math.max(0, (p.recoil || 0) - dt * 32);
    p.stealthTimer = Math.max(0, p.stealthTimer - dt);
    p.en = Math.min(100, p.en + dt * 11.5);
    if (p.classId === 'anomalista' && p.rad > 0) p.rad = Math.max(0, p.rad - dt * 2.5);
    for (let i = 0; i < 4; i++) p.skillCds[i] = Math.max(0, p.skillCds[i] - dt);

    // Movement input (Keyboard + Virtual Joystick)
    let mx = 0, my = 0;
    if (keys['KeyW'] || keys['ArrowUp']) my -= 1;
    if (keys['KeyS'] || keys['ArrowDown']) my += 1;
    if (keys['KeyA'] || keys['ArrowLeft']) mx -= 1;
    if (keys['KeyD'] || keys['ArrowRight']) mx += 1;
    if (joy.active) { mx += joy.dx; my += joy.dy; }

    const mag = Math.hypot(mx, my);
    p.moving = mag > 0.08;
    if (p.moving) {
      const spd = stats.spd * (p.stealthTimer > 0 ? 1.35 : 1.0);
      moveWithCollision(p, (mx / Math.max(1, mag)) * spd, (my / Math.max(1, mag)) * spd, dt);
    }

    // Target & Aiming
    const target = findNearestTarget(stats.range + 90);
    map.currentTarget = target;
    if (mouse.active && !joy.active) {
      const worldMx = mouse.x + state.cam.x - W / 2;
      const worldMy = mouse.y + state.cam.y - H / 2;
      p.angle = Math.atan2(worldMy - p.y, worldMx - p.x);
    } else if (target) {
      p.angle = Math.atan2(target.y - p.y, target.x - p.x);
    } else if (p.moving) {
      p.angle = Math.atan2(my, mx);
    }

    // Continuous attack
    if (mouse.down || attackHeld || keys['Space']) {
      doPrimaryAttack();
    }

    // Camera follow
    state.cam.x += (p.x - state.cam.x) * Math.min(1, dt * 8);
    state.cam.y += (p.y - state.cam.y) * Math.min(1, dt * 8);

    // Fog of war exploration
    const ptx = Math.floor(p.x / TILE);
    const pty = Math.floor(p.y / TILE);
    for (let dy = -6; dy <= 6; dy++) {
      for (let dx = -6; dx <= 6; dx++) {
        if (dx * dx + dy * dy <= 38) {
          const nx = ptx + dx, ny = pty + dy;
          if (nx >= 0 && ny >= 0 && nx < MAP_W && ny < MAP_H) map.explored[ny][nx] = 1;
        }
      }
    }

    // Shrines (Campfire full heal)
    for (const sh of map.shrines) {
      if (!sh.used && Math.hypot(p.x - sh.x, p.y - sh.y) < 42) {
        sh.used = true;
        p.hp = stats.maxHp;
        p.en = 100;
        addRing(sh.x, sh.y, 80, '#fb923c');
        showBanner('OGNISKO STALKERÓW — PEŁNE LECZENIE', '#fb923c');
        SFX.levelUp();
      }
    }

    // Secret Stash chests (capped at Epic max!)
    for (const ch of map.chests) {
      if (!ch.opened && Math.hypot(p.x - ch.x, p.y - ch.y) < 40) {
        ch.opened = true;
        state.scrap += 45;
        spawnLootDrop(ch.x, ch.y - 12, generateItem('normal', map.diffIdx, state.level));
        showBanner('UKRYTY SCHOWEK OTWARTY! (+45 ZŁOMU)', '#38bdf8');
      }
    }

    // Exit Portal
    if (map.portal.active && Math.hypot(p.x - map.portal.x, p.y - map.portal.y) < 38) {
      if (map.zoneIdx < 2) {
        startZone(map.zoneIdx + 1, map.diffIdx);
        return;
      } else {
        paused = true;
        showResult(true);
        return;
      }
    }

    // Anomaly hazards
    for (const an of map.anomalies) {
      an.pulse += dt * 4;
      if (Math.hypot(p.x - an.x, p.y - an.y) < an.radius) {
        if (Math.random() < dt * 2.2) {
          hurtPlayer(Math.round(6 * DIFFICULTIES[map.diffIdx].dmgMult));
        }
      }
    }

    // Acid pools (Chemik)
    for (let i = map.acidPools.length - 1; i >= 0; i--) {
      const pool = map.acidPools[i];
      pool.life -= dt;
      pool.tick -= dt;
      if (pool.tick <= 0) {
        pool.tick = 0.45;
        for (const e of map.enemies) {
          if (e.hp > 0 && Math.hypot(e.x - pool.x, e.y - pool.y) < pool.radius) {
            damageEnemy(e, pool.dps * 0.5, false, { color: '#a3e635', poison: true, lifesteal: true });
          }
        }
      }
      if (pool.life <= 0) map.acidPools.splice(i, 1);
    }

    // Technik Summons (Turrets & Drones)
    for (let i = map.summons.length - 1; i >= 0; i--) {
      const s = map.summons[i];
      s.life -= dt;
      s.cd -= dt;
      if (s.kind === 'drone') {
        s.x += (p.x + Math.cos(gameTime * 2.5) * 34 - s.x) * dt * 6;
        s.y += (p.y + Math.sin(gameTime * 2.5) * 34 - s.y) * dt * 6;
      }
      if (s.cd <= 0) {
        let best = null, bd = 260;
        for (const e of map.enemies) {
          if (e.hp <= 0) continue;
          const d = Math.hypot(e.x - s.x, e.y - s.y);
          if (d < bd) { bd = d; best = e; }
        }
        if (best) {
          s.cd = s.kind === 'turret' ? 0.36 : 0.48;
          const ang = Math.atan2(best.y - s.y, best.x - s.x);
          fireProjectile(s.x, s.y, ang, 620, s.dmg, false, '#facc15', { life: 0.5, radius: 3 });
        }
      }
      if (s.life <= 0) map.summons.splice(i, 1);
    }

    // Enemies AI & Boss Bar tracking
    let activeBoss = null;
    for (let i = map.enemies.length - 1; i >= 0; i--) {
      const e = map.enemies[i];
      if (e.hp <= 0) {
        map.enemies.splice(i, 1);
        continue;
      }
      e.hitFlash = Math.max(0, e.hitFlash - dt);
      e.atkTimer = Math.max(0, e.atkTimer - dt);

      // Poison DoT
      if (e.poisonTimer > 0) {
        e.poisonTimer -= dt;
        if (Math.random() < dt * 2.5) {
          damageEnemy(e, Math.max(2, e.poisonDps * 0.4), false, { color: '#a3e635', lifesteal: p.classId === 'chemik' });
          if (e.hp <= 0) continue;
        }
      }
      if (e.markedTimer > 0) e.markedTimer -= dt;
      if (e.stunTimer > 0) { e.stunTimer -= dt; continue; }

      // Side Boss Regeneration affix
      if (e.affix === 'Regeneracja' && e.hp < e.maxHp) {
        e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.015 * dt);
      }

      const d = Math.hypot(p.x - e.x, p.y - e.y);
      if (d < 360 && p.stealthTimer <= 0) e.aggro = true;
      if ((e.isBoss || e.isSideBoss) && d < 420) {
        activeBoss = e;
        if (e.isSideBoss && !map.sideBossAnnounced) {
          map.sideBossAnnounced = true;
          showBanner(`RZADKI SIDE BOSS: ${e.name.toUpperCase()} (${e.affix})!`, '#eab308');
        }
        if (e.isBoss && !map.bossAnnounced) {
          map.bossAnnounced = true;
          showBanner(`BOSS AKTU 1: NADZORCA „KRAB-7”!`, '#ef4444');
        }
      }

      if (!e.aggro || p.stealthTimer > 0) continue;

      const ang = Math.atan2(p.y - e.y, p.x - e.x);
      e.angle = ang;

      // Move toward player if out of attack range
      if (d > e.range * 0.85) {
        moveWithCollision(e, Math.cos(ang) * e.spd, Math.sin(ang) * e.spd, dt);
      }

      // Soft separation between enemies so hordes don't stack into one dot
      for (let j = i - 1; j >= Math.max(0, i - 10); j--) {
        const o = map.enemies[j];
        if (!o || o.hp <= 0) continue;
        const dx = e.x - o.x, dy = e.y - o.y;
        const dist = Math.hypot(dx, dy);
        const minD = e.radius + o.radius;
        if (dist > 0.1 && dist < minD) {
          const push = (minD - dist) * 2.5;
          moveWithCollision(e, (dx / dist) * push, (dy / dist) * push, dt);
        }
      }

      // Enemy Attack
      if (d <= e.range + 10 && e.atkTimer <= 0) {
        if (e.ranged) {
          e.atkTimer = e.isBoss ? 1.05 : e.isSideBoss ? 1.15 : 1.45;
          const shots = e.isBoss ? 3 : 1;
          for (let s = 0; s < shots; s++) {
            const spread = shots > 1 ? (s - 1) * 0.22 : 0;
            fireProjectile(e.x, e.y, ang + spread, 300, e.dmg, false, e.isBoss ? '#ef4444' : '#f87171', { enemy: true, radius: e.isBoss ? 6 : 4, life: 1.4 });
          }
        } else {
          e.atkTimer = e.isSideBoss ? 0.85 : 1.05;
          hurtPlayer(e.dmg);
          if (e.affix === 'Wampiryzm') e.hp = Math.min(e.maxHp, e.hp + e.dmg * 0.8);
        }
      }

      // Boss radial nova special
      if (e.isBoss || e.isSideBoss) {
        e.specialCd -= dt;
        if (e.specialCd <= 0 && d < 300) {
          e.specialCd = e.isBoss ? 4.2 : 5.5;
          const count = e.isBoss ? 10 : 6;
          addRing(e.x, e.y, 120, e.isBoss ? '#ef4444' : '#eab308');
          for (let k = 0; k < count; k++) {
            fireProjectile(e.x, e.y, (k / count) * Math.PI * 2, 240, e.dmg * 0.85, false, '#fb923c', { enemy: true, radius: 5, life: 1.2 });
          }
        }
      }
    }

    // Update Boss Bar UI
    const bb = document.getElementById('bossBarWrap');
    if (activeBoss) {
      bb.classList.remove('hidden');
      document.getElementById('bossName').textContent = activeBoss.name.toUpperCase();
      document.getElementById('bossAffix').textContent = activeBoss.affix || 'Boss';
      document.getElementById('bossBarFill').style.width = Math.max(0, (activeBoss.hp / activeBoss.maxHp) * 100) + '%';
      document.getElementById('bossHpText').textContent = `${Math.ceil(activeBoss.hp)} / ${activeBoss.maxHp}`;
    } else {
      bb.classList.add('hidden');
    }

    // Projectiles
    for (let i = map.projectiles.length - 1; i >= 0; i--) {
      const pr = map.projectiles[i];
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;
      pr.life -= dt;

      if (pr.life <= 0 || isSolidTile(Math.floor(pr.x / TILE), Math.floor(pr.y / TILE))) {
        addParticles(pr.x, pr.y, pr.color, 3, 60, 2);
        map.projectiles.splice(i, 1);
        continue;
      }

      if (pr.fromPlayer) {
        let consumed = false;
        // Hit barrels
        for (let b = map.barrels.length - 1; b >= 0; b--) {
          const bar = map.barrels[b];
          if (Math.hypot(pr.x - bar.x, pr.y - bar.y) < 18) {
            bar.hp -= pr.dmg;
            consumed = true;
            if (bar.hp <= 0) {
              destroyBarrel(bar);
              map.barrels.splice(b, 1);
            }
            break;
          }
        }
        if (consumed) { map.projectiles.splice(i, 1); continue; }

        // Hit enemies
        for (const e of map.enemies) {
          if (e.hp <= 0 || pr.hitIds.has(e.id)) continue;
          if (Math.hypot(pr.x - e.x, pr.y - e.y) < e.radius + pr.radius) {
            pr.hitIds.add(e.id);
            damageEnemy(e, pr.dmg, pr.crit, { poison: pr.poison, stun: pr.stun });
            if (pr.pierce > 0) pr.pierce--;
            else { consumed = true; break; }
          }
        }
        if (consumed) map.projectiles.splice(i, 1);
      } else {
        // Enemy projectile hits player
        if (Math.hypot(pr.x - p.x, pr.y - p.y) < 15 + pr.radius) {
          hurtPlayer(pr.dmg);
          map.projectiles.splice(i, 1);
        }
      }
    }

    // Loot Drops bounce & auto-pickup
    for (let i = map.lootDrops.length - 1; i >= 0; i--) {
      const d = map.lootDrops[i];
      if (d.z > 0 || d.vz > 0) {
        d.z += d.vz * dt;
        d.vz -= 360 * dt;
        if (d.z <= 0) { d.z = 0; d.vz = 0; }
      }
      if (d.z <= 1 && Math.hypot(p.x - d.x, p.y - d.y) < 30) {
        if (state.bag.length < 24) {
          state.bag.push(d.item);
          showToast(`Podniesiono: ${d.item.name} (${d.item.rarityPl})`, d.item.color);
          map.lootDrops.splice(i, 1);
          updateHudCounts();
        } else {
          showToast('Plecak pełny (24/24)! Rozbierz sprzęt w Ekwipunku (I)', '#f87171');
        }
      }
    }

    // Scrap & Health Orbs magnet
    for (let i = map.orbs.length - 1; i >= 0; i--) {
      const o = map.orbs[i];
      const dist = Math.hypot(p.x - o.x, p.y - o.y);
      if (dist < 110) {
        o.x += ((p.x - o.x) / Math.max(1, dist)) * 280 * dt;
        o.y += ((p.y - o.y) / Math.max(1, dist)) * 280 * dt;
      }
      if (dist < 22) {
        if (o.kind === 'scrap') {
          state.scrap += o.amount;
          addFloat(p.x, p.y - 20, `+${o.amount} ⚙`, '#facc15', 11);
        } else {
          const heal = Math.round(stats.maxHp * o.amount);
          p.hp = Math.min(stats.maxHp, p.hp + heal);
          addFloat(p.x, p.y - 20, `+${heal} HP`, '#4ade80', 12);
        }
        map.orbs.splice(i, 1);
      }
    }

    // Particles & Floating Numbers
    for (let i = map.particles.length - 1; i >= 0; i--) {
      const pt = map.particles[i];
      pt.life -= dt;
      if (pt.ring) {
        pt.r += (pt.maxR - pt.r) * dt * 10;
      } else {
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vx *= 0.92;
        pt.vy *= 0.92;
      }
      if (pt.life <= 0) map.particles.splice(i, 1);
    }
    for (let i = map.floats.length - 1; i >= 0; i--) {
      const fl = map.floats[i];
      fl.y += fl.vy * dt;
      fl.life -= dt;
      if (fl.life <= 0) map.floats.splice(i, 1);
    }

    updateHud();
  }

  function destroyBarrel(bar) {
    if (bar.explosive) {
      SFX.explode();
      addRing(bar.x, bar.y, 110, '#f97316');
      addParticles(bar.x, bar.y, '#f97316', 22, 180, 4);
      screenShake = 8;
      for (const e of map.enemies) {
        if (e.hp > 0 && Math.hypot(e.x - bar.x, e.y - bar.y) < 115) {
          damageEnemy(e, 65 * DIFFICULTIES[map.diffIdx].hpMult, true, { color: '#f97316' });
        }
      }
    } else {
      addParticles(bar.x, bar.y, '#78716c', 10, 100, 3);
      if (Math.random() < 0.45) map.orbs.push({ x: bar.x, y: bar.y, kind: 'scrap', amount: 8 });
    }
  }

  function hurtPlayer(rawDmg) {
    const p = state.player;
    const stats = calcHeroStats(state);
    const reduction = stats.arm / (stats.arm + 55);
    let dmg = Math.max(1, Math.round(rawDmg * (1 - reduction)));

    if (p.shield > 0) {
      const absorbed = Math.min(p.shield, dmg);
      p.shield -= absorbed;
      dmg -= absorbed;
      if (dmg <= 0) {
        addFloat(p.x, p.y - 22, 'BLOK', '#38bdf8', 11);
        return;
      }
    }

    p.hp -= dmg;
    screenShake = Math.max(screenShake, 4);
    addFloat(p.x, p.y - 20, `-${dmg}`, '#f87171', 13);
    addParticles(p.x, p.y, '#ef4444', 5, 90, 2.5);

    if (p.hp <= 0) {
      p.hp = 0;
      paused = true;
      showResult(false);
    }
  }

  // ==================== RENDERING ====================
  function render() {
    ctx.fillStyle = '#060807';
    ctx.fillRect(0, 0, W, H);

    if (!state || !map) {
      // Animated dark title background
      const t = performance.now() * 0.001;
      const g = ctx.createRadialGradient(W * 0.5, H * 0.4, 20, W * 0.5, H * 0.5, Math.max(W, H) * 0.7);
      g.addColorStop(0, '#19221a');
      g.addColorStop(1, '#060807');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      for (let i = 0; i < 32; i++) {
        const px = ((i * 197 + t * 18) % (W + 40)) - 20;
        const py = ((i * 131 + Math.sin(t + i) * 30) % (H + 40)) - 20;
        ctx.fillStyle = i % 3 === 0 ? 'rgba(234, 179, 8, 0.22)' : 'rgba(163, 230, 53, 0.16)';
        ctx.beginPath();
        ctx.arc(px, py, 2 + (i % 3), 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }

    const tiles = window.Sprites.buildZoneTiles(map.zoneIdx);
    const sx = (Math.random() - 0.5) * screenShake;
    const sy = (Math.random() - 0.5) * screenShake;
    const camX = Math.round(state.cam.x - W / 2 + sx);
    const camY = Math.round(state.cam.y - H / 2 + sy);

    ctx.save();
    ctx.translate(-camX, -camY);

    // Visible tile bounds
    const x0 = Math.max(0, Math.floor(camX / TILE) - 1);
    const y0 = Math.max(0, Math.floor(camY / TILE) - 1);
    const x1 = Math.min(MAP_W - 1, Math.ceil((camX + W) / TILE) + 1);
    const y1 = Math.min(MAP_H - 1, Math.ceil((camY + H) / TILE) + 1);

    // 1. Floor & Wall tiles
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        if (!map.explored[y][x]) continue;
        const tVal = map.grid[y][x];
        const px = x * TILE, py = y * TILE;
        if (tVal === 1) {
          ctx.drawImage(tiles.floors[map.floorVar[y][x] % tiles.floors.length], px, py);
          // Cast soft wall shadow from wall above
          if (y > 0 && map.grid[y - 1][x] === 0) {
            ctx.fillStyle = 'rgba(0,0,0,0.42)';
            ctx.fillRect(px, py, TILE, 11);
          }
        } else if (tVal === 2) {
          ctx.drawImage(tiles.floors[0], px, py);
          ctx.drawImage(tiles.pillar, px, py);
        } else {
          // Only draw wall if adjacent to an explored floor
          const nearFloor =
            (y + 1 < MAP_H && map.grid[y + 1][x] === 1) ||
            (y > 0 && map.grid[y - 1][x] === 1) ||
            (x + 1 < MAP_W && map.grid[y][x + 1] === 1) ||
            (x > 0 && map.grid[y][x - 1] === 1);
          if (nearFloor) ctx.drawImage(tiles.wall, px, py);
        }
      }
    }

    // 2. Ground decals (blood/scorch)
    for (const d of map.decals) {
      ctx.fillStyle = d.color;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Anomalies & Acid Pools
    for (const an of map.anomalies) {
      const col = an.kind === 'acid' ? 'rgba(132, 204, 22, 0.25)' : an.kind === 'fire' ? 'rgba(249, 115, 22, 0.26)' : 'rgba(56, 189, 248, 0.24)';
      const rim = an.kind === 'acid' ? '#84cc16' : an.kind === 'fire' ? '#fb923c' : '#38bdf8';
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(an.x, an.y, an.radius + Math.sin(an.pulse) * 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = rim;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    for (const pool of map.acidPools) {
      ctx.fillStyle = 'rgba(132, 204, 22, 0.34)';
      ctx.beginPath();
      ctx.arc(pool.x, pool.y, pool.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(163, 230, 53, 0.75)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // 4. Shrines, Chests, Exit Portal, Barrels
    for (const sh of map.shrines) {
      const g = ctx.createRadialGradient(sh.x, sh.y, 4, sh.x, sh.y, 55);
      g.addColorStop(0, sh.used ? 'rgba(120,120,120,0.3)' : 'rgba(251, 146, 60, 0.55)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(sh.x, sh.y, 55, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#44403c';
      ctx.beginPath(); ctx.arc(sh.x, sh.y, 12, 0, Math.PI * 2); ctx.fill();
      if (!sh.used) {
        ctx.fillStyle = '#fb923c';
        ctx.beginPath(); ctx.arc(sh.x, sh.y, 6 + Math.sin(gameTime * 12) * 1.5, 0, Math.PI * 2); ctx.fill();
      }
    }

    for (const ch of map.chests) {
      ctx.fillStyle = ch.opened ? '#27272a' : '#365314';
      ctx.strokeStyle = ch.opened ? '#52525b' : '#facc15';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(ch.x - 14, ch.y - 10, 28, 20, 4); ctx.fill(); ctx.stroke();
    }

    // Exit Portal
    const po = map.portal;
    const pCol = po.active ? '#22c55e' : '#ef4444';
    const pg = ctx.createRadialGradient(po.x, po.y, 4, po.x, po.y, 44);
    pg.addColorStop(0, po.active ? 'rgba(34, 197, 94, 0.7)' : 'rgba(239, 68, 68, 0.45)');
    pg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = pg;
    ctx.beginPath(); ctx.arc(po.x, po.y, 44, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = pCol;
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(po.x, po.y, 20 + Math.sin(gameTime * 6) * 2, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(po.active ? (map.zoneIdx === 2 ? 'KONIEC AKTU' : 'WYJŚCIE') : 'POKONAĆ BOSSA', po.x, po.y - 26);

    for (const bar of map.barrels) {
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.beginPath(); ctx.ellipse(bar.x, bar.y + 6, 12, 7, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = bar.explosive ? '#991b1b' : '#4b5563';
      ctx.strokeStyle = bar.explosive ? '#facc15' : '#1f2937';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(bar.x, bar.y, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }

    // 5. Orbs & Loot Drops
    for (const o of map.orbs) {
      ctx.fillStyle = o.kind === 'hp' ? '#ef4444' : '#eab308';
      ctx.shadowColor = ctx.fillStyle;
      ctx.shadowBlur = 8;
      ctx.beginPath(); ctx.arc(o.x, o.y, o.kind === 'hp' ? 6 : 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
    }

    for (const drop of map.lootDrops) {
      window.Sprites.drawLootDrop(ctx, drop, gameTime);
    }

    // 6. Summons
    for (const s of map.summons) {
      ctx.fillStyle = '#27272a';
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(s.x, s.y, s.kind === 'turret' ? 11 : 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#facc15';
      ctx.beginPath(); ctx.arc(s.x, s.y, 3.5, 0, Math.PI * 2); ctx.fill();
    }

    // 7. Enemies
    for (const e of map.enemies) {
      if (e.x < camX - 80 || e.x > camX + W + 80 || e.y < camY - 80 || e.y > camY + H + 80) continue;
      window.Sprites.drawEnemy(ctx, e, gameTime, map.currentTarget === e);
    }

    // 8. Player
    window.Sprites.drawPlayer(ctx, state.player, gameTime);

    // 9. Projectiles
    for (const pr of map.projectiles) {
      ctx.fillStyle = pr.color;
      ctx.shadowColor = pr.color;
      ctx.shadowBlur = 8;
      ctx.beginPath(); ctx.arc(pr.x, pr.y, pr.radius, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
    }

    // 10. Particles & Shockwave Rings
    for (const pt of map.particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      if (pt.ring) {
        ctx.strokeStyle = pt.color;
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2); ctx.stroke();
      } else {
        ctx.fillStyle = pt.color;
        ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    // 11. Floating Damage Numbers
    ctx.textAlign = 'center';
    for (const fl of map.floats) {
      ctx.globalAlpha = Math.max(0, fl.life / fl.maxLife);
      ctx.font = `800 ${fl.size}px Segoe UI, sans-serif`;
      ctx.fillStyle = '#000';
      ctx.fillText(fl.text, fl.x + 1, fl.y + 1);
      ctx.fillStyle = fl.color;
      ctx.fillText(fl.text, fl.x, fl.y);
      ctx.globalAlpha = 1;
    }

    ctx.restore();

    // 12. Atmospheric Diablo Darkness Vignette + Player Lantern Glow
    const pxScr = state.player.x - camX;
    const pyScr = state.player.y - camY;
    const vig = ctx.createRadialGradient(pxScr, pyScr, 95, pxScr, pyScr, Math.max(W, H) * 0.62);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(0.55, 'rgba(4, 7, 5, 0.25)');
    vig.addColorStop(1, 'rgba(2, 4, 3, 0.78)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, W, H);

    // 13. Virtual Joystick Overlay on touch
    if (joy.active) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(joy.startX, joy.startY, 46, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(212, 164, 56, 0.65)';
      ctx.beginPath(); ctx.arc(joy.curX, joy.curY, 20, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    renderMinimap();
  }

  function renderMinimap() {
    const mw = miniCanvas.width, mh = miniCanvas.height;
    miniCtx.fillStyle = '#060907';
    miniCtx.fillRect(0, 0, mw, mh);
    const sx = mw / MAP_W, sy = mh / MAP_H;

    for (let y = 0; y < MAP_H; y++) {
      for (let x = 0; x < MAP_W; x++) {
        if (!map.explored[y][x]) continue;
        if (map.grid[y][x] === 1) {
          miniCtx.fillStyle = '#2d3b30';
          miniCtx.fillRect(x * sx, y * sy, sx + 0.5, sy + 0.5);
        }
      }
    }

    // Portal
    miniCtx.fillStyle = map.portal.active ? '#22c55e' : '#ef4444';
    miniCtx.fillRect((map.portal.x / TILE) * sx - 2, (map.portal.y / TILE) * sy - 2, 5, 5);

    // Enemies
    for (const e of map.enemies) {
      const tx = Math.floor(e.x / TILE), ty = Math.floor(e.y / TILE);
      if (!map.explored[ty] || !map.explored[ty][tx]) continue;
      miniCtx.fillStyle = e.isBoss ? '#ef4444' : e.isSideBoss ? '#eab308' : '#f87171';
      const sz = e.isBoss || e.isSideBoss ? 4.5 : 2;
      miniCtx.fillRect((e.x / TILE) * sx - sz / 2, (e.y / TILE) * sy - sz / 2, sz, sz);
    }

    // Loot beams
    for (const d of map.lootDrops) {
      miniCtx.fillStyle = d.item.color;
      miniCtx.fillRect((d.x / TILE) * sx - 1.5, (d.y / TILE) * sy - 1.5, 3, 3);
    }

    // Player
    miniCtx.fillStyle = '#ffffff';
    miniCtx.beginPath();
    miniCtx.arc((state.player.x / TILE) * sx, (state.player.y / TILE) * sy, 3, 0, Math.PI * 2);
    miniCtx.fill();
  }

  // ==================== HUD & MODALS ====================
  function updateHud() {
    const p = state.player;
    const stats = calcHeroStats(state);
    const cls = getClassDef(p.classId);

    document.getElementById('hpVal').textContent = Math.ceil(p.hp);
    document.getElementById('hpMax').textContent = '/' + stats.maxHp;
    document.getElementById('hpLiquid').style.height = Math.max(0, (p.hp / stats.maxHp) * 100) + '%';

    document.getElementById('enVal').textContent = Math.floor(p.en);
    document.getElementById('enLiquid').style.height = Math.max(0, p.en) + '%';

    document.getElementById('xpFill').style.width = Math.min(100, (state.xp / state.xpNext) * 100) + '%';
    document.getElementById('hudClassLvl').textContent = `Poz. ${state.level} ${cls.name}`;
    document.getElementById('hudKills').textContent = `☠ ${map.kills}/${map.totalEnemies}`;
    document.getElementById('hudScrap').textContent = `⚙ ${state.scrap}`;
    document.getElementById('medkitCount').textContent = state.medkits;

    const radEl = document.getElementById('hudRadInfo');
    if (p.classId === 'anomalista') {
      radEl.classList.remove('hidden');
      radEl.textContent = `☢ ${Math.round(p.rad)}% (+${Math.round(p.rad * 0.6)}% DMG)`;
    } else {
      radEl.classList.add('hidden');
    }

    for (let i = 0; i < 4; i++) {
      const cd = p.skillCds[i];
      const el = document.getElementById('skillCd' + i);
      const btn = document.getElementById('skillBtn' + i);
      if (cd > 0.05) {
        el.classList.add('active');
        el.textContent = cd.toFixed(1);
        btn.classList.add('on-cd');
      } else {
        el.classList.remove('active');
        el.textContent = '';
        btn.classList.remove('on-cd');
      }
    }
  }

  function updateHudCounts() {
    const b = document.getElementById('bagBadge');
    if (state.bag.length > 0) {
      b.classList.remove('hidden');
      b.textContent = state.bag.length;
    } else {
      b.classList.add('hidden');
    }
  }

  function setupSkillBar() {
    const cls = getClassDef(state.classId);
    cls.skills.forEach((sk, i) => {
      const btn = document.getElementById('skillBtn' + i);
      btn.querySelector('.sk-icon').textContent = sk.icon;
      btn.querySelector('.sk-name').textContent = sk.name.split(' ')[0];
      btn.title = `${sk.name} — ${sk.desc} (CD ${sk.cd}s, Koszt ${sk.cost} EN)`;
    });
    document.getElementById('hudModeBadge').textContent = state.mode.toUpperCase();
    document.getElementById('btnToggleMode').textContent = 'Tryb: ' + state.mode.toUpperCase();
  }

  function openBagModal() {
    paused = true;
    renderBagModal();
    document.getElementById('bagModal').classList.remove('hidden');
  }

  function renderBagModal() {
    const eqWrap = document.getElementById('equippedSlots');
    eqWrap.innerHTML = '';
    const slotNames = { weapon: 'Broń', armor: 'Pancerz', artifact: 'Artefakt' };

    for (const slot of ['weapon', 'armor', 'artifact']) {
      const it = state.equipped[slot];
      const div = document.createElement('div');
      div.className = 'equip-slot';
      div.style.borderColor = it ? it.color : '#323e34';
      div.innerHTML = `
        <div class="es-type">${slotNames[slot]}</div>
        <div class="es-name" style="color:${it ? it.color : '#6b7280'}">${it ? it.name : '— Puste —'}</div>
        ${it ? `<div class="muted">${formatStatsInline(it.stats)}</div>` : ''}
      `;
      eqWrap.appendChild(div);
    }

    const st = calcHeroStats(state);
    document.getElementById('charStatsBox').innerHTML = `
      <div>ATK: <strong>${st.atk}</strong></div>
      <div>Pancerz: <strong>${st.arm}</strong></div>
      <div>Max HP: <strong>${st.maxHp}</strong></div>
      <div>Kryt: <strong>${st.crit}%</strong></div>
      <div>Szybkość: <strong>${st.spd}</strong></div>
      <div>Złom: <strong>⚙ ${state.scrap}</strong></div>
    `;

    document.getElementById('bagCount').textContent = state.bag.length;
    const grid = document.getElementById('bagGrid');
    grid.innerHTML = '';

    const sorted = [...state.bag].sort((a, b) => RARITIES[b.rarity].order - RARITIES[a.rarity].order);
    sorted.forEach(it => {
      const el = document.createElement('div');
      el.className = 'bag-item' + (selectedBagItemId === it.id ? ' active' : '');
      el.style.borderColor = it.color;
      el.innerHTML = `
        <div class="bi-name" style="color:${it.color}">${it.name}</div>
        <div class="bi-meta">${slotNames[it.slot]} • ${it.rarityPl}</div>
      `;
      el.onclick = () => { selectedBagItemId = it.id; renderBagModal(); };
      grid.appendChild(el);
    });

    const insp = document.getElementById('itemInspector');
    const item = state.bag.find(x => x.id === selectedBagItemId);
    if (!item) {
      insp.innerHTML = '<p class="muted">Kliknij przedmiot, aby porównać statystyki i założyć lub rozebrać na złom.</p>';
    } else {
      const cur = state.equipped[item.slot];
      const cmp = (key, label) => {
        const v = item.stats[key] || 0;
        const cv = cur ? (cur.stats[key] || 0) : 0;
        if (v === 0 && cv === 0) return '';
        const diff = v - cv;
        const dStr = diff > 0 ? ` <span class="delta-pos">(+${diff})</span>` : diff < 0 ? ` <span class="delta-neg">(${diff})</span>` : '';
        return `<span>${label}: <strong>${v}</strong>${dStr}</span>`;
      };
      insp.innerHTML = `
        <div class="insp-title" style="color:${item.color}">${item.name} <small>(${item.rarityPl} • ${slotNames[item.slot]})</small></div>
        <div class="insp-stats">
          ${cmp('atk', 'ATK')}${cmp('arm', 'Pancerz')}${cmp('hp', 'HP')}${cmp('crit', 'Kryt%')}${cmp('spd', 'SPD')}
        </div>
        ${item.passives.map(ps => `<div class="insp-passive">★ ${ps}</div>`).join('')}
        <div class="btn-row" style="justify-content:flex-start">
          <button id="btnEquipSel" class="btn-primary btn-small">Załóż</button>
          <button id="btnSalvageSel" class="btn-secondary btn-small">Rozbierz (+${item.value} ⚙)</button>
        </div>
      `;
      document.getElementById('btnEquipSel').onclick = () => {
        const prev = state.equipped[item.slot];
        state.equipped[item.slot] = item;
        state.bag = state.bag.filter(x => x.id !== item.id);
        if (prev) state.bag.push(prev);
        selectedBagItemId = null;
        saveGame();
        updateHudCounts();
        renderBagModal();
      };
      document.getElementById('btnSalvageSel').onclick = () => {
        state.scrap += item.value;
        state.bag = state.bag.filter(x => x.id !== item.id);
        selectedBagItemId = null;
        saveGame();
        updateHudCounts();
        renderBagModal();
      };
    }
  }

  function formatStatsInline(st) {
    const parts = [];
    if (st.atk) parts.push(`ATK +${st.atk}`);
    if (st.arm) parts.push(`ARM +${st.arm}`);
    if (st.hp) parts.push(`HP +${st.hp}`);
    if (st.crit) parts.push(`KRYT +${st.crit}%`);
    if (st.spd) parts.push(`SPD +${st.spd}`);
    return parts.join(' • ');
  }

  function openBaseModal() {
    paused = true;
    const sel = document.getElementById('baseDiffSelect');
    sel.innerHTML = '';
    DIFFICULTIES.forEach((d, idx) => {
      const opt = document.createElement('option');
      opt.value = idx;
      opt.textContent = d.name + (idx > state.maxUnlockedDiff ? ' (Zablokowany)' : '');
      opt.disabled = idx > state.maxUnlockedDiff;
      if (idx === map.diffIdx) opt.selected = true;
      sel.appendChild(opt);
    });
    document.getElementById('baseZoneSelect').value = map.zoneIdx;
    document.getElementById('baseModal').classList.remove('hidden');
  }

  function showResult(victory) {
    const m = document.getElementById('resultModal');
    const t = document.getElementById('resultTitle');
    const d = document.getElementById('resultDesc');
    const act = document.getElementById('resultActions');
    act.innerHTML = '';

    if (victory) {
      t.textContent = 'AKT 1 UKOŃCZONY!';
      t.style.color = '#4ade80';
      d.textContent = `Pokonałeś Nadzorcę „Krab-7” na poziomie ${DIFFICULTIES[map.diffIdx].name}. Odblokowano wyższy poziom trudności z lepszym lootem!`;
      const b1 = document.createElement('button');
      b1.className = 'btn-primary';
      b1.textContent = 'Wróć do Bazy „Śluza-4”';
      b1.onclick = () => { m.classList.add('hidden'); openBaseModal(); };
      act.appendChild(b1);
    } else {
      t.textContent = 'Poległeś w Strefie';
      t.style.color = '#ef4444';
      d.textContent = 'Twój sprzęt, złom i poziom zostały zachowane. Wróć do bazy lub spróbuj ponownie tę strefę.';
      const b1 = document.createElement('button');
      b1.className = 'btn-primary';
      b1.textContent = 'Odrodź się w tej strefie';
      b1.onclick = () => {
        m.classList.add('hidden');
        const st = calcHeroStats(state);
        state.player.hp = st.maxHp;
        state.player.en = 100;
        startZone(map.zoneIdx, map.diffIdx);
      };
      const b2 = document.createElement('button');
      b2.className = 'btn-secondary';
      b2.textContent = 'Baza Śluza-4';
      b2.onclick = () => {
        m.classList.add('hidden');
        const st = calcHeroStats(state);
        state.player.hp = st.maxHp;
        openBaseModal();
      };
      act.appendChild(b1);
      act.appendChild(b2);
    }
    m.classList.remove('hidden');
  }

  // ==================== START / SAVE / LOAD ====================
  function startZone(zoneIdx, diffIdx) {
    map = generateFloor(zoneIdx, diffIdx);
    const st = calcHeroStats(state);
    state.zoneIdx = zoneIdx;
    state.diffIdx = diffIdx;
    state.player.x = map.playerStart.x;
    state.player.y = map.playerStart.y;
    state.player.hp = Math.min(st.maxHp, Math.max(state.player.hp, Math.round(st.maxHp * 0.75)));
    state.player.en = 100;
    state.player.shield = 0;
    state.cam = { x: state.player.x, y: state.player.y };

    document.getElementById('hudZoneName').textContent = `${zoneIdx + 1}/3: ${ZONES[zoneIdx].name}`;
    document.getElementById('hudDiffBadge').textContent = DIFFICULTIES[diffIdx].short;
    document.getElementById('hudObjective').textContent = zoneIdx === 2
      ? 'Zniszcz Nadzorcę „Krab-7” i odetnij przekaźnik'
      : 'Przebij się przez hordy i znajdź wyjście z sektora';

    setupSkillBar();
    updateHudCounts();
    paused = false;
    saveGame();
    showBanner(`STREFA ${zoneIdx + 1}: ${ZONES[zoneIdx].name.toUpperCase()}`, '#f3e4b8');
  }

  function newGame(classId, mode, diffIdx) {
    const cls = getClassDef(classId);
    state = {
      classId,
      mode,
      level: 1,
      xp: 0,
      xpNext: 120,
      scrap: 40,
      medkits: 3,
      maxUnlockedDiff: Math.max(0, diffIdx),
      zoneIdx: 0,
      diffIdx,
      equipped: {
        weapon: {
          id: 'starter_w', name: ITEM_BASES.common.weapon, slot: 'weapon',
          rarity: 'common', rarityPl: 'Szary', color: '#9ca3af',
          stats: { atk: 7, arm: 0, hp: 0, crit: 2, spd: 0 }, passives: [], value: 10
        },
        armor: {
          id: 'starter_a', name: ITEM_BASES.common.armor, slot: 'armor',
          rarity: 'common', rarityPl: 'Szary', color: '#9ca3af',
          stats: { atk: 0, arm: 4, hp: 20, crit: 0, spd: 0 }, passives: [], value: 10
        },
        artifact: null
      },
      bag: [],
      player: {
        classId, x: 0, y: 0, radius: 13, angle: 0,
        hp: cls.baseHp + 20, en: 100, shield: 0, rad: 0,
        atkTimer: 0, recoil: 0, stealthTimer: 0, moving: false,
        skillCds: [0, 0, 0, 0]
      },
      cam: { x: 0, y: 0 }
    };
    document.getElementById('titleScreen').classList.add('hidden');
    document.getElementById('hud').classList.remove('hidden');
    startZone(0, diffIdx);
  }

  function saveGame() {
    if (!state) return;
    try {
      const payload = {
        classId: state.classId, mode: state.mode, level: state.level,
        xp: state.xp, xpNext: state.xpNext, scrap: state.scrap,
        medkits: state.medkits, maxUnlockedDiff: state.maxUnlockedDiff,
        zoneIdx: state.zoneIdx, diffIdx: state.diffIdx,
        equipped: state.equipped, bag: state.bag
      };
      localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
    } catch (_) {}
  }

  function loadSavedGame() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch (_) { return null; }
  }

  // ==================== UI WIRING & CONTROLS ====================
  function initTitleScreen() {
    const grid = document.getElementById('classGrid');
    grid.innerHTML = '';
    CLASSES.forEach(c => {
      const card = document.createElement('div');
      card.className = 'class-card' + (c.id === selectedClassId ? ' selected' : '');
      card.innerHTML = `
        <div class="cc-top">
          <span class="cc-dot" style="background:${c.color};color:${c.color}"></span>
          <span class="cc-name">${c.name}</span>
        </div>
        <div class="cc-role">${c.role}</div>
        <div class="cc-skills">${c.skills.map(s => s.name).join(' • ')}</div>
      `;
      card.onclick = () => {
        selectedClassId = c.id;
        initTitleScreen();
      };
      grid.appendChild(card);
    });

    const dSel = document.getElementById('diffSelect');
    if (!dSel.options.length) {
      DIFFICULTIES.forEach((d, i) => {
        const opt = document.createElement('option');
        opt.value = i;
        opt.textContent = d.name;
        dSel.appendChild(opt);
      });
    }

    const saved = loadSavedGame();
    const contRow = document.getElementById('continueRow');
    if (saved && saved.classId) {
      contRow.classList.remove('hidden');
      const cName = getClassDef(saved.classId).name;
      document.getElementById('btnContinue').textContent = `Kontynuuj: ${cName} (Poz. ${saved.level}, ${DIFFICULTIES[saved.diffIdx || 0].short})`;
    } else {
      contRow.classList.add('hidden');
    }
  }

  document.querySelectorAll('#modeSelect .seg-btn').forEach(btn => {
    btn.onclick = () => {
      selectedMode = btn.dataset.mode;
      document.querySelectorAll('#modeSelect .seg-btn').forEach(b => b.classList.toggle('active', b === btn));
    };
  });

  document.getElementById('diffSelect').onchange = e => { selectedDiffIdx = Number(e.target.value); };
  document.getElementById('btnStartGame').onclick = () => newGame(selectedClassId, selectedMode, selectedDiffIdx);

  document.getElementById('btnContinue').onclick = () => {
    const sv = loadSavedGame();
    if (!sv) return;
    newGame(sv.classId, sv.mode || 'solo', sv.diffIdx || 0);
    state.level = sv.level || 1;
    state.xp = sv.xp || 0;
    state.xpNext = sv.xpNext || 120;
    state.scrap = sv.scrap || 0;
    state.medkits = sv.medkits ?? 3;
    state.maxUnlockedDiff = sv.maxUnlockedDiff || 0;
    state.equipped = sv.equipped || state.equipped;
    state.bag = sv.bag || [];
    const st = calcHeroStats(state);
    state.player.hp = st.maxHp;
    startZone(sv.zoneIdx || 0, sv.diffIdx || 0);
  };

  document.getElementById('btnResetSave').onclick = () => {
    localStorage.removeItem(SAVE_KEY);
    initTitleScreen();
  };

  // HUD Buttons
  document.getElementById('btnAudio').onclick = e => {
    const m = SFX.toggle();
    e.currentTarget.textContent = m ? '🔇' : '🔊';
  };
  document.getElementById('btnBag').onclick = openBagModal;
  document.getElementById('btnOpenBag2').onclick = openBagModal;
  document.getElementById('btnBase').onclick = openBaseModal;
  document.getElementById('btnOpenBase2').onclick = openBaseModal;
  document.getElementById('btnMenu').onclick = () => {
    paused = true;
    saveGame();
    document.getElementById('hud').classList.add('hidden');
    document.getElementById('titleScreen').classList.remove('hidden');
    initTitleScreen();
  };
  document.getElementById('btnMedkit').onclick = useMedkit;
  document.getElementById('btnToggleMode').onclick = () => {
    if (!state) return;
    state.mode = state.mode === 'solo' ? 'coop' : 'solo';
    setupSkillBar();
    showToast(`Przełączono tryb na ${state.mode.toUpperCase()}`, '#93c5fd');
  };

  // Attack & Skill Touch/Mouse Buttons
  const atkBtn = document.getElementById('btnAttack');
  const startAtk = e => { e.preventDefault(); attackHeld = true; doPrimaryAttack(); };
  const stopAtk = () => { attackHeld = false; };
  atkBtn.addEventListener('pointerdown', startAtk);
  window.addEventListener('pointerup', stopAtk);
  window.addEventListener('pointercancel', stopAtk);

  for (let i = 0; i < 4; i++) {
    document.getElementById('skillBtn' + i).addEventListener('pointerdown', e => {
      e.preventDefault();
      useSkill(i);
    });
  }

  // Modal Close & Actions
  document.querySelectorAll('.close-btn').forEach(b => {
    b.onclick = () => {
      document.getElementById(b.dataset.close).classList.add('hidden');
      paused = false;
    };
  });

  document.getElementById('btnSalvageCommon').onclick = () => {
    let gained = 0;
    state.bag = state.bag.filter(it => {
      if (it.rarity === 'common') { gained += it.value; return false; }
      return true;
    });
    state.scrap += gained;
    selectedBagItemId = null;
    saveGame();
    updateHudCounts();
    renderBagModal();
    if (gained > 0) showToast(`Rozebrano Szare przedmioty (+${gained} ⚙)`, '#facc15');
  };

  document.getElementById('btnLaunchZone').onclick = () => {
    const z = Number(document.getElementById('baseZoneSelect').value);
    const d = Number(document.getElementById('baseDiffSelect').value);
    document.getElementById('baseModal').classList.add('hidden');
    startZone(z, d);
  };

  document.getElementById('btnUnlockAllDiff').onclick = () => {
    state.maxUnlockedDiff = DIFFICULTIES.length - 1;
    saveGame();
    openBaseModal();
    showToast('Odblokowano wszystkie 4 poziomy trudności!', '#fde047');
  };

  document.getElementById('btnBuyHeal').onclick = () => {
    const st = calcHeroStats(state);
    state.player.hp = st.maxHp;
    state.player.en = 100;
    showToast('Wyleczono do 100% HP i Energii!', '#4ade80');
  };

  document.getElementById('btnBuyMedkit').onclick = () => {
    if (state.scrap < 45) { showToast('Za mało złomu (potrzeba 45 ⚙)', '#f87171'); return; }
    state.scrap -= 45;
    state.medkits++;
    saveGame();
    showToast('Kupiono Apteczkę polową (+1)', '#4ade80');
  };

  document.getElementById('btnBuyCrate').onclick = () => {
    if (state.scrap < 120) { showToast('Za mało złomu (potrzeba 120 ⚙)', '#f87171'); return; }
    if (state.bag.length >= 24) { showToast('Plecak pełny!', '#f87171'); return; }
    state.scrap -= 120;
    const it = generateItem('normal', map.diffIdx, state.level); // Capped at Epic max!
    state.bag.push(it);
    SFX.loot(it.rarity);
    saveGame();
    updateHudCounts();
    showToast(`Skrzynka Borysa: ${it.name} (${it.rarityPl})`, it.color);
  };

  // Keyboard & Mouse
  window.addEventListener('keydown', e => {
    keys[e.code] = true;
    if (!state || !map) return;
    if (e.code === 'Digit1') useSkill(0);
    if (e.code === 'Digit2') useSkill(1);
    if (e.code === 'Digit3') useSkill(2);
    if (e.code === 'Digit4') useSkill(3);
    if (e.code === 'KeyQ') useMedkit();
    if (e.code === 'KeyI' || e.code === 'Tab') { e.preventDefault(); openBagModal(); }
    if (e.code === 'KeyB') openBaseModal();
    if (e.code === 'Escape') {
      document.querySelectorAll('.modal').forEach(m => m.classList.add('hidden'));
      paused = false;
    }
  });
  window.addEventListener('keyup', e => { keys[e.code] = false; });

  canvas.addEventListener('mousemove', e => {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
    mouse.active = true;
  });
  canvas.addEventListener('mousedown', e => {
    if (e.button === 0) { mouse.down = true; mouse.active = true; }
  });
  window.addEventListener('mouseup', () => { mouse.down = false; });

  // Virtual Thumbstick on left side of canvas
  canvas.addEventListener('touchstart', e => {
    for (const t of e.changedTouches) {
      if (!joy.active && t.clientX < W * 0.6) {
        joy.active = true;
        joy.id = t.identifier;
        joy.startX = t.clientX;
        joy.startY = t.clientY;
        joy.curX = t.clientX;
        joy.curY = t.clientY;
        joy.dx = 0;
        joy.dy = 0;
        mouse.active = false;
      }
    }
  }, { passive: true });

  canvas.addEventListener('touchmove', e => {
    for (const t of e.changedTouches) {
      if (joy.active && t.identifier === joy.id) {
        const dx = t.clientX - joy.startX;
        const dy = t.clientY - joy.startY;
        const maxR = 46;
        const d = Math.hypot(dx, dy);
        const clamped = Math.min(d, maxR);
        const ang = Math.atan2(dy, dx);
        joy.curX = joy.startX + Math.cos(ang) * clamped;
        joy.curY = joy.startY + Math.sin(ang) * clamped;
        joy.dx = d > 6 ? (Math.cos(ang) * (clamped / maxR)) : 0;
        joy.dy = d > 6 ? (Math.sin(ang) * (clamped / maxR)) : 0;
      }
    }
  }, { passive: true });

  function endTouch(e) {
    for (const t of e.changedTouches) {
      if (joy.active && t.identifier === joy.id) {
        joy.active = false;
        joy.id = null;
        joy.dx = 0;
        joy.dy = 0;
      }
    }
  }
  canvas.addEventListener('touchend', endTouch, { passive: true });
  canvas.addEventListener('touchcancel', endTouch, { passive: true });

  // ==================== MAIN LOOP ====================
  function loop(ts) {
    const dt = Math.min(0.05, (ts - lastTime) / 1000 || 0.016);
    lastTime = ts;
    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  initTitleScreen();
  running = true;
  requestAnimationFrame(loop);
})();
