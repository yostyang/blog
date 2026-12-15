/* ==========================================================================
   纸上影刃 · art-scene.js
   Hand-painted backdrops, the desk / flipbook title art, ambient leaves and
   the paper grain that sits over everything. All drawn with Canvas 2D.
   ========================================================================== */
(() => {
  'use strict';

  const PS = window.PS;
  const { W, H, GROUND, WORLD_W, TAU, clamp, lerp, mod, mulberry32, easeOutCubic, easeInOut } = PS;

  PS.FONT_BRUSH = '"Ma Shan Zheng", "STKaiti", "KaiTi", "Kaiti SC", serif';
  PS.FONT_CUTE = '"ZCOOL KuaiLe", "Yuanti SC", "STYuanti", "PingFang SC", "Microsoft YaHei", sans-serif';
  PS.FONT_BODY = '"PingFang SC", "Hiragino Sans GB", "Noto Sans SC", "Microsoft YaHei", sans-serif';

  // ---------------------------------------------------------------- paper grain
  let grainTile = null;
  function getGrainTile() {
    if (grainTile) return grainTile;
    const cv = document.createElement('canvas');
    cv.width = 256;
    cv.height = 256;
    const g = cv.getContext('2d');
    for (let i = 0; i < 3000; i++) {
      const light = Math.random() < 0.5;
      g.fillStyle = light
        ? `rgba(255,255,255,${0.02 + Math.random() * 0.055})`
        : `rgba(20,12,8,${0.015 + Math.random() * 0.04})`;
      const s = Math.random() < 0.9 ? 1 : 2;
      g.fillRect(Math.random() * 256, Math.random() * 256, s, s);
    }
    for (let i = 0; i < 8; i++) {
      g.strokeStyle = 'rgba(255,255,255,.035)';
      g.lineWidth = 1;
      g.beginPath();
      const y = Math.random() * 256;
      g.moveTo(0, y);
      g.lineTo(256, y + (Math.random() - 0.5) * 20);
      g.stroke();
    }
    grainTile = cv;
    return cv;
  }

  PS.drawPaperGrain = function (c, alpha = 0.6) {
    if (!c || !c.createPattern) return;
    const pat = c.createPattern(getGrainTile(), 'repeat');
    if (!pat) return;
    c.save();
    c.globalAlpha = alpha;
    c.fillStyle = pat;
    c.fillRect(0, 0, W, H);
    c.restore();
  };

  let vignetteCv = null;
  function getVignette() {
    if (vignetteCv) return vignetteCv;
    const cv = document.createElement('canvas');
    cv.width = W;
    cv.height = H;
    const g = cv.getContext('2d');
    const grad = g.createRadialGradient(W / 2, H * 0.48, H * 0.28, W / 2, H * 0.5, H * 0.9);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(0.62, 'rgba(0,0,0,.06)');
    grad.addColorStop(1, 'rgba(8,6,5,.46)');
    g.fillStyle = grad;
    g.fillRect(0, 0, W, H);
    vignetteCv = cv;
    return cv;
  }

  PS.roundRectPath = function (c, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + rr, y);
    c.lineTo(x + w - rr, y);
    c.quadraticCurveTo(x + w, y, x + w, y + rr);
    c.lineTo(x + w, y + h - rr);
    c.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    c.lineTo(x + rr, y + h);
    c.quadraticCurveTo(x, y + h, x, y + h - rr);
    c.lineTo(x, y + rr);
    c.quadraticCurveTo(x, y, x + rr, y);
    c.closePath();
  };

  function leafPath(c, x, y, len, width, angle) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.beginPath();
    c.moveTo(0, 0);
    c.quadraticCurveTo(len * 0.48, -width, len, 0);
    c.quadraticCurveTo(len * 0.48, width, 0, 0);
    c.closePath();
    c.restore();
  }
  function fillLeaf(c, x, y, len, width, angle, color) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(0, 0);
    c.quadraticCurveTo(len * 0.48, -width, len, 0);
    c.quadraticCurveTo(len * 0.48, width, 0, 0);
    c.closePath();
    c.fill();
    c.restore();
  }

  // -------------------------------------------------------------- growing world
  const PALETTES = {
    bamboo: {
      sky: ['#d7e4cf', '#e8e3c7', '#f4e7cc'],
      sunGlow: 'rgba(255,241,196,.52)',
      sun: '#f6e7ba',
      far1: '#a7b8a1',
      far2: '#7e9984',
      far3: '#5c7a66',
      mist: 'rgba(255,250,234,.34)',
      groundTop: '#eadab8',
      groundBottom: '#bea477',
      groundEdge: 'rgba(65,80,55,.62)',
      speckLight: 'rgba(255,248,225,.4)',
      speckDark: 'rgba(87,66,37,.2)',
      grass: 'rgba(70,103,64,.72)',
      bigChar: '竹',
      bigCharColor: 'rgba(39,70,49,.07)',
      sunX: 0.72,
      sunY: 160,
      sunR: 94,
      footer: 'rgba(27,40,26,.32)',
    },
    maple: {
      sky: ['#d76543', '#efa35e', '#f6d097'],
      sunGlow: 'rgba(255,210,142,.5)',
      sun: '#ef4b2d',
      far1: '#a65340',
      far2: '#7e3c32',
      far3: '#5c2b27',
      mist: 'rgba(255,218,174,.28)',
      groundTop: '#e3bd91',
      groundBottom: '#b07a50',
      groundEdge: 'rgba(75,35,22,.66)',
      speckLight: 'rgba(255,234,201,.43)',
      speckDark: 'rgba(95,48,26,.22)',
      grass: 'rgba(103,54,32,.78)',
      bigChar: '枫',
      bigCharColor: 'rgba(73,26,16,.075)',
      sunX: 0.68,
      sunY: 228,
      sunR: 148,
      footer: 'rgba(58,22,12,.32)',
    },
    moon: {
      sky: ['#0c1423', '#1b2d43', '#35485b'],
      sunGlow: 'rgba(180,207,222,.28)',
      sun: '#f3e7ca',
      far1: '#1a2a3b',
      far2: '#122131',
      far3: '#0b1724',
      mist: 'rgba(157,188,201,.17)',
      groundTop: '#334457',
      groundBottom: '#0d1724',
      groundEdge: 'rgba(5,10,18,.82)',
      speckLight: 'rgba(204,224,232,.17)',
      speckDark: 'rgba(0,0,0,.22)',
      grass: 'rgba(53,79,92,.8)',
      bigChar: '月',
      bigCharColor: 'rgba(180,205,220,.055)',
      sunX: 0.72,
      sunY: 190,
      sunR: 146,
      footer: 'rgba(0,0,0,.5)',
    },
  };
  PS.PALETTES = PALETTES;

  PS.buildScenes = function () {
    const scenes = {};
    for (const ch of PS.CHAPTERS) {
      const rnd = mulberry32(ch.seed * 7919 + 17);
      const data = { bambooFar: [], bambooMid: [], treesFar: [], treesMid: [], lanterns: [], rocks: [] };
      if (ch.scene === 'bamboo') {
        for (let x = -220; x < WORLD_W + W; x += 105 + rnd() * 70) {
          data.bambooFar.push({
            x, f: 0.27, h: 330 + rnd() * 220, w: 9 + rnd() * 7,
            phase: rnd() * TAU, alpha: 0.42 + rnd() * 0.18, seed: rnd() * 100, nodes: 2,
          });
        }
        for (let x = -170; x < WORLD_W + W; x += 205 + rnd() * 150) {
          data.bambooMid.push({
            x, f: 0.5, h: 470 + rnd() * 260, w: 16 + rnd() * 11,
            phase: rnd() * TAU, alpha: 0.72 + rnd() * 0.2, seed: rnd() * 100, nodes: 3,
          });
        }
      } else if (ch.scene === 'maple') {
        for (let x = -170; x < WORLD_W + W; x += 235 + rnd() * 130) {
          data.treesFar.push({
            x, f: 0.29, h: 180 + rnd() * 95, alpha: 0.55 + rnd() * 0.18,
            seed: rnd() * 100, tone: rnd(),
          });
        }
        for (let x = -130; x < WORLD_W + W; x += 270 + rnd() * 160) {
          data.treesMid.push({
            x, f: 0.54, h: 300 + rnd() * 140, alpha: 0.88,
            seed: rnd() * 100, tone: rnd(),
          });
        }
      } else {
        for (let x = 80; x < WORLD_W + W; x += 400 + rnd() * 160) {
          data.lanterns.push({ x, f: 0.82, scale: 0.68 + rnd() * 0.34, seed: rnd() * 100 });
        }
        for (let x = -80; x < WORLD_W + W; x += 245 + rnd() * 130) {
          data.rocks.push({ x, f: 1, w: 35 + rnd() * 55, h: 10 + rnd() * 18, seed: rnd() * 100 });
        }
      }
      scenes[ch.scene] = data;
    }
    PS.sceneData = scenes;
  };

  // ------------------------------------------------------------- scene renderer
  PS.drawScene = function (c, ch, camX, t) {
    const key = ch.scene;
    const p = PALETTES[key];
    const data = PS.sceneData ? PS.sceneData[key] : null;

    // sky wash
    const sky = c.createLinearGradient(0, 0, 0, GROUND + 60);
    sky.addColorStop(0, p.sky[0]);
    sky.addColorStop(0.56, p.sky[1]);
    sky.addColorStop(1, p.sky[2]);
    c.fillStyle = sky;
    c.fillRect(0, 0, W, H);

    if (key === 'moon') drawStars(c, camX, t);
    drawSun(c, p, key, camX, t);
    drawClouds(c, p, key, camX, t);
    drawBigChar(c, p, camX);

    // distant ridges
    drawMountain(c, 528, 170, 1.1 + key.length, camX, 0.07, p.far1);
    drawMountain(c, 558, 104, 4.2 + key.length * 0.7, camX, 0.15, p.far2);
    drawMist(c, p, 430, GROUND, 0.72);

    if (data) {
      if (key === 'bamboo') {
        for (const b of data.bambooFar) drawBamboo(c, b, camX, t, key, false);
        drawMist(c, p, 488, GROUND, 0.45);
        for (const b of data.bambooMid) drawBamboo(c, b, camX, t, key, true);
      } else if (key === 'maple') {
        drawBridge(c, camX, t, p);
        for (const tr of data.treesFar) drawMaple(c, tr, camX, t, key, false);
        drawMist(c, p, 452, GROUND + 30, 0.5);
        for (const tr of data.treesMid) drawMaple(c, tr, camX, t, key, true);
      } else {
        drawPagoda(c, camX, t, p);
        for (const r of data.rocks) drawRock(c, r, camX);
        for (const l of data.lanterns) drawLantern(c, l, camX, t, p);
      }
    }

    drawGround(c, key, p, camX, t);
    drawAtmosphere(c, key, p, camX, t);

    // painterly vignette + paper tooth
    c.save();
    c.globalAlpha = key === 'moon' ? 1 : 0.8;
    c.drawImage(getVignette(), 0, 0);
    c.restore();
    PS.drawPaperGrain(c, key === 'moon' ? 0.42 : 0.56);
  };

  function drawStars(c, camX, t) {
    c.save();
    for (let i = 0; i < 64; i++) {
      const x = mod(i * 197 + 31 - camX * 0.03, W + 80) - 40;
      const y = 22 + ((i * 131) % 330);
      const a = 0.25 + 0.55 * Math.abs(Math.sin(t * 0.8 + i * 1.7));
      const r = i % 7 === 0 ? 2.1 : i % 3 === 0 ? 1.5 : 1;
      c.fillStyle = `rgba(236,239,224,${a.toFixed(3)})`;
      c.beginPath();
      c.arc(x, y, r, 0, TAU);
      c.fill();
    }
    c.restore();
  }

  function drawSun(c, p, key, camX, t) {
    const sx = W * p.sunX - camX * 0.035;
    const sy = p.sunY;
    const r = p.sunR;
    const glow = c.createRadialGradient(sx, sy, r * 0.3, sx, sy, r * 2.4);
    glow.addColorStop(0, p.sunGlow);
    glow.addColorStop(0.45, p.sunGlow.replace(/[\d.]+\)$/, '0.12)'));
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    c.save();
    c.fillStyle = glow;
    c.beginPath();
    c.arc(sx, sy, r * 2.4, 0, TAU);
    c.fill();
    if (key === 'maple') {
      c.fillStyle = p.sun;
      c.globalAlpha = 0.9;
      c.beginPath();
      c.arc(sx, sy, r, 0, TAU);
      c.fill();
      c.globalAlpha = 0.2;
      c.fillStyle = '#ffd28a';
      c.beginPath();
      c.arc(sx - r * 0.25, sy - r * 0.3, r * 0.42, 0, TAU);
      c.fill();
    } else if (key === 'moon') {
      c.fillStyle = p.sun;
      c.beginPath();
      c.arc(sx, sy, r, 0, TAU);
      c.fill();
      c.globalAlpha = 0.17;
      c.fillStyle = '#8e8c80';
      [[-0.36, -0.28, 0.15], [0.2, -0.44, 0.1], [0.38, 0.15, 0.2], [-0.12, 0.28, 0.12], [-0.55, 0.18, 0.08]].forEach(([dx, dy, rr]) => {
        c.beginPath();
        c.arc(sx + dx * r, sy + dy * r, rr * r, 0, TAU);
        c.fill();
      });
      c.globalAlpha = 0.3;
      c.strokeStyle = 'rgba(255,244,213,.55)';
      c.lineWidth = 2;
      c.beginPath();
      c.arc(sx, sy, r * 0.86, 0.15, 1.15);
      c.stroke();
    } else {
      c.fillStyle = p.sun;
      c.beginPath();
      c.arc(sx, sy, r, 0, TAU);
      c.fill();
      c.globalAlpha = 0.35;
      c.fillStyle = '#fff9e7';
      c.beginPath();
      c.arc(sx - r * 0.2, sy - r * 0.22, r * 0.56, 0, TAU);
      c.fill();
    }
    c.restore();
  }

  function drawClouds(c, p, key, camX, t) {
    c.save();
    for (let i = 0; i < 5; i++) {
      const speed = 5 + (i % 3) * 3;
      const x = mod(i * 342 + 70 - camX * 0.06 + t * speed, W + 620) - 260;
      const y = 96 + i * 49 + Math.sin(i * 1.7) * 20;
      c.fillStyle = key === 'moon' ? 'rgba(122,147,165,.1)' : key === 'maple' ? 'rgba(255,231,194,.14)' : 'rgba(255,250,235,.28)';
      c.beginPath();
      c.ellipse(x, y, 220 - i * 22, 25, 0, 0, TAU);
      c.ellipse(x + 130, y - 5, 160, 20, 0, 0, TAU);
      c.ellipse(x - 120, y + 7, 150, 17, 0, 0, TAU);
      c.fill();
    }
    c.restore();
  }

  function drawBigChar(c, p, camX) {
    c.save();
    c.translate(985 - camX * 0.19, 314);
    c.rotate(-0.1);
    c.font = `420px ${PS.FONT_BRUSH}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = p.bigCharColor;
    c.fillText(p.bigChar, 0, 0);
    c.restore();
  }

  function drawMountain(c, baseY, amp, seed, camX, factor, color) {
    c.save();
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(-80, GROUND + 40);
    for (let x = -80; x <= W + 80; x += 26) {
      const wx = x + camX * factor;
      const n =
        0.58 +
        0.26 * Math.sin(wx * 0.0041 + seed) +
        0.12 * Math.sin(wx * 0.0108 + seed * 1.9) +
        0.04 * Math.sin(wx * 0.026 + seed * 0.4);
      c.lineTo(x, baseY - amp * n);
    }
    c.lineTo(W + 80, GROUND + 40);
    c.closePath();
    c.fill();
    c.restore();
  }

  function drawMist(c, p, y, bottom, alpha) {
    const g = c.createLinearGradient(0, y, 0, bottom);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.55, p.mist);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.save();
    c.globalAlpha = alpha;
    c.fillStyle = g;
    c.fillRect(0, y, W, bottom - y);
    c.restore();
  }

  function drawBamboo(c, b, camX, t, key, near) {
    const sx = b.x - camX * b.f;
    if (sx < -100 || sx > W + 100) return;
    const p = PALETTES[key];
    const seg = 66;
    const n = Math.ceil(b.h / seg);
    const sway = Math.sin(t * 0.55 + b.phase) * (near ? 7 : 4);
    const col = near ? 'rgba(45,73,55,.9)' : 'rgba(83,113,92,.68)';
    const joint = near ? 'rgba(25,46,34,.8)' : 'rgba(57,84,66,.52)';
    const leafCol = near ? 'rgba(43,76,54,.86)' : 'rgba(91,121,96,.58)';

    c.save();
    c.translate(sx, GROUND + 10);
    c.globalAlpha = b.alpha;
    c.lineCap = 'butt';
    for (let i = 0; i < n; i++) {
      const y0 = -i * seg;
      const y1 = y0 - seg - 1;
      const f0 = i / n;
      const f1 = (i + 1) / n;
      const bend0 = Math.sin(i * 0.35 + b.phase) * 4 + sway * f0;
      const bend1 = Math.sin((i + 1) * 0.35 + b.phase) * 4 + sway * f1;
      c.strokeStyle = col;
      c.lineWidth = b.w * (1 - f0 * 0.38);
      c.beginPath();
      c.moveTo(bend0, y0);
      c.lineTo(bend1, y1);
      c.stroke();
      if (i > 0) {
        c.strokeStyle = joint;
        c.lineWidth = Math.max(2, b.w * 0.18);
        c.beginPath();
        c.moveTo(bend0 - b.w * 0.62, y0);
        c.lineTo(bend0 + b.w * 0.62, y0 + 1);
        c.stroke();
      }
      if (near && i > n * 0.5 && i % 2 === 0) {
        const seed = b.seed + i * 19.3;
        const side = Math.sin(seed) > 0 ? 1 : -1;
        const len = 30 + Math.abs(Math.sin(seed * 1.7)) * 36;
        const baseY = y1 + 16;
        c.strokeStyle = col;
        c.lineWidth = Math.max(1.6, b.w * 0.16);
        c.beginPath();
        c.moveTo(bend1, baseY);
        c.quadraticCurveTo(bend1 + side * len * 0.45, baseY - 16, bend1 + side * len, baseY - 30 - Math.abs(Math.sin(seed * 0.8)) * 14);
        c.stroke();
        if (i % 4 === 0) {
          for (let k = 0; k < 3; k++) {
            const a = (side > 0 ? -0.55 : Math.PI + 0.55) + (k - 1) * 0.48 + Math.sin(seed + k) * 0.2;
            const lx = bend1 + side * len;
            const ly = baseY - 34;
            fillLeaf(c, lx, ly, 30 + k * 7, 5.5, a, leafCol);
          }
        }
      }
    }
    // tip leaves
    if (near) {
      const bend = sway;
      for (let k = 0; k < 4; k++) {
        fillLeaf(c, bend, -b.h + 14, 38 + k * 5, 6, -0.95 + k * 0.48 + Math.sin(b.seed + k) * 0.15, leafCol);
      }
    }
    c.restore();
  }

  function drawMaple(c, tr, camX, t, key, near) {
    const sx = tr.x - camX * tr.f;
    if (sx < -280 || sx > W + 280) return;
    const p = PALETTES[key];
    const s = tr.h / 400;
    const sway = Math.sin(t * 0.85 + tr.seed) * (near ? 5 : 3);
    const palettes = near
      ? ['rgba(139,32,24,.96)', 'rgba(186,55,34,.93)', 'rgba(220,92,46,.88)', 'rgba(247,139,63,.82)']
      : ['rgba(123,49,38,.64)', 'rgba(158,61,42,.58)', 'rgba(184,75,46,.5)', 'rgba(109,39,30,.62)'];
    const leafTone = tr.tone > 0.5 ? 2 : 1;
    c.save();
    c.translate(sx + sway, GROUND + 10);
    c.scale(s, s);
    c.globalAlpha = tr.alpha;

    // trunk and branches
    c.lineCap = 'round';
    c.strokeStyle = near ? 'rgba(47,25,20,.9)' : 'rgba(70,39,31,.62)';
    c.lineWidth = near ? 24 : 18;
    c.beginPath();
    c.moveTo(0, 0);
    c.bezierCurveTo(-18, -80, 12, -160, -8, -242);
    c.stroke();
    c.lineWidth = near ? 11 : 8;
    c.beginPath();
    c.moveTo(-7, -155);
    c.quadraticCurveTo(-58, -200, -96, -266);
    c.stroke();
    c.beginPath();
    c.moveTo(-3, -186);
    c.quadraticCurveTo(58, -218, 86, -286);
    c.stroke();
    c.beginPath();
    c.moveTo(-6, -222);
    c.quadraticCurveTo(-20, -292, 2, -350);
    c.stroke();

    // canopy blobs
    const blobs = [
      [-102, -300, 92, 68, 0],
      [6, -362, 122, 82, 1],
      [112, -312, 98, 74, 2],
      [-28, -420, 94, 62, 2],
      [42, -286, 116, 58, 3],
      [-70, -352, 72, 60, 3],
    ];
    for (const [bx, by, rx, ry, ci] of blobs) {
      c.fillStyle = palettes[(ci + leafTone) % palettes.length];
      c.beginPath();
      c.ellipse(bx + sway * 0.3, by, rx, ry, 0.1, 0, TAU);
      c.fill();
    }
    // leaf flecks and gaps
    for (let i = 0; i < 18; i++) {
      const a = tr.seed + i * 2.37;
      const bx = Math.cos(a) * (62 + (i % 5) * 16);
      const by = -335 + Math.sin(a) * 64 - (i % 3) * 12;
      c.fillStyle = palettes[(i + 1) % palettes.length];
      fillLeaf(c, bx, by, 20 + (i % 4) * 4, 4.5, a, c.fillStyle);
    }
    if (near) {
      c.globalAlpha = tr.alpha * 0.32;
      c.fillStyle = '#6e1f17';
      c.beginPath();
      c.ellipse(10, -322, 122, 74, 0, 0.2, Math.PI * 1.05);
      c.fill();
    }
    c.restore();
  }

  function drawBridge(c, camX, t, p) {
    const bx = 1000 - camX * 0.22;
    if (bx < -430 || bx > W + 430) return;
    c.save();
    c.translate(bx, 536);
    c.globalAlpha = 0.8;
    const railCol = 'rgba(85,35,24,.64)';
    const deckCol = 'rgba(64,28,20,.7)';
    const yAt = (x) => 40 - 70 * (1 - Math.pow(x / 360, 2));
    c.strokeStyle = deckCol;
    c.lineCap = 'round';
    c.lineWidth = 15;
    c.beginPath();
    c.moveTo(-360, 40);
    c.quadraticCurveTo(0, -100, 360, 40);
    c.stroke();
    c.strokeStyle = railCol;
    c.lineWidth = 5;
    c.beginPath();
    c.moveTo(-340, -4);
    c.quadraticCurveTo(0, -144, 340, -4);
    c.stroke();
    for (let i = -8; i <= 8; i++) {
      const x = i * 40;
      const y = yAt(x);
      c.strokeStyle = railCol;
      c.lineWidth = 5;
      c.beginPath();
      c.moveTo(x, y - 2);
      c.lineTo(x, y - 44);
      c.stroke();
    }
    // little lanterns at each end
    [-334, 334].forEach((x) => {
      const y = yAt(x) - 48;
      const flick = 0.8 + Math.sin(t * 2.2 + x) * 0.12;
      c.fillStyle = `rgba(242,88,48,${0.75 * flick})`;
      c.beginPath();
      c.arc(x, y - 10, 8, 0, TAU);
      c.fill();
      const glow = c.createRadialGradient(x, y - 10, 2, x, y - 10, 42);
      glow.addColorStop(0, 'rgba(255,177,88,.22)');
      glow.addColorStop(1, 'rgba(255,177,88,0)');
      c.fillStyle = glow;
      c.beginPath();
      c.arc(x, y - 10, 42, 0, TAU);
      c.fill();
    });
    c.restore();
  }

  function drawPagoda(c, camX, t, p) {
    const sx = 935 - camX * 0.15;
    const s = 0.94;
    c.save();
    c.translate(sx, GROUND + 18);
    c.scale(s, s);
    c.globalAlpha = 0.92;
    const dark = '#08111d';
    const dark2 = '#0c1927';
    for (let i = 0; i < 5; i++) {
      const w = 232 - i * 36;
      const y = -i * 76;
      c.fillStyle = dark;
      c.fillRect(-w / 2, y - 62, w, 62);
      // upturned eaves
      c.fillStyle = i % 2 ? dark2 : dark;
      c.beginPath();
      c.moveTo(-w / 2 - 38, y - 58);
      c.quadraticCurveTo(-w / 2 - 18, y - 72, -w / 2, y - 73);
      c.lineTo(w / 2, y - 73);
      c.quadraticCurveTo(w / 2 + 18, y - 72, w / 2 + 38, y - 58);
      c.lineTo(w / 2 + 14, y - 48);
      c.lineTo(-w / 2 - 14, y - 48);
      c.closePath();
      c.fill();
      // warm windows
      c.fillStyle = `rgba(242,168,86,${0.62 + 0.18 * Math.sin(t * 1.4 + i)})`;
      for (let j = -1; j <= 1; j++) {
        const ww = 19 - i * 2;
        c.fillRect(j * (ww + 16) - ww / 2, y - 35, ww, 20);
      }
      // rail
      c.strokeStyle = 'rgba(72,91,107,.4)';
      c.lineWidth = 2.5;
      c.beginPath();
      c.moveTo(-w / 2 - 8, y - 10);
      c.lineTo(w / 2 + 8, y - 10);
      c.stroke();
    }
    // top roof
    const topY = -4 * 76 - 62;
    c.fillStyle = dark;
    c.beginPath();
    c.moveTo(-82, topY + 8);
    c.quadraticCurveTo(-45, topY - 22, 0, topY - 54);
    c.quadraticCurveTo(45, topY - 22, 82, topY + 8);
    c.closePath();
    c.fill();
    // spire
    c.strokeStyle = dark;
    c.lineWidth = 7;
    c.beginPath();
    c.moveTo(0, topY - 44);
    c.lineTo(0, topY - 130);
    c.stroke();
    for (let k = 0; k < 4; k++) {
      c.fillStyle = dark;
      c.beginPath();
      c.arc(0, topY - 62 - k * 17, 10 - k * 1.6, 0, TAU);
      c.fill();
    }
    c.beginPath();
    c.moveTo(0, topY - 130);
    c.lineTo(0, topY - 166);
    c.stroke();
    // moonlit edge
    c.strokeStyle = 'rgba(173,201,217,.18)';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(68, -12);
    c.lineTo(68, -330);
    c.stroke();
    c.restore();
  }

  function drawLantern(c, l, camX, t, p) {
    const sx = l.x - camX * l.f;
    if (sx < -80 || sx > W + 80) return;
    const bob = Math.sin(t * 1.4 + l.seed) * 2;
    c.save();
    c.translate(sx, GROUND + 8 + bob);
    c.scale(l.scale, l.scale);
    // stone post
    c.fillStyle = 'rgba(7,14,23,.95)';
    c.fillRect(-10, -112, 20, 112);
    c.fillRect(-27, -8, 54, 12);
    c.fillRect(-24, -122, 48, 12);
    // little roof
    c.beginPath();
    c.moveTo(-40, -122);
    c.quadraticCurveTo(-22, -144, 0, -146);
    c.quadraticCurveTo(22, -144, 40, -122);
    c.closePath();
    c.fill();
    // glowing box
    c.fillStyle = '#16212c';
    c.fillRect(-20, -120, 40, 42);
    const flick = 0.82 + Math.sin(t * 3.1 + l.seed) * 0.12;
    c.fillStyle = `rgba(255,166,76,${0.92 * flick})`;
    c.fillRect(-12, -112, 24, 27);
    // glow halo
    const glow = c.createRadialGradient(0, -98, 3, 0, -98, 94);
    glow.addColorStop(0, 'rgba(255,164,88,.3)');
    glow.addColorStop(0.5, 'rgba(255,137,65,.11)');
    glow.addColorStop(1, 'rgba(255,137,65,0)');
    c.fillStyle = glow;
    c.beginPath();
    c.arc(0, -98, 94, 0, TAU);
    c.fill();
    c.restore();
  }

  function drawRock(c, r, camX) {
    const sx = r.x - camX * r.f;
    if (sx < -80 || sx > W + 80) return;
    c.save();
    c.translate(sx, GROUND + 4);
    c.fillStyle = 'rgba(7,15,24,.78)';
    c.beginPath();
    c.moveTo(-r.w / 2, 0);
    c.quadraticCurveTo(-r.w * 0.32, -r.h, 0, -r.h * 0.7);
    c.quadraticCurveTo(r.w * 0.36, -r.h * 1.1, r.w / 2, 0);
    c.closePath();
    c.fill();
    c.fillStyle = 'rgba(115,140,155,.12)';
    c.beginPath();
    c.ellipse(-r.w * 0.1, -r.h * 0.55, r.w * 0.23, r.h * 0.16, -0.2, 0, TAU);
    c.fill();
    c.restore();
  }

  function drawGround(c, key, p, camX, t) {
    const g = c.createLinearGradient(0, GROUND, 0, H);
    g.addColorStop(0, p.groundTop);
    g.addColorStop(0.45, p.groundTop);
    g.addColorStop(1, p.groundBottom);
    c.fillStyle = g;
    c.fillRect(0, GROUND, W, H - GROUND);

    // soft light falloff
    c.save();
    const lg = c.createLinearGradient(0, GROUND + 25, 0, H);
    lg.addColorStop(0, 'rgba(255,255,255,0)');
    lg.addColorStop(1, p.footer);
    c.fillStyle = lg;
    c.fillRect(0, GROUND, W, H - GROUND);
    c.restore();

    // painted top edge
    c.save();
    c.lineCap = 'round';
    c.strokeStyle = p.groundEdge;
    c.lineWidth = 4.5;
    c.beginPath();
    for (let x = -20; x <= W + 20; x += 18) {
      const wx = x + camX;
      const y = GROUND + Math.sin(wx * 0.018) * 1.8 + Math.sin(wx * 0.051 + 1.3) * 1.1;
      if (x === -20) c.moveTo(x, y);
      else c.lineTo(x, y);
    }
    c.stroke();
    c.globalAlpha = 0.45;
    c.lineWidth = 1.4;
    c.beginPath();
    for (let x = -20; x <= W + 20; x += 24) {
      const y = GROUND + 9 + Math.sin((x + camX) * 0.026 + 0.5) * 2.4;
      if (x === -20) c.moveTo(x, y);
      else c.lineTo(x, y);
    }
    c.stroke();
    c.restore();

    // stone / paper flecks
    for (let i = 0; i < 74; i++) {
      const x = mod(i * 211 + 47 - camX * 0.97, W + 160) - 80;
      const y = GROUND + 15 + ((i * 67) % 130);
      const rx = 2 + (i % 4) * 1.5;
      c.fillStyle = i % 3 === 0 ? p.speckLight : p.speckDark;
      c.beginPath();
      c.ellipse(x, y, rx * 2.6, rx * 0.44, 0, 0, TAU);
      c.fill();
    }

    if (key === 'bamboo') {
      for (let i = 0; i < 26; i++) {
        const x = mod(i * 149 + 31 - camX, W + 80) - 40;
        const h = 10 + (i % 4) * 6;
        c.strokeStyle = p.grass;
        c.lineWidth = 2;
        c.lineCap = 'round';
        c.beginPath();
        c.moveTo(x, GROUND + 2);
        c.quadraticCurveTo(x - 5, GROUND - h * 0.4, x - 9 - (i % 3) * 3, GROUND - h);
        c.moveTo(x, GROUND + 2);
        c.quadraticCurveTo(x + 2, GROUND - h * 0.55, x + 8, GROUND - h * 0.8);
        c.moveTo(x, GROUND + 2);
        c.quadraticCurveTo(x + 7, GROUND - h * 0.35, x + 14, GROUND - h * 0.55);
        c.stroke();
      }
    } else if (key === 'maple') {
      for (let i = 0; i < 30; i++) {
        const x = mod(i * 183 + 20 - camX, W + 120) - 60;
        const y = GROUND + 18 + ((i * 47) % 118);
        const ang = (i * 1.37) % TAU;
        const col = i % 3 === 0 ? 'rgba(250,180,100,.55)' : 'rgba(169,43,25,.5)';
        fillLeaf(c, x, y, 12 + (i % 3) * 3, 3.4, ang, col);
      }
    } else {
      // a mist line and a few cold glints
      c.save();
      const mg = c.createLinearGradient(0, GROUND + 28, 0, GROUND + 88);
      mg.addColorStop(0, 'rgba(161,194,208,0)');
      mg.addColorStop(0.5, 'rgba(161,194,208,.1)');
      mg.addColorStop(1, 'rgba(161,194,208,0)');
      c.fillStyle = mg;
      c.fillRect(0, GROUND + 20, W, 82);
      c.restore();
      for (let i = 0; i < 20; i++) {
        const x = mod(i * 199 + 42 - camX * 0.9, W + 80) - 40;
        const y = GROUND + 22 + ((i * 53) % 118);
        c.fillStyle = `rgba(190,220,232,${0.1 + 0.1 * Math.abs(Math.sin(t * 1.2 + i))})`;
        c.beginPath();
        c.ellipse(x, y, 5, 1.2, 0, 0, TAU);
        c.fill();
      }
    }
  }

  function drawAtmosphere(c, key, p, camX, t) {
    // low drifting leaves make the world feel alive even before anyone moves
    PS.drawAmbient(c, key, camX, t, false);
    if (key === 'moon') {
      const g = c.createLinearGradient(0, 0, 0, 200);
      g.addColorStop(0, 'rgba(4,8,16,.42)');
      g.addColorStop(1, 'rgba(4,8,16,0)');
      c.fillStyle = g;
      c.fillRect(0, 0, W, 200);
    }
  }

  // ------------------------------------------------------------------ ambient
  PS.drawAmbient = function (c, key, camX, t, front) {
    c.save();
    if (key === 'bamboo') {
      const n = front ? 7 : 20;
      for (let i = 0; i < n; i++) {
        const speed = 15 + (i % 5) * 5;
        const x = mod(i * 137 + (front ? 80 : 20) + t * speed - camX * (front ? 0.9 : 0.48), W + 260) - 130;
        const y = mod(i * 113 + t * (13 + (i % 4) * 5), GROUND + 30) - 30;
        const ang = t * (0.5 + (i % 4) * 0.18) + i * 1.7;
        const alpha = front ? 0.45 : 0.34;
        c.save();
        c.translate(x, y);
        c.rotate(ang);
        c.fillStyle = `rgba(72,112,72,${alpha})`;
        c.beginPath();
        c.moveTo(0, 0);
        c.quadraticCurveTo(10, -5, 22, 0);
        c.quadraticCurveTo(10, 5, 0, 0);
        c.fill();
        c.restore();
      }
    } else if (key === 'maple') {
      const n = front ? 9 : 26;
      for (let i = 0; i < n; i++) {
        const speed = 21 + (i % 4) * 7;
        const x = mod(i * 151 + (front ? 60 : 0) - t * speed - camX * (front ? 0.85 : 0.45), W + 320) - 160;
        const y = mod(i * 89 + t * (26 + (i % 5) * 5), H * 0.8) - 20;
        const ang = t * (0.7 + (i % 3) * 0.3) + i;
        const size = front ? 17 + (i % 3) * 4 : 11 + (i % 3) * 3;
        c.save();
        c.translate(x + Math.sin(t * 1.3 + i) * 14, y);
        c.rotate(ang);
        c.globalAlpha = front ? 0.7 : 0.6;
        c.fillStyle = i % 4 === 0 ? '#e99a4f' : i % 3 === 0 ? '#be4429' : '#a82e1e';
        // a five-point maple-ish leaf
        c.beginPath();
        for (let k = 0; k < 10; k++) {
          const rad = k % 2 === 0 ? size : size * 0.42;
          const a = (k / 10) * TAU - Math.PI / 2;
          const px = Math.cos(a) * rad;
          const py = Math.sin(a) * rad;
          if (k === 0) c.moveTo(px, py);
          else c.lineTo(px, py);
        }
        c.closePath();
        c.fill();
        c.strokeStyle = 'rgba(80,25,15,.32)';
        c.lineWidth = 1;
        c.beginPath();
        c.moveTo(0, -size * 0.7);
        c.lineTo(0, size * 0.45);
        c.stroke();
        c.restore();
      }
    } else {
      const n = front ? 9 : 26;
      for (let i = 0; i < n; i++) {
        const x = mod(i * 163 + 40 + Math.sin(t * 0.5 + i) * 22 - camX * (front ? 0.8 : 0.4), W + 160) - 80;
        const y = 120 + ((i * 71) % 360) + Math.sin(t * 0.8 + i * 1.3) * 20;
        const r = front ? 2.6 : 1.6 + (i % 3) * 0.5;
        const a = 0.28 + 0.32 * Math.abs(Math.sin(t * 1.1 + i * 2.1));
        c.fillStyle = `rgba(255,202,122,${a.toFixed(3)})`;
        c.beginPath();
        c.arc(x, y, r, 0, TAU);
        c.fill();
        if (i % 5 === 0) {
          const gr = c.createRadialGradient(x, y, 0, x, y, 18);
          gr.addColorStop(0, `rgba(255,194,108,${a * 0.22})`);
          gr.addColorStop(1, 'rgba(255,194,108,0)');
          c.fillStyle = gr;
          c.beginPath();
          c.arc(x, y, 18, 0, TAU);
          c.fill();
        }
      }
    }
    c.restore();
  };

  // --------------------------------------------------------------- title screen
  let titleHero = null;
  let titleEnemies = null;

  function drawPencil(c, x, y, angle, length) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.shadowColor = 'rgba(54,17,8,.25)';
    c.shadowBlur = 16;
    c.shadowOffsetY = 8;
    // body
    PS.roundRectPath(c, -length / 2, -9, length - 28, 18, 4);
    c.fillStyle = '#d8a43f';
    c.fill();
    c.shadowColor = 'transparent';
    c.fillStyle = 'rgba(255,226,148,.5)';
    c.fillRect(-length / 2 + 4, -9, length - 36, 5);
    // ferrule + eraser
    c.fillStyle = '#8f8d89';
    c.fillRect(length / 2 - 36, -9, 22, 18);
    c.fillStyle = '#d87865';
    PS.roundRectPath(c, length / 2 - 16, -9, 18, 18, 6);
    c.fill();
    // wood + graphite
    c.fillStyle = '#e8c28d';
    c.beginPath();
    c.moveTo(-length / 2, -9);
    c.lineTo(-length / 2 - 34, 0);
    c.lineTo(-length / 2, 9);
    c.closePath();
    c.fill();
    c.fillStyle = '#3a332c';
    c.beginPath();
    c.moveTo(-length / 2 - 34, 0);
    c.lineTo(-length / 2 - 17, -4.5);
    c.lineTo(-length / 2 - 17, 4.5);
    c.closePath();
    c.fill();
    c.restore();
  }

  function drawTitlePageStatic(c, pageX, pageY, pageW, pageH) {
    // faint pencil guides
    c.save();
    c.strokeStyle = 'rgba(72,52,33,.11)';
    c.lineWidth = 1.2;
    for (let i = 1; i < 8; i++) {
      c.beginPath();
      c.moveTo(pageX + 34, pageY + 126 + i * 44);
      c.lineTo(pageX + pageW - 34, pageY + 124 + i * 44 + Math.sin(i) * 3);
      c.stroke();
    }
    c.beginPath();
    c.moveTo(pageX + 272, pageY + 86);
    c.lineTo(pageX + 268, pageY + pageH - 58);
    c.stroke();
    c.restore();

    // a painted red sun on the page
    c.save();
    const sunX = pageX + pageW - 102;
    const sunY = pageY + 110;
    const sg = c.createRadialGradient(sunX, sunY, 10, sunX, sunY, 88);
    sg.addColorStop(0, 'rgba(226,82,47,.86)');
    sg.addColorStop(0.7, 'rgba(216,63,37,.74)');
    sg.addColorStop(1, 'rgba(216,63,37,0)');
    c.fillStyle = sg;
    c.beginPath();
    c.arc(sunX, sunY, 88, 0, TAU);
    c.fill();
    c.fillStyle = 'rgba(203,55,30,.9)';
    c.beginPath();
    c.arc(sunX, sunY, 49, 0, TAU);
    c.fill();
    c.restore();

    // ink bamboo leaves in the upper corners
    c.save();
    c.translate(pageX + 70, pageY + 150);
    for (let k = 0; k < 5; k++) {
      fillLeaf(c, 0, 0, 90 + k * 6, 11, -0.78 + k * 0.34, `rgba(32,43,32,${0.55 - k * 0.05})`);
    }
    c.strokeStyle = 'rgba(32,43,32,.62)';
    c.lineWidth = 5;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(-6, 16);
    c.quadraticCurveTo(34, -8, 92, -52);
    c.stroke();
    c.restore();

    // sketch floor
    c.save();
    c.strokeStyle = 'rgba(34,26,20,.5)';
    c.lineWidth = 4;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(pageX + 38, pageY + 552);
    c.bezierCurveTo(pageX + 180, pageY + 542, pageX + 340, pageY + 560, pageX + pageW - 38, pageY + 546);
    c.stroke();
    c.globalAlpha = 0.3;
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(pageX + 80, pageY + 570);
    c.lineTo(pageX + pageW - 105, pageY + 566);
    c.stroke();
    c.restore();

    // handwriting and seal
    c.save();
    c.fillStyle = 'rgba(45,33,24,.62)';
    c.font = `24px ${PS.FONT_BRUSH}`;
    c.textBaseline = 'middle';
    c.fillText('第 2023 页 · 小侠小影', pageX + 54, pageY + 42);
    c.font = `20px ${PS.FONT_BRUSH}`;
    c.fillStyle = 'rgba(64,45,31,.48)';
    c.fillText('一笔一画，都是江湖。', pageX + 58, pageY + 72);
    c.restore();

    // seal
    c.save();
    const sealX = pageX + 48;
    const sealY = pageY + 540;
    c.translate(sealX, sealY);
    c.rotate(-0.06);
    c.fillStyle = 'rgba(178,48,30,.92)';
    PS.roundRectPath(c, 0, 0, 58, 58, 6);
    c.fill();
    c.strokeStyle = 'rgba(255,225,181,.72)';
    c.lineWidth = 2.4;
    PS.roundRectPath(c, 5, 5, 48, 48, 3);
    c.stroke();
    c.fillStyle = 'rgba(255,238,208,.92)';
    c.font = `35px ${PS.FONT_BRUSH}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('影', 29, 30);
    c.restore();

    // tiny pencil motion marks around the slash
    c.save();
    c.strokeStyle = 'rgba(56,43,33,.3)';
    c.lineWidth = 2;
    c.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      const a = -1.1 + i * 0.38;
      const cx0 = pageX + 238 + Math.cos(a) * 262;
      const cy0 = pageY + 454 + Math.sin(a) * 262;
      c.beginPath();
      c.moveTo(cx0, cy0);
      c.lineTo(cx0 + Math.cos(a) * 18, cy0 + Math.sin(a) * 18);
      c.stroke();
    }
    c.restore();
  }

  function drawTitleActors(c, t, attacking, stateT, stateDur) {
    if (titleEnemies && PS.drawEnemy) {
      for (const e of titleEnemies) {
        PS.drawEnemy(c, e, t, 0);
      }
    }
    if (titleHero && PS.drawHero) {
      PS.drawHero(c, titleHero, t, 0, 1);
      if (attacking && PS.drawSlashArc) {
        const u = clamp(stateT / stateDur, 0, 1);
        const alpha = Math.sin(Math.min(1, u * 1.1) * Math.PI);
        const hx = titleHero.x;
        const hy = titleHero.y - 70 * titleHero.scale;
        const r = 150 * titleHero.scale;
        PS.drawSlashArc(c, hx + 12, hy, r, -1.42, 0.88, 34, alpha, false);
        PS.drawSlashArc(c, hx - 8, hy + 8, r * 0.82, 0.95, 2.5, 25, alpha * 0.75, true);
        // speed sparks and ink flecks
        for (let i = 0; i < 9; i++) {
          const a = -1.2 + i * 0.24 + u * 0.6;
          const rr = r * (0.72 + (i % 3) * 0.13);
          c.fillStyle = `rgba(32,25,21,${0.32 * alpha})`;
          c.beginPath();
          c.arc(hx + 12 + Math.cos(a) * rr, hy + Math.sin(a) * rr, 4 + (i % 3) * 2, 0, TAU);
          c.fill();
        }
      }
    }

  }

  PS.initTitleArt = function () {
    titleHero = {
      x: 880, y: 622, dir: 1, scale: 1.56, hp: PS.MAX_HP, ink: 0, state: 'idle', stateT: 0,
      runT: 0, attackStage: 3, attackDur: 0.42, invincible: 0, walk: false, bobSeed: 0.8,
    };
    titleEnemies = [
      {
        type: 'inkling', x: 1086, y: 624, dir: -1, scale: 1.1, phase: 'idle', phaseT: 0,
        seed: 1.7, hurtT: 0, cooldown: 0, hp: 20, maxHp: 20, bobSeed: 0.4, dead: false,
      },
      {
        type: 'inkling', x: 1158, y: 594, dir: -1, scale: 0.82, phase: 'idle', phaseT: 0,
        seed: 3.4, hurtT: 0, cooldown: 0, hp: 20, maxHp: 20, bobSeed: 2.1, dead: false,
      },
    ];
    PS.titleArt = { hero: titleHero, enemies: titleEnemies };
  };

  function paintTitleBase(c) {
    // orange desk — a nod to the red table in the original flipbook film
    const desk = c.createLinearGradient(0, 0, W, H);
    desk.addColorStop(0, '#dd6237');
    desk.addColorStop(0.48, '#c54a29');
    desk.addColorStop(1, '#852616');
    c.fillStyle = desk;
    c.fillRect(0, 0, W, H);

    const light = c.createRadialGradient(W * 0.78, H * 0.12, 20, W * 0.78, H * 0.12, 620);
    light.addColorStop(0, 'rgba(255,208,130,.28)');
    light.addColorStop(0.5, 'rgba(255,186,100,.07)');
    light.addColorStop(1, 'rgba(255,186,100,0)');
    c.fillStyle = light;
    c.fillRect(0, 0, W, H);

    // wood grain
    c.save();
    c.globalAlpha = 0.1;
    c.strokeStyle = '#5e1a0c';
    c.lineWidth = 1.5;
    for (let i = 0; i < 22; i++) {
      c.beginPath();
      c.moveTo(-40, 60 + i * 34);
      c.bezierCurveTo(330, 40 + i * 36, 780, 84 + i * 33, W + 40, 45 + i * 35);
      c.stroke();
    }
    c.globalAlpha = 0.06;
    for (let i = 0; i < 14; i++) {
      c.beginPath();
      c.moveTo(120 + i * 86, -20);
      c.lineTo(80 + i * 86, H + 20);
      c.stroke();
    }
    c.restore();

    // leaf shadows from some unseen desk plant
    c.save();
    c.fillStyle = 'rgba(38,10,5,.15)';
    for (let i = 0; i < 6; i++) {
      leafPath(c, 22 + i * 20, 30 + i * 15, 170, 28, 0.7 + i * 0.2);
      c.fill();
    }
    c.restore();

    drawPencil(c, 1130, 640, 0.5, 300);
    drawPencil(c, 760, 698, -0.08, 260);

    // pad group
    c.save();
    c.translate(936, 386);
    c.rotate(-0.034);
    c.translate(-936, -386);

    const px = 642;
    const py = 64;
    const pw = 592;
    const ph = 632;

    // pages underneath + stacked edges
    for (let i = 5; i >= 1; i--) {
      c.save();
      c.shadowColor = 'rgba(60,15,5,.22)';
      c.shadowBlur = 24;
      c.shadowOffsetY = 16;
      PS.roundRectPath(c, px + i * 2.2, py + i * 5.2, pw, ph, 12);
      c.fillStyle = i % 2 === 0 ? '#e5d4b7' : '#dcc8a8';
      c.fill();
      c.restore();
      c.strokeStyle = 'rgba(126,94,59,.15)';
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(px + i * 2.2 + 12, py + i * 5.2 + ph - 0.5);
      c.lineTo(px + i * 2.2 + pw - 12, py + i * 5.2 + ph - 0.5);
      c.stroke();
    }

    // top sheet
    c.save();
    c.shadowColor = 'rgba(40,10,4,.4)';
    c.shadowBlur = 42;
    c.shadowOffsetY = 22;
    PS.roundRectPath(c, px, py, pw, ph, 12);
    c.fillStyle = '#fbf5e7';
    c.fill();
    c.restore();
    c.save();
    const paperGrad = c.createLinearGradient(px, py, px + pw, py + ph);
    paperGrad.addColorStop(0, '#fffaf0');
    paperGrad.addColorStop(0.6, '#f7eedc');
    paperGrad.addColorStop(1, '#eedfc4');
    c.fillStyle = paperGrad;
    PS.roundRectPath(c, px, py, pw, ph, 12);
    c.fill();
    c.restore();

    // clipped page art
    c.save();
    PS.roundRectPath(c, px, py, pw, ph, 12);
    c.clip();
    c.fillStyle = 'rgba(255,255,255,.32)';
    c.fillRect(px + 8, py + 8, pw - 16, 3);
    drawTitlePageStatic(c, px, py, pw, ph);
    // page edge shading
    const edgeG = c.createLinearGradient(px, 0, px + 40, 0);
    edgeG.addColorStop(0, 'rgba(109,78,44,.17)');
    edgeG.addColorStop(1, 'rgba(109,78,44,0)');
    c.fillStyle = edgeG;
    c.fillRect(px, py, 40, ph);
    // paper tooth over the page
    const pat = c.createPattern(getGrainTile(), 'repeat');
    if (pat) {
      c.globalAlpha = 0.45;
      c.fillStyle = pat;
      c.fillRect(px, py, pw, ph);
      c.globalAlpha = 1;
    }
    // curled bottom-right corner
    c.save();
    c.fillStyle = 'rgba(138,103,60,.16)';
    c.beginPath();
    c.moveTo(px + pw - 56, py + ph - 58);
    c.quadraticCurveTo(px + pw - 40, py + ph - 30, px + pw - 30, py + ph);
    c.lineTo(px + pw, py + ph);
    c.closePath();
    c.fill();
    const curl = c.createLinearGradient(px + pw - 62, py + ph - 62, px + pw, py + ph);
    curl.addColorStop(0, '#f6ead4');
    curl.addColorStop(1, '#d9c4a2');
    c.fillStyle = curl;
    c.beginPath();
    c.moveTo(px + pw, py + ph - 58);
    c.quadraticCurveTo(px + pw - 28, py + ph - 24, px + pw - 58, py + ph);
    c.lineTo(px + pw, py + ph);
    c.closePath();
    c.fill();
    c.strokeStyle = 'rgba(118,84,49,.25)';
    c.lineWidth = 1.5;
    c.stroke();
    c.restore();
    c.restore();

    // binder strip along the top
    c.save();
    c.shadowColor = 'rgba(54,28,10,.25)';
    c.shadowBlur = 12;
    c.shadowOffsetY = 3;
    PS.roundRectPath(c, px + 46, py - 13, pw - 92, 27, 6);
    c.fillStyle = '#d4b786';
    c.fill();
    c.restore();
    c.save();
    c.fillStyle = 'rgba(86,57,28,.2)';
    c.fillRect(px + 56, py - 8, pw - 112, 2);
    c.strokeStyle = 'rgba(79,52,28,.24)';
    c.lineWidth = 1.4;
    for (let x = px + 62; x < px + pw - 55; x += 27) {
      c.beginPath();
      c.moveTo(x, py - 11);
      c.lineTo(x + 8, py + 10);
      c.stroke();
    }
    c.fillStyle = 'rgba(82,54,28,.62)';
    c.font = `13px ${PS.FONT_BRUSH}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('手 翻 书  ·  2023', px + pw / 2, py + 1);
    c.restore();

    c.restore(); // pad group

    // bottom vignette and grain
    const bottom = c.createLinearGradient(0, H - 180, 0, H);
    bottom.addColorStop(0, 'rgba(38,10,5,0)');
    bottom.addColorStop(1, 'rgba(38,10,5,.46)');
    c.fillStyle = bottom;
    c.fillRect(0, H - 180, W, 180);
    PS.drawPaperGrain(c, 0.36);
  }

  let titleBaseCanvas = null;
  let titleBaseFonts = '';

  function ensureTitleBase() {
    const fonts = document.fonts;
    const need = !titleBaseCanvas || (fonts && fonts.status === 'loaded' && titleBaseFonts !== 'loaded');
    if (need) {
      const cv = document.createElement('canvas');
      cv.width = W;
      cv.height = H;
      const g = cv.getContext('2d');
      paintTitleBase(g);
      titleBaseCanvas = cv;
      titleBaseFonts = fonts ? fonts.status : 'loaded';
    }
    return titleBaseCanvas;
  }

  PS.drawTitle = function (c, t) {
    const base = ensureTitleBase();
    c.drawImage(base, 0, 0);

    const cycle = t % 4.7;
    const attacking = cycle > 2.55 && cycle < 3.06;
    const stateT = attacking ? cycle - 2.55 : 0;
    const stateDur = 0.42;
    if (titleHero) {
      titleHero.state = attacking ? 'attack' : 'idle';
      titleHero.stateT = stateT;
      titleHero.attackStage = 3;
      titleHero.attackDur = stateDur;
    }
    if (titleEnemies) {
      titleEnemies[0].hurtT = attacking && cycle > 2.96 ? 0.16 : 0;
      titleEnemies[1].hurtT = attacking && cycle > 3.0 ? 0.16 : 0;
      titleEnemies[0].bounce = attacking && cycle > 2.95 ? 1 : 0;
    }

    // actors drawn with the same fixed paper transform used by the cached page
    c.save();
    c.translate(936, 386);
    c.rotate(-0.034);
    c.translate(-936, -386);
    c.save();
    PS.roundRectPath(c, 642, 64, 592, 632, 12);
    c.clip();
    drawTitleActors(c, t, attacking, stateT, stateDur);
    c.restore();
    c.restore();

    // floating dust in the light
    c.save();
    for (let i = 0; i < 16; i++) {
      const x = mod(i * 197 + t * (6 + (i % 4) * 4), W);
      const y = 80 + ((i * 67) % 540) + Math.sin(t * 0.5 + i) * 12;
      c.fillStyle = `rgba(255,226,173,${0.08 + (i % 3) * 0.04})`;
      c.beginPath();
      c.arc(x, y, 1.4 + (i % 3) * 0.8, 0, TAU);
      c.fill();
    }
    c.restore();
  };

  // ------------------------------------------------------- foreground sprinkles
  PS.drawForegroundAmbient = function (c, key, camX, t) {
    PS.drawAmbient(c, key, camX, t, true);
  };
})();
