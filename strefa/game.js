(() => {
  const SAVE_KEY = 'strefa_rpg_proto_v1';

  // Exact 5 rarities requested by owner
  const RARITIES = [
    { id: 'common',    name: 'Common',    pl: 'Szary',     color: '#9ca3af', statMult: 1.0, affixes: 1, perk: false, scrap: 5 },
    { id: 'uncommon',  name: 'Uncommon',  pl: 'Zielony',   color: '#22c55e', statMult: 1.45, affixes: 2, perk: false, scrap: 12 },
    { id: 'epic',      name: 'Epic',      pl: 'Niebieski', color: '#3b82f6', statMult: 2.1, affixes: 3, perk: false, scrap: 28 },
    { id: 'legendary', name: 'Legendary', pl: 'Złoty',     color: '#eab308', statMult: 3.1, affixes: 3, perk: true,  scrap: 65 },
    { id: 'godlike',   name: 'Godlike',   pl: 'Czerwony',  color: '#ef4444', statMult: 4.8, affixes: 4, perk: true,  scrap: 160 }
  ];

  const DIFFICULTIES = [
    { id: 0, name: 'Zwiad',        sub: 'Normal',  hpMult: 1.0, dmgMult: 1.0, lootMult: 1.0, xpMult: 1.0, weights: [56, 28, 12, 3.4, 0.6] },
    { id: 1, name: 'Skażenie',     sub: 'Koszmar', hpMult: 1.9, dmgMult: 1.6, lootMult: 1.7, xpMult: 1.7, weights: [36, 32, 20, 9.5, 2.5] },
    { id: 2, name: 'Emisja',       sub: 'Piekło',  hpMult: 3.2, dmgMult: 2.4, lootMult: 2.7, xpMult: 2.8, weights: [18, 28, 28, 19.0, 7.0] },
    { id: 3, name: 'Jądro Strefy', sub: 'Torment', hpMult: 5.4, dmgMult: 3.6, lootMult: 4.2, xpMult: 4.5, weights: [5,  18, 30, 31.0, 16.0] }
  ];

  const SLOTS = [
    { id: 'weapon',   label: 'Broń',       bases: ['AK-74M', 'Strzelba Saiga', 'Karabin Gaussa', 'Wintoriez', 'Pistolet EMP'] },
    { id: 'suit',     label: 'Kombinezon', bases: ['Kurtka Stalkera', 'Kombinezon Świt', 'Egzoszkielet', 'Pancerz SEVA', 'Płaszcz Bandyty'] },
    { id: 'artifact', label: 'Artefakt',   bases: ['Krwawy Kamień', 'Błysk', 'Kryształ Duszy', 'Kompas Strefy', 'Serce Oazy'] },
    { id: 'module',   label: 'Moduł',      bases: ['Detektor Weles', 'Chip Celowniczy', 'Filtr Rad-X', 'Moduł Drona', 'Iniektor Bio'] }
  ];

  const PREFIXES = {
    common:    ['Zużyty', 'Polowy', 'Stary', 'Zardzewiały'],
    uncommon:  ['Wzmocniony', 'Terenowy', 'Hartowany', 'Taktyczny'],
    epic:      ['Anomalny', 'Wojskowy', 'Eksperymentalny', 'Szturmowy'],
    legendary: ['Reliktowy', 'Mistrzowski', 'Reaktorowy', 'Przeklęty'],
    godlike:   ['Boski', 'Monolitowy', 'Osobliwości', 'Apokaliptyczny']
  };

  const UNIQUE_PERKS = [
    { id: 'lifesteal', text: '+12% kradzieży życia przy każdym ataku' },
    { id: 'thorns',    text: 'Odbija 25% otrzymanych obrażeń w atakującego' },
    { id: 'exec',      text: '+30% obrażeń przeciwko wrogom poniżej 40% HP' },
    { id: 'radNova',   text: 'Co turę zadaje wrogowi +15% ATK obrażeń od anomalii' },
    { id: 'startArm',  text: 'Na start walki daje +35% pancerza' }
  ];

  const CLASSES = [
    {
      id: 'szturmowiec',
      name: 'Szturmowiec',
      role: 'Tank / Strzelba',
      desc: 'Ciężki pancerz zamieniany w obrażenia solo, prowokacja i tarcza w co-opie.',
      base: { hp: 135, atk: 16, armor: 18, crit: 12 },
      skills: {
        solo: [
          { id: 'shot', name: 'Salwa ze Strzelby', cd: 0, desc: '115% ATK + 40% aktualnego pancerza.', type: 'dmg_armor' },
          { id: 'fort', name: 'Pancerz Reaktywny', cd: 2, desc: '+28 pancerza i kontratak 80% ATK.', type: 'armor_hit' },
          { id: 'slam', name: 'Taran Egzoszkieletu', cd: 3, desc: '165% ATK + 60% pancerza, ogłusza na 1 turę.', type: 'stun_hit' },
          { id: 'med',  name: 'Apteczka Wojskowa', cd: 3, desc: 'Leczy 35% maks. HP i +12 pancerza.', type: 'heal_armor' }
        ],
        coop: [
          { id: 'shot', name: 'Salwa ze Strzelby', cd: 0, desc: '105% ATK + 35% pancerza.', type: 'dmg_armor' },
          { id: 'taunt',name: 'Prowokacja Bossa', cd: 2, desc: '+40 pancerza, zmniejsza atak wroga o 25%.', type: 'debuff_armor' },
          { id: 'wall', name: 'Bariera Oddziału', cd: 3, desc: '+30 pancerza (w co-opie dla całej ekipy) + 90% ATK.', type: 'armor_hit' },
          { id: 'med',  name: 'Apteczka Wojskowa', cd: 3, desc: 'Leczy 35% maks. HP.', type: 'heal_armor' }
        ]
      }
    },
    {
      id: 'snajper',
      name: 'Snajper',
      role: 'Krytyki / Uniki',
      desc: 'Ogromne obrażenia krytyczne, oznaczanie słabych punktów i leczenie z krytów.',
      base: { hp: 98, atk: 21, armor: 8, crit: 28 },
      skills: {
        solo: [
          { id: 'snipe', name: 'Precyzyjny Strzał', cd: 0, desc: '120% ATK (+20% szansy na kryt, kryt leczy 15% HP).', type: 'crit_shot' },
          { id: 'mark',  name: 'Oznaczenie Celu', cd: 2, desc: '95% ATK + Krwawienie (3 tury) i +25% dmg.', type: 'bleed_hit' },
          { id: 'hs',    name: 'Headshot z Gaussa', cd: 3, desc: 'Gwarantowany KRYT 185% ATK, ignoruje obronę.', type: 'gauss' },
          { id: 'evade', name: 'Odskok w Cień', cd: 3, desc: 'Unik następnego ciosu + leczenie 22% HP.', type: 'dodge_heal' }
        ],
        coop: [
          { id: 'snipe', name: 'Precyzyjny Strzał', cd: 0, desc: '120% ATK (+20% szansy na kryt).', type: 'crit_shot' },
          { id: 'mark',  name: 'Laserowy Znacznik', cd: 2, desc: 'Oznacza bossa (+30% dmg drużyny) + Krwawienie.', type: 'bleed_hit' },
          { id: 'hs',    name: 'Headshot z Gaussa', cd: 3, desc: 'Gwarantowany KRYT 185% ATK.', type: 'gauss' },
          { id: 'evade', name: 'Granat Dymny', cd: 3, desc: 'Unik następnego ataku i +15 pancerza.', type: 'dodge_heal' }
        ]
      }
    },
    {
      id: 'technik',
      name: 'Technik',
      role: 'Drony i Wieżyczki',
      desc: 'Rozstawia wieżyczkę bijącą co turę i przejmującą część obrażeń — świetny solo.',
      base: { hp: 112, atk: 16, armor: 14, crit: 14 },
      skills: {
        solo: [
          { id: 'emp',   name: 'Strzał EMP', cd: 0, desc: '110% ATK. Jeśli masz Drona, bije +30% mocniej.', type: 'emp_shot' },
          { id: 'drone', name: 'Rozstaw Wieżyczkę', cd: 3, desc: 'Wieżyczka bije co turę za 65% ATK i blokuje 25% ciosu (4 tury).', type: 'summon_drone' },
          { id: 'over',  name: 'Przeciążenie Rdzenia', cd: 3, desc: '150% ATK + odnawia tarcze i wieżyczkę.', type: 'overdrive' },
          { id: 'rep',   name: 'Nanonaprawa', cd: 3, desc: 'Leczy 30% HP i dodaje +18 pancerza.', type: 'heal_armor' }
        ],
        coop: [
          { id: 'emp',   name: 'Strzał EMP', cd: 0, desc: '110% ATK, osłabia atak wroga.', type: 'emp_shot' },
          { id: 'drone', name: 'Dron Osłonowy', cd: 3, desc: 'Bije co turę za 60% ATK i chroni drużynę (4 tury).', type: 'summon_drone' },
          { id: 'over',  name: 'Impuls Zakłócający', cd: 3, desc: '135% ATK + ogłuszenie wroga na 1 turę.', type: 'stun_hit' },
          { id: 'rep',   name: 'Stacja Naprawcza', cd: 3, desc: 'Leczy 30% HP i +20 pancerza.', type: 'heal_armor' }
        ]
      }
    },
    {
      id: 'anomalista',
      name: 'Anomalista',
      role: 'Mag Strefy / Radiacja',
      desc: 'Ładuje własną Radiację (+12% obrażeń za ładunek) i pali wrogów anomaliami.',
      base: { hp: 104, atk: 20, armor: 10, crit: 18 },
      skills: {
        solo: [
          { id: 'bolt',  name: 'Wyładowanie Elektro', cd: 0, desc: '115% ATK (+1 ładunek Radiacji = +12% dmg).', type: 'rad_bolt' },
          { id: 'grav',  name: 'Wir Grawitacyjny', cd: 2, desc: '145% ATK + skażenie (3 tury) i +1 Radiacji.', type: 'rad_dot' },
          { id: 'nova',  name: 'Detonacja Emisji', cd: 3, desc: 'Zużywa Radiację: 130% + 45% ATK za każdy ładunek!', type: 'rad_nova' },
          { id: 'shld',  name: 'Tarcza z Artefaktu', cd: 3, desc: 'Leczy 28% HP i daje +22 pancerza.', type: 'heal_armor' }
        ],
        coop: [
          { id: 'bolt',  name: 'Wyładowanie Elektro', cd: 0, desc: '115% ATK (+1 Radiacji).', type: 'rad_bolt' },
          { id: 'grav',  name: 'Pole Spowalniające', cd: 2, desc: '130% ATK + ogłuszenie na 1 turę.', type: 'stun_hit' },
          { id: 'nova',  name: 'Detonacja Emisji', cd: 3, desc: 'Potężny wybuch zależny od Radiacji.', type: 'rad_nova' },
          { id: 'shld',  name: 'Bariera Anomalii', cd: 3, desc: 'Leczy 28% HP i +25 pancerza.', type: 'heal_armor' }
        ]
      }
    },
    {
      id: 'chemik',
      name: 'Chemik',
      role: 'Toksyny i Wsparcie',
      desc: 'Solo topi wrogów kwasem i trucizną (lecząc się z DoT), w co-opie daje stymulanty.',
      base: { hp: 110, atk: 17, armor: 11, crit: 15 },
      skills: {
        solo: [
          { id: 'acid',  name: 'Strzał Kwasowy', cd: 0, desc: '100% ATK + nakłada Truciznę (bije 3 tury i leczy Cię).', type: 'poison_hit' },
          { id: 'gas',   name: 'Granat Toksyczny', cd: 2, desc: '115% ATK + 2 warstwy Trucizny (DoT).', type: 'poison_heavy' },
          { id: 'det',   name: 'Reakcja Łańcuchowa', cd: 3, desc: '125% ATK + potężny wybuch za każdą warstwę Trucizny!', type: 'poison_det' },
          { id: 'stim',  name: 'Stymulant Anty-Rad', cd: 3, desc: 'Leczy 42% maks. HP i +12 pancerza.', type: 'heal_armor' }
        ],
        coop: [
          { id: 'acid',  name: 'Strzał Kwasowy', cd: 0, desc: '100% ATK + Trucizna.', type: 'poison_hit' },
          { id: 'gas',   name: 'Chmura Osłabiająca', cd: 2, desc: '100% ATK + Trucizna i -25% ataku bossa.', type: 'poison_heavy' },
          { id: 'det',   name: 'Dopalacz Drużyny', cd: 3, desc: '130% ATK + leczenie 25% HP.', type: 'heal_armor' },
          { id: 'stim',  name: 'Stymulant Polowy', cd: 3, desc: 'Leczy 45% maks. HP.', type: 'heal_armor' }
        ]
      }
    }
  ];

  const MOBS = [
    { name: 'Ślepy Pies Strefy', hp: 58, atk: 11, art: 'hound' },
    { name: 'Snork z Kanałów',   hp: 72, atk: 14, art: 'mutant' },
    { name: 'Bandyta z Kordonu', hp: 66, atk: 13, art: 'stalker' },
    { name: 'Dron Zwiadowczy',   hp: 62, atk: 15, art: 'drone' }
  ];

  const SIDE_BOSSES = [
    { name: 'Krwawy Szpon (Rzadki Mutant Alfa)', hp: 145, atk: 21, art: 'sideboss', tag: 'RZADKI SIDE-BOSS' },
    { name: 'Szept (Zmutowany Kontroler)',       hp: 138, atk: 23, art: 'sideboss', tag: 'RZADKI SIDE-BOSS' },
    { name: 'Kruk — Renegat w Egzoszkielecie',   hp: 152, atk: 20, art: 'stalker',  tag: 'RZADKI SIDE-BOSS' }
  ];

  const ACT_BOSS = {
    name: 'KOLOS Z REAKTORA 4',
    hp: 215,
    atk: 25,
    art: 'boss',
    tag: 'BOSS AKTU I'
  };

  let state = null;
  let combat = null;

  // ---------- HELPERS ----------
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

  function getClassDef(id) {
    return CLASSES.find(c => c.id === id) || CLASSES[0];
  }

  function getDiff() {
    return DIFFICULTIES[state.difficulty] || DIFFICULTIES[0];
  }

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
      if (item.perk) perks.add(item.perk.id);
    });
    crit = Math.min(85, crit);
    return { maxHp, atk, armor, crit, perks };
  }

  // ---------- LOOT GENERATOR ----------
  function rollRarity(source = 'mob') {
    const diff = getDiff();
    let w = [...diff.weights];
    if (source === 'side') {
      // Rare side boss: huge boost to Epic, Legendary, Godlike
      w[0] *= 0.25; w[1] *= 0.5; w[2] *= 1.4; w[3] *= 3.0; w[4] *= 3.5;
    } else if (source === 'boss') {
      // Act boss: guaranteed Epic+
      w[0] = 0; w[1] = 0; w[2] *= 1.2; w[3] *= 3.2; w[4] *= 4.0;
    } else if (source === 'cache') {
      w[0] *= 0.6; w[2] *= 1.4; w[3] *= 1.8; w[4] *= 2.0;
    }
    const sum = w.reduce((a, b) => a + b, 0);
    let r = Math.random() * sum;
    for (let i = 0; i < w.length; i++) {
      r -= w[i];
      if (r <= 0) return RARITIES[i];
    }
    return RARITIES[0];
  }

  function generateItem(source = 'mob') {
    const rarity = rollRarity(source);
    const slot = pick(SLOTS);
    const diff = getDiff();
    const power = (1 + (state.level - 1) * 0.16) * diff.lootMult * rarity.statMult;

    const stats = {};
    const pool = ['atk', 'hp', 'armor', 'crit'];
    // Primary stat by slot
    const primary = slot.id === 'weapon' ? 'atk' : slot.id === 'suit' ? 'armor' : slot.id === 'artifact' ? 'hp' : 'crit';
    const chosen = [primary];
    while (chosen.length < rarity.affixes) {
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

    const perk = rarity.perk ? pick(UNIQUE_PERKS) : null;
    const prefix = pick(PREFIXES[rarity.id]);
    const baseName = pick(slot.bases);

    return {
      uid: 'it_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6),
      name: `${prefix} ${baseName}`,
      slot: slot.id,
      slotLabel: slot.label,
      rarity: rarity.id,
      rarityName: rarity.name,
      rarityPl: rarity.pl,
      stats,
      perk,
      scrap: Math.round(rarity.scrap * diff.lootMult)
    };
  }

  // ---------- RNG MAP GENERATOR (5x5) ----------
  function generateMap() {
    const size = 5;
    const grid = Array.from({ length: size }, (_, y) =>
      Array.from({ length: size }, (_, x) => ({
        x, y, active: false, type: 'empty', cleared: false, seen: false
      }))
    );

    // Random walk from (0,2) to (4,2) + branches
    let cx = 0, cy = 2;
    grid[cy][cx].active = true;
    grid[cy][cx].type = 'start';
    grid[cy][cx].cleared = true;
    grid[cy][cx].seen = true;

    const path = [[cx, cy]];
    while (cx < size - 1) {
      const moves = [];
      if (cx < size - 1) moves.push([cx + 1, cy], [cx + 1, cy]); // bias right
      if (cy > 0 && !grid[cy - 1][cx].active) moves.push([cx, cy - 1]);
      if (cy < size - 1 && !grid[cy + 1][cx].active) moves.push([cx, cy + 1]);
      const [nx, ny] = pick(moves);
      cx = nx; cy = ny;
      grid[cy][cx].active = true;
      path.push([cx, cy]);
    }
    const [bx, by] = path[path.length - 1];
    grid[by][bx].type = 'boss';

    // Add 5-7 random side rooms connected to active rooms
    let extra = rand(5, 7);
    let guard = 0;
    while (extra > 0 && guard < 80) {
      guard++;
      const [rx, ry] = pick(path);
      const dirs = [[1,0],[-1,0],[0,1],[0,-1]];
      const [dx, dy] = pick(dirs);
      const nx = rx + dx, ny = ry + dy;
      if (nx >= 0 && nx < size && ny >= 0 && ny < size && !grid[ny][nx].active) {
        grid[ny][nx].active = true;
        path.push([nx, ny]);
        extra--;
      }
    }

    // Populate rooms
    const candidates = path.filter(([x, y]) => grid[y][x].type === 'empty');
    // Shuffle candidates
    candidates.sort(() => Math.random() - 0.5);

    // 1 campfire, 1-2 loot caches, RNG chance (65%) for 1 Rare Side Boss (+25% chance for 2nd!)
    let idx = 0;
    if (candidates[idx]) { const [x, y] = candidates[idx++]; grid[y][x].type = 'camp'; }
    const caches = rand(1, 2);
    for (let i = 0; i < caches && candidates[idx]; i++) {
      const [x, y] = candidates[idx++]; grid[y][x].type = 'loot';
    }
    if (Math.random() < 0.75 && candidates[idx]) {
      const [x, y] = candidates[idx++]; grid[y][x].type = 'side';
    }
    if (Math.random() < 0.25 && candidates[idx]) {
      const [x, y] = candidates[idx++]; grid[y][x].type = 'side';
    }
    while (candidates[idx]) {
      const [x, y] = candidates[idx++]; grid[y][x].type = 'mob';
    }

    state.map = { size, grid, px: 0, py: 2, seed: rand(1000, 9999) };
    revealNeighbors(0, 2);
    log(`Wygenerowano nową mapę RNG #${state.map.seed} (poziom: ${getDiff().name}).`, 'warn');
  }

  function revealNeighbors(x, y) {
    const { size, grid } = state.map;
    [[0,0],[1,0],[-1,0],[0,1],[0,-1]].forEach(([dx, dy]) => {
      const nx = x + dx, ny = y + dy;
      if (nx >= 0 && nx < size && ny >= 0 && ny < size && grid[ny][nx].active) {
        grid[ny][nx].seen = true;
      }
    });
  }

  // ---------- LOGGING & VFX ----------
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
            <ellipse cx="0" cy="54" rx="58" ry="12" fill="rgba(0,0,0,0.65)"/>
            <rect x="-36" y="-42" width="72" height="84" rx="14" fill="#2c1616" stroke="#ef4444" stroke-width="2.5"/>
            <rect x="-54" y="-26" width="18" height="58" rx="6" fill="#211212" stroke="#b91c1c" stroke-width="2"/>
            <rect x="36" y="-26" width="18" height="58" rx="6" fill="#211212" stroke="#b91c1c" stroke-width="2"/>
            <circle cx="0" cy="-50" r="20" fill="#1c1111" stroke="#ef4444" stroke-width="2"/>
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
            <polygon points="0,-32 38,-6 24,22 -24,22 -38,-6" fill="#1e293b" stroke="#38bdf8" stroke-width="2"/>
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
        // hound / mutant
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

    // Player turret indicator if active in combat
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
      <!-- FPP Corridor perspective -->
      <polygon points="0,0 110,55 110,145 0,200" fill="#131b15" stroke="#223025" stroke-width="1.5"/>
      <polygon points="360,0 250,55 250,145 360,200" fill="#131b15" stroke="#223025" stroke-width="1.5"/>
      <polygon points="0,200 110,145 250,145 360,200" fill="#0d130f" stroke="#1e2a21" stroke-width="1"/>
      <polygon points="0,0 110,55 250,55 360,0" fill="#0c110e"/>
      <rect x="110" y="55" width="140" height="90" fill="#090d0a" stroke="#253428" stroke-width="1.5"/>
      <rect width="360" height="200" fill="url(#fogG)"/>
      <!-- Radiation specks -->
      <circle cx="70" cy="40" r="1.5" fill="${accent}" opacity="0.6"/>
      <circle cx="290" cy="65" r="1.5" fill="${accent}" opacity="0.5"/>
      <circle cx="145" cy="30" r="1.2" fill="${accent}" opacity="0.4"/>
      ${entitySvg}
      ${droneSvg}
    `;
  }

  // ---------- COMBAT ENGINE ----------
  function startCombat(type) {
    const diff = getDiff();
    const lvlScale = 1 + (state.level - 1) * 0.14;
    let tmpl;
    let isSide = false, isBoss = false;

    if (type === 'side') {
      tmpl = pick(SIDE_BOSSES);
      isSide = true;
      log(`ALARM RADARU! Napotkano rzadkiego Side-Bossa: ${tmpl.name}!`, 'warn');
    } else if (type === 'boss') {
      tmpl = ACT_BOSS;
      isBoss = true;
      log(`BOSS AKTU I: ${tmpl.name} zagradza drogę do kolejnego poziomu trudności!`, 'bad');
    } else {
      tmpl = pick(MOBS);
      log(`Starcie FPP: ${tmpl.name} wyskakuje z ciemności!`, 'warn');
    }

    const maxHp = Math.round(tmpl.hp * diff.hpMult * lvlScale);
    const atk = Math.round(tmpl.atk * diff.dmgMult * lvlScale);
    const heroStats = computeHeroStats();

    combat = {
      enemy: {
        name: tmpl.name,
        tag: tmpl.tag || 'WRÓG STREFY',
        art: tmpl.art,
        maxHp,
        hp: maxHp,
        atk,
        isSide,
        isBoss,
        poison: 0,
        bleed: 0,
        stun: 0,
        weak: 0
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
    if (!combat) return;
    if ((combat.cds[skill.id] || 0) > 0) return;

    const stats = computeHeroStats();
    const e = combat.enemy;
    let dmg = 0;
    let isCrit = false;

    // Radiation passive for Anomalista
    const radMult = 1 + combat.radStacks * 0.12;

    const calcDmg = (mult, bonusCrit = 0, forceCrit = false, flatBonus = 0) => {
      let base = stats.atk * mult * radMult + flatBonus;
      if (stats.perks.has('exec') && e.hp < e.maxHp * 0.4) base *= 1.3;
      const critChance = stats.crit + bonusCrit;
      if (forceCrit || Math.random() * 100 < critChance) {
        isCrit = true;
        base *= 1.65;
      }
      return Math.max(1, Math.round(base * (0.92 + Math.random() * 0.16)));
    };

    switch (skill.type) {
      case 'dmg_armor':
        dmg = calcDmg(1.15, 0, false, combat.armor * 0.4);
        break;
      case 'armor_hit':
        combat.armor += 26;
        dmg = calcDmg(0.85);
        log(`+${26} pancerza i kontratak!`, 'good');
        break;
      case 'debuff_armor':
        combat.armor += 36;
        e.weak = 2;
        dmg = calcDmg(0.6);
        log(`Prowokacja: +36 pancerza, wróg osłabiony (-25% ATK).`, 'good');
        break;
      case 'stun_hit':
        dmg = calcDmg(1.55, 0, false, combat.armor * 0.45);
        e.stun = 1;
        log(`Ogłuszenie! Wróg traci następną turę.`, 'good');
        break;
      case 'heal_armor': {
        const heal = Math.round(stats.maxHp * 0.36);
        state.hp = Math.min(stats.maxHp, state.hp + heal);
        combat.armor += 14;
        floatText(`+${heal} HP`, '#22c55e');
        log(`Leczenie +${heal} HP oraz +14 pancerza.`, 'good');
        break;
      }
      case 'crit_shot':
        dmg = calcDmg(1.2, 20);
        if (isCrit) {
          const h = Math.round(stats.maxHp * 0.15);
          state.hp = Math.min(stats.maxHp, state.hp + h);
          log(`Krytyk Snajpera! Leczenie +${h} HP.`, 'good');
        }
        break;
      case 'bleed_hit':
        dmg = calcDmg(0.95, 10);
        e.bleed = Math.min(5, e.bleed + 3);
        log(`Wróg krwawi!`, 'warn');
        break;
      case 'gauss':
        dmg = calcDmg(1.85, 0, true);
        break;
      case 'dodge_heal': {
        combat.dodgeNext = true;
        const h = Math.round(stats.maxHp * 0.22);
        state.hp = Math.min(stats.maxHp, state.hp + h);
        floatText(`UNIK +${h}`, '#38bdf8');
        log(`Przygotowano unik następnego ataku i +${h} HP.`, 'good');
        break;
      }
      case 'emp_shot':
        dmg = calcDmg(combat.droneTurns > 0 ? 1.4 : 1.1);
        break;
      case 'summon_drone':
        combat.droneTurns = 4;
        dmg = calcDmg(0.65);
        log(`Wieżyczka bojowa aktywna na 4 tury!`, 'good');
        break;
      case 'overdrive':
        dmg = calcDmg(1.5);
        combat.armor += 16;
        if (combat.droneTurns > 0) combat.droneTurns += 2;
        break;
      case 'rad_bolt':
        combat.radStacks = Math.min(5, combat.radStacks + 1);
        dmg = calcDmg(1.15);
        break;
      case 'rad_dot':
        combat.radStacks = Math.min(5, combat.radStacks + 1);
        e.poison = Math.min(6, e.poison + 2);
        dmg = calcDmg(1.4);
        break;
      case 'rad_nova':
        dmg = calcDmg(1.3 + combat.radStacks * 0.45);
        log(`Detonacja ${combat.radStacks} ładunków Radiacji!`, 'warn');
        combat.radStacks = 0;
        break;
      case 'poison_hit':
        dmg = calcDmg(1.0);
        e.poison = Math.min(6, e.poison + 2);
        break;
      case 'poison_heavy':
        dmg = calcDmg(1.15);
        e.poison = Math.min(6, e.poison + 3);
        e.weak = 2;
        break;
      case 'poison_det':
        dmg = calcDmg(1.25 + e.poison * 0.35);
        log(`Reakcja łańcuchowa z ${e.poison} warstw Trucizny!`, 'warn');
        e.poison = Math.max(0, e.poison - 2);
        break;
    }

    if (skill.cd > 0) combat.cds[skill.id] = skill.cd + 1;

    if (dmg > 0) {
      e.hp = Math.max(0, e.hp - dmg);
      flashViewport();
      floatText(isCrit ? `KRYT ${dmg}!` : `-${dmg}`, isCrit ? '#fde047' : '#ffffff');
      if (stats.perks.has('lifesteal')) {
        const ls = Math.max(1, Math.round(dmg * 0.12));
        state.hp = Math.min(stats.maxHp, state.hp + ls);
      }
    }

    // End-of-player-turn passive effects (Drone, DoTs, Perks)
    if (e.hp > 0 && combat.droneTurns > 0) {
      const dDmg = Math.max(1, Math.round(stats.atk * 0.65));
      e.hp = Math.max(0, e.hp - dDmg);
      combat.droneTurns--;
      log(`Wieżyczka strzela za ${dDmg} obrażeń.`, 'good');
    }
    if (e.hp > 0 && stats.perks.has('radNova')) {
      const rDmg = Math.max(1, Math.round(stats.atk * 0.15));
      e.hp = Math.max(0, e.hp - rDmg);
    }
    if (e.hp > 0 && e.poison > 0) {
      const pDmg = Math.max(2, Math.round(stats.atk * 0.32 * Math.min(4, e.poison)));
      e.hp = Math.max(0, e.hp - pDmg);
      e.poison--;
      if (state.classId === 'chemik') {
        const h = Math.max(2, Math.round(pDmg * 0.45));
        state.hp = Math.min(stats.maxHp, state.hp + h);
      }
      log(`Trucizna/skażenie zadaje ${pDmg} obrażeń.`, 'good');
    }
    if (e.hp > 0 && e.bleed > 0) {
      const bDmg = Math.max(2, Math.round(stats.atk * 0.38));
      e.hp = Math.max(0, e.hp - bDmg);
      e.bleed--;
      log(`Krwawienie zadaje ${bDmg} obrażeń.`, 'warn');
    }

    // Tick cooldowns
    Object.keys(combat.cds).forEach(k => {
      if (combat.cds[k] > 0) combat.cds[k]--;
    });

    if (e.hp <= 0) {
      winCombat();
      return;
    }

    // Enemy turn
    if (e.stun > 0) {
      e.stun--;
      log(`${e.name} jest ogłuszony i traci turę!`, 'good');
    } else if (combat.dodgeNext) {
      combat.dodgeNext = false;
      log(`Zwinny unik! ${e.name} pudłuje.`, 'good');
    } else {
      let eDmg = Math.round(e.atk * (0.9 + Math.random() * 0.2));
      if (e.weak > 0) { eDmg = Math.round(eDmg * 0.75); e.weak--; }
      if (combat.droneTurns > 0) eDmg = Math.round(eDmg * 0.75);

      const absorbed = Math.min(combat.armor, Math.round(eDmg * 0.65));
      combat.armor = Math.max(0, combat.armor - absorbed);
      const hpLoss = Math.max(1, eDmg - absorbed);
      state.hp = Math.max(0, state.hp - hpLoss);
      log(`${e.name} trafia za ${hpLoss} HP (pancerz przyjął ${absorbed}).`, 'bad');

      if (stats.perks.has('thorns')) {
        const th = Math.max(1, Math.round(eDmg * 0.25));
        e.hp = Math.max(0, e.hp - th);
        if (e.hp <= 0) { winCombat(); return; }
      }
    }

    if (state.hp <= 0) {
      // Defeat: revive in camp with full HP, keep loot & XP
      const s = computeHeroStats();
      state.hp = s.maxHp;
      combat = null;
      $('combatPanel').classList.add('hidden');
      $('mapPanel').classList.remove('hidden');
      $('enemyHud').classList.add('hidden');
      log(`Poległeś w Strefie! Ewakuacja do bazy — zachowujesz poziom i loot.`, 'bad');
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
    const cell = state.map.grid[state.map.py][state.map.px];
    cell.cleared = true;

    const xpGain = Math.round((e.isBoss ? 110 : e.isSide ? 65 : 28) * diff.xpMult);
    gainXp(xpGain);

    const drops = [];
    if (e.isBoss) {
      drops.push(generateItem('boss'), generateItem('boss'));
      if (state.unlockedDiff < DIFFICULTIES.length - 1 && state.difficulty === state.unlockedDiff) {
        state.unlockedDiff++;
        log(`ODBLOKOWANO NOWY POZIOM TRUDNOŚCI: ${DIFFICULTIES[state.unlockedDiff].name}!`, 'warn');
      }
    } else if (e.isSide) {
      drops.push(generateItem('side'), generateItem('side'));
    } else if (Math.random() < 0.85) {
      drops.push(generateItem('mob'));
    }

    // Small post-combat heal so solo exploration flows smoothly
    const stats = computeHeroStats();
    state.hp = Math.min(stats.maxHp, state.hp + Math.round(stats.maxHp * 0.14));

    combat = null;
    $('combatPanel').classList.add('hidden');
    $('mapPanel').classList.remove('hidden');
    $('enemyHud').classList.add('hidden');

    log(`Pokonano ${e.name}! +${xpGain} XP.`, 'good');
    if (drops.length) {
      drops.forEach(it => state.inventory.unshift(it));
      showLootModal(e.isBoss ? 'Łup z Bossa Aktu I!' : e.isSide ? 'Łup z Rzadkiego Side-Bossa!' : 'Zdobyty sprzęt', drops);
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
      const s = computeHeroStats();
      state.hp = s.maxHp;
      log(`AWANS NA POZIOM ${state.level}! Pełne HP i wyższe statystyki.`, 'warn');
      req = state.level * 60;
    }
  }

  // ---------- MAP MOVEMENT ----------
  function moveTo(x, y) {
    if (combat) return;
    const { px, py, grid } = state.map;
    const dist = Math.abs(px - x) + Math.abs(py - y);
    if (dist !== 1) return;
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
        log(`Otworzono skrytkę stalkera!`, 'good');
        showLootModal('Skrytka w Strefie', [it]);
      } else if (cell.type === 'camp') {
        cell.cleared = true;
        const s = computeHeroStats();
        state.hp = s.maxHp;
        log(`Ognisko stalkerów — pełna regeneracja HP (${s.maxHp}/${s.maxHp}).`, 'good');
      }
    }

    saveState();
    renderAll();
  }

  // ---------- INVENTORY ACTIONS ----------
  function equipItem(uid) {
    const idx = state.inventory.findIndex(i => i.uid === uid);
    if (idx === -1) return;
    const item = state.inventory.splice(idx, 1)[0];
    const prev = state.equipped[item.slot];
    if (prev) state.inventory.unshift(prev);
    state.equipped[item.slot] = item;
    const s = computeHeroStats();
    state.hp = Math.min(state.hp, s.maxHp);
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
      if (it.rarity === 'common' || it.rarity === 'uncommon') {
        gained += it.scrap;
        return false;
      }
      return true;
    });
    if (gained > 0) {
      state.scrap += gained;
      log(`Rozebrano szary i zielony sprzęt (+${gained} złomu).`, 'good');
      saveState();
      renderAll();
    }
  }

  // ---------- RENDERING ----------
  function formatStats(stats) {
    const parts = [];
    if (stats.atk) parts.push(`+${stats.atk} ATK`);
    if (stats.hp) parts.push(`+${stats.hp} HP`);
    if (stats.armor) parts.push(`+${stats.armor} PANC`);
    if (stats.crit) parts.push(`+${stats.crit}% KRYT`);
    return parts.join(' • ');
  }

  function itemCardHtml(item, showActions = true) {
    return `
      <div class="item-card r-${item.rarity}">
        <div class="item-head">
          <span class="item-name c-${item.rarity}">${item.name}</span>
          <span class="item-slot">${item.slotLabel} • ${item.rarityName}</span>
        </div>
        <div class="item-stats">${formatStats(item.stats)}</div>
        ${item.perk ? `<div class="item-perk">★ ${item.perk.text}</div>` : ''}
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
    if (state.inventory.length > 0) {
      badge.textContent = state.inventory.length;
      badge.classList.remove('hidden');
    } else {
      badge.classList.add('hidden');
    }
  }

  function renderCombat() {
    if (!combat) return;
    const e = combat.enemy;
    const cls = getClassDef(state.classId);
    const skills = cls.skills[state.loadout];

    $('roomHeader').textContent = e.isBoss ? 'SEKTOR BOSSA AKTU I' : e.isSide ? 'ALARM: RZADKI SIDE-BOSS' : 'STARCIE FPP';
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
    if (combat.droneTurns > 0) pst.push(`<span class="st-badge st-drone">Wieżyczka (${combat.droneTurns} t.)</span>`);
    if (combat.dodgeNext) pst.push(`<span class="st-badge">Unik aktywny</span>`);
    $('playerStatuses').innerHTML = pst.join('');

    const grid = $('skillGrid');
    grid.innerHTML = '';
    skills.forEach(sk => {
      const cd = combat.cds[sk.id] || 0;
      const btn = document.createElement('button');
      btn.className = 'skill-btn';
      btn.disabled = cd > 0;
      btn.innerHTML = `
        <div class="sk-head"><span>${sk.name}</span><span class="sk-cd">${cd > 0 ? cd + ' t.' : 'GOTOWE'}</span></div>
        <div class="sk-desc">${sk.desc}</div>`;
      btn.onclick = () => useSkill(sk);
      grid.appendChild(btn);
    });

    renderFpp('combat', e);
  }

  function renderMap() {
    const { size, grid, px, py } = state.map;
    const el = $('mapGrid');
    el.innerHTML = '';

    const labels = { start: 'BAZA', mob: 'WRÓG', side: 'SIDE★', loot: 'LOOT', camp: 'OGień', boss: 'BOSS' };
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const c = grid[y][x];
        const btn = document.createElement('button');
        if (!c.active) {
          btn.className = 'cell empty';
          el.appendChild(btn);
          continue;
        }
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
      const names = { start: 'Baza Kordonu — wybierz sąsiedni sektor', mob: 'Oczyszczony korytarz', side: 'Legowisko Side-Bossa (czyste)', loot: 'Opróżniona skrytka', camp: 'Ognisko stalkerów', boss: 'Komora Reaktora 4 (czysta!)' };
      $('roomHeader').textContent = names[cur.type] || 'Strefa';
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
      if (!it) {
        return `<div class="item-card"><div class="item-head"><span class="item-name c-common">Brak</span><span class="item-slot">${sl.label}</span></div><div class="item-stats">Puste gniazdo</div></div>`;
      }
      return itemCardHtml(it, false);
    }).join('');

    const inv = $('inventoryList');
    if (!state.inventory.length) {
      inv.innerHTML = '<div class="hint">Plecak jest pusty. Pokonuj wrogów i szukaj skrytek na mapie RNG.</div>';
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
        <span>Wrogowie x${d.hpMult} • Loot x${d.lootMult}</span>
      </div>`;
    }).join('');

    const cur = getDiff();
    const sum = cur.weights.reduce((a, b) => a + b, 0);
    $('ratesTable').innerHTML = RARITIES.map((r, i) => {
      const pct = ((cur.weights[i] / sum) * 100).toFixed(1);
      return `<div class="row-bar">
        <span class="c-${r.id}"><b>${r.name}</b> (${r.pl}) — moc x${r.statMult}</span>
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

  // ---------- INIT & EVENTS ----------
  function startNewHero(classId) {
    const cls = getClassDef(classId);
    state = {
      classId,
      level: 1,
      xp: 0,
      hp: cls.base.hp,
      scrap: 0,
      difficulty: 0,
      unlockedDiff: 0,
      loadout: 'solo',
      equipped: { weapon: null, suit: null, artifact: null, module: null },
      inventory: [],
      map: null
    };
    // Give starter common weapon
    state.equipped.weapon = {
      uid: 'starter_w', name: 'Polowy AK-74M', slot: 'weapon', slotLabel: 'Broń',
      rarity: 'common', rarityName: 'Common', rarityPl: 'Szary',
      stats: { atk: 4 }, perk: null, scrap: 5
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
          <span>HP: ${c.base.hp}</span>
          <span>ATK: ${c.base.atk}</span>
          <span>PANC: ${c.base.armor}</span>
          <span>KRYT: ${c.base.crit}%</span>
        </div>
      </button>`).join('');
    grid.querySelectorAll('[data-cls]').forEach(b => b.onclick = () => startNewHero(b.dataset.cls));
  }

  // Wire UI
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
    saveState();
    renderAll();
  };

  $('btnNewMap').onclick = () => {
    if (!state || combat) return;
    generateMap();
    saveState();
    renderAll();
  };

  $('btnScrapLow').onclick = scrapLow;

  $('btnCloseModal').onclick = () => $('lootModal').classList.add('hidden');

  $('difficultySelect').onchange = (e) => {
    if (!state || combat) return;
    state.difficulty = Number(e.target.value);
    generateMap();
    saveState();
    renderAll();
  };

  $('btnUnlockAll').onclick = () => {
    if (!state) return;
    state.unlockedDiff = DIFFICULTIES.length - 1;
    log('Tryb testowy: odblokowano wszystkie 4 poziomy trudności!', 'warn');
    saveState();
    renderDifficultyControls();
  };

  $('btnReset').onclick = () => {
    localStorage.removeItem(SAVE_KEY);
    state = null;
    combat = null;
    $('screenGame').classList.remove('active');
    $('screenSelect').classList.add('active');
    $('combatPanel').classList.add('hidden');
    $('mapPanel').classList.remove('hidden');
    $('enemyHud').classList.add('hidden');
  };

  // Boot
  renderClassSelect();
  const saved = loadState();
  if (saved && saved.classId && saved.map) {
    state = saved;
    $('screenSelect').classList.remove('active');
    $('screenGame').classList.add('active');
    renderAll();
  }
})();
