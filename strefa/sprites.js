// STREFARZ Alpha v0.3 — Detailed Procedural Top-Down Textures, Props, Lighting & Sprites
window.Sprites = (() => {
  const TILE = 48;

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
      name: 'Zardzewiałe Bloki',
      floorBase: ['#1b201c', '#1e231e', '#171c18', '#211f1b', '#191e1a', '#1d1c19'],
      crack: '#0b0e0c',
      accent: '#593b25',
      moss: '#2a4026',
      wallTop: '#2d332e',
      wallBevel: '#444d45',
      wallFront: '#151816',
      lampColor: 'rgba(255, 198, 120, 0.24)',
      puddle: '#4d7c0f'
    },
    {
      name: 'Kanały Chłodnicze',
      floorBase: ['#131d20', '#162225', '#10181b', '#15201e', '#121b1e', '#172122'],
      crack: '#070b0d',
      accent: '#1d404a',
      moss: '#1d4b3a',
      wallTop: '#213137',
      wallBevel: '#354f58',
      wallFront: '#0d1518',
      lampColor: 'rgba(94, 234, 212, 0.22)',
      puddle: '#0284c7'
    },
    {
      name: 'Zajezdnia „Wschód”',
      floorBase: ['#1f1b18', '#231e19', '#191614', '#251d17', '#1d1916', '#211a16'],
      crack: '#0c0907',
      accent: '#6b3818',
      moss: '#42331f',
      wallTop: '#362b25',
      wallBevel: '#524036',
      wallFront: '#18110e',
      lampColor: 'rgba(251, 146, 60, 0.25)',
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

    for (let v = 0; v < 8; v++) {
      const c = makeCanvas(TILE, TILE);
      const ctx = c.getContext('2d');
      const rng = mulberry32(2000 + zoneIdx * 131 + v * 47);

      // Base slab gradient
      const bg = ctx.createLinearGradient(0, 0, TILE, TILE);
      bg.addColorStop(0, theme.floorBase[v % theme.floorBase.length]);
      bg.addColorStop(1, theme.floorBase[(v + 2) % theme.floorBase.length]);
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, TILE, TILE);

      // Concrete slab seam & bevel
      ctx.strokeStyle = 'rgba(0,0,0,0.38)';
      ctx.lineWidth = 1;
      ctx.strokeRect(0.5, 0.5, TILE - 1, TILE - 1);
      ctx.strokeStyle = 'rgba(255,255,255,0.04)';
      ctx.beginPath();
      ctx.moveTo(1, TILE - 1); ctx.lineTo(1, 1); ctx.lineTo(TILE - 1, 1);
      ctx.stroke();

      // Fine grit & pebbles
      for (let i = 0; i < 72; i++) {
        const x = rng() * TILE;
        const y = rng() * TILE;
        const s = 1 + rng() * 2.1;
        ctx.fillStyle = rng() > 0.45 ? 'rgba(0,0,0,0.22)' : 'rgba(255,255,255,0.038)';
        ctx.fillRect(x, y, s, s);
      }

      // Detailed branching cracks
      if (v === 1 || v === 3 || v === 5 || v === 7) {
        ctx.strokeStyle = theme.crack;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        let cx = 5 + rng() * 18, cy = 5 + rng() * 18;
        ctx.moveTo(cx, cy);
        for (let s = 0; s < 5; s++) {
          cx += (rng() - 0.3) * 12;
          cy += (rng() - 0.3) * 12;
          ctx.lineTo(cx, cy);
        }
        ctx.stroke();
        // Highlight edge on crack
        ctx.strokeStyle = 'rgba(255,255,255,0.04)';
        ctx.lineWidth = 0.7;
        ctx.stroke();
      }

      // Moss / grime / oil stains
      if (v === 2 || v === 6) {
        ctx.fillStyle = v === 2 ? theme.moss : '#0b0d0c';
        ctx.globalAlpha = v === 2 ? 0.34 : 0.25;
        for (let i = 0; i < 5; i++) {
          ctx.beginPath();
          ctx.ellipse(8 + rng() * 32, 8 + rng() * 32, 4 + rng() * 7, 3 + rng() * 5, rng() * 3, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }

      // Zone industrial details
      if (v === 4) {
        if (zoneIdx === 1) {
          // Detailed coolant drain grate
          ctx.fillStyle = '#091013';
          ctx.fillRect(6, 6, 36, 36);
          ctx.strokeStyle = '#335059';
          ctx.lineWidth = 2;
          ctx.strokeRect(6, 6, 36, 36);
          for (let gx = 11; gx <= 37; gx += 5) {
            ctx.beginPath(); ctx.moveTo(gx, 7); ctx.lineTo(gx, 41); ctx.stroke();
          }
          ctx.fillStyle = 'rgba(14, 165, 233, 0.16)';
          ctx.fillRect(8, 8, 32, 32);
        } else if (zoneIdx === 2) {
          // Weathered railway track & gravel
          for (let sy = 5; sy < 44; sy += 13) {
            ctx.fillStyle = '#2d2119';
            ctx.fillRect(4, sy, 40, 6);
            ctx.fillStyle = 'rgba(0,0,0,0.35)';
            ctx.fillRect(4, sy + 5, 40, 1.5);
          }
          ctx.fillStyle = '#6b5342';
          ctx.fillRect(10, 0, 3.5, TILE);
          ctx.fillRect(34.5, 0, 3.5, TILE);
          ctx.fillStyle = 'rgba(255,255,255,0.14)';
          ctx.fillRect(11, 0, 1, TILE);
          ctx.fillRect(35.5, 0, 1, TILE);
        } else {
          // Bolted rusted steel hatch
          ctx.fillStyle = theme.accent;
          ctx.globalAlpha = 0.32;
          ctx.fillRect(5, 5, 38, 38);
          ctx.globalAlpha = 1;
          ctx.strokeStyle = 'rgba(0,0,0,0.45)';
          ctx.strokeRect(5.5, 5.5, 37, 37);
          ctx.strokeStyle = 'rgba(255,255,255,0.06)';
          ctx.beginPath(); ctx.moveTo(8, 24); ctx.lineTo(40, 24); ctx.stroke();
          ctx.fillStyle = '#111';
          [[9,9],[39,9],[9,39],[39,39]].forEach(([bx,by]) => {
            ctx.beginPath(); ctx.arc(bx, by, 1.8, 0, Math.PI * 2); ctx.fill();
          });
        }
      }

      // Scattered debris / broken bricks on v === 7
      if (v === 7) {
        for (let i = 0; i < 6; i++) {
          ctx.fillStyle = rng() > 0.5 ? '#3a322b' : '#2c302c';
          ctx.fillRect(6 + rng() * 34, 6 + rng() * 34, 3 + rng() * 4, 2 + rng() * 3);
        }
      }

      floors.push(c);
    }

    // Detailed 2.5D Wall tile
    const wall = makeCanvas(TILE, TILE);
    const wctx = wall.getContext('2d');
    const wrng = mulberry32(777 + zoneIdx * 53);

    const wGrad = wctx.createLinearGradient(0, 0, 0, 32);
    wGrad.addColorStop(0, theme.wallBevel);
    wGrad.addColorStop(1, theme.wallTop);
    wctx.fillStyle = wGrad;
    wctx.fillRect(0, 0, TILE, 31);

    const fGrad = wctx.createLinearGradient(0, 31, 0, TILE);
    fGrad.addColorStop(0, theme.wallFront);
    fGrad.addColorStop(1, '#0a0c0b');
    wctx.fillStyle = fGrad;
    wctx.fillRect(0, 31, TILE, 17);

    for (let i = 0; i < 40; i++) {
      wctx.fillStyle = wrng() > 0.5 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.26)';
      wctx.fillRect(wrng() * TILE, wrng() * 30, 2 + wrng() * 4, 2);
    }
    wctx.fillStyle = theme.wallBevel;
    wctx.fillRect(0, 29, TILE, 3);
    wctx.fillStyle = 'rgba(255,255,255,0.1)';
    wctx.fillRect(0, 0, TILE, 1.5);
    // Masonry joints
    wctx.strokeStyle = 'rgba(0,0,0,0.5)';
    wctx.lineWidth = 1;
    wctx.beginPath();
    wctx.moveTo(15, 32); wctx.lineTo(15, 48);
    wctx.moveTo(33, 32); wctx.lineTo(33, 48);
    wctx.moveTo(0, 40);  wctx.lineTo(48, 40);
    wctx.stroke();
    // Weathered warning stripe
    wctx.fillStyle = theme.accent;
    wctx.globalAlpha = 0.28;
    wctx.fillRect(0, 33, TILE, 3);
    wctx.globalAlpha = 1;

    // Detailed Ruined Concrete Pillar
    const pillar = makeCanvas(TILE, TILE);
    const pctx = pillar.getContext('2d');
    pctx.fillStyle = 'rgba(0,0,0,0.52)';
    pctx.beginPath();
    pctx.ellipse(26, 36, 19, 12, 0, 0, Math.PI * 2);
    pctx.fill();
    pctx.fillStyle = theme.wallFront;
    pctx.fillRect(9, 17, 30, 22);
    pctx.fillStyle = theme.wallTop;
    pctx.fillRect(9, 7, 30, 15);
    pctx.strokeStyle = theme.wallBevel;
    pctx.lineWidth = 1.5;
    pctx.strokeRect(9.5, 7.5, 29, 14);
    // Exposed rebar rods on top
    pctx.strokeStyle = '#7c2d12';
    pctx.lineWidth = 1.4;
    pctx.beginPath();
    pctx.moveTo(14, 12); pctx.lineTo(19, 5);
    pctx.moveTo(30, 11); pctx.lineTo(35, 6);
    pctx.stroke();

    tileCache[zoneIdx] = { floors, wall, pillar, theme };
    return tileCache[zoneIdx];
  }

  // Draw rich environmental props (rusted wrecks, shipping containers, lamps, puddles)
  function drawProp(ctx, prop, t, theme) {
    ctx.save();
    ctx.translate(prop.x, prop.y);

    if (prop.kind === 'puddle') {
      ctx.fillStyle = theme.puddle;
      ctx.globalAlpha = 0.28;
      ctx.beginPath();
      ctx.ellipse(0, 0, prop.r, prop.r * 0.68, prop.rot, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.55;
      ctx.strokeStyle = theme.puddle;
      ctx.lineWidth = 1;
      const bR = ((t * 14 + prop.seed * 7) % (prop.r * 0.55)) + 2;
      ctx.beginPath();
      ctx.arc(Math.cos(prop.seed) * 6, Math.sin(prop.seed) * 4, bR * 0.45, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    } else if (prop.kind === 'lamp') {
      // Flickering industrial floodlight post
      const flicker = Math.sin(t * 24 + prop.seed * 9) > -0.82 ? 1 : 0.35;
      const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 95);
      g.addColorStop(0, theme.lampColor);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = flicker;
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, 95, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#27272a';
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = flicker > 0.5 ? '#fef08a' : '#713f12';
      ctx.beginPath();
      ctx.arc(0, 0, 2.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (prop.kind === 'wreck') {
      // Rusted abandoned vehicle hull (visual flavor / partial cover)
      ctx.rotate(prop.rot);
      ctx.fillStyle = 'rgba(0,0,0,0.48)';
      ctx.beginPath();
      ctx.roundRect(-24, -12, 52, 30, 7);
      ctx.fill();
      ctx.fillStyle = '#3f2e24';
      ctx.strokeStyle = '#1c1410';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-26, -14, 52, 28, 6);
      ctx.fill();
      ctx.stroke();
      // Shattered windshield & roof
      ctx.fillStyle = '#182226';
      ctx.fillRect(6, -10, 8, 20);
      ctx.fillStyle = '#523b2c';
      ctx.fillRect(-14, -11, 20, 22);
      // Rust patches
      ctx.fillStyle = '#7c2d12';
      ctx.globalAlpha = 0.45;
      ctx.fillRect(-20, -8, 10, 8);
      ctx.fillRect(14, 2, 8, 7);
      ctx.globalAlpha = 1;
    } else if (prop.kind === 'debris') {
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath(); ctx.ellipse(2, 3, 14, 9, prop.rot, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#3a352f';
      ctx.fillRect(-8, -5, 10, 7);
      ctx.fillStyle = '#524940';
      ctx.fillRect(1, -2, 8, 6);
      ctx.fillStyle = '#7c2d12';
      ctx.fillRect(-4, 2, 12, 2);
    }

    ctx.restore();
  }

  // Detailed Top-Down Player Sprite
  function drawPlayer(ctx, p, t) {
    ctx.save();
    ctx.translate(p.x, p.y);

    // Soft ground shadow
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.beginPath();
    ctx.ellipse(0, 9, 17, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    // Active Shield Dome
    if (p.shield > 0) {
      const sg = ctx.createRadialGradient(0, 0, 12, 0, 0, 26);
      sg.addColorStop(0, 'rgba(56, 189, 248, 0.05)');
      sg.addColorStop(1, 'rgba(56, 189, 248, 0.35)');
      ctx.fillStyle = sg;
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.88)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 25 + Math.sin(t * 8) * 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    if (p.classId === 'anomalista' && p.rad > 15) {
      ctx.strokeStyle = `rgba(163, 230, 53, ${Math.min(0.75, p.rad / 115)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 22 + Math.sin(t * 10) * 2, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (p.stealthTimer > 0) ctx.globalAlpha = 0.42;

    const walk = p.moving ? Math.sin(t * 16) * 4.5 : 0;
    ctx.rotate(p.angle);

    // Boots
    ctx.fillStyle = '#121613';
    ctx.beginPath();
    ctx.ellipse(-4 + walk, -7, 6.5, 4, 0, 0, Math.PI * 2);
    ctx.ellipse(-4 - walk, 7, 6.5, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    // Tactical backpack with bedroll / canister
    ctx.fillStyle = '#242c25';
    ctx.strokeStyle = '#0b0e0c';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(-16, -9, 10, 18, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#3b473d';
    ctx.fillRect(-15, -6, 3, 12);

    const c = p.classId;
    const primary = c === 'szturmowiec' ? '#8c3f22'
                  : c === 'zwiadowca' ? '#2c543e'
                  : c === 'technik' ? '#9c711e'
                  : c === 'anomalista' ? '#542d78'
                  : '#317330';
    const trim = c === 'szturmowiec' ? '#d97706'
               : c === 'zwiadowca' ? '#166534'
               : c === 'technik' ? '#ca8a04'
               : c === 'anomalista' ? '#7e22ce'
               : '#4d7c0f';
    const visor = c === 'szturmowiec' ? '#fb923c'
                : c === 'zwiadowca' ? '#4ade80'
                : c === 'technik' ? '#facc15'
                : c === 'anomalista' ? '#c084fc'
                : '#a3e635';

    // Armored torso with gradient
    const tGrad = ctx.createLinearGradient(-9, -13, 9, 13);
    tGrad.addColorStop(0, trim);
    tGrad.addColorStop(1, primary);
    ctx.fillStyle = tGrad;
    ctx.beginPath();
    ctx.roundRect(-9, -13, 18, 26, 6);
    ctx.fill();
    ctx.stroke();

    // Shoulder armor plates & chest rig straps
    ctx.fillStyle = '#2f3831';
    ctx.fillRect(-5, -14.5, 10, 5);
    ctx.fillRect(-5, 9.5, 10, 5);
    ctx.strokeStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath();
    ctx.moveTo(-6, -10); ctx.lineTo(6, 10);
    ctx.moveTo(-6, 10); ctx.lineTo(6, -10);
    ctx.stroke();

    // Weapon + Muzzle Flash
    ctx.save();
    const recoil = p.recoil || 0;
    ctx.translate(4 - recoil, 7);
    if (c === 'szturmowiec') {
      ctx.fillStyle = '#1b1f1d';
      ctx.fillRect(0, -3.5, 22, 7);
      ctx.fillStyle = '#78350f';
      ctx.fillRect(-3, -2.5, 8, 5);
      ctx.fillStyle = '#52525b';
      ctx.fillRect(8, -2, 12, 1.5);
    } else if (c === 'zwiadowca') {
      ctx.fillStyle = '#161a18';
      ctx.fillRect(0, -2, 29, 4);
      ctx.fillStyle = '#3b473e';
      ctx.fillRect(4, -3.2, 9, 6.4);
      ctx.strokeStyle = 'rgba(74, 222, 128, 0.25)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(29, 0); ctx.lineTo(145, 0); ctx.stroke();
    } else if (c === 'technik') {
      ctx.fillStyle = '#262e31';
      ctx.fillRect(0, -3, 20, 6);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(11, -1.5, 6, 3);
    } else if (c === 'anomalista') {
      ctx.fillStyle = '#3b1d5a';
      ctx.fillRect(0, -2.5, 13, 5);
      ctx.fillStyle = '#e9d5ff';
      ctx.shadowColor = '#a855f7';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(17, 0, 4.8 + Math.sin(t * 10) * 0.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    } else {
      ctx.fillStyle = '#1c2b1c';
      ctx.fillRect(0, -3, 21, 6);
      ctx.fillStyle = '#84cc16';
      ctx.fillRect(4, -4.5, 8, 3);
    }
    if (recoil > 2.5) {
      ctx.fillStyle = 'rgba(254, 240, 138, 0.85)';
      ctx.beginPath();
      ctx.moveTo(22, 0); ctx.lineTo(34, -6); ctx.lineTo(31, 0); ctx.lineTo(34, 6);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Helmet + Gas mask respirator
    ctx.fillStyle = '#202621';
    ctx.beginPath();
    ctx.arc(1, 0, 8.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0a0d0b';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Helmet highlight
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.beginPath();
    ctx.arc(-1, -2.5, 4, 0, Math.PI * 2);
    ctx.fill();

    // Glowing Visor
    ctx.fillStyle = visor;
    ctx.shadowColor = visor;
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.roundRect(5.2, -5.2, 4.8, 10.4, 2.2);
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.restore();
  }

  // Detailed Enemy, Side Boss, and Act 1 Boss Sprites + Telegraphs
  function drawEnemy(ctx, e, t, isTargeted) {
    ctx.save();
    ctx.translate(e.x, e.y);

    const r = e.radius;

    // Boss special attack telegraph ring (clear warning before nova!)
    if ((e.isBoss || e.isSideBoss) && e.specialCd < 0.75 && e.aggro) {
      const pct = 1 - e.specialCd / 0.75;
      ctx.strokeStyle = `rgba(239, 68, 68, ${0.4 + pct * 0.6})`;
      ctx.fillStyle = `rgba(239, 68, 68, ${0.08 + pct * 0.14})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, r + 15 + pct * 55, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    if (isTargeted) {
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.88)';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.arc(0, 0, r + 7 + Math.sin(t * 8) * 1.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    if (e.isBoss || e.isSideBoss) {
      const auraCol = e.isBoss ? 'rgba(239, 68, 68, 0.6)' : 'rgba(234, 179, 8, 0.55)';
      ctx.strokeStyle = auraCol;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, r + 6 + Math.sin(t * 6) * 2.5, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.54)';
    ctx.beginPath();
    ctx.ellipse(0, r * 0.45, r * 1.08, r * 0.66, 0, 0, Math.PI * 2);
    ctx.fill();

    const flash = e.hitFlash > 0;
    const bob = Math.sin(t * 12 + e.seed) * 2.8;

    ctx.save();
    ctx.rotate(e.angle);

    if (e.kind === 'ogar') {
      ctx.fillStyle = flash ? '#fff' : '#6e4b3a';
      ctx.strokeStyle = '#1f130d';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(6 + bob, -8, 5.5, 3, 0.3, 0, Math.PI * 2);
      ctx.ellipse(6 - bob, 8, 5.5, 3, -0.3, 0, Math.PI * 2);
      ctx.ellipse(-7 - bob, -7, 5.5, 3, -0.3, 0, Math.PI * 2);
      ctx.ellipse(-7 + bob, 7, 5.5, 3, 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(0, 0, 14, 8.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Jagged dorsal spine
      ctx.fillStyle = '#361f15';
      for (let sx = -8; sx <= 6; sx += 4) ctx.fillRect(sx, -2.5, 2.5, 5);
      // Pale snarling snout
      ctx.fillStyle = flash ? '#fff' : '#b58d79';
      ctx.beginPath(); ctx.ellipse(12, 0, 6.5, 4.8, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(15.5, -2.5, 3, 5);
    } else if (e.kind === 'maruder') {
      ctx.fillStyle = flash ? '#fff' : '#4a3c2e';
      ctx.strokeStyle = '#16110c';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.roundRect(-9, -11.5, 18, 23, 5); ctx.fill(); ctx.stroke();
      // Tactical vest & rifle
      ctx.fillStyle = '#29221b';
      ctx.fillRect(-6, -8, 10, 16);
      ctx.fillStyle = '#151515';
      ctx.fillRect(4, 4, 19, 3.8);
      ctx.fillStyle = '#78350f';
      ctx.fillRect(2, 4.3, 6, 3.2);
      ctx.fillStyle = flash ? '#fff' : '#2e261e';
      ctx.beginPath(); ctx.arc(1, 0, 7.8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f87171';
      ctx.shadowColor = '#ef4444'; ctx.shadowBlur = 5;
      ctx.fillRect(5, -4, 3.2, 3);
      ctx.fillRect(5, 1, 3.2, 3);
      ctx.shadowBlur = 0;
    } else if (e.kind === 'monter') {
      ctx.fillStyle = flash ? '#fff' : '#8f711c';
      ctx.strokeStyle = '#241a05';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(-13, -15, 26, 30, 7); ctx.fill(); ctx.stroke();
      // Torn hazmat straps & wrench
      ctx.fillStyle = '#27272a';
      ctx.fillRect(-10, -14, 6, 28);
      ctx.fillStyle = '#52525b';
      ctx.fillRect(6, 7, 21, 5.5);
      ctx.fillStyle = '#a1a1aa';
      ctx.fillRect(23, 4.5, 5.5, 10.5);
      ctx.fillStyle = flash ? '#fff' : '#bd9220';
      ctx.beginPath(); ctx.arc(2, 0, 9.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#a3e635';
      ctx.shadowColor = '#84cc16'; ctx.shadowBlur = 6;
      ctx.fillRect(6.5, -5.2, 4.2, 10.4);
      ctx.shadowBlur = 0;
    } else if (e.kind === 'skoczek') {
      ctx.fillStyle = flash ? '#fff' : '#3b1d61';
      ctx.strokeStyle = '#c084fc';
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.arc(0, 0, 12.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      for (let i = 0; i < 3; i++) {
        const a = t * 7 + i * 2.1;
        ctx.fillStyle = '#e879f9';
        ctx.beginPath(); ctx.arc(Math.cos(a) * 15, Math.sin(a) * 15, 2.8, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#f5d0fe';
      ctx.shadowColor = '#d946ef'; ctx.shadowBlur = 8;
      ctx.beginPath(); ctx.arc(5, 0, 4.2, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
    } else if (e.kind === 'rzeznik') {
      ctx.fillStyle = flash ? '#fff' : '#63231b';
      ctx.strokeStyle = '#1c0806';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.roundRect(-19, -23, 38, 46, 10); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#3f3f46';
      ctx.fillRect(-13, -24, 22, 8);
      ctx.fillRect(-13, 16, 22, 8);
      // Spinning industrial buzzsaw
      ctx.save();
      ctx.translate(23, 15);
      ctx.rotate(t * 20);
      ctx.fillStyle = '#e4e4e7';
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        const rad = i % 2 === 0 ? 15 : 9.5;
        if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
        else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
      ctx.fillStyle = '#18181b';
      ctx.beginPath(); ctx.arc(4, 0, 11.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#facc15';
      ctx.shadowColor = '#eab308'; ctx.shadowBlur = 8;
      ctx.fillRect(9.5, -6, 5, 4);
      ctx.fillRect(9.5, 2, 5, 4);
      ctx.shadowBlur = 0;
    } else if (e.kind === 'wezel') {
      ctx.fillStyle = flash ? '#fff' : '#23353d';
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const px = Math.cos(a) * 25, py = Math.sin(a) * 25;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(15, -14, 17, 6);
      ctx.fillRect(15, 8, 17, 6);
      ctx.fillStyle = '#38bdf8';
      ctx.shadowColor = '#38bdf8'; ctx.shadowBlur = 14;
      ctx.beginPath(); ctx.arc(0, 0, 9.5, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
    } else if (e.kind === 'widmo') {
      ctx.globalAlpha = 0.72 + Math.sin(t * 10) * 0.2;
      ctx.fillStyle = flash ? '#fff' : '#2e1065';
      ctx.strokeStyle = '#a855f7';
      ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(0, 0, 22, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#a3e635';
      ctx.shadowColor = '#a3e635'; ctx.shadowBlur = 12;
      ctx.beginPath(); ctx.arc(9.5, -5, 3.8, 0, Math.PI * 2); ctx.arc(9.5, 5, 3.8, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
      ctx.globalAlpha = 1;
    } else if (e.kind === 'krab7') {
      ctx.strokeStyle = '#1c1917';
      ctx.lineWidth = 6.5;
      for (let side of [-1, 1]) {
        for (let i = -1; i <= 1; i++) {
          const swing = Math.sin(t * 6.5 + i * 1.5 + side) * 6.5;
          ctx.beginPath();
          ctx.moveTo(i * 12, side * 19);
          ctx.lineTo(i * 19 + swing, side * 40);
          ctx.lineTo(i * 23 + swing, side * 49);
          ctx.stroke();
        }
      }
      ctx.fillStyle = flash ? '#fff' : '#a16207';
      ctx.strokeStyle = '#1c1917';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.roundRect(-30, -25, 60, 50, 12); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#18181b';
      ctx.fillRect(-22, -21, 44, 7);
      ctx.fillRect(-22, 14, 44, 7);
      ctx.fillStyle = '#52525b';
      ctx.fillRect(25, -23, 24, 11);
      ctx.fillRect(25, 12, 24, 11);
      ctx.fillStyle = '#ef4444';
      ctx.shadowColor = '#ef4444'; ctx.shadowBlur = 18;
      ctx.beginPath(); ctx.arc(0, 0, 12 + Math.sin(t * 10) * 2, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
    }

    ctx.restore();

    if (e.poisonTimer > 0) {
      ctx.strokeStyle = 'rgba(132, 204, 22, 0.85)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, r + 3, 0, Math.PI * 2); ctx.stroke();
    }
    if (e.stunTimer > 0) {
      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('⚡', 0, -r - 12);
    }

    if (!e.isBoss && !e.isSideBoss && e.hp < e.maxHp) {
      const bw = Math.max(26, r * 2);
      ctx.fillStyle = 'rgba(0,0,0,0.78)';
      ctx.fillRect(-bw / 2, -r - 10, bw, 4);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-bw / 2, -r - 10, bw * Math.max(0, e.hp / e.maxHp), 4);
    }

    ctx.restore();
  }

  function drawLootDrop(ctx, drop, t) {
    ctx.save();
    const x = drop.x;
    const y = drop.y - drop.z;
    const col = drop.item.color;
    const tier = drop.item.rarity;

    const glowR = tier === 'godlike' ? 30 : tier === 'legendary' ? 26 : tier === 'epic' ? 19 : 13;
    const grad = ctx.createRadialGradient(drop.x, drop.y, 2, drop.x, drop.y, glowR);
    grad.addColorStop(0, col);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.58 + Math.sin(t * 5 + drop.seed) * 0.15;
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.arc(drop.x, drop.y, glowR, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;

    if (tier !== 'common') {
      const beamH = tier === 'godlike' ? 155 : tier === 'legendary' ? 120 : tier === 'epic' ? 78 : 36;
      const beamW = tier === 'godlike' ? 18 : tier === 'legendary' ? 13 : tier === 'epic' ? 8 : 5;
      const bGrad = ctx.createLinearGradient(drop.x, drop.y, drop.x, drop.y - beamH);
      bGrad.addColorStop(0, col);
      bGrad.addColorStop(0.55, col + '66');
      bGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = bGrad;
      ctx.fillRect(drop.x - beamW / 2, drop.y - beamH, beamW, beamH);

      if (tier === 'legendary' || tier === 'godlike') {
        const cGrad = ctx.createLinearGradient(drop.x, drop.y, drop.x, drop.y - beamH * 0.88);
        cGrad.addColorStop(0, '#ffffff');
        cGrad.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = cGrad;
        ctx.fillRect(drop.x - 1.5, drop.y - beamH * 0.88, 3, beamH * 0.88);
      }
    }

    ctx.fillStyle = '#101411';
    ctx.strokeStyle = col;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(x - 8, y - 8, 16, 16, 4); ctx.fill(); ctx.stroke();

    ctx.fillStyle = col;
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const glyph = drop.item.slot === 'weapon' ? '⚔' : drop.item.slot === 'armor' ? '🛡' : '✦';
    ctx.fillText(glyph, x, y + 0.5);

    ctx.font = '700 10px Segoe UI, sans-serif';
    const label = drop.item.name;
    const tw = ctx.measureText(label).width + 10;
    ctx.fillStyle = 'rgba(8, 11, 9, 0.88)';
    ctx.strokeStyle = col;
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.roundRect(x - tw / 2, y - 26, tw, 15, 4); ctx.fill(); ctx.stroke();
    ctx.fillStyle = col;
    ctx.fillText(label, x, y - 18.5);

    ctx.restore();
  }

  return {
    TILE,
    ZONE_THEMES,
    buildZoneTiles,
    drawProp,
    drawPlayer,
    drawEnemy,
    drawLootDrop
  };
})();
