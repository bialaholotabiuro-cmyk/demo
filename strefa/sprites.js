// STREFARZ v0.2 — Procedural Top-Down Textures, Lighting & Sprite Renderer
window.Sprites = (() => {
  const TILE = 48;

  // Deterministic pseudo-random for crisp tile textures
  function mulberry32(a) {
    return function() {
      let t = a += 0x6D2B79F5;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const ZONE_THEMES = [
    {
      // 0: Zardzewiałe Bloki
      name: 'Zardzewiałe Bloki',
      floorBase: ['#1b1f1c', '#1e221d', '#181c19', '#201e1a'],
      crack: '#0e110f',
      accent: '#4a3525',
      moss: '#283926',
      wallTop: '#2b302c',
      wallBevel: '#3c433d',
      wallFront: '#171a18',
      ambient: 'rgba(10, 14, 11, 0.52)',
      lightTint: 'rgba(255, 214, 150, 0.16)',
      puddle: '#3f6212'
    },
    {
      // 1: Kanały Chłodnicze
      name: 'Kanały Chłodnicze',
      floorBase: ['#141d1f', '#172123', '#12191c', '#16201d'],
      crack: '#090e10',
      accent: '#1e3a42',
      moss: '#1f4536',
      wallTop: '#223035',
      wallBevel: '#32464d',
      wallFront: '#10181b',
      ambient: 'rgba(6, 14, 18, 0.58)',
      lightTint: 'rgba(110, 231, 183, 0.15)',
      puddle: '#0ea5e9'
    },
    {
      // 2: Zajezdnia „Wschód”
      name: 'Zajezdnia „Wschód”',
      floorBase: ['#1e1b18', '#221d18', '#1a1715', '#241c17'],
      crack: '#0e0b09',
      accent: '#5c3318',
      moss: '#3d311f',
      wallTop: '#332924',
      wallBevel: '#4a3b33',
      wallFront: '#1a1310',
      ambient: 'rgba(16, 10, 7, 0.56)',
      lightTint: 'rgba(251, 146, 60, 0.17)',
      puddle: '#ca8a04'
    }
  ];

  const tileCache = {};

  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  function buildZoneTiles(zoneIdx) {
    if (tileCache[zoneIdx]) return tileCache[zoneIdx];
    const theme = ZONE_THEMES[zoneIdx] || ZONE_THEMES[0];
    const floors = [];

    for (let v = 0; v < 6; v++) {
      const c = makeCanvas(TILE, TILE);
      const ctx = c.getContext('2d');
      const rng = mulberry32(1000 + zoneIdx * 97 + v * 31);

      ctx.fillStyle = theme.floorBase[v % theme.floorBase.length];
      ctx.fillRect(0, 0, TILE, TILE);

      // Concrete slab joints
      ctx.strokeStyle = 'rgba(0,0,0,0.32)';
      ctx.lineWidth = 1;
      ctx.strokeRect(0.5, 0.5, TILE - 1, TILE - 1);

      // Subtle bevel highlight on slab edge
      ctx.strokeStyle = 'rgba(255,255,255,0.035)';
      ctx.beginPath();
      ctx.moveTo(1, TILE - 1);
      ctx.lineTo(1, 1);
      ctx.lineTo(TILE - 1, 1);
      ctx.stroke();

      // Grit / noise speckles
      for (let i = 0; i < 48; i++) {
        const x = rng() * TILE;
        const y = rng() * TILE;
        const s = 1 + rng() * 2;
        ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.18)';
        ctx.fillRect(x, y, s, s);
      }

      // Cracks on some variants
      if (v === 1 || v === 3 || v === 5) {
        ctx.strokeStyle = theme.crack;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        let cx = 6 + rng() * 20;
        let cy = 6 + rng() * 20;
        ctx.moveTo(cx, cy);
        for (let s = 0; s < 4; s++) {
          cx += (rng() - 0.35) * 14;
          cy += (rng() - 0.35) * 14;
          ctx.lineTo(cx, cy);
        }
        ctx.stroke();
      }

      // Rust / moss patches
      if (v === 2) {
        ctx.fillStyle = theme.moss;
        ctx.globalAlpha = 0.35;
        for (let i = 0; i < 4; i++) {
          ctx.beginPath();
          ctx.arc(8 + rng() * 32, 8 + rng() * 32, 3 + rng() * 6, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }

      // Zone-specific industrial details
      if (v === 4) {
        if (zoneIdx === 1) {
          // Sewer metal grate
          ctx.fillStyle = '#0d1518';
          ctx.fillRect(8, 8, 32, 32);
          ctx.strokeStyle = '#2d454c';
          ctx.lineWidth = 2;
          for (let gx = 12; gx <= 36; gx += 6) {
            ctx.beginPath();
            ctx.moveTo(gx, 9);
            ctx.lineTo(gx, 39);
            ctx.stroke();
          }
        } else if (zoneIdx === 2) {
          // Railway sleepers / rusted plate
          ctx.fillStyle = '#2b2019';
          ctx.fillRect(4, 6, 40, 6);
          ctx.fillRect(4, 21, 40, 6);
          ctx.fillRect(4, 36, 40, 6);
          ctx.fillStyle = '#5c4636';
          ctx.fillRect(10, 0, 3, TILE);
          ctx.fillRect(35, 0, 3, TILE);
        } else {
          // Rusted bolted steel plate
          ctx.fillStyle = theme.accent;
          ctx.globalAlpha = 0.35;
          ctx.fillRect(6, 6, 36, 36);
          ctx.globalAlpha = 1;
          ctx.fillStyle = '#111';
          [[10,10],[38,10],[10,38],[38,38]].forEach(([bx,by]) => {
            ctx.beginPath(); ctx.arc(bx, by, 1.8, 0, Math.PI * 2); ctx.fill();
          });
        }
      }

      floors.push(c);
    }

    // Wall tile with 2.5D top cap + front masonry face
    const wall = makeCanvas(TILE, TILE);
    const wctx = wall.getContext('2d');
    const wrng = mulberry32(555 + zoneIdx * 41);

    // Top section (30px)
    wctx.fillStyle = theme.wallTop;
    wctx.fillRect(0, 0, TILE, 32);
    // Front extruded face (16px)
    wctx.fillStyle = theme.wallFront;
    wctx.fillRect(0, 32, TILE, 16);

    // Top texture & rebar cracks
    for (let i = 0; i < 28; i++) {
      wctx.fillStyle = wrng() > 0.5 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.22)';
      wctx.fillRect(wrng() * TILE, wrng() * 30, 2 + wrng() * 3, 2);
    }
    // Bevel rim between top and front face
    wctx.fillStyle = theme.wallBevel;
    wctx.fillRect(0, 30, TILE, 3);
    wctx.fillStyle = 'rgba(255,255,255,0.08)';
    wctx.fillRect(0, 0, TILE, 2);
    // Brick/panel vertical seams on front face
    wctx.strokeStyle = 'rgba(0,0,0,0.45)';
    wctx.lineWidth = 1;
    wctx.beginPath();
    wctx.moveTo(16, 33); wctx.lineTo(16, 48);
    wctx.moveTo(34, 33); wctx.lineTo(34, 48);
    wctx.stroke();

    // Hazard stripe accent on wall
    wctx.fillStyle = theme.accent;
    wctx.globalAlpha = 0.25;
    wctx.fillRect(0, 33, TILE, 4);
    wctx.globalAlpha = 1;

    // Pillar / ruin obstacle tile
    const pillar = makeCanvas(TILE, TILE);
    const pctx = pillar.getContext('2d');
    pctx.fillStyle = 'rgba(0,0,0,0.45)';
    pctx.beginPath();
    pctx.ellipse(26, 34, 18, 12, 0, 0, Math.PI * 2);
    pctx.fill();
    pctx.fillStyle = theme.wallFront;
    pctx.fillRect(10, 16, 28, 22);
    pctx.fillStyle = theme.wallTop;
    pctx.fillRect(10, 8, 28, 16);
    pctx.strokeStyle = theme.wallBevel;
    pctx.lineWidth = 1.5;
    pctx.strokeRect(10.5, 8.5, 27, 15);

    tileCache[zoneIdx] = { floors, wall, pillar, theme };
    return tileCache[zoneIdx];
  }

  // Draw detailed top-down player by class
  function drawPlayer(ctx, p, t) {
    ctx.save();
    ctx.translate(p.x, p.y);

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.beginPath();
    ctx.ellipse(0, 8, 17, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    // Shield dome aura if active
    if (p.shield > 0) {
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.8)';
      ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 24 + Math.sin(t * 8) * 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Class radiation / stealth aura
    if (p.classId === 'anomalista' && p.rad > 15) {
      ctx.strokeStyle = `rgba(163, 230, 53, ${Math.min(0.7, p.rad / 120)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 21 + Math.sin(t * 10) * 2, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (p.stealthTimer > 0) {
      ctx.globalAlpha = 0.45;
    }

    const walk = p.moving ? Math.sin(t * 15) * 4 : 0;
    ctx.rotate(p.angle);

    // Boots / animated legs
    ctx.fillStyle = '#151916';
    ctx.beginPath();
    ctx.ellipse(-4 + walk, -7, 6, 4, 0, 0, Math.PI * 2);
    ctx.ellipse(-4 - walk, 7, 6, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    // Tactical backpack
    ctx.fillStyle = '#252d26';
    ctx.strokeStyle = '#0d110e';
    ctx.lineWidth = 1.5;
    ctx.fillRect(-15, -8, 9, 16);
    ctx.strokeRect(-15, -8, 9, 16);

    // Class-specific armor torso & weapon
    const c = p.classId;
    const primary = c === 'szturmowiec' ? '#7c3a21'
                  : c === 'zwiadowca' ? '#2c4c3b'
                  : c === 'technik' ? '#8c651c'
                  : c === 'anomalista' ? '#4c2b6b'
                  : '#2f6b2e';
    const visor = c === 'szturmowiec' ? '#fb923c'
                : c === 'zwiadowca' ? '#4ade80'
                : c === 'technik' ? '#facc15'
                : c === 'anomalista' ? '#c084fc'
                : '#a3e635';

    // Shoulders / exo-plates
    ctx.fillStyle = primary;
    ctx.beginPath();
    ctx.roundRect(-9, -13, 18, 26, 6);
    ctx.fill();
    ctx.stroke();

    // Shoulder pads
    ctx.fillStyle = '#363f38';
    ctx.fillRect(-5, -14, 10, 5);
    ctx.fillRect(-5, 9, 10, 5);

    // Weapon in right hand
    ctx.save();
    const recoil = p.recoil || 0;
    ctx.translate(4 - recoil, 7);
    if (c === 'szturmowiec') {
      // Heavy double-barrel / tactical shotgun
      ctx.fillStyle = '#1e2220';
      ctx.fillRect(0, -3, 21, 6);
      ctx.fillStyle = '#78350f';
      ctx.fillRect(-3, -2.5, 7, 5);
    } else if (c === 'zwiadowca') {
      // Long sniper rifle + faint laser sight
      ctx.fillStyle = '#181c1a';
      ctx.fillRect(0, -2, 28, 4);
      ctx.fillStyle = '#3b473e';
      ctx.fillRect(4, -3, 8, 6);
      ctx.strokeStyle = 'rgba(74, 222, 128, 0.28)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(28, 0);
      ctx.lineTo(130, 0);
      ctx.stroke();
    } else if (c === 'technik') {
      // Pulse carbine
      ctx.fillStyle = '#293033';
      ctx.fillRect(0, -3, 19, 6);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(12, -1.5, 5, 3);
    } else if (c === 'anomalista') {
      // Floating artifact emitter
      ctx.fillStyle = '#3b1d5a';
      ctx.fillRect(0, -2.5, 13, 5);
      ctx.fillStyle = '#d8b4fe';
      ctx.shadowColor = '#a855f7';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(17, 0, 4.5 + Math.sin(t * 10) * 0.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    } else {
      // Chemik acid sprayer + green tank
      ctx.fillStyle = '#1f2e1f';
      ctx.fillRect(0, -3, 20, 6);
      ctx.fillStyle = '#84cc16';
      ctx.fillRect(5, -4, 7, 2.5);
    }
    ctx.restore();

    // Helmet / Gas-mask head
    ctx.fillStyle = '#232924';
    ctx.beginPath();
    ctx.arc(1, 0, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0d110e';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Glowing gas-mask visor
    ctx.fillStyle = visor;
    ctx.shadowColor = visor;
    ctx.shadowBlur = 6;
    ctx.beginPath();
    ctx.roundRect(5, -5, 4.5, 10, 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.restore();
  }

  // Draw detailed enemies, side bosses, and Act 1 boss
  function drawEnemy(ctx, e, t, isTargeted) {
    ctx.save();
    ctx.translate(e.x, e.y);

    const r = e.radius;

    // Target reticle under enemy
    if (isTargeted) {
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.85)';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.arc(0, 0, r + 7 + Math.sin(t * 8) * 1.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Side Boss / Act Boss glowing aura
    if (e.isBoss || e.isSideBoss) {
      const auraCol = e.isBoss ? 'rgba(239, 68, 68, 0.55)' : 'rgba(234, 179, 8, 0.5)';
      ctx.strokeStyle = auraCol;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, r + 6 + Math.sin(t * 6) * 2.5, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Ground shadow
    ctx.fillStyle = 'rgba(0,0,0,0.52)';
    ctx.beginPath();
    ctx.ellipse(0, r * 0.45, r * 1.05, r * 0.65, 0, 0, Math.PI * 2);
    ctx.fill();

    // Hit flash
    const flash = e.hitFlash > 0;
    const bob = Math.sin(t * 11 + e.seed) * 2.5;

    ctx.save();
    ctx.rotate(e.angle);

    if (e.kind === 'ogar') {
      // Ślepy Ogar — hunched mutant hound
      ctx.fillStyle = flash ? '#fff' : '#6b4c3b';
      ctx.strokeStyle = '#1f140e';
      ctx.lineWidth = 1.5;
      // Legs
      ctx.beginPath();
      ctx.ellipse(6 + bob, -8, 5, 3, 0.3, 0, Math.PI * 2);
      ctx.ellipse(6 - bob, 8, 5, 3, -0.3, 0, Math.PI * 2);
      ctx.ellipse(-7 - bob, -7, 5, 3, -0.3, 0, Math.PI * 2);
      ctx.ellipse(-7 + bob, 7, 5, 3, 0.3, 0, Math.PI * 2);
      ctx.fill();
      // Body
      ctx.beginPath();
      ctx.ellipse(0, 0, 13, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Spine ridge
      ctx.fillStyle = '#3b2419';
      ctx.fillRect(-9, -2, 16, 4);
      // Pale eyeless snout
      ctx.fillStyle = flash ? '#fff' : '#a88472';
      ctx.beginPath();
      ctx.ellipse(12, 0, 6, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(15, -2.5, 3, 5);
    } else if (e.kind === 'maruder') {
      // Maruder Kordonu — armed stalker bandit
      ctx.fillStyle = flash ? '#fff' : '#4a3d2f';
      ctx.strokeStyle = '#17130e';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(-9, -11, 17, 22, 5);
      ctx.fill();
      ctx.stroke();
      // Rifle
      ctx.fillStyle = '#181818';
      ctx.fillRect(4, 4, 18, 3.5);
      // Hood & red goggles
      ctx.fillStyle = flash ? '#fff' : '#2c251d';
      ctx.beginPath();
      ctx.arc(1, 0, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f87171';
      ctx.fillRect(5, -4, 3, 3);
      ctx.fillRect(5, 1, 3, 3);
    } else if (e.kind === 'monter') {
      // Zainfekowany Monter — bulky hazmat brute
      ctx.fillStyle = flash ? '#fff' : '#8a6d1b';
      ctx.strokeStyle = '#241b06';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-12, -14, 24, 28, 7);
      ctx.fill();
      ctx.stroke();
      // Heavy industrial wrench/pipe
      ctx.fillStyle = '#52525b';
      ctx.fillRect(6, 7, 19, 5);
      ctx.fillStyle = '#9ca3af';
      ctx.fillRect(21, 5, 5, 9);
      // Cracked hazmat helmet
      ctx.fillStyle = flash ? '#fff' : '#b48a1e';
      ctx.beginPath();
      ctx.arc(2, 0, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#a3e635';
      ctx.fillRect(6, -5, 4, 10);
    } else if (e.kind === 'skoczek') {
      // Skoczek Anomalii — crackling violet stalker
      ctx.fillStyle = flash ? '#fff' : '#3b1d5e';
      ctx.strokeStyle = '#c084fc';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Orbiting sparks
      for (let i = 0; i < 3; i++) {
        const a = t * 6 + i * 2.1;
        ctx.fillStyle = '#e879f9';
        ctx.beginPath();
        ctx.arc(Math.cos(a) * 14, Math.sin(a) * 14, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#f0abfc';
      ctx.beginPath();
      ctx.arc(5, 0, 4, 0, Math.PI * 2);
      ctx.fill();
    } else if (e.kind === 'rzeznik') {
      // Side Boss: Rzeźnik z Kotłowni — hulking butcher with spinning buzzsaw
      ctx.fillStyle = flash ? '#fff' : '#5e231c';
      ctx.strokeStyle = '#1c0907';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(-18, -22, 36, 44, 10);
      ctx.fill();
      ctx.stroke();
      // Armor plates
      ctx.fillStyle = '#3f3f46';
      ctx.fillRect(-12, -23, 20, 8);
      ctx.fillRect(-12, 15, 20, 8);
      // Spinning industrial buzzsaw!
      ctx.save();
      ctx.translate(22, 14);
      ctx.rotate(t * 18);
      ctx.fillStyle = '#d4d4d8';
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const rad = i % 2 === 0 ? 14 : 9;
        if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
        else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      // Glowing butcher mask
      ctx.fillStyle = '#18181b';
      ctx.beginPath();
      ctx.arc(4, 0, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#facc15';
      ctx.fillRect(9, -6, 5, 4);
      ctx.fillRect(9, 2, 5, 4);
    } else if (e.kind === 'wezel') {
      // Side Boss: Węzeł-09 — heavy armored security drone
      ctx.fillStyle = flash ? '#fff' : '#27363d';
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const px = Math.cos(a) * 24;
        const py = Math.sin(a) * 24;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Dual laser barrels
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(14, -14, 16, 6);
      ctx.fillRect(14, 8, 16, 6);
      // Glowing blue core
      ctx.fillStyle = '#38bdf8';
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(0, 0, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    } else if (e.kind === 'widmo') {
      // Side Boss: Widmo Torowiska — anomaly phantom
      ctx.globalAlpha = 0.72 + Math.sin(t * 10) * 0.2;
      ctx.fillStyle = flash ? '#fff' : '#2e1065';
      ctx.strokeStyle = '#a855f7';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 21, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#a3e635';
      ctx.shadowColor = '#a3e635';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(9, -5, 3.5, 0, Math.PI * 2);
      ctx.arc(9, 5, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.globalAlpha = 1;
    } else if (e.kind === 'krab7') {
      // ACT 1 BOSS: Nadzorca „Krab-7” — massive spider mech-crane
      ctx.strokeStyle = '#1c1917';
      ctx.lineWidth = 6;
      for (let side of [-1, 1]) {
        for (let i = -1; i <= 1; i++) {
          const swing = Math.sin(t * 6 + i * 1.5 + side) * 6;
          ctx.beginPath();
          ctx.moveTo(i * 12, side * 18);
          ctx.lineTo(i * 18 + swing, side * 38);
          ctx.lineTo(i * 22 + swing, side * 46);
          ctx.stroke();
        }
      }
      // Heavy industrial crane hull
      ctx.fillStyle = flash ? '#fff' : '#a16207';
      ctx.strokeStyle = '#1c1917';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(-28, -24, 56, 48, 12);
      ctx.fill();
      ctx.stroke();
      // Hazard stripes
      ctx.fillStyle = '#18181b';
      ctx.fillRect(-20, -20, 40, 7);
      ctx.fillRect(-20, 13, 40, 7);
      // Giant hydraulic claws
      ctx.fillStyle = '#52525b';
      ctx.fillRect(24, -22, 22, 10);
      ctx.fillRect(24, 12, 22, 10);
      // Spinning red beacon + plasma core
      ctx.fillStyle = '#ef4444';
      ctx.shadowColor = '#ef4444';
      ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.arc(0, 0, 11 + Math.sin(t * 10) * 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    }

    ctx.restore();

    // Poison / burn / stun indicators
    if (e.poisonTimer > 0) {
      ctx.strokeStyle = 'rgba(132, 204, 22, 0.8)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, r + 3, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (e.stunTimer > 0) {
      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('⚡', 0, -r - 12);
    }

    // Small overhead HP bar for damaged non-boss enemies
    if (!e.isBoss && !e.isSideBoss && e.hp < e.maxHp) {
      const bw = Math.max(26, r * 2);
      ctx.fillStyle = 'rgba(0,0,0,0.75)';
      ctx.fillRect(-bw / 2, -r - 10, bw, 4);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-bw / 2, -r - 10, bw * Math.max(0, e.hp / e.maxHp), 4);
    }

    ctx.restore();
  }

  // Draw Diablo-style loot drop on the ground with colored vertical light beam!
  function drawLootDrop(ctx, drop, t) {
    ctx.save();
    const x = drop.x;
    const y = drop.y - drop.z;
    const col = drop.item.color;
    const tier = drop.item.rarity;

    // Ground glow halo
    const glowR = tier === 'godlike' ? 28 : tier === 'legendary' ? 24 : tier === 'epic' ? 18 : 13;
    const grad = ctx.createRadialGradient(drop.x, drop.y, 2, drop.x, drop.y, glowR);
    grad.addColorStop(0, col);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.55 + Math.sin(t * 5 + drop.seed) * 0.15;
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(drop.x, drop.y, glowR, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    // Vertical Diablo Light Pillar for Uncommon+ (dramatic for Epic/Legendary/Godlike!)
    if (tier !== 'common') {
      const beamH = tier === 'godlike' ? 145 : tier === 'legendary' ? 115 : tier === 'epic' ? 74 : 34;
      const beamW = tier === 'godlike' ? 16 : tier === 'legendary' ? 12 : tier === 'epic' ? 8 : 5;
      const bGrad = ctx.createLinearGradient(drop.x, drop.y, drop.x, drop.y - beamH);
      bGrad.addColorStop(0, col);
      bGrad.addColorStop(0.55, col + '66');
      bGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = bGrad;
      ctx.fillRect(drop.x - beamW / 2, drop.y - beamH, beamW, beamH);

      // Inner white-hot core for Legendary / Godlike
      if (tier === 'legendary' || tier === 'godlike') {
        const cGrad = ctx.createLinearGradient(drop.x, drop.y, drop.x, drop.y - beamH * 0.85);
        cGrad.addColorStop(0, '#ffffff');
        cGrad.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = cGrad;
        ctx.fillRect(drop.x - 1.5, drop.y - beamH * 0.85, 3, beamH * 0.85);
      }
    }

    // Physical item chest/icon box
    ctx.fillStyle = '#121613';
    ctx.strokeStyle = col;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x - 8, y - 8, 16, 16, 4);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = col;
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const glyph = drop.item.slot === 'weapon' ? '⚔' : drop.item.slot === 'armor' ? '🛡' : '✦';
    ctx.fillText(glyph, x, y + 0.5);

    // Floating name pill
    ctx.font = '700 10px Segoe UI, sans-serif';
    const label = drop.item.name;
    const tw = ctx.measureText(label).width + 10;
    ctx.fillStyle = 'rgba(8, 11, 9, 0.85)';
    ctx.strokeStyle = col;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(x - tw / 2, y - 26, tw, 15, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = col;
    ctx.fillText(label, x, y - 18.5);

    ctx.restore();
  }

  return {
    TILE,
    ZONE_THEMES,
    buildZoneTiles,
    drawPlayer,
    drawEnemy,
    drawLootDrop
  };
})();
