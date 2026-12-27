(() => {
  const SAVE_KEY = 'strefarz_rpg_proto_v2';

  // Exact balance from /workspace/gra-strefa/balans-i-loot.json
  const RARITIES = [
    { id: 'common',    name: 'Common',    pl: 'Szary',     color: '#9ca3af', statMult: 1.0,  affixRange: [1, 1], passives: 0, scrap: 5 },
    { id: 'uncommon',  name: 'Uncommon',  pl: 'Zielony',   color: '#22c55e', statMult: 1.25, affixRange: [1, 2], passives: 0, scrap: 12 },
    { id: 'epic',      name: 'Epic',      pl: 'Niebieski', color: '#3b82f6', statMult: 1.6,  affixRange: [2, 3], passives: 0, scrap: 28 },
    { id: 'legendary', name: 'Legendary', pl: 'Złoty',     color: '#eab308', statMult: 2.1,  affixRange: [3, 4], passives: 1, scrap: 70 },
    { id: 'godlike',   name: 'Godlike',   pl: 'Czerwony',  color: '#ef4444', statMult: 2.85, affixRange: [4, 4], passives: 2, scrap: 180 }
  ];

  const DIFFICULTIES = [
    { id: 0, key: 'zwiad',    name: 'Zwiad',        sub: 'Normal',  hpMult: 1.0, dmgMult: 1.0, lootMult: 1.0, xpMult: 1.0, sideChance: 0.18, weights: [68.0, 24.0, 6.5, 1.4, 0.1] },
    { id: 1, key: 'skazenie', name: 'Skażenie',     sub: 'Koszmar', hpMult: 2.2, dmgMult: 1.7, lootMult: 1.6, xpMult: 1.8, sideChance: 0.25, weights: [48.0, 32.0, 15.0, 4.4, 0.6] },
    { id: 2, key: 'emisja',   name: 'Emisja',       sub: 'Piekło',  hpMult: 4.8, dmgMult: 2.9, lootMult: 2.5, xpMult: 3.0, sideChance: 0.32, weights: [28.0, 34.0, 25.0, 10.5, 2.5] },
    { id: 3, key: 'jadro',    name: 'Jądro Strefy', sub: 'Inferno', hpMult: 9.5, dmgMult: 4.6, lootMult: 3.9, xpMult: 5.0, sideChance: 0.40, weights: [12.0, 28.0, 34.0, 19.5, 6.5] }
  ];

  const ZONES = ['Zardzewiałe Bloki', 'Kanały Chłodnicze', 'Zajezdnia „Wschód”'];
  const SIDE_AFFIXES = ['Napromieniowany', 'Pancerny', 'Furia', 'Regeneracja', 'Wampiryzm', 'Anomalia EMP'];

  const SLOTS = [
    { id: 'weapon',   label: 'Broń' },
    { id: 'suit',     label: 'Kombinezon' },
    { id: 'artifact', label: 'Artefakt' },
    { id: 'module',   label: 'Moduł' }
  ];

  // Item names from /workspace/gra-strefa/fabula-akt1.md
  const ITEM_NAMES = {
    common: {
      weapon: ['Zardzewiały Dwurur', 'Stary AK-74', 'Pistolet Makarowa'],
      suit: ['Płaszcz Zwiadowcy', 'Kurtka Kordonu'],
      artifact: ['Odłamek Kwarcu', 'Zmatowiały Kryształ'],
      module: ['Prosty Detektor', 'Stary Filtr']
    },
    uncommon: {
      weapon: ['Strzelba Kordonu', 'Karabinek Polowy'],
      suit: ['Kombinezon „Świt”', 'Kamizelka Taktyczna'],
      artifact: ['Bursztyn Radiacyjny', 'Krwawy Kamień'],
      module: ['Detektor Echo', 'Chip Celowniczy']
    },
    epic: {
      weapon: ['Karabin „Sokolnik”', 'Wintoriez Zwiadowcy'],
      suit: ['Egzoszkielet Serii 3', 'Pancerz SEVA-2'],
      artifact: ['Serce Elektro', 'Kompas Strefy'],
      module: ['Detektor Weles', 'Moduł Bojowy MK-II']
    },
    legendary: {
      weapon: ['„Gromowładny” MK-IV', 'Karabin Gaussa „Błysk”'],
      suit: ['Pancerz Likwidatora „Młot”', 'Egzoszkielet „Tytan-9”'],
      artifact: ['Łza Emisji', 'Serce Oazy'],
      module: ['Rdzeń Weles-X', 'Procesor Taktyczny Alfa']
    },
    godlike: {
      weapon: ['„Kataklizm” (Prototyp 00)', 'Dezintegrator Monolitu'],
      suit: ['Skafander Jądra „Kronsztad”', 'Pancerz Osobliwości'],
      artifact: ['Krwawy Rdzeń Anomalii', 'Oko Jądra Strefy'],
      module: ['Relikt Kontrolera 00', 'Matryca Emisji']
    }
  };

  const PREFIXES = ['Wzmocniony', 'Skażony', 'Precyzyjny', 'Izotopowy', 'Kordonowy', 'Anomalny'];
  const SUFFIXES = ['Przebicia', 'Ocalałego', 'Emisji', 'Łowcy', 'Wysokiego Napięcia', 'Jądra'];

  const UNIQUE_PERKS = [
    { id: 'lifesteal', text: '+12% kradzieży życia przy każdym ataku' },
    { id: 'thorns',    text: 'Odbija 25% otrzymanych obrażeń w atakującego' },
    { id: 'exec',      text: '+30% obrażeń przeciwko wrogom poniżej 40% HP' },
    { id: 'radNova',   text: 'Co turę zadaje wrogowi +15% ATK obrażeń od anomalii' },
    { id: 'startArm',  text: 'Na start walki daje +35% pancerza' },
    { id: 'critBoost', text: 'Trafienia krytyczne zadają dodatkowe +25% obrażeń' }
  ];

  // 5 classes & exact skill names from /workspace/gra-strefa/fabula-akt1.md
  const CLASSES = [
    {
      id: 'szturmowiec',
      name: 'Szturmowiec',
      role: 'Tank / Strzelba',
      desc: 'Obrażenia ze strzelby skalowane z Pancerzem + kontratak solo; prowokacja i tarcza w co-opie.',
      base: { hp: 138, atk: 16, armor: 18, crit: 12 },
      skills: {
        solo: [
          { id: 's1', name: 'Ołów z Bliska', cd: 0, desc: '115% ATK + 45% aktualnego pancerza.', type: 'dmg_armor' },
          { id: 's2', name: 'Pancerne Natarcie', cd: 2, desc: '150% ATK + 55% pancerza, ogłusza na 1 turę.', type: 'stun_hit' },
          { id: 's3', name: 'Tarcza Kordonu', cd: 2, desc: '+30 pancerza i kontratak za 85% ATK.', type: 'armor_hit' },
          { id: 's4', name: 'Ogień Zaporowy', cd: 3, desc: 'Leczy 32% HP, +16 pancerza i bije 95% ATK.', type: 'heal_hit' }
        ],
        coop: [
          { id: 's1', name: 'Ołów z Bliska', cd: 0, desc: '105% ATK + 35% pancerza.', type: 'dmg_armor' },
          { id: 's2', name: 'Pancerne Natarcie', cd: 2, desc: 'Prowokacja bossa: +40 pancerza, -25% ATK wroga.', type: 'debuff_armor' },
          { id: 's3', name: 'Tarcza Kordonu', cd: 3, desc: 'Tarcza drużynowa (+35 pancerza) + kontratak.', type: 'armor_hit' },
          { id: 's4', name: 'Ogień Zaporowy', cd: 3, desc: 'Leczy 32% HP i osłabia wroga.', type: 'heal_hit' }
        ]
      }
    },
    {
      id: 'zwiadowca',
      name: 'Zwiadowca',
      role: 'Snajper / Krytyki',
      desc: 'Wysokie krytyki, przebicie pancerza, uniki i kradzież życia z krytów.',
      base: { hp: 100, atk: 21, armor: 8, crit: 28 },
      skills: {
        solo: [
          { id: 'z1', name: 'Strzał w Szczelinę', cd: 0, desc: '120% ATK (+20% szansy na kryt, kryt leczy 15% HP).', type: 'crit_shot' },
          { id: 'z2', name: 'Znak Łowcy', cd: 2, desc: '100% ATK + Krwawienie (3 tury) i osłabienie.', type: 'bleed_hit' },
          { id: 'z3', name: 'Cień Zgliszczy', cd: 3, desc: 'Unik następnego ciosu + leczenie 24% HP.', type: 'dodge_heal' },
          { id: 'z4', name: 'Seria Przebijająca', cd: 3, desc: 'Gwarantowany KRYT 185% ATK, przebija pancerz.', type: 'gauss' }
        ],
        coop: [
          { id: 'z1', name: 'Strzał w Szczelinę', cd: 0, desc: '120% ATK (+20% kryt).', type: 'crit_shot' },
          { id: 'z2', name: 'Znak Łowcy', cd: 2, desc: 'Oznacza słaby punkt (+25% dmg dla drużyny) + Krwawienie.', type: 'bleed_hit' },
          { id: 'z3', name: 'Cień Zgliszczy', cd: 3, desc: 'Unik + leczenie 24% HP.', type: 'dodge_heal' },
          { id: 'z4', name: 'Seria Przebijająca', cd: 3, desc: 'Gwarantowany KRYT 185% ATK.', type: 'gauss' }
        ]
      }
    },
    {
      id: 'technik',
      name: 'Technik',
      role: 'Drony i Wieżyczki',
      desc: 'Wieżyczki, drony przejmujące część ciosów i miny EMP — świetny solo i w co-opie.',
      base: { hp: 114, atk: 16, armor: 14, crit: 14 },
      skills: {
        solo: [
          { id: 't1', name: 'Dron Zwiadowczy', cd: 0, desc: '110% ATK (+30% jeśli stoi Wieżyczka MK-I).', type: 'emp_shot' },
          { id: 't2', name: 'Wieżyczka MK-I', cd: 3, desc: 'Bije co turę za 65% ATK i blokuje 25% ciosu (4 tury).', type: 'summon_drone' },
          { id: 't3', name: 'Mina EMP', cd: 2, desc: '135% ATK + ogłuszenie na 1 turę.', type: 'stun_hit' },
          { id: 't4', name: 'Przeciążenie Obwodu', cd: 3, desc: '145% ATK, +20 pancerza i leczy 24% HP.', type: 'overdrive' }
        ],
        coop: [
          { id: 't1', name: 'Dron Zwiadowczy', cd: 0, desc: '110% ATK, osłabia cel.', type: 'emp_shot' },
          { id: 't2', name: 'Wieżyczka MK-I', cd: 3, desc: 'Bije co turę za 65% ATK i osłania ekipę (4 tury).', type: 'summon_drone' },
          { id: 't3', name: 'Mina EMP', cd: 2, desc: 'Ogłuszenie wroga i -25% obrażeń.', type: 'stun_hit' },
          { id: 't4', name: 'Przeciążenie Obwodu', cd: 3, desc: 'Naprawa pancerza (+25) i leczenie 28% HP.', type: 'overdrive' }
        ]
      }
    },
    {
      id: 'anomalista',
      name: 'Anomalista',
      role: 'Artefakty / Radiacja',
      desc: 'Im wyższe własne napromieniowanie (+12% DMG/ładunek), tym potężniejsze anomalie.',
      base: { hp: 106, atk: 20, armor: 10, crit: 18 },
      skills: {
        solo: [
          { id: 'a1', name: 'Wyładowanie Elektro', cd: 0, desc: '115% ATK (+1 ładunek Radiacji = +12% DMG).', type: 'rad_bolt' },
          { id: 'a2', name: 'Fala Grawitacyjna', cd: 2, desc: '140% ATK + skażenie (3 tury) i +1 Radiacji.', type: 'rad_dot' },
          { id: 'a3', name: 'Płaszcz Izotopowy', cd: 3, desc: 'Leczy 30% HP i daje +24 pancerza.', type: 'heal_armor' },
          { id: 'a4', name: 'Rozbłysk Emisji', cd: 3, desc: 'Zużywa Radiację: 130% + 45% ATK za każdy ładunek!', type: 'rad_nova' }
        ],
        coop: [
          { id: 'a1', name: 'Wyładowanie Elektro', cd: 0, desc: '115% ATK (+1 Radiacji).', type: 'rad_bolt' },
          { id: 'a2', name: 'Fala Grawitacyjna', cd: 2, desc: '130% ATK + ogłuszenie (kontrola tłumu).', type: 'stun_hit' },
          { id: 'a3', name: 'Płaszcz Izotopowy', cd: 3, desc: 'Leczy 30% HP i +26 pancerza.', type: 'heal_armor' },
          { id: 'a4', name: 'Rozbłysk Emisji', cd: 3, desc: 'Wybuch AoE skalowany Radiacją.', type: 'rad_nova' }
        ]
      }
    },
    {
      id: 'chemik',
      name: 'Chemik',
      role: 'Kwas / Wsparcie',
      desc: 'Solo topi wrogów kwasem i truciznami z samoleczeniem z DoT; w co-opie daje stymulanty.',
      base: { hp: 112, atk: 17, armor: 11, crit: 15 },
      skills: {
        solo: [
          { id: 'c1', name: 'Kwasowy Rozpylacz', cd: 0, desc: '100% ATK + Trucizna (bije co turę i leczy Cię).', type: 'poison_hit' },
          { id: 'c2', name: 'Chmura Skażenia', cd: 2, desc: '115% ATK + 3 warstwy Trucizny i -25% ATK wroga.', type: 'poison_heavy' },
          { id: 'c3', name: 'Zastrzyk Stymulantu', cd: 3, desc: 'Leczy 42% maks. HP i +14 pancerza.', type: 'heal_armor' },
          { id: 'c4', name: 'Katalizator Toksyn', cd: 3, desc: '125% ATK + wybuch za każdą warstwę Trucizny!', type: 'poison_det' }
        ],
        coop: [
          { id: 'c1', name: 'Kwasowy Rozpylacz', cd: 0, desc: '100% ATK + Trucizna.', type: 'poison_hit' },
          { id: 'c2', name: 'Chmura Skażenia', cd: 2, desc: 'Osłabia bossa (-25% ATK) i nakłada Truciznę.', type: 'poison_heavy' },
          { id: 'c3', name: 'Zastrzyk Stymulantu', cd: 3, desc: 'Leczy 45% HP i czyści radiację drużyny.', type: 'heal_armor' },
          { id: 'c4', name: 'Katalizator Toksyn', cd: 3, desc: 'Wybuch toksyn + wzmocnienie ekipy.', type: 'poison_det' }
        ]
      }
    }
  ];

  // Enemies & Bosses from /workspace/gra-strefa/fabula-akt1.md
  const MOBS = [
    { name: 'Ślepy Ogar',           hp: 58, atk: 11, art: 'hound' },
    { name: 'Maruder Kordonu',      hp: 66, atk: 13, art: 'stalker' },
    { name: 'Zainfekowany Monter',  hp: 74, atk: 14, art: 'mutant' },
    { name: 'Skoczek Anomalii',     hp: 62, atk: 15, art: 'drone' }
  ];

  const SIDE_BOSSES = [
    { name: 'Rzeźnik z Kotłowni', hp: 148, atk: 21, art: 'sideboss', tag: 'RZADKI SIDE-BOSS' },
    { name: 'Węzeł-09',           hp: 140, atk: 22, art: 'drone',    tag: 'RZADKI SIDE-BOSS' },
    { name: 'Widmo Torowiska',    hp: 136, atk: 23, art: 'sideboss', tag: 'RZADKI SIDE-BOSS' }
  ];

  const ACT_BOSS = {
    name: 'Nadzorca „Krab-7”',
    hp: 220,
    atk: 25,
    art: 'boss',
    tag: 'BOSS AKTU I'
  };

  let state = null;
  let combat = null;

  const $ = (id) => document.getElementById(id);
  const rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

  function saveState() {
    if (!state) return;
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch {}
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) return JSON.parse(raw);
    } catch {}
    return null;
  }

  const getClassDef = (id) => CLASSES.find(c => c.id === id) || CLASSES[0];
  const getDiff = () => DIFFICULTIES[state.difficulty] || DIFFICULTIES[0];

  function computeHeroStats() {
    const cls = getClassDef(state.classId);
    const lvl = state.level;
    let maxHp = cls.base.hp + (lvl - 1) * 16;
    let atk = cls.base.atk + (lvl - 1) * 3;
    let armor = cls.base.armor + (lvl - 1) * 2;
    let crit = cls.base.crit;
    const perks = new Set();

    Object.values(state.equipped).forEach(item => {
      if (!item) return;
      maxHp += item.stats.hp || 0;
      atk += item.stats.atk || 0;
      armor += item.stats.armor || 0;
      crit += item.stats.crit || 0;
      (item.perks || []).forEach(p => perks.add(p.id));
    });
    crit = Math.min(85, crit);
    return { maxHp, atk, armor, crit, perks };
  }

  // ---------- LOOT GENERATOR (matches balans-i-loot.json) ----------
  function rollRarity(source = 'mob') {
    const diff = getDiff();
    let w = [...diff.weights]; // [common, uncommon, epic, legendary, godlike]
    let minIdx = 0;

    if (source === 'side') {
      minIdx = diff.id === 0 ? 1 : 2; // Uncommon on Zwiad, Epic on higher
      w[3] *= 4.0;
      w[4] *= 4.0;
    } else if (source === 'boss') {
      minIdx = diff.id === 0 ? 2 : 3; // Epic on Zwiad, Legendary on higher
      w[3] *= 6.0;
      w[4] *= 6.0;
    } else if (source === 'cache') {
      minIdx = 1;
      w[3] *= 1.8;
      w[4] *= 2.0;
    }

    for (let i = 0; i < minIdx; i++) w[i] = 0;
    const sum = w.reduce((a, b) => a + b, 0);
    let r = Math.random() * sum;
    for (let i = 0; i < w.length; i++) {
      r -= w[i];
      if (r <= 0) return RARITIES[i];
    }
    return RARITIES[minIdx];
  }

  function generateItem(source = 'mob') {
    const rarity = rollRarity(source);
    const slot = pick(SLOTS);
    const diff = getDiff();
    const power = (1 + (state.level - 1) * 0.16) * diff.lootMult * rarity.statMult;

    const stats = {};
    const pool = ['atk', 'hp', 'armor', 'crit'];
    const primary = slot.id === 'weapon' ? 'atk' : slot.id === 'suit' ? 'armor' : slot.id === 'artifact' ? 'hp' : 'crit';
    const affixCount = rand(rarity.affixRange[0], rarity.affixRange[1]);
    const chosen = [primary];
    while (chosen.length < affixCount) {
      const cand = pick(pool);
      if (!chosen.includes(cand)) chosen.push(cand);
    }

    chosen.forEach((st, idx) => {
      const weight = idx === 0 ? 1.0 : 0.65;
      if (st === 'atk') stats.atk = Math.max(2, Math.round(rand(4, 7) * power * weight));
      if (st === 'hp') stats.hp = Math.max(8, Math.round(rand(16, 26) * power * weight));
      if (st === 'armor') stats.armor = Math.max(2, Math.round(rand(3, 6) * power * weight));
      if (st === 'crit') stats.crit = Math.min(28, Math.max(2, Math.round(rand(2, 4) * (1 + rarity.statMult * 0.35) * weight)));
    });

    const perks = [];
    const perkPool = [...UNIQUE_PERKS].sort(() => Math.random() - 0.5);
    for (let i = 0; i < rarity.passives; i++) perks.push(perkPool[i]);

    const baseName = pick(ITEM_NAMES[rarity.id][slot.id]);
    const displayName = (rarity.id === 'legendary' || rarity.id === 'godlike')
      ? `${baseName} ${pick(SUFFIXES)}`
      : `${pick(PREFIXES)} ${baseName}`;

    return {
      uid: 'it_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6),
      name: displayName,
      slot: slot.id,
      slotLabel: slot.label,
      rarity: rarity.id,
      rarityName: rarity.name,
      rarityPl: rarity.pl,
      stats,
      perks,
      scrap: Math.round(rarity.scrap * diff.lootMult)
    };
  }

  // ---------- RNG MAP GENERATOR (8–12 rooms per floor) ----------
  function generateMap() {
    const size = 5;
    const targetRooms = rand(8, 12);
    const grid = Array.from({ length: size }, (_, y) =>
      Array.from({ length: size }, (_, x) => ({
        x, y, active: false, type: 'empty', cleared: false, seen: false
      }))
    );

    let cx = 0, cy = 2;
    grid[cy][cx].active = true;
    grid[cy][cx].type = 'start';
    grid[cy][cx].cleared = true;
    grid[cy][cx].seen = true;

    const path = [[cx, cy]];
    while (cx < size - 1) {
      const moves = [];
      if (cx < size - 1) moves.push([cx + 1, cy], [cx + 1, cy]);
      if (cy > 0 && !grid[cy - 1][cx].active) moves.push([cx, cy - 1]);
      if (cy < size - 1 && !grid[cy + 1][cx].active) moves.push([cx, cy + 1]);
      const [nx, ny] = pick(moves);
      cx = nx; cy = ny;
      grid[cy][cx].active = true;
      path.push([cx, cy]);
    }
    const [bx, by] = path[path.length - 1];
    grid[by][bx].type = 'boss';

    let guard = 0;
    while (path.length < targetRooms && guard < 120) {
      guard++;
      const [rx, ry] = pick(path);
      const [dx, dy] = pick([[1,0],[-1,0],[0,1],[0,-1]]);
      const nx = rx + dx, ny = ry + dy;
      if (nx >= 0 && nx < size && ny >= 0 && ny < size && !grid[ny][nx].active) {
        grid[ny][nx].active = true;
        path.push([nx, ny]);
      }
    }

    const candidates = path.filter(([x, y]) => grid[y][x].type === 'empty').sort(() => Math.random() - 0.5);
    let idx = 0;
    if (candidates[idx]) { const [x, y] = candidates[idx++]; grid[y][x].type = 'camp'; }
    const caches = rand(1, 2);
    for (let i = 0; i < caches && candidates[idx]; i++) {
      const [x, y] = candidates[idx++]; grid[y][x].type = 'loot';
    }
    // Side boss chance from balans-i-loot.json (18% -> 40%)
    const diff = getDiff();
    if (Math.random() < diff.sideChance && candidates[idx]) {
      const [x, y] = candidates[idx++]; grid[y][x].type = 'side';
    }
    while (candidates[idx]) {
      const [x, y] = candidates[idx++]; grid[y][x].type = 'mob';
    }

    const zoneName = pick(ZONES);
    state.map = { size, grid, px: 0, py: 2, seed: rand(1000, 9999), zoneName, rooms: path.length };
    revealNeighbors(0, 2);
    log(`Strefa: ${zoneName} (mapa RNG #${state.map.seed}, ${path.length} sektorów, poziom: ${diff.name}).`, 'warn');
  }

  function revealNeighbors(x, y) {
    const { size, grid } = state.map;
    [[0,0],[1,0],[-1,0],[0,1],[0,-1]].forEach(([dx, dy]) => {
      const nx = x + dx, ny = y + dy;
      if (nx >= 0 && nx < size && ny >= 0 && ny < size && grid[ny][nx].active) grid[ny][nx].seen = true;
    });
  }

  function log(msg, cls = '') {
    const box = $('logBox');
    const div = document.createElement('div');
    div.className = 'log-line ' + cls;
    div.textContent = msg;
    box.appendChild(div);
    box.scrollTop = box.scrollHeight;
  }

  function floatText(text, color = '#fff') {
    const layer = $('floatLayer');
    const el = document.createElement('div');
    el.className = 'float-num';
    el.style.color = color;
    el.style.left = (42 + rand(-14, 14)) + '%';
    el.textContent = text;
    layer.appendChild(el);
    setTimeout(() => el.remove(), 800);
  }

  function flashViewport() {
    const vp = $('fppViewport');
    vp.classList.remove('hit-flash');
    void vp.offsetWidth;
    vp.classList.add('hit-flash');
  }

  // ---------- FPP SVG RENDERER ----------
  function renderFpp(mode = 'corridor', enemy = null) {
    const svg = $('fppSvg');
    const isBoss = enemy && enemy.isBoss;
    const isSide = enemy && enemy.isSide;
    const accent = isBoss ? '#ef4444' : isSide ? '#eab308' : '#a3e635';

    let entitySvg = '';
    if (enemy) {
      if (enemy.art === 'boss') {
        entitySvg = `
          <g transform="translate(180,108)">
            <ellipse cx="0" cy="54" rx="60" ry="12" fill="rgba(0,0,0,0.65)"/>
            <rect x="-38" y="-42" width="76" height="84" rx="14" fill="#2c1616" stroke="#ef4444" stroke-width="2.5"/>
            <path d="M-38,-10 L-62,-28 L-56,16 Z M38,-10 L62,-28 L56,16 Z" fill="#211212" stroke="#b91c1c" stroke-width="2"/>
            <circle cx="0" cy="-50" r="19" fill="#1c1111" stroke="#ef4444" stroke-width="2"/>
            <rect x="-12" y="-54" width="24" height="7" rx="3" fill="#ef4444"/>
            <circle cx="0" cy="-6" r="14" fill="#7f1d1d" stroke="#fca5a5" stroke-width="2"/>
            <circle cx="0" cy="-6" r="6" fill="#ef4444"/>
          </g>`;
      } else if (enemy.art === 'sideboss') {
        entitySvg = `
          <g transform="translate(180,112)">
            <ellipse cx="0" cy="48" rx="46" ry="10" fill="rgba(0,0,0,0.6)"/>
            <path d="M-28,42 L-34,-20 L0,-54 L34,-20 L28,42 Z" fill="#292110" stroke="#eab308" stroke-width="2.5"/>
            <circle cx="-10" cy="-24" r="4" fill="#fde047"/>
            <circle cx="10" cy="-24" r="4" fill="#fde047"/>
            <path d="M-38,10 L-50,-18 M38,10 L50,-18" stroke="#f59e0b" stroke-width="5" stroke-linecap="round"/>
          </g>`;
      } else if (enemy.art === 'drone') {
        entitySvg = `
          <g transform="translate(180,96)">
            <ellipse cx="0" cy="60" rx="34" ry="8" fill="rgba(0,0,0,0.5)"/>
            <polygon points="0,-32 38,-6 24,22 -24,22 -38,-6" fill="#1e293b" stroke="${isSide ? '#eab308' : '#38bdf8'}" stroke-width="2"/>
            <circle cx="0" cy="-4" r="11" fill="#0f172a" stroke="#ef4444" stroke-width="2"/>
            <circle cx="0" cy="-4" r="5" fill="#ef4444"/>
          </g>`;
      } else if (enemy.art === 'stalker') {
        entitySvg = `
          <g transform="translate(180,112)">
            <ellipse cx="0" cy="48" rx="36" ry="9" fill="rgba(0,0,0,0.6)"/>
            <rect x="-22" y="-18" width="44" height="60" rx="10" fill="#1f2922" stroke="#9ca3af" stroke-width="2"/>
            <circle cx="0" cy="-34" r="16" fill="#161d18" stroke="#9ca3af" stroke-width="2"/>
            <circle cx="-6" cy="-34" r="4" fill="#a3e635"/>
            <circle cx="6" cy="-34" r="4" fill="#a3e635"/>
            <line x1="14" y1="6" x2="46" y2="-4" stroke="#cbd5e1" stroke-width="4" stroke-linecap="round"/>
          </g>`;
      } else {
        entitySvg = `
          <g transform="translate(180,116)">
            <ellipse cx="0" cy="44" rx="40" ry="9" fill="rgba(0,0,0,0.6)"/>
            <path d="M-30,36 Q-32,-18 0,-36 Q32,-18 30,36 Z" fill="#231c18" stroke="#a8a29e" stroke-width="2"/>
            <circle cx="-9" cy="-14" r="3.5" fill="#ef4444"/>
            <circle cx="9" cy="-14" r="3.5" fill="#ef4444"/>
            <path d="M-10,2 L-5,8 L0,2 L5,8 L10,2" fill="none" stroke="#e7e5e4" stroke-width="2"/>
          </g>`;
      }
    } else if (mode === 'camp') {
      entitySvg = `
        <g transform="translate(180,136)">
          <ellipse cx="0" cy="24" rx="44" ry="11" fill="rgba(245,158,11,0.22)"/>
          <path d="M-18,18 Q0,-30 18,18 Z" fill="#f97316"/>
          <path d="M-10,18 Q0,-14 10,18 Z" fill="#fde047"/>
        </g>`;
    } else if (mode === 'loot') {
      entitySvg = `
        <g transform="translate(180,130)">
          <rect x="-32" y="-14" width="64" height="36" rx="5" fill="#1e293b" stroke="#3b82f6" stroke-width="2.5"/>
          <line x1="-32" y1="0" x2="32" y2="0" stroke="#60a5fa" stroke-width="2"/>
          <rect x="-6" y="-5" width="12" height="10" rx="2" fill="#eab308"/>
        </g>`;
    }

    const droneSvg = (combat && combat.droneTurns > 0)
      ? `<g transform="translate(56,145)">
           <rect x="-16" y="-10" width="32" height="20" rx="4" fill="#0f172a" stroke="#38bdf8" stroke-width="2"/>
           <circle cx="6" cy="0" r="4" fill="#38bdf8"/>
         </g>` : '';

    svg.innerHTML = `
      <defs>
        <radialGradient id="fogG" cx="50%" cy="45%" r="65%">
          <stop offset="0%" stop-color="${accent}" stop-opacity="0.16"/>
          <stop offset="100%" stop-color="#050806" stop-opacity="0.96"/>
        </radialGradient>
      </defs>
      <rect width="360" height="200" fill="#0a0f0c"/>
      <polygon points="0,0 110,55 110,145 0,200" fill="#131b15" stroke="#223025" stroke-width="1.5"/>
      <polygon points="360,0 250,55 250,145 360,200" fill="#131b15" stroke="#223025" stroke-width="1.5"/>
      <polygon points="0,200 110,145 250,145 360,200" fill="#0d130f" stroke="#1e2a21" stroke-width="1"/>
      <polygon points="0,0 110,55 250,55 360,0" fill="#0c110e"/>
      <rect x="110" y="55" width="140" height="90" fill="#090d0a" stroke="#253428" stroke-width="1.5"/>
      <rect width="360" height="200" fill="url(#fogG)"/>
      <circle cx="70" cy="40" r="1.5" fill="${accent}" opacity="0.6"/>
      <circle cx="290" cy="65" r="1.5" fill="${accent}" opacity="0.5"/>
      <circle cx="145" cy="30" r="1.2" fill="${accent}" opacity="0.4"/>
      ${entitySvg}
      ${droneSvg}
    `;
  }

  // ---------- COMBAT ----------
  function startCombat(type) {
    const diff = getDiff();
    const lvlScale = 1 + (state.level - 1) * 0.14;
    let tmpl, isSide = false, isBoss = false, affix = null;

    if (type === 'side') {
      tmpl = pick(SIDE_BOSSES);
      affix = pick(SIDE_AFFIXES);
      isSide = true;
      log(`ALARM! Rzadki Side-Boss: ${tmpl.name} [${affix}]! (4× szansa na Legendary/Godlike)`, 'warn');
    } else if (type === 'boss') {
      tmpl = ACT_BOSS;
      isBoss = true;
      log(`BOSS AKTU I: ${tmpl.name} broni przekaźnika w Zajezdni „Wschód”!`, 'bad');
    } else {
      tmpl = pick(MOBS);
      log(`Starcie FPP: ${tmpl.name} wychodzi z mroku!`, 'warn');
    }

    let maxHp = Math.round(tmpl.hp * diff.hpMult * lvlScale);
    let atk = Math.round(tmpl.atk * diff.dmgMult * lvlScale);
    if (affix === 'Pancerny') maxHp = Math.round(maxHp * 1.25);
    if (affix === 'Furia') atk = Math.round(atk * 1.2);

    const heroStats = computeHeroStats();
    combat = {
      enemy: {
        name: affix ? `${tmpl.name} [${affix}]` : tmpl.name,
        tag: tmpl.tag || 'WRÓG STREFY',
        art: tmpl.art,
        affix,
        maxHp, hp: maxHp, atk,
        isSide, isBoss,
        poison: 0, bleed: 0, stun: 0, weak: 0
      },
      cds: {},
      radStacks: 0,
      droneTurns: 0,
      dodgeNext: false,
      armor: heroStats.perks.has('startArm') ? Math.round(heroStats.armor * 1.35) : heroStats.armor
    };

    $('combatPanel').classList.remove('hidden');
    $('mapPanel').classList.add('hidden');
    $('enemyHud').classList.remove('hidden');
    renderCombat();
  }

  function useSkill(skill) {
    if (!combat || (combat.cds[skill.id] || 0) > 0) return;

    const stats = computeHeroStats();
    const e = combat.enemy;
    let dmg = 0, isCrit = false;
    const radMult = 1 + combat.radStacks * 0.12;

    const calcDmg = (mult, bonusCrit = 0, forceCrit = false, flatBonus = 0) => {
      let base = stats.atk * mult * radMult + flatBonus;
      if (stats.perks.has('exec') && e.hp < e.maxHp * 0.4) base *= 1.3;
      const critChance = stats.crit + bonusCrit;
      if (forceCrit || Math.random() * 100 < critChance) {
        isCrit = true;
        base *= stats.perks.has('critBoost') ? 1.9 : 1.65;
      }
      return Math.max(1, Math.round(base * (0.92 + Math.random() * 0.16)));
    };

    switch (skill.type) {
      case 'dmg_armor': dmg = calcDmg(1.15, 0, false, combat.armor * 0.45); break;
      case 'armor_hit': combat.armor += 30; dmg = calcDmg(0.85); log('+30 pancerza i kontratak!', 'good'); break;
      case 'debuff_armor': combat.armor += 40; e.weak = 2; dmg = calcDmg(0.65); log('Prowokacja: +40 pancerza, -25% ATK wroga.', 'good'); break;
      case 'stun_hit': dmg = calcDmg(1.45, 0, false, combat.armor * 0.35); e.stun = 1; log('Ogłuszenie! Wróg traci turę.', 'good'); break;
      case 'heal_hit': {
        const h = Math.round(stats.maxHp * 0.32);
        state.hp = Math.min(stats.maxHp, state.hp + h);
        combat.armor += 16;
        dmg = calcDmg(0.95);
        log(`Leczenie +${h} HP, +16 pancerza i ogień zaporowy.`, 'good');
        break;
      }
      case 'heal_armor': {
        const h = Math.round(stats.maxHp * 0.38);
        state.hp = Math.min(stats.maxHp, state.hp + h);
        combat.armor += 20;
        floatText(`+${h} HP`, '#22c55e');
        log(`Regeneracja +${h} HP i +20 pancerza.`, 'good');
        break;
      }
      case 'crit_shot':
        dmg = calcDmg(1.2, 20);
        if (isCrit) {
          const h = Math.round(stats.maxHp * 0.15);
          state.hp = Math.min(stats.maxHp, state.hp + h);
          log(`Krytyk Zwiadowcy! Kradzież życia +${h} HP.`, 'good');
        }
        break;
      case 'bleed_hit': dmg = calcDmg(1.0, 10); e.bleed = Math.min(5, e.bleed + 3); e.weak = 2; log('Znak Łowcy: krwawienie i osłabienie!', 'warn'); break;
      case 'gauss': dmg = calcDmg(1.85, 0, true); break;
      case 'dodge_heal': {
        combat.dodgeNext = true;
        const h = Math.round(stats.maxHp * 0.24);
        state.hp = Math.min(stats.maxHp, state.hp + h);
        floatText(`UNIK +${h}`, '#38bdf8');
        log(`Cień Zgliszczy: unik + ${h} HP.`, 'good');
        break;
      }
      case 'emp_shot': dmg = calcDmg(combat.droneTurns > 0 ? 1.4 : 1.1); break;
      case 'summon_drone': combat.droneTurns = 4; dmg = calcDmg(0.65); log('Wieżyczka MK-I aktywna (4 tury)!', 'good'); break;
      case 'overdrive': {
        const h = Math.round(stats.maxHp * 0.24);
        state.hp = Math.min(stats.maxHp, state.hp + h);
        combat.armor += 20;
        dmg = calcDmg(1.45);
        if (combat.droneTurns > 0) combat.droneTurns += 2;
        break;
      }
      case 'rad_bolt': combat.radStacks = Math.min(5, combat.radStacks + 1); dmg = calcDmg(1.15); break;
      case 'rad_dot': combat.radStacks = Math.min(5, combat.radStacks + 1); e.poison = Math.min(6, e.poison + 2); dmg = calcDmg(1.4); break;
      case 'rad_nova': dmg = calcDmg(1.3 + combat.radStacks * 0.45); log(`Rozbłysk Emisji (${combat.radStacks} ład. Radiacji)!`, 'warn'); combat.radStacks = 0; break;
      case 'poison_hit': dmg = calcDmg(1.0); e.poison = Math.min(6, e.poison + 2); break;
      case 'poison_heavy': dmg = calcDmg(1.15); e.poison = Math.min(6, e.poison + 3); e.weak = 2; break;
      case 'poison_det': dmg = calcDmg(1.25 + e.poison * 0.35); log(`Katalizator Toksyn (${e.poison} warstw)!`, 'warn'); e.poison = Math.max(0, e.poison - 2); break;
    }

    if (skill.cd > 0) combat.cds[skill.id] = skill.cd + 1;

    if (dmg > 0) {
      e.hp = Math.max(0, e.hp - dmg);
      flashViewport();
      floatText(isCrit ? `KRYT ${dmg}!` : `-${dmg}`, isCrit ? '#fde047' : '#ffffff');
      if (stats.perks.has('lifesteal')) {
        state.hp = Math.min(stats.maxHp, state.hp + Math.max(1, Math.round(dmg * 0.12)));
      }
    }

    if (e.hp > 0 && combat.droneTurns > 0) {
      const dDmg = Math.max(1, Math.round(stats.atk * 0.65));
      e.hp = Math.max(0, e.hp - dDmg);
      combat.droneTurns--;
      log(`Wieżyczka MK-I trafia za ${dDmg}.`, 'good');
    }
    if (e.hp > 0 && stats.perks.has('radNova')) {
      e.hp = Math.max(0, e.hp - Math.max(1, Math.round(stats.atk * 0.15)));
    }
    if (e.hp > 0 && e.poison > 0) {
      const pDmg = Math.max(2, Math.round(stats.atk * 0.32 * Math.min(4, e.poison)));
      e.hp = Math.max(0, e.hp - pDmg);
      e.poison--;
      if (state.classId === 'chemik') state.hp = Math.min(stats.maxHp, state.hp + Math.max(2, Math.round(pDmg * 0.45)));
      log(`Trucizna/kwas zadaje ${pDmg} obrażeń.`, 'good');
    }
    if (e.hp > 0 && e.bleed > 0) {
      const bDmg = Math.max(2, Math.round(stats.atk * 0.38));
      e.hp = Math.max(0, e.hp - bDmg);
      e.bleed--;
      log(`Krwawienie zadaje ${bDmg} obrażeń.`, 'warn');
    }

    Object.keys(combat.cds).forEach(k => { if (combat.cds[k] > 0) combat.cds[k]--; });

    if (e.hp <= 0) { winCombat(); return; }

    // Side-boss passive Regeneration
    if (e.affix === 'Regeneracja') {
      const rg = Math.round(e.maxHp * 0.05);
      e.hp = Math.min(e.maxHp, e.hp + rg);
    }

    if (e.stun > 0) {
      e.stun--;
      log(`${e.name} jest ogłuszony!`, 'good');
    } else if (combat.dodgeNext) {
      combat.dodgeNext = false;
      log(`Unik! ${e.name} pudłuje.`, 'good');
    } else {
      let eDmg = Math.round(e.atk * (0.9 + Math.random() * 0.2));
      if (e.weak > 0) { eDmg = Math.round(eDmg * 0.75); e.weak--; }
      if (combat.droneTurns > 0) eDmg = Math.round(eDmg * 0.75);
      const absorbed = Math.min(combat.armor, Math.round(eDmg * 0.65));
      combat.armor = Math.max(0, combat.armor - absorbed);
      const hpLoss = Math.max(1, eDmg - absorbed);
      state.hp = Math.max(0, state.hp - hpLoss);
      if (e.affix === 'Wampiryzm') e.hp = Math.min(e.maxHp, e.hp + Math.round(hpLoss * 0.35));
      log(`${e.name} zadaje ${hpLoss} HP (pancerz -${absorbed}).`, 'bad');

      if (stats.perks.has('thorns')) {
        e.hp = Math.max(0, e.hp - Math.max(1, Math.round(eDmg * 0.25)));
        if (e.hp <= 0) { winCombat(); return; }
      }
    }

    if (state.hp <= 0) {
      state.hp = computeHeroStats().maxHp;
      combat = null;
      $('combatPanel').classList.add('hidden');
      $('mapPanel').classList.remove('hidden');
      $('enemyHud').classList.add('hidden');
      log('Ewakuacja do Posterunku „Śluza-4” — zachowujesz poziom i cały loot.', 'bad');
      generateMap();
      saveState();
      renderAll();
      return;
    }

    saveState();
    renderCombat();
    renderHud();
  }

  function winCombat() {
    const e = combat.enemy;
    const diff = getDiff();
    state.map.grid[state.map.py][state.map.px].cleared = true;

    const xpGain = Math.round((e.isBoss ? 120 : e.isSide ? 70 : 30) * diff.xpMult);
    gainXp(xpGain);

    const drops = [];
    if (e.isBoss) {
      // Act boss drops 3 items per balans-i-loot.json
      drops.push(generateItem('boss'), generateItem('boss'), generateItem('boss'));
      if (state.unlockedDiff < DIFFICULTIES.length - 1 && state.difficulty === state.unlockedDiff) {
        state.unlockedDiff++;
        log(`ODBLOKOWANO NOWY POZIOM TRUDNOŚCI: ${DIFFICULTIES[state.unlockedDiff].name}!`, 'warn');
      }
    } else if (e.isSide) {
      // Side boss drops 2 items
      drops.push(generateItem('side'), generateItem('side'));
    } else if (Math.random() < 0.85) {
      drops.push(generateItem('mob'));
    }

    const stats = computeHeroStats();
    state.hp = Math.min(stats.maxHp, state.hp + Math.round(stats.maxHp * 0.14));

    combat = null;
    $('combatPanel').classList.add('hidden');
    $('mapPanel').classList.remove('hidden');
    $('enemyHud').classList.add('hidden');

    log(`Pokonano ${e.name}! +${xpGain} XP.`, 'good');
    if (drops.length) {
      drops.forEach(it => state.inventory.unshift(it));
      showLootModal(e.isBoss ? 'Łup z Nadzorcy „Krab-7” (3 szt.)' : e.isSide ? 'Łup z Rzadkiego Side-Bossa (2 szt.)' : 'Zdobyty sprzęt', drops);
    }

    saveState();
    renderAll();
  }

  function gainXp(amount) {
    state.xp += amount;
    let req = state.level * 60;
    while (state.xp >= req) {
      state.xp -= req;
      state.level++;
      state.hp = computeHeroStats().maxHp;
      log(`AWANS NA POZIOM ${state.level}! Pełne HP i wyższe statystyki.`, 'warn');
      req = state.level * 60;
    }
  }

  // ---------- MAP MOVEMENT ----------
  function moveTo(x, y) {
    if (combat) return;
    const { px, py, grid } = state.map;
    if (Math.abs(px - x) + Math.abs(py - y) !== 1) return;
    const cell = grid[y][x];
    if (!cell.active) return;

    state.map.px = x;
    state.map.py = y;
    revealNeighbors(x, y);

    if (!cell.cleared) {
      if (cell.type === 'mob' || cell.type === 'side' || cell.type === 'boss') {
        startCombat(cell.type);
        saveState();
        renderMap();
        return;
      }
      if (cell.type === 'loot') {
        cell.cleared = true;
        const it = generateItem('cache');
        state.inventory.unshift(it);
        log('Otworzono ukrytą skrytkę stalkera!', 'good');
        showLootModal('Skrytka w Strefie', [it]);
      } else if (cell.type === 'camp') {
        cell.cleared = true;
        const s = computeHeroStats();
        state.hp = s.maxHp;
        log(`Ognisko stalkerów — pełne HP (${s.maxHp}/${s.maxHp}).`, 'good');
      }
    }

    saveState();
    renderAll();
  }

  // ---------- INVENTORY ----------
  function equipItem(uid) {
    const idx = state.inventory.findIndex(i => i.uid === uid);
    if (idx === -1) return;
    const item = state.inventory.splice(idx, 1)[0];
    const prev = state.equipped[item.slot];
    if (prev) state.inventory.unshift(prev);
    state.equipped[item.slot] = item;
    state.hp = Math.min(state.hp, computeHeroStats().maxHp);
    saveState();
    renderAll();
  }

  function scrapItem(uid) {
    const idx = state.inventory.findIndex(i => i.uid === uid);
    if (idx === -1) return;
    const [item] = state.inventory.splice(idx, 1);
    state.scrap += item.scrap;
    saveState();
    renderAll();
  }

  function scrapLow() {
    let gained = 0;
    state.inventory = state.inventory.filter(it => {
      if (it.rarity === 'common' || it.rarity === 'uncommon') { gained += it.scrap; return false; }
      return true;
    });
    if (gained > 0) {
      state.scrap += gained;
      log(`Rozebrano szare i zielone przedmioty (+${gained} złomu).`, 'good');
      saveState();
      renderAll();
    }
  }

  // ---------- RENDER ----------
  function formatStats(stats) {
    const parts = [];
    if (stats.atk) parts.push(`+${stats.atk} ATK`);
    if (stats.hp) parts.push(`+${stats.hp} HP`);
    if (stats.armor) parts.push(`+${stats.armor} PANC`);
    if (stats.crit) parts.push(`+${stats.crit}% KRYT`);
    return parts.join(' • ');
  }

  function itemCardHtml(item, showActions = true) {
    const perksHtml = (item.perks || []).map(p => `<div class="item-perk">★ ${p.text}</div>`).join('');
    return `
      <div class="item-card r-${item.rarity}">
        <div class="item-head">
          <span class="item-name c-${item.rarity}">${item.name}</span>
          <span class="item-slot">${item.slotLabel} • ${item.rarityName}</span>
        </div>
        <div class="item-stats">${formatStats(item.stats)}</div>
        ${perksHtml}
        ${showActions ? `
          <div class="item-actions">
            <button data-equip="${item.uid}">Załóż</button>
            <button data-scrap="${item.uid}">Złomuj (+${item.scrap})</button>
          </div>` : ''}
      </div>`;
  }

  function showLootModal(title, items) {
    $('modalTitle').textContent = title;
    $('modalItems').innerHTML = items.map(it => itemCardHtml(it, false)).join('');
    $('lootModal').classList.remove('hidden');
  }

  function renderHud() {
    const cls = getClassDef(state.classId);
    const s = computeHeroStats();
    const req = state.level * 60;
    const arm = combat ? combat.armor : s.armor;

    $('hudClass').textContent = cls.name;
    $('hudLevel').textContent = `Poz. ${state.level}`;
    $('hudDiff').textContent = getDiff().name;
    $('hudHpText').textContent = `${state.hp}/${s.maxHp}`;
    $('hudHpFill').style.width = `${Math.max(0, Math.min(100, (state.hp / s.maxHp) * 100))}%`;
    $('hudArmText').textContent = `${arm}`;
    $('hudArmFill').style.width = `${Math.min(100, arm * 1.4)}%`;
    $('hudXpText').textContent = `${state.xp}/${req}`;
    $('hudXpFill').style.width = `${Math.min(100, (state.xp / req) * 100)}%`;
    $('hudScrap').textContent = state.scrap;
    $('btnLoadout').textContent = `Tryb: ${state.loadout.toUpperCase()}`;

    const badge = $('invBadge');
    if (state.inventory.length > 0) { badge.textContent = state.inventory.length; badge.classList.remove('hidden'); }
    else badge.classList.add('hidden');
  }

  function renderCombat() {
    if (!combat) return;
    const e = combat.enemy;
    const cls = getClassDef(state.classId);
    const skills = cls.skills[state.loadout];

    $('roomHeader').textContent = e.isBoss ? 'ZAJEZDNIA „WSCHÓD” — BOSS AKTU I' : e.isSide ? 'ALARM: RZADKI SIDE-BOSS' : `${state.map.zoneName.toUpperCase()} — STARCIE FPP`;
    $('enemyName').textContent = e.name;
    const tag = $('enemyTag');
    tag.textContent = e.tag;
    tag.className = 'enemy-tag ' + (e.isBoss ? 'boss' : e.isSide ? 'side' : '');
    $('enemyHpFill').style.width = `${Math.max(0, (e.hp / e.maxHp) * 100)}%`;
    $('enemyHpText').textContent = `HP: ${e.hp}/${e.maxHp}`;
    $('enemyIntent').textContent = e.stun > 0 ? 'Ogłuszony!' : `Atak: ~${e.atk}`;

    const est = [];
    if (e.poison > 0) est.push(`<span class="st-badge st-poison">Trucizna x${e.poison}</span>`);
    if (e.bleed > 0) est.push(`<span class="st-badge st-bleed">Krwawienie x${e.bleed}</span>`);
    if (e.stun > 0) est.push(`<span class="st-badge">Ogłuszenie</span>`);
    if (e.weak > 0) est.push(`<span class="st-badge">Osłabienie -25%</span>`);
    $('enemyStatuses').innerHTML = est.join('');

    const pst = [];
    if (combat.radStacks > 0) pst.push(`<span class="st-badge st-rad">Radiacja x${combat.radStacks} (+${combat.radStacks * 12}% DMG)</span>`);
    if (combat.droneTurns > 0) pst.push(`<span class="st-badge st-drone">Wieżyczka MK-I (${combat.droneTurns} t.)</span>`);
    if (combat.dodgeNext) pst.push(`<span class="st-badge">Unik aktywny</span>`);
    $('playerStatuses').innerHTML = pst.join('');

    const grid = $('skillGrid');
    grid.innerHTML = '';
    skills.forEach(sk => {
      const cd = combat.cds[sk.id] || 0;
      const btn = document.createElement('button');
      btn.className = 'skill-btn';
      btn.disabled = cd > 0;
      btn.innerHTML = `<div class="sk-head"><span>${sk.name}</span><span class="sk-cd">${cd > 0 ? cd + ' t.' : 'GOTOWE'}</span></div><div class="sk-desc">${sk.desc}</div>`;
      btn.onclick = () => useSkill(sk);
      grid.appendChild(btn);
    });

    renderFpp('combat', e);
  }

  function renderMap() {
    const { size, grid, px, py } = state.map;
    const el = $('mapGrid');
    el.innerHTML = '';
    const labels = { start: 'ŚLUZA', mob: 'WRÓG', side: 'SIDE★', loot: 'LOOT', camp: 'OGIEŃ', boss: 'BOSS' };

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const c = grid[y][x];
        const btn = document.createElement('button');
        if (!c.active) { btn.className = 'cell empty'; el.appendChild(btn); continue; }
        const isCur = x === px && y === py;
        const reach = Math.abs(px - x) + Math.abs(py - y) === 1;
        let cls = `cell type-${c.type}`;
        if (isCur) cls += ' current';
        else if (reach) cls += ' reach';
        else if (c.cleared) cls += ' cleared';
        else if (c.seen) cls += ' seen';
        else cls += ' fog';

        btn.className = cls;
        if (isCur) btn.textContent = 'TY';
        else if (!c.seen) btn.textContent = '?';
        else if (c.cleared) btn.textContent = '✓';
        else btn.textContent = labels[c.type] || '•';
        if (reach && !combat) btn.onclick = () => moveTo(x, y);
        el.appendChild(btn);
      }
    }

    if (!combat) {
      const cur = grid[py][px];
      const names = {
        start: `${state.map.zoneName} — Śluza-4 (wybierz sektor)`,
        mob: `${state.map.zoneName} — sektor czysty`,
        side: 'Legowisko Side-Bossa (czyste)',
        loot: 'Opróżniona skrytka stalkera',
        camp: 'Ognisko w Strefie',
        boss: 'Przekaźnik Zajezdni „Wschód” (oczyszczony!)'
      };
      $('roomHeader').textContent = names[cur.type] || state.map.zoneName;
      renderFpp(cur.type === 'camp' ? 'camp' : cur.type === 'loot' ? 'loot' : 'corridor', null);
    }
  }

  function renderGear() {
    const s = computeHeroStats();
    $('statsStrip').innerHTML = `
      <div class="stat-pill"><span>ATK</span><b>${s.atk}</b></div>
      <div class="stat-pill"><span>HP</span><b>${s.maxHp}</b></div>
      <div class="stat-pill"><span>PANCERZ</span><b>${s.armor}</b></div>
      <div class="stat-pill"><span>KRYT</span><b>${s.crit}%</b></div>`;

    $('equippedGrid').innerHTML = SLOTS.map(sl => {
      const it = state.equipped[sl.id];
      if (!it) return `<div class="item-card"><div class="item-head"><span class="item-name c-common">Brak</span><span class="item-slot">${sl.label}</span></div><div class="item-stats">Puste gniazdo</div></div>`;
      return itemCardHtml(it, false);
    }).join('');

    const inv = $('inventoryList');
    if (!state.inventory.length) {
      inv.innerHTML = '<div class="hint">Plecak jest pusty. Pokonuj wrogów i otwieraj skrytki na mapie RNG.</div>';
    } else {
      inv.innerHTML = state.inventory.map(it => itemCardHtml(it, true)).join('');
      inv.querySelectorAll('[data-equip]').forEach(b => b.onclick = () => equipItem(b.dataset.equip));
      inv.querySelectorAll('[data-scrap]').forEach(b => b.onclick = () => scrapItem(b.dataset.scrap));
    }
  }

  function renderDifficultyControls() {
    const sel = $('difficultySelect');
    sel.innerHTML = DIFFICULTIES.map(d => {
      const locked = d.id > state.unlockedDiff;
      return `<option value="${d.id}" ${d.id === state.difficulty ? 'selected' : ''} ${locked ? 'disabled' : ''}>${d.name} (${d.sub})${locked ? ' 🔒' : ''}</option>`;
    }).join('');

    $('diffList').innerHTML = DIFFICULTIES.map(d => {
      const unlocked = d.id <= state.unlockedDiff;
      return `<div class="row-bar">
        <span><b>${d.name}</b> (${d.sub}) ${unlocked ? '' : '🔒'}</span>
        <span>HP x${d.hpMult} • Side-Boss ${Math.round(d.sideChance * 100)}%</span>
      </div>`;
    }).join('');

    const cur = getDiff();
    const sum = cur.weights.reduce((a, b) => a + b, 0);
    $('ratesTable').innerHTML = RARITIES.map((r, i) => {
      const pct = ((cur.weights[i] / sum) * 100).toFixed(1);
      return `<div class="row-bar">
        <span class="c-${r.id}"><b>${r.name}</b> (${r.pl}) — x${r.statMult}${r.passives ? ` + ${r.passives} pasyw.` : ''}</span>
        <span><b>${pct}%</b></span>
      </div>`;
    }).join('');
  }

  function renderAll() {
    renderHud();
    renderDifficultyControls();
    renderMap();
    if (combat) renderCombat();
    renderGear();
  }

  function startNewHero(classId) {
    const cls = getClassDef(classId);
    state = {
      classId, level: 1, xp: 0, hp: cls.base.hp, scrap: 0,
      difficulty: 0, unlockedDiff: 0, loadout: 'solo',
      equipped: { weapon: null, suit: null, artifact: null, module: null },
      inventory: [], map: null
    };
    state.equipped.weapon = {
      uid: 'starter_w', name: 'Kordonowy Zardzewiały Dwurur', slot: 'weapon', slotLabel: 'Broń',
      rarity: 'common', rarityName: 'Common', rarityPl: 'Szary',
      stats: { atk: 4 }, perks: [], scrap: 5
    };
    generateMap();
    saveState();
    $('screenSelect').classList.remove('active');
    $('screenGame').classList.add('active');
    renderAll();
  }

  function renderClassSelect() {
    const grid = $('classGrid');
    grid.innerHTML = CLASSES.map(c => `
      <button class="class-card" data-cls="${c.id}">
        <div class="class-top">
          <span class="class-name">${c.name}</span>
          <span class="class-role">${c.role}</span>
        </div>
        <div class="class-desc">${c.desc}</div>
        <div class="class-stats">
          <span>HP: ${c.base.hp}</span><span>ATK: ${c.base.atk}</span>
          <span>PANC: ${c.base.armor}</span><span>KRYT: ${c.base.crit}%</span>
        </div>
      </button>`).join('');
    grid.querySelectorAll('[data-cls]').forEach(b => b.onclick = () => startNewHero(b.dataset.cls));
  }

  document.querySelectorAll('.tab').forEach(btn => {
    btn.onclick = () => {
      document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
      document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
      btn.classList.add('active');
      const map = { explore: 'tabExplore', gear: 'tabGear', rates: 'tabRates' };
      $(map[btn.dataset.tab]).classList.add('active');
    };
  });

  $('btnLoadout').onclick = () => {
    if (!state) return;
    state.loadout = state.loadout === 'solo' ? 'coop' : 'solo';
    log(`Przełączono zestaw skilli na tryb: ${state.loadout.toUpperCase()}.`, 'warn');
    saveState(); renderAll();
  };
  $('btnNewMap').onclick = () => { if (!state || combat) return; generateMap(); saveState(); renderAll(); };
  $('btnScrapLow').onclick = scrapLow;
  $('btnCloseModal').onclick = () => $('lootModal').classList.add('hidden');
  $('difficultySelect').onchange = (e) => {
    if (!state || combat) return;
    state.difficulty = Number(e.target.value);
    generateMap(); saveState(); renderAll();
  };
  $('btnUnlockAll').onclick = () => {
    if (!state) return;
    state.unlockedDiff = DIFFICULTIES.length - 1;
    log('Tryb testowy: odblokowano wszystkie 4 poziomy trudności!', 'warn');
    saveState(); renderDifficultyControls();
  };
  $('btnReset').onclick = () => {
    localStorage.removeItem(SAVE_KEY);
    state = null; combat = null;
    $('screenGame').classList.remove('active');
    $('screenSelect').classList.add('active');
    $('combatPanel').classList.add('hidden');
    $('mapPanel').classList.remove('hidden');
    $('enemyHud').classList.add('hidden');
  };

  renderClassSelect();
  const saved = loadState();
  if (saved && saved.classId && saved.map) {
    state = saved;
    $('screenSelect').classList.remove('active');
    $('screenGame').classList.add('active');
    renderAll();
  }
})();
