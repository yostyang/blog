/* ==========================================================================
   纸上影刃 · art-actors.js
   The little swordsman, the ink creatures, the paper cranes, the boss,
   the training dummy, slash arcs and danger telegraphs.
   Everything is drawn procedurally — no sprite sheets.
   ========================================================================== */
(() => {
  'use strict';

  const PS = window.PS;
  const { W, H, GROUND, TAU, clamp, lerp, easeOutCubic } = PS;

  const HERO = {
    skin: '#f2cda9',
    skinShade: '#dfb28b',
    blush: 'rgba(222, 104, 82, .4)',
    hair: '#1a171e',
    hairHi: '#3b3347',
    robe: '#f8efdc',
    robeShade: '#d8c6a6',
    robeDeep: '#bba684',
    trim: '#282321',
    pants: '#26232b',
    boot: '#1c1718',
    bootHi: '#3c3330',
    sash: '#c73c27',
    sashShade: '#8d2517',
    scarf: '#d3452d',
    steel: '#e9e6dd',
    steelShadow: '#9a9996',
    gold: '#e2b56a',
  };

  // ------------------------------------------------------------------ helpers
  function fillEllipse(c, x, y, rx, ry, color) {
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0, 0, TAU);
    c.fill();
  }

  function strokeEllipse(c, x, y, rx, ry, color, width) {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0, 0, TAU);
    c.stroke();
  }

  function roundLine(c, x1, y1, x2, y2, color, width) {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(x1, y1);
    c.lineTo(x2, y2);
    c.stroke();
  }

  // -------------------------------------------------------------- slash arcs
  PS.drawSlashArc = function (c, cx, cy, r, a0, a1, width, alpha, second) {
    if (alpha <= 0.002) return;
    const outer = second ? '196,52,32' : '26,21,19';
    c.save();
    c.lineCap = 'round';
    // broad ink trail
    c.strokeStyle = `rgba(${outer},${(alpha * 0.34).toFixed(3)})`;
    c.lineWidth = width * 1.18;
    c.beginPath();
    c.arc(cx, cy, r, a0, a1);
    c.stroke();
    // darker body of the stroke
    c.strokeStyle = `rgba(${outer},${(alpha * 0.8).toFixed(3)})`;
    c.lineWidth = width * 0.68;
    c.beginPath();
    c.arc(cx, cy, r, a0, a1);
    c.stroke();
    // pale blade-light along the cutting edge
    c.strokeStyle = `rgba(255,247,229,${(alpha * 0.95).toFixed(3)})`;
    c.lineWidth = width * 0.26;
    c.beginPath();
    c.arc(cx, cy, r, a0 + (a1 - a0) * 0.1, a1 - (a1 - a0) * 0.05);
    c.stroke();
    c.restore();
  };

  // -------------------------------------------------------------------- hero
  function drawLeg(c, hipX, hipY, footX, footY) {
    const kneeX = (hipX + footX) / 2 + 5;
    const kneeY = (hipY + footY) / 2;
    c.strokeStyle = HERO.pants;
    c.lineWidth = 10.5;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(hipX, hipY);
    c.quadraticCurveTo(kneeX, kneeY, footX, footY);
    c.stroke();
    fillEllipse(c, footX + 3.5, footY + 1.5, 10.5, 5.8, HERO.boot);
    fillEllipse(c, footX + 2.5, footY - 1.2, 6.2, 2.2, 'rgba(255,255,255,.09)');
    // red ankle band
    c.strokeStyle = HERO.sash;
    c.lineWidth = 2.2;
    c.beginPath();
    c.moveTo(footX - 4.5, footY - 3.2);
    c.lineTo(footX + 5, footY - 3.6);
    c.stroke();
  }

  function paintHero(c, p, t) {
    const state = p.state || 'idle';
    const st = p.stateT || 0;
    const runPhase = (p.runT || 0) * 15;
    const isRun = state === 'run';
    const isAttack = state === 'attack';
    const isDodge = state === 'dodge';
    const isHurt = state === 'hurt';
    const isUlt = state === 'ult';
    const stage = p.attackStage || 1;
    const dur = p.attackDur || 0.3;
    const u = clamp(st / Math.max(dur, 0.001), 0, 1);
    const swingU = clamp(u / 0.78, 0, 1);
    const moving = isRun;

    const tailSway = Math.sin(t * 4.6 + (p.runT || 0) * 3.2) * 4 + (isRun ? 5 : 0) + (isDodge ? 8 : 0);
    const backFlutter = Math.sin(t * 4.0 + runPhase * 0.2) * (isRun ? 7 : 3) + (isDodge ? 12 : 0);
    const hemSway = Math.sin(runPhase) * (isRun ? 5 : 0) + Math.sin(t * 6) * (isAttack ? 2 : 0);
    const bob = isRun ? 0 : isAttack ? Math.sin(st * 23) * 1.1 : isDodge ? 0 : Math.sin(t * 2.25 + (p.bobSeed || 0)) * 1.5;

    // sword angle chosen so it lines up with the slash arcs
    let swordAngle = 0.55 + Math.sin(t * 2.1) * 0.025 + (isRun ? Math.sin(runPhase) * 0.14 : 0);
    if (isAttack) {
      if (stage === 1) swordAngle = lerp(-2.22, 0.82, easeOutCubic(swingU));
      else if (stage === 2) swordAngle = lerp(1.0, -1.3, easeOutCubic(swingU));
      else swordAngle = -1.62 + swingU * TAU * 1.06;
    } else if (isDodge) {
      swordAngle = 2.6;
    } else if (isHurt) {
      swordAngle = 1.3;
    } else if (isUlt) {
      swordAngle = -1.28;
    }

    c.save();
    c.translate(0, -bob);
    c.scale(1, isDodge ? 0.9 : isHurt ? 0.96 : 1);
    c.rotate(isDodge ? 0.18 : isHurt ? -0.1 : 0);

    // --- trailing hair and scarf tails (behind everything)
    c.save();
    c.lineCap = 'round';
    // pony tail
    c.strokeStyle = HERO.hair;
    c.lineWidth = 11;
    c.beginPath();
    c.moveTo(-8, -108);
    c.bezierCurveTo(-28, -121, -43 + tailSway, -108, -52 + tailSway, -89);
    c.stroke();
    c.strokeStyle = HERO.hairHi;
    c.lineWidth = 2.4;
    c.beginPath();
    c.moveTo(-16, -113);
    c.bezierCurveTo(-29, -117, -39 + tailSway, -107, -47 + tailSway, -93);
    c.stroke();
    // red hair ribbon tails
    c.strokeStyle = HERO.sash;
    c.lineWidth = 3.2;
    c.beginPath();
    c.moveTo(-45 + tailSway, -94);
    c.quadraticCurveTo(-60 + tailSway, -90 + Math.sin(t * 5) * 4, -66 + tailSway, -80);
    c.moveTo(-45 + tailSway, -92);
    c.quadraticCurveTo(-58 + tailSway, -82 - Math.sin(t * 5) * 3, -59 + tailSway, -70);
    c.stroke();
    c.restore();

    // --- short dark cape on the back
    c.save();
    c.fillStyle = '#25222d';
    c.beginPath();
    c.moveTo(-12, -69);
    c.quadraticCurveTo(-38, -59, -49 - backFlutter * 0.35, -34 + backFlutter * 0.4);
    c.quadraticCurveTo(-32, -37, -20, -26);
    c.closePath();
    c.fill();
    c.strokeStyle = 'rgba(201, 61, 39, .7)';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(-17, -65);
    c.quadraticCurveTo(-34, -57, -43 - backFlutter * 0.25, -39 + backFlutter * 0.3);
    c.stroke();
    c.restore();

    // --- legs
    if (isRun) {
      const swing = Math.sin(runPhase);
      const liftA = Math.max(0, Math.cos(runPhase)) * 9;
      const liftB = Math.max(0, -Math.cos(runPhase)) * 9;
      drawLeg(c, -6, -40, -8 + swing * 12, -1 - liftA);
      drawLeg(c, 6, -40, 8 - swing * 12, -1 - liftB);
    } else {
      let footA = { x: -9, y: -1 };
      let footB = { x: 9, y: -1 };
      if (isAttack) {
        footA = { x: -18, y: -1 };
        footB = { x: 19, y: -1 };
      } else if (isDodge) {
        footA = { x: -12, y: -1 };
        footB = { x: 10, y: -1 };
      } else if (isHurt) {
        footA = { x: -11, y: -1 };
        footB = { x: 14, y: -1 };
      }
      drawLeg(c, -6, -40, footA.x, footA.y);
      drawLeg(c, 6, -40, footB.x, footB.y);
    }

    // --- robe
    const robeGrad = c.createLinearGradient(-28, -68, 22, -22);
    robeGrad.addColorStop(0, '#fffaf0');
    robeGrad.addColorStop(0.55, HERO.robe);
    robeGrad.addColorStop(1, HERO.robeShade);
    c.fillStyle = robeGrad;
    c.beginPath();
    c.moveTo(-17, -67);
    c.quadraticCurveTo(-23, -52, -22, -43);
    c.quadraticCurveTo(-27, -33, -29 + hemSway, -24);
    c.quadraticCurveTo(-9 + hemSway * 0.4, -21, 10, -23);
    c.quadraticCurveTo(25, -24, 34 + hemSway * 0.4, -27);
    c.quadraticCurveTo(25, -42, 21, -54);
    c.quadraticCurveTo(19, -63, 16, -68);
    c.closePath();
    c.fill();
    c.strokeStyle = 'rgba(87, 68, 46, .55)';
    c.lineWidth = 1.4;
    c.stroke();

    // ink-dyed hem and trim
    c.save();
    c.beginPath();
    c.moveTo(-17, -67);
    c.quadraticCurveTo(-23, -52, -22, -43);
    c.quadraticCurveTo(-27, -33, -29 + hemSway, -24);
    c.quadraticCurveTo(-9 + hemSway * 0.4, -21, 10, -23);
    c.quadraticCurveTo(25, -24, 34 + hemSway * 0.4, -27);
    c.quadraticCurveTo(25, -42, 21, -54);
    c.quadraticCurveTo(19, -63, 16, -68);
    c.closePath();
    c.clip();
    const inkGrad = c.createLinearGradient(0, -44, 0, -21);
    inkGrad.addColorStop(0, 'rgba(30,28,34,0)');
    inkGrad.addColorStop(1, 'rgba(30,28,34,.72)');
    c.fillStyle = inkGrad;
    c.fillRect(-40, -45, 90, 28);
    c.restore();
    c.strokeStyle = 'rgba(28,24,24,.85)';
    c.lineWidth = 2.6;
    c.beginPath();
    c.moveTo(-28 + hemSway, -25);
    c.quadraticCurveTo(-8 + hemSway * 0.4, -22, 10, -24);
    c.quadraticCurveTo(25, -25, 33 + hemSway * 0.4, -28);
    c.stroke();

    // inner collar
    c.fillStyle = '#25222b';
    c.beginPath();
    c.moveTo(-9, -70);
    c.lineTo(3, -52);
    c.lineTo(15, -70);
    c.quadraticCurveTo(4, -63, -9, -70);
    c.closePath();
    c.fill();
    c.strokeStyle = 'rgba(255,250,238,.82)';
    c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(-7, -67);
    c.lineTo(3, -52);
    c.lineTo(13, -67);
    c.stroke();

    // sash
    c.fillStyle = HERO.sash;
    c.beginPath();
    c.moveTo(-22, -51);
    c.lineTo(22, -53);
    c.lineTo(23, -44);
    c.lineTo(-22, -43);
    c.closePath();
    c.fill();
    c.fillStyle = HERO.sashShade;
    c.fillRect(-20, -45.5, 42, 2.4);
    // knot and trailing ends
    c.fillStyle = HERO.sash;
    c.beginPath();
    c.arc(-21, -47, 5.8, 0, TAU);
    c.fill();
    c.strokeStyle = HERO.sash;
    c.lineWidth = 4;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(-24, -45);
    c.quadraticCurveTo(-34, -34 + Math.sin(t * 4.3) * 2, -30, -23);
    c.moveTo(-23, -44);
    c.quadraticCurveTo(-27, -31, -20, -22);
    c.stroke();
    fillEllipse(c, 12, -48, 3.2, 3.2, HERO.gold);
    fillEllipse(c, 11.2, -48.8, 1, 1, '#fff3cb');

    // scarf wrapped at the neck
    c.strokeStyle = HERO.scarf;
    c.lineWidth = 10;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(-9, -68);
    c.quadraticCurveTo(2, -63, 15, -67);
    c.stroke();
    c.lineWidth = 2;
    c.strokeStyle = 'rgba(255,235,205,.25)';
    c.beginPath();
    c.moveTo(-6, -70);
    c.quadraticCurveTo(3, -66, 13, -69);
    c.stroke();
    // scarf tail streaming back
    c.fillStyle = HERO.scarf;
    c.beginPath();
    c.moveTo(-8, -72);
    c.quadraticCurveTo(-32, -78 + tailSway * 0.4, -55 - backFlutter, -68 + tailSway);
    c.quadraticCurveTo(-34, -62 + tailSway * 0.5, -7, -64);
    c.closePath();
    c.fill();
    c.strokeStyle = 'rgba(118, 28, 18, .34)';
    c.lineWidth = 1.2;
    c.beginPath();
    c.moveTo(-10, -69);
    c.quadraticCurveTo(-32, -72 + tailSway * 0.4, -51 - backFlutter, -68 + tailSway);
    c.stroke();

    // neck
    c.fillStyle = HERO.skinShade;
    c.fillRect(-1, -75, 10, 10);

    // --- head
    fillEllipse(c, 2, -94, 25, 24, HERO.hair);
    fillEllipse(c, 1, -118, 11, 9.5, HERO.hair);
    c.fillStyle = HERO.hairHi;
    c.beginPath();
    c.ellipse(-3, -120, 4, 5, -0.4, 0, TAU);
    c.fill();
    // face
    fillEllipse(c, 6, -88, 18.5, 19.5, HERO.skin);
    c.save();
    c.beginPath();
    c.ellipse(6, -88, 18.5, 19.5, 0, 0, TAU);
    c.clip();
    c.fillStyle = 'rgba(224, 174, 132, .35)';
    c.beginPath();
    c.ellipse(17, -77, 13, 10, -0.4, 0, TAU);
    c.fill();
    c.restore();
    // ear
    fillEllipse(c, -11, -88, 4.3, 5.8, HERO.skin);
    strokeEllipse(c, -11, -88, 2.2, 3.4, 'rgba(176, 124, 88, .55)', 1.2);

    // bangs
    c.fillStyle = HERO.hair;
    c.beginPath();
    c.moveTo(-14, -89);
    c.quadraticCurveTo(-19, -106, 0, -112);
    c.quadraticCurveTo(20, -112, 25, -88);
    c.lineTo(21, -91);
    c.lineTo(18, -100);
    c.lineTo(15, -93);
    c.lineTo(12, -102);
    c.lineTo(8, -94);
    c.lineTo(4, -103);
    c.lineTo(0, -95);
    c.lineTo(-4, -103);
    c.lineTo(-8, -93);
    c.lineTo(-11, -101);
    c.closePath();
    c.fill();
    // side locks
    c.beginPath();
    c.moveTo(-14, -92);
    c.quadraticCurveTo(-18, -82, -13, -72);
    c.quadraticCurveTo(-9, -81, -10, -91);
    c.closePath();
    c.fill();
    c.beginPath();
    c.moveTo(24, -91);
    c.quadraticCurveTo(28, -82, 23, -73);
    c.quadraticCurveTo(20, -82, 21, -91);
    c.closePath();
    c.fill();
    // hair shine
    c.strokeStyle = HERO.hairHi;
    c.lineWidth = 2.4;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(-7, -105);
    c.quadraticCurveTo(2, -110, 13, -107);
    c.stroke();

    // topknot ribbon
    c.fillStyle = HERO.sash;
    PS.roundRectPath(c, -8, -112, 18, 5, 2.5);
    c.fill();
    c.strokeStyle = HERO.sash;
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(-8, -110);
    c.quadraticCurveTo(-20, -119 + Math.sin(t * 4) * 3, -28, -112 + Math.sin(t * 4) * 4);
    c.stroke();

    // eyes / expression
    const eyeY = -88;
    const eyeLX = 1.6;
    const eyeRX = 15.2;
    if (isHurt) {
      // squeezed-shut eyes: > <
      c.strokeStyle = HERO.hair;
      c.lineWidth = 2.2;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(-1.5, -92);
      c.lineTo(3.5, -88);
      c.lineTo(-1.5, -84);
      c.moveTo(18.5, -92);
      c.lineTo(13.5, -88);
      c.lineTo(18.5, -84);
      c.stroke();
    } else {
      const blinkSeed = Math.sin(t * 2.0 + (p.bobSeed || 0) * 4.1) > 0.972;
      const eyeScale = blinkSeed ? 0.16 : 1;
      for (const ex of [eyeLX, eyeRX]) {
        fillEllipse(c, ex, eyeY, 4.4, 5.6 * eyeScale, '#fffaf0');
        if (!blinkSeed) {
          fillEllipse(c, ex + 1.2, eyeY + 0.7, 2.5, 3.1, '#1e1717');
          fillEllipse(c, ex + 2.1, eyeY - 0.9, 1.05, 1.2, '#fffdf4');
        }
      }
      // brows
      c.strokeStyle = HERO.hair;
      c.lineWidth = 1.9;
      c.lineCap = 'round';
      const angry = isAttack || isUlt;
      c.beginPath();
      if (angry) {
        c.moveTo(eyeLX - 4, eyeY - 9.5);
        c.lineTo(eyeLX + 4, eyeY - 7.4);
        c.moveTo(eyeRX - 4, eyeY - 7.4);
        c.lineTo(eyeRX + 4, eyeY - 9.5);
      } else {
        c.moveTo(eyeLX - 3.4, eyeY - 8.6);
        c.lineTo(eyeLX + 3.4, eyeY - 8.9);
        c.moveTo(eyeRX - 3.4, eyeY - 8.9);
        c.lineTo(eyeRX + 3.4, eyeY - 8.6);
      }
      c.stroke();
    }
    // blush
    fillEllipse(c, 0.2, -80, 4.2, 2.3, HERO.blush);
    fillEllipse(c, 19.6, -80, 3.6, 2.1, HERO.blush);
    // mouth
    if (isHurt) {
      c.strokeStyle = 'rgba(80, 48, 38, .8)';
      c.lineWidth = 1.8;
      c.beginPath();
      c.moveTo(4, -78);
      c.quadraticCurveTo(7, -81, 10, -78);
      c.quadraticCurveTo(12, -80, 14, -78);
      c.stroke();
    } else if (isAttack || isUlt) {
      fillEllipse(c, 9.4, -78.5, 2.6, 2.0, 'rgba(96, 45, 36, .85)');
    } else {
      c.strokeStyle = 'rgba(104, 58, 44, .75)';
      c.lineWidth = 1.7;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(6, -79.5);
      c.quadraticCurveTo(9, -76.5, 12.4, -79.5);
      c.stroke();
    }
    // little red forehead mark
    c.fillStyle = 'rgba(190, 51, 33, .72)';
    c.beginPath();
    c.moveTo(9.5, -99.4);
    c.lineTo(11, -96.8);
    c.lineTo(9.5, -94.2);
    c.lineTo(8, -96.8);
    c.closePath();
    c.fill();

    // --- front arm and brush-sword
    const shoulderX = 17;
    const shoulderY = -64;
    const handX = shoulderX + Math.cos(swordAngle) * 25;
    const handY = shoulderY + Math.sin(swordAngle) * 25;
    const guardX = handX + Math.cos(swordAngle) * 8;
    const guardY = handY + Math.sin(swordAngle) * 8;
    const swordLen = 57;
    const tipX = guardX + Math.cos(swordAngle) * swordLen;
    const tipY = guardY + Math.sin(swordAngle) * swordLen;

    // sleeve with a dark outline
    c.lineCap = 'round';
    c.strokeStyle = 'rgba(40, 32, 26, .7)';
    c.lineWidth = 15.5;
    c.beginPath();
    c.moveTo(shoulderX, shoulderY);
    c.quadraticCurveTo(
      (shoulderX + handX) / 2 + Math.cos(swordAngle - 1.2) * 4,
      (shoulderY + handY) / 2 + 3,
      handX,
      handY
    );
    c.stroke();
    c.strokeStyle = '#f8eedb';
    c.lineWidth = 12.5;
    c.beginPath();
    c.moveTo(shoulderX, shoulderY);
    c.quadraticCurveTo(
      (shoulderX + handX) / 2 + Math.cos(swordAngle - 1.2) * 4,
      (shoulderY + handY) / 2 + 3,
      handX,
      handY
    );
    c.stroke();
    // sleeve fold
    c.strokeStyle = 'rgba(171, 143, 105, .55)';
    c.lineWidth = 1.4;
    c.beginPath();
    c.moveTo((shoulderX + handX) / 2, (shoulderY + handY) / 2 - 4);
    c.lineTo((shoulderX + handX) / 2 + 5, (shoulderY + handY) / 2 + 3);
    c.stroke();
    // cuff
    c.strokeStyle = HERO.trim;
    c.lineWidth = 3.4;
    c.beginPath();
    c.ellipse(handX - Math.cos(swordAngle) * 5, handY - Math.sin(swordAngle) * 5, 6, 3.4, swordAngle + Math.PI / 2, 0, TAU);
    c.stroke();

    // hilt and hand
    roundLine(c, handX - Math.cos(swordAngle) * 15, handY - Math.sin(swordAngle) * 15, handX, handY, '#30251e', 5.5);
    // guard
    c.strokeStyle = HERO.gold;
    c.lineWidth = 4.4;
    c.beginPath();
    c.moveTo(guardX + Math.cos(swordAngle + Math.PI / 2) * 9, guardY + Math.sin(swordAngle + Math.PI / 2) * 9);
    c.lineTo(guardX - Math.cos(swordAngle + Math.PI / 2) * 9, guardY - Math.sin(swordAngle + Math.PI / 2) * 9);
    c.stroke();
    fillEllipse(c, handX, handY, 6.2, 6.2, HERO.skin);
    fillEllipse(c, handX + 1, handY - 1.2, 2.6, 2.4, 'rgba(255,255,255,.22)');

    // blade
    c.save();
    if (isUlt || (isAttack && stage === 3)) {
      c.shadowColor = isUlt ? 'rgba(255, 112, 65, .95)' : 'rgba(255, 226, 174, .7)';
      c.shadowBlur = isUlt ? 22 : 10;
    }
    roundLine(c, guardX, guardY, tipX, tipY, 'rgba(25, 21, 18, .92)', 8.2);
    const bladeGrad = c.createLinearGradient(guardX, guardY, tipX, tipY);
    bladeGrad.addColorStop(0, HERO.steelShadow);
    bladeGrad.addColorStop(0.45, HERO.steel);
    bladeGrad.addColorStop(1, '#ffffff');
    c.strokeStyle = bladeGrad;
    c.lineWidth = 4.3;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(guardX, guardY);
    c.lineTo(tipX, tipY);
    c.stroke();
    c.strokeStyle = 'rgba(255, 255, 255, .85)';
    c.lineWidth = 1.3;
    c.beginPath();
    c.moveTo(guardX + Math.cos(swordAngle) * 4 - Math.sin(swordAngle) * 1.4, guardY + Math.sin(swordAngle) * 4 + Math.cos(swordAngle) * 1.4);
    c.lineTo(tipX - Math.cos(swordAngle) * 7, tipY - Math.sin(swordAngle) * 7);
    c.stroke();
    // tip point
    fillEllipse(c, tipX, tipY, 2.5, 2.5, '#ffffff');
    c.restore();

    c.restore();
  }

  PS.drawHero = function (c, p, t, camX = 0, alpha = 1, ghost = false) {
    const dir = p.dir || 1;
    const scale = p.scale || 1;
    const state = p.state || 'idle';
    const x = p.x - camX;
    const y = p.y;

    c.save();
    c.globalAlpha = alpha;
    // shadow
    if (!ghost) {
      c.save();
      c.globalAlpha = alpha * 0.88;
      c.fillStyle = 'rgba(18, 13, 11, .27)';
      c.beginPath();
      c.ellipse(x, y + 4, 44 * scale * (state === 'dodge' ? 1.25 : 1), 10 * scale, 0, 0, TAU);
      c.fill();
      c.restore();
    }
    c.translate(x, y);
    c.scale(scale, scale);
    c.scale(dir, 1);
    // lean around the feet
    let lean = 0;
    if (state === 'run') lean = 0.09;
    else if (state === 'attack') lean = 0.1;
    else if (state === 'dodge') lean = 0.24;
    else if (state === 'hurt') lean = -0.15;
    else if (state === 'ult') lean = -0.05;
    c.rotate(lean);
    c.scale(1, state === 'dodge' ? 0.92 : state === 'hurt' ? 0.97 : 1);
    paintHero(c, p, t);

    // a small golden ring while the little hero is recovering
    if (!ghost && p.invincible > 0.25 && state !== 'dodge' && state !== 'ult') {
      c.save();
      c.strokeStyle = `rgba(255, 226, 168, ${0.22 + Math.sin(t * 11) * 0.08})`;
      c.lineWidth = 2.2;
      c.beginPath();
      c.ellipse(0, -62, 47, 63, 0, 0, TAU);
      c.stroke();
      c.restore();
    }
    c.restore();
  };

  // ------------------------------------------------------------------ enemies
  function drawInkling(c, x, y, e, t, scale, alpha) {
    const bob = Math.sin(t * 3.2 + e.seed) * 4;
    const hot = e.phase === 'windup' || e.phase === 'strike';
    const wobble = Math.sin(t * 4.4 + e.seed) * 0.035;

    c.save();
    c.globalAlpha = alpha;
    // shadow
    c.fillStyle = 'rgba(16, 12, 10, .26)';
    c.beginPath();
    c.ellipse(x, y + 7, 34 * scale * (1 - bob * 0.008), 8 * scale, 0, 0, TAU);
    c.fill();
    c.restore();

    c.save();
    c.globalAlpha = alpha;
    c.translate(x, y + bob);
    c.scale(scale * (e.dir || -1), scale * (1 + wobble));
    c.rotate(-wobble);

    // small arms
    c.fillStyle = hot ? '#3b1b18' : '#211f28';
    const armY = hot ? -44 : -30;
    c.beginPath();
    c.ellipse(-36, armY, 13, 9, hot ? 0.8 : 0.2, 0, TAU);
    c.ellipse(35, armY - 2, 13, 9, hot ? -0.8 : -0.2, 0, TAU);
    c.fill();

    // horns
    c.fillStyle = '#2a252e';
    c.beginPath();
    c.moveTo(-23, -62);
    c.lineTo(-31, -85);
    c.lineTo(-10, -67);
    c.closePath();
    c.fill();
    c.beginPath();
    c.moveTo(21, -63);
    c.lineTo(31, -86);
    c.lineTo(8, -68);
    c.closePath();
    c.fill();
    c.fillStyle = hot ? '#ee6d42' : 'rgba(208, 65, 42, .75)';
    c.beginPath();
    c.arc(-31, -85, 2.6, 0, TAU);
    c.arc(31, -86, 2.6, 0, TAU);
    c.fill();

    // blob body
    c.beginPath();
    c.moveTo(-35, -10);
    c.bezierCurveTo(-43, -38, -29, -71, 0, -69);
    c.bezierCurveTo(29, -71, 43, -38, 35, -10);
    c.bezierCurveTo(29, 10, -29, 10, -35, -10);
    c.closePath();
    const bodyGrad = c.createLinearGradient(0, -72, 0, 12);
    if (hot) {
      bodyGrad.addColorStop(0, '#67251d');
      bodyGrad.addColorStop(0.55, '#3a1e1b');
      bodyGrad.addColorStop(1, '#191315');
    } else {
      bodyGrad.addColorStop(0, '#37343e');
      bodyGrad.addColorStop(0.55, '#23212a');
      bodyGrad.addColorStop(1, '#0f0e14');
    }
    c.fillStyle = bodyGrad;
    c.fill();
    c.strokeStyle = hot ? 'rgba(255, 152, 112, .55)' : 'rgba(255, 236, 203, .16)';
    c.lineWidth = 2.4;
    c.lineJoin = 'round';
    c.stroke();

    // ink shine
    c.save();
    c.globalAlpha = alpha * 0.22;
    c.fillStyle = '#fff8e9';
    c.beginPath();
    c.ellipse(-17, -51, 12, 7, -0.55, 0, TAU);
    c.fill();
    c.restore();

    // eyes
    const squint = e.hurtT > 0;
    if (squint) {
      c.strokeStyle = '#fff5e1';
      c.lineWidth = 3.2;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(-22, -44);
      c.lineTo(-9, -44);
      c.moveTo(8, -44);
      c.lineTo(21, -44);
      c.stroke();
    } else {
      fillEllipse(c, -15, -44, 9.2, 11.2, '#fff8e8');
      fillEllipse(c, 13, -44, 9.2, 11.2, '#fff8e8');
      fillEllipse(c, -13, -42.4, 4.4, 5.8, '#1a1311');
      fillEllipse(c, 15, -42.4, 4.4, 5.8, '#1a1311');
      fillEllipse(c, -11.6, -45, 1.4, 1.6, hot ? '#ff8b62' : '#fff7e9');
      fillEllipse(c, 16.4, -45, 1.4, 1.6, hot ? '#ff8b62' : '#fff7e9');
      if (hot) {
        c.strokeStyle = '#ffb184';
        c.lineWidth = 2.6;
        c.lineCap = 'round';
        c.beginPath();
        c.moveTo(-25, -58);
        c.lineTo(-7, -53);
        c.moveTo(24, -58);
        c.lineTo(6, -53);
        c.stroke();
      }
    }

    // mouth
    if (hot) {
      c.strokeStyle = '#ffe8cb';
      c.lineWidth = 2.6;
      c.lineJoin = 'sharp';
      c.beginPath();
      c.moveTo(-11, -24);
      c.lineTo(-6, -28);
      c.lineTo(-1, -24);
      c.lineTo(4, -28);
      c.lineTo(9, -24);
      c.lineTo(14, -28);
      c.stroke();
    } else {
      c.strokeStyle = 'rgba(255, 238, 214, .7)';
      c.lineWidth = 2.2;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(-7, -27);
      c.quadraticCurveTo(0, -21, 7, -27);
      c.stroke();
    }

    // little warning punctuation while winding up
    if (e.phase === 'windup') {
      c.save();
      c.translate(0, -93);
      c.font = `36px ${PS.FONT_CUTE}`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.lineWidth = 6;
      c.strokeStyle = 'rgba(28, 18, 14, .85)';
      c.strokeText('!', 0, 0);
      c.fillStyle = '#ffd27b';
      c.fillText('!', 0, 0);
      c.restore();
    }
    // hit flash
    if (e.hurtT > 0) {
      c.save();
      c.globalCompositeOperation = 'screen';
      c.fillStyle = `rgba(255, 243, 219, ${Math.min(0.62, e.hurtT * 3.2)})`;
      c.beginPath();
      c.ellipse(0, -35, 30, 33, 0, 0, TAU);
      c.fill();
      c.restore();
    }
    c.restore();
  }

  function drawCrane(c, x, y, e, t, scale, alpha) {
    const bob = Math.sin(t * 2.6 + e.seed) * 7;
    const charging = e.phase === 'windup';
    const flap = Math.sin(t * (charging ? 8 : 5) + e.seed);
    const gy = e.groundY || GROUND;

    c.save();
    c.globalAlpha = alpha;
    c.fillStyle = 'rgba(16, 12, 10, .22)';
    c.beginPath();
    c.ellipse(x, gy + 7, 31 * scale, 7 * scale, 0, 0, TAU);
    c.fill();
    c.restore();

    c.save();
    c.globalAlpha = alpha;
    c.translate(x, y + bob);
    c.scale(scale * (e.dir || -1), scale);
    c.rotate(Math.sin(t * 2.1 + e.seed) * 0.04);

    if (charging) {
      const gr = c.createRadialGradient(0, 0, 4, 0, 0, 84);
      gr.addColorStop(0, 'rgba(255, 112, 74, .28)');
      gr.addColorStop(1, 'rgba(255, 112, 74, 0)');
      c.fillStyle = gr;
      c.beginPath();
      c.arc(0, 0, 84, 0, TAU);
      c.fill();
    }

    const paper = '#f8ecd4';
    const ink = '#2a211a';
    c.lineJoin = 'round';
    c.lineCap = 'round';

    // tail
    c.fillStyle = paper;
    c.strokeStyle = ink;
    c.lineWidth = 2.4;
    c.beginPath();
    c.moveTo(-20, 2);
    c.lineTo(-58, -16);
    c.lineTo(-45, 9);
    c.lineTo(-20, 14);
    c.closePath();
    c.fill();
    c.stroke();

    // back wing
    const backTipX = -31 - flap * 4;
    const backTipY = -56 - flap * 16 - (charging ? 8 : 0);
    c.fillStyle = '#efe0c5';
    c.strokeStyle = ink;
    c.lineWidth = 2.5;
    c.beginPath();
    c.moveTo(-7, -6);
    c.quadraticCurveTo(-21, -36, backTipX, backTipY);
    c.quadraticCurveTo(-12, -32, 2, -8);
    c.closePath();
    c.fill();
    c.stroke();
    c.strokeStyle = 'rgba(155, 126, 86, .45)';
    c.lineWidth = 1.2;
    c.beginPath();
    c.moveTo(-7, -9);
    c.quadraticCurveTo(-19, -37, backTipX + 4, backTipY + 8);
    c.stroke();

    // folded body
    c.fillStyle = paper;
    c.strokeStyle = ink;
    c.lineWidth = 2.6;
    c.beginPath();
    c.moveTo(-27, 5);
    c.lineTo(-8, -16);
    c.lineTo(22, -8);
    c.lineTo(35, 6);
    c.lineTo(8, 21);
    c.lineTo(-14, 13);
    c.closePath();
    c.fill();
    c.stroke();
    c.strokeStyle = 'rgba(155, 126, 86, .45)';
    c.lineWidth = 1.2;
    c.beginPath();
    c.moveTo(-11, -12);
    c.lineTo(11, 6);
    c.stroke();

    // neck and head
    c.fillStyle = paper;
    c.strokeStyle = ink;
    c.lineWidth = 2.4;
    c.beginPath();
    c.moveTo(21, -8);
    c.lineTo(39, -30);
    c.lineTo(48, -26);
    c.lineTo(32, 2);
    c.closePath();
    c.fill();
    c.stroke();
    c.save();
    c.translate(47, -28);
    c.rotate(-0.4);
    c.fillStyle = paper;
    c.beginPath();
    c.ellipse(0, 0, 8.7, 6.5, 0, 0, TAU);
    c.fill();
    c.stroke();
    // beak
    c.fillStyle = charging ? '#ffb060' : '#3b2f24';
    c.beginPath();
    c.moveTo(7, -2);
    c.lineTo(22, 2);
    c.lineTo(7, 4);
    c.closePath();
    c.fill();
    // eye
    c.fillStyle = charging ? '#ff5a32' : '#b53721';
    c.beginPath();
    c.arc(2.6, -1.4, 2.6, 0, TAU);
    c.fill();
    c.fillStyle = '#fff3d8';
    c.beginPath();
    c.arc(3.4, -2.2, 0.85, 0, TAU);
    c.fill();
    c.restore();

    // front wing
    const frontTipX = 28 + flap * 5;
    const frontTipY = -63 - flap * 14 - (charging ? 11 : 0);
    c.fillStyle = paper;
    c.strokeStyle = ink;
    c.lineWidth = 2.7;
    c.beginPath();
    c.moveTo(1, -8);
    c.quadraticCurveTo(9, -43, frontTipX, frontTipY);
    c.quadraticCurveTo(28, -26, 15, 1);
    c.closePath();
    c.fill();
    c.stroke();
    c.strokeStyle = 'rgba(155, 126, 86, .48)';
    c.lineWidth = 1.2;
    c.beginPath();
    c.moveTo(2, -9);
    c.quadraticCurveTo(10, -42, frontTipX - 5, frontTipY + 10);
    c.stroke();
    // red seal spot on wing
    c.fillStyle = 'rgba(190, 54, 34, .8)';
    c.beginPath();
    c.arc(10, -28, 3.1, 0, TAU);
    c.fill();

    // talisman tag hanging beneath
    c.save();
    c.translate(5, 21);
    c.rotate(0.12 + Math.sin(t * 3 + e.seed) * 0.08);
    c.fillStyle = '#d7b06c';
    c.fillRect(-5, 0, 11, 26);
    c.strokeStyle = 'rgba(68, 42, 20, .55)';
    c.lineWidth = 1;
    c.strokeRect(-5, 0, 11, 26);
    c.fillStyle = 'rgba(89, 34, 20, .8)';
    c.font = `11px ${PS.FONT_BRUSH}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('墨', 0.5, 13);
    c.restore();

    if (charging) {
      c.save();
      c.globalCompositeOperation = 'screen';
      c.fillStyle = 'rgba(255, 142, 84, .28)';
      c.beginPath();
      c.arc(25, -10, 48, 0, TAU);
      c.fill();
      c.restore();
    }
    c.restore();
  }

  // -------------------------------------------------------------------- boss
  function drawBoss(c, x, y, b, t, scale, alpha) {
    const dir = b.dir || 1;
    const brk = b.breakT > 0;
    const hot = b.hurtT > 0;
    const weaponAngle = b.weaponAngle !== undefined ? b.weaponAngle : -0.85;

    c.save();
    c.globalAlpha = alpha;
    // big ground shadow
    c.fillStyle = 'rgba(0, 0, 0, .34)';
    c.beginPath();
    c.ellipse(x, y + 8, 148 * scale, 29 * scale, 0, 0, TAU);
    c.fill();
    c.restore();

    c.save();
    c.globalAlpha = alpha;
    c.translate(x, y);
    c.scale(scale * dir, scale);

    // smoky ink aura behind
    for (let i = 0; i < 6; i++) {
      const a = t * 0.35 + i * 1.05;
      const ax = -25 + Math.cos(a) * (88 + i * 8);
      const ay = -110 + Math.sin(a) * 59;
      c.fillStyle = `rgba(18, 15, 22, ${b.action === 'summon' ? 0.3 : 0.18})`;
      c.beginPath();
      c.arc(ax, ay, 46 + (i % 3) * 13, 0, TAU);
      c.fill();
    }

    // cape
    const capeFlap = Math.sin(t * 2.2) * 12 + Math.sin(t * 3.8) * 4;
    c.fillStyle = '#18131b';
    c.beginPath();
    c.moveTo(-24, -153);
    c.bezierCurveTo(-92, -146, -132, -100, -152, -26 + capeFlap);
    c.bezierCurveTo(-124, -40 + capeFlap, -86, -38 + capeFlap, -50, -55);
    c.closePath();
    c.fill();
    c.fillStyle = 'rgba(123, 34, 26, .72)';
    c.beginPath();
    c.moveTo(-45, -140);
    c.bezierCurveTo(-92, -128, -119, -88, -136, -35 + capeFlap);
    c.bezierCurveTo(-105, -55 + capeFlap, -78, -59, -55, -71);
    c.closePath();
    c.fill();
    c.strokeStyle = 'rgba(226, 178, 102, .2)';
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(-35, -148);
    c.bezierCurveTo(-88, -137, -121, -96, -144, -32 + capeFlap);
    c.stroke();

    // legs
    for (const [lx, lw, lh] of [[-40, 36, 54], [9, 38, 58]]) {
      const lg = c.createLinearGradient(0, -lh, 0, 0);
      lg.addColorStop(0, '#302c35');
      lg.addColorStop(1, '#0d0c11');
      c.fillStyle = lg;
      c.beginPath();
      c.moveTo(lx, 0);
      c.lineTo(lx - 4, -lh * 0.55);
      c.quadraticCurveTo(lx + lw / 2, -lh - 10, lx + lw + 4, -lh * 0.5);
      c.lineTo(lx + lw, 0);
      c.closePath();
      c.fill();
      c.fillStyle = '#29252e';
      c.beginPath();
      c.ellipse(lx + lw / 2 + 4, -4, lw * 0.58, 11, 0, 0, TAU);
      c.fill();
      c.strokeStyle = 'rgba(226, 178, 102, .5)';
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(lx - 2, -lh * 0.56);
      c.lineTo(lx + lw + 2, -lh * 0.56);
      c.stroke();
    }

    // torso
    const torsoGrad = c.createLinearGradient(0, -156, 0, -44);
    torsoGrad.addColorStop(0, '#3a3540');
    torsoGrad.addColorStop(0.55, '#211e27');
    torsoGrad.addColorStop(1, '#0c0b10');
    c.fillStyle = torsoGrad;
    c.beginPath();
    c.moveTo(-55, -150);
    c.quadraticCurveTo(-77, -112, -60, -48);
    c.lineTo(47, -46);
    c.quadraticCurveTo(75, -106, 59, -150);
    c.quadraticCurveTo(0, -170, -55, -150);
    c.closePath();
    c.fill();
    c.strokeStyle = 'rgba(255, 221, 165, .15)';
    c.lineWidth = 3;
    c.stroke();

    // chest plating
    c.strokeStyle = 'rgba(218, 174, 104, .76)';
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(-38, -138);
    c.quadraticCurveTo(0, -102, 42, -138);
    c.moveTo(-33, -92);
    c.quadraticCurveTo(0, -112, 33, -92);
    c.stroke();
    const gemGrad = c.createRadialGradient(2, -120, 1, 2, -120, 13);
    gemGrad.addColorStop(0, '#ffb37c');
    gemGrad.addColorStop(0.5, '#d74429');
    gemGrad.addColorStop(1, 'rgba(111, 23, 14, .25)');
    c.fillStyle = gemGrad;
    c.beginPath();
    c.arc(2, -120, 12.5, 0, TAU);
    c.fill();
    c.strokeStyle = 'rgba(255, 222, 170, .7)';
    c.lineWidth = 2;
    c.stroke();

    // belt
    c.fillStyle = '#151218';
    c.fillRect(-60, -64, 110, 16);
    c.strokeStyle = 'rgba(218, 174, 104, .7)';
    c.lineWidth = 2.4;
    c.beginPath();
    c.moveTo(-60, -63);
    c.lineTo(50, -61);
    c.moveTo(-60, -49);
    c.lineTo(50, -47);
    c.stroke();
    c.fillStyle = 'rgba(218, 174, 104, .82)';
    c.beginPath();
    c.arc(0, -55, 8, 0, TAU);
    c.fill();
    c.fillStyle = '#2a1b14';
    c.beginPath();
    c.arc(0, -55, 3.2, 0, TAU);
    c.fill();

    // pauldrons
    for (const [px, py, pr, sx] of [[-62, -145, 33, -1], [70, -143, 33, 1]]) {
      const pg = c.createLinearGradient(px - 25, py - 25, px + 25, py + 25);
      pg.addColorStop(0, '#4a444f');
      pg.addColorStop(1, '#0f0d13');
      c.fillStyle = pg;
      c.beginPath();
      c.ellipse(px, py, pr, pr * 0.78, sx * 0.18, 0, TAU);
      c.fill();
      c.strokeStyle = 'rgba(226, 178, 102, .8)';
      c.lineWidth = 3;
      c.beginPath();
      c.ellipse(px, py, pr, pr * 0.78, sx * 0.18, 0, TAU);
      c.stroke();
      // spike
      c.fillStyle = '#2c2630';
      c.beginPath();
      c.moveTo(px + sx * 10, py - 20);
      c.lineTo(px + sx * 28, py - 64);
      c.lineTo(px + sx * 27, py - 14);
      c.closePath();
      c.fill();
      c.fillStyle = 'rgba(226, 178, 102, .8)';
      c.beginPath();
      c.arc(px + sx * 28, py - 64, 4, 0, TAU);
      c.fill();
      // rivets
      c.fillStyle = 'rgba(226, 178, 102, .6)';
      for (let k = -1; k <= 1; k++) {
        c.beginPath();
        c.arc(px + k * 16, py + 6, 2.4, 0, TAU);
        c.fill();
      }
    }

    // back arm
    roundLine(c, -60, -137, -86, -92, '#1b1820', 21);
    roundLine(c, -86, -92, -84, -61, '#211d26', 20);
    fillEllipse(c, -84, -58, 16, 17, '#2d2832');
    c.strokeStyle = 'rgba(226, 178, 102, .55)';
    c.lineWidth = 3;
    c.beginPath();
    c.ellipse(-84, -58, 16, 17, 0, 0, TAU);
    c.stroke();

    // torso sigil
    c.save();
    c.globalAlpha = alpha * (brk ? 0.95 : 0.55);
    c.fillStyle = brk ? '#ffd882' : 'rgba(228, 181, 108, .55)';
    c.font = `38px ${PS.FONT_BRUSH}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('墨', 4, -108);
    c.restore();

    // head
    // neck
    c.fillStyle = '#121017';
    c.fillRect(-2, -170, 24, 22);
    // helmet
    const helmGrad = c.createLinearGradient(0, -212, 0, -164);
    helmGrad.addColorStop(0, '#3a3440');
    helmGrad.addColorStop(1, '#0e0c12');
    c.fillStyle = helmGrad;
    c.beginPath();
    c.ellipse(10, -180, 35, 33, 0, 0, TAU);
    c.fill();
    // horn cap & crown
    c.strokeStyle = 'rgba(226, 178, 102, .78)';
    c.lineWidth = 5;
    c.beginPath();
    c.moveTo(-19, -200);
    c.quadraticCurveTo(10, -215, 39, -200);
    c.stroke();
    // face mask
    c.fillStyle = '#e8d9be';
    c.beginPath();
    c.moveTo(-8, -197);
    c.quadraticCurveTo(10, -204, 28, -197);
    c.lineTo(32, -178);
    c.quadraticCurveTo(22, -160, 10, -159);
    c.quadraticCurveTo(-1, -160, -11, -177);
    c.closePath();
    c.fill();
    c.strokeStyle = 'rgba(58, 43, 32, .5)';
    c.lineWidth = 2;
    c.stroke();
    // mask marks
    c.strokeStyle = 'rgba(177, 47, 29, .85)';
    c.lineWidth = 2.8;
    c.beginPath();
    c.moveTo(-3, -184);
    c.lineTo(5, -188);
    c.moveTo(15, -188);
    c.lineTo(23, -184);
    c.stroke();
    // eyes
    const eyeGlow = brk ? 0.75 : 1;
    c.save();
    c.shadowColor = 'rgba(255, 92, 55, .95)';
    c.shadowBlur = 14 * eyeGlow;
    c.fillStyle = '#ff6a42';
    c.beginPath();
    c.ellipse(3, -180, 5.3, 3.1, -0.28, 0, TAU);
    c.ellipse(19, -180, 5.3, 3.1, 0.28, 0, TAU);
    c.fill();
    c.restore();
    fillEllipse(c, 3.6, -180.4, 1.9, 1.4, '#ffe2b8');
    fillEllipse(c, 19.6, -180.4, 1.9, 1.4, '#ffe2b8');
    // fanged grin
    c.fillStyle = '#3a241d';
    c.beginPath();
    c.moveTo(1, -169);
    c.quadraticCurveTo(11, -163, 21, -169);
    c.quadraticCurveTo(11, -165.5, 1, -169);
    c.closePath();
    c.fill();
    c.fillStyle = '#fff3de';
    c.beginPath();
    c.moveTo(5, -166.5);
    c.lineTo(7, -161);
    c.lineTo(9, -165.6);
    c.moveTo(13, -165.6);
    c.lineTo(15, -161);
    c.lineTo(17, -166.5);
    c.fill();

    // horns
    c.save();
    c.lineCap = 'round';
    c.strokeStyle = 'rgba(18, 14, 18, .85)';
    c.lineWidth = 16;
    c.beginPath();
    c.moveTo(-18, -199);
    c.bezierCurveTo(-45, -217, -57, -241, -52, -262);
    c.moveTo(38, -199);
    c.bezierCurveTo(66, -217, 79, -240, 77, -260);
    c.stroke();
    const hornGrad = c.createLinearGradient(0, -260, 0, -198);
    hornGrad.addColorStop(0, '#f4e2bc');
    hornGrad.addColorStop(0.6, '#c7a36c');
    hornGrad.addColorStop(1, '#73502f');
    c.strokeStyle = hornGrad;
    c.lineWidth = 10.5;
    c.beginPath();
    c.moveTo(-18, -199);
    c.bezierCurveTo(-45, -217, -57, -241, -52, -262);
    c.moveTo(38, -199);
    c.bezierCurveTo(66, -217, 79, -240, 77, -260);
    c.stroke();
    fillEllipse(c, -52, -262, 3.2, 3.2, '#d6422a');
    fillEllipse(c, 77, -260, 3.2, 3.2, '#d6422a');
    c.restore();
    // red plume
    c.strokeStyle = 'rgba(182, 42, 28, .9)';
    c.lineWidth = 5;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(6, -210);
    c.bezierCurveTo(-5, -232, -25, -238 + Math.sin(t * 2) * 4, -40, -226 + Math.sin(t * 2.3) * 5);
    c.stroke();
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(7, -210);
    c.bezierCurveTo(0, -226, -14, -234, -25, -232 + Math.sin(t * 2.5) * 3);
    c.stroke();

    // weapon: a huge ink-brush glaive
    const handX = 93;
    const handY = -79;
    const cosA = Math.cos(weaponAngle);
    const sinA = Math.sin(weaponAngle);
    // shaft
    c.lineCap = 'round';
    roundLine(c, handX - cosA * 45, handY - sinA * 45, handX + cosA * 242, handY + sinA * 242, '#2a1b15', 16);
    roundLine(c, handX - cosA * 45, handY - sinA * 45, handX + cosA * 242, handY + sinA * 242, '#7c4a2c', 8);
    // gold bands
    for (const dist of [46, 110, 178, 236]) {
      const bx = handX + cosA * dist;
      const by = handY + sinA * dist;
      c.save();
      c.translate(bx, by);
      c.rotate(weaponAngle + Math.PI / 2);
      c.fillStyle = 'rgba(225, 175, 100, .85)';
      c.fillRect(-11, -3, 22, 6);
      c.restore();
    }
    // brush head
    const tipX = handX + cosA * 242;
    const tipY = handY + sinA * 242;
    c.save();
    c.translate(tipX, tipY);
    c.rotate(weaponAngle);
    c.fillStyle = '#201b1d';
    c.beginPath();
    c.moveTo(-5, -27);
    c.quadraticCurveTo(42, -33, 94, 0);
    c.quadraticCurveTo(42, 33, -5, 27);
    c.closePath();
    c.fill();
    c.strokeStyle = 'rgba(255, 225, 180, .16)';
    c.lineWidth = 2.5;
    c.stroke();
    // ink drips
    c.fillStyle = 'rgba(18, 14, 16, .85)';
    c.beginPath();
    c.arc(46, 27 + Math.sin(t * 3) * 2, 6.5, 0, TAU);
    c.arc(72, 19, 4.2, 0, TAU);
    c.arc(25, 29, 4, 0, TAU);
    c.fill();
    // red binding + gold
    c.fillStyle = '#8f2a1d';
    c.beginPath();
    c.ellipse(-1, 0, 11, 27, 0, 0, TAU);
    c.fill();
    c.strokeStyle = 'rgba(232, 184, 107, .9)';
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(6, -25);
    c.lineTo(6, 25);
    c.stroke();
    c.restore();

    // front arm + hand
    roundLine(c, 63, -137, 83, -107, '#1e1b24', 23);
    roundLine(c, 83, -107, handX, handY, '#24202a', 22);
    const armGrad = c.createLinearGradient(58, -142, 96, -74);
    armGrad.addColorStop(0, '#3c3642');
    armGrad.addColorStop(1, '#17141c');
    c.strokeStyle = armGrad;
    c.lineWidth = 17;
    c.beginPath();
    c.moveTo(63, -137);
    c.lineTo(83, -107);
    c.lineTo(92, -82);
    c.stroke();
    c.save();
    c.translate(handX - 2, handY);
    c.rotate(weaponAngle);
    c.fillStyle = '#2f2a34';
    c.beginPath();
    c.ellipse(0, 0, 19, 17, 0, 0, TAU);
    c.fill();
    c.strokeStyle = 'rgba(232, 184, 107, .75)';
    c.lineWidth = 3;
    c.beginPath();
    c.ellipse(0, 0, 19, 17, 0, 0, TAU);
    c.stroke();
    c.fillStyle = '#4b444f';
    c.beginPath();
    c.arc(-8, -9, 7, 0, TAU);
    c.fill();
    c.restore();

    // break / vulnerable cracks
    if (brk) {
      c.save();
      c.strokeStyle = `rgba(255, 217, 134, ${0.55 + Math.sin(t * 9) * 0.2})`;
      c.lineWidth = 3.4;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(-32, -130);
      c.lineTo(-18, -119);
      c.lineTo(-24, -106);
      c.lineTo(-8, -96);
      c.moveTo(28, -146);
      c.lineTo(18, -133);
      c.lineTo(26, -122);
      c.moveTo(-52, -92);
      c.lineTo(-38, -82);
      c.lineTo(-44, -72);
      c.stroke();
      c.restore();
    }
    // hit flash
    if (hot) {
      c.save();
      c.globalCompositeOperation = 'screen';
      c.fillStyle = 'rgba(255, 214, 162, .26)';
      c.beginPath();
      c.ellipse(0, -115, 92, 94, 0, 0, TAU);
      c.fill();
      c.restore();
    }
    c.restore();
  }

  PS.drawEnemy = function (c, e, t, camX = 0, alphaOverride) {
    const x = e.x - camX;
    const scale = e.scale || 1;
    const alpha = alphaOverride !== undefined
      ? alphaOverride
      : e.deadT !== undefined
        ? clamp(1 - e.deadT / 0.5, 0, 1)
        : 1;
    if (alpha <= 0) return;
    c.save();
    if (e.hurtT > 0 && e.type !== 'boss') {
      c.translate(Math.sin(t * 90) * 2.2, 0);
    }
    if (e.type === 'inkling') {
      drawInkling(c, x, e.y, e, t, scale, alpha);
    } else if (e.type === 'crane') {
      drawCrane(c, x, e.y, e, t, scale, alpha);
    } else if (e.type === 'boss') {
      drawBoss(c, x, e.y, e, t, scale, alpha);
    }
    c.restore();
  };

  // ------------------------------------------------------------ training dummy
  PS.drawDummy = function (c, d, t, camX) {
    const x = d.x - camX;
    const y = d.y || GROUND;
    c.save();
    c.globalAlpha = 1;
    c.fillStyle = 'rgba(18, 13, 11, .26)';
    c.beginPath();
    c.ellipse(x, y + 8, 51, 12, 0, 0, TAU);
    c.fill();
    c.translate(x, y + 5);
    c.rotate(d.wobble || 0);

    // wooden base
    c.fillStyle = '#5f4329';
    c.beginPath();
    c.ellipse(0, 0, 40, 10, 0, 0, TAU);
    c.fill();
    c.fillStyle = '#8a633c';
    c.beginPath();
    c.ellipse(0, -4, 34, 8, 0, 0, TAU);
    c.fill();

    // post
    const wood = c.createLinearGradient(-18, 0, 18, 0);
    wood.addColorStop(0, '#8a6038');
    wood.addColorStop(0.45, '#c08b52');
    wood.addColorStop(1, '#6f4a2b');
    c.fillStyle = wood;
    c.beginPath();
    c.moveTo(-13, 0);
    c.lineTo(-15, -106);
    c.quadraticCurveTo(0, -115, 15, -106);
    c.lineTo(12, 0);
    c.closePath();
    c.fill();
    c.strokeStyle = 'rgba(61, 38, 20, .65)';
    c.lineWidth = 2.2;
    c.stroke();
    // wood grain
    c.strokeStyle = 'rgba(92, 58, 30, .35)';
    c.lineWidth = 1.3;
    c.beginPath();
    c.moveTo(-7, -20);
    c.quadraticCurveTo(-3, -58, -6, -96);
    c.moveTo(5, -26);
    c.quadraticCurveTo(8, -62, 4, -102);
    c.stroke();

    // arms
    for (const [ay, ang, len] of [[-84, -0.22, 82], [-60, 0.2, 68]]) {
      c.save();
      c.translate(0, ay);
      c.rotate(ang);
      c.fillStyle = wood;
      PS.roundRectPath(c, -len / 2, -8, len, 16, 8);
      c.fill();
      c.strokeStyle = 'rgba(61, 38, 20, .55)';
      c.lineWidth = 2;
      c.stroke();
      c.restore();
    }

    // head
    const headGrad = c.createLinearGradient(0, -156, 0, -110);
    headGrad.addColorStop(0, '#caa06a');
    headGrad.addColorStop(1, '#8e6439');
    c.fillStyle = headGrad;
    c.beginPath();
    c.ellipse(0, -132, 28, 26, 0, 0, TAU);
    c.fill();
    c.strokeStyle = 'rgba(61, 38, 20, .68)';
    c.lineWidth = 2.4;
    c.stroke();
    // straw rope wraps
    c.strokeStyle = '#d8bf8b';
    c.lineWidth = 5;
    c.beginPath();
    c.moveTo(-12, -112);
    c.quadraticCurveTo(0, -105, 12, -112);
    c.stroke();
    c.strokeStyle = 'rgba(115, 78, 41, .45)';
    c.lineWidth = 1.2;
    c.beginPath();
    c.moveTo(-11, -111);
    c.lineTo(11, -110);
    c.stroke();

    // target circle on chest
    c.strokeStyle = 'rgba(177, 48, 31, .78)';
    c.lineWidth = 3.4;
    c.beginPath();
    c.arc(0, -78, 20, 0, TAU);
    c.stroke();
    c.beginPath();
    c.arc(0, -78, 10, 0, TAU);
    c.stroke();
    c.fillStyle = 'rgba(177, 48, 31, .78)';
    c.beginPath();
    c.arc(0, -78, 3.8, 0, TAU);
    c.fill();

    // paper talisman
    c.save();
    c.translate(25, -140);
    c.rotate(0.08 + Math.sin(t * 2.2) * 0.06);
    c.fillStyle = '#f2dfba';
    c.fillRect(-9, 0, 18, 44);
    c.strokeStyle = 'rgba(91, 58, 31, .42)';
    c.lineWidth = 1;
    c.strokeRect(-9, 0, 18, 44);
    c.fillStyle = 'rgba(139, 42, 24, .86)';
    c.font = `17px ${PS.FONT_BRUSH}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('练', 0, 14);
    c.fillText('功', 0, 31);
    c.restore();

    // hit flash
    if (d.flash > 0) {
      c.save();
      c.globalCompositeOperation = 'screen';
      c.fillStyle = `rgba(255, 235, 194, ${Math.min(0.6, d.flash * 2.8)})`;
      c.beginPath();
      c.ellipse(0, -78, 30, 60, 0, 0, TAU);
      c.fill();
      c.restore();
    }
    c.restore();
  };

  // ------------------------------------------------------------- telegraphs
  PS.drawGroundCircle = function (c, x, groundY, radius, t, progress) {
    const pulse = 0.5 + Math.sin(t * 15) * 0.5;
    c.save();
    c.translate(x, groundY + 4);
    c.scale(1, 0.34);
    const grad = c.createRadialGradient(0, 0, radius * 0.2, 0, 0, radius);
    grad.addColorStop(0, `rgba(201, 47, 30, ${0.13 + pulse * 0.06})`);
    grad.addColorStop(0.8, `rgba(219, 58, 35, ${0.24 + pulse * 0.08})`);
    grad.addColorStop(1, 'rgba(245, 108, 64, .55)');
    c.fillStyle = grad;
    c.beginPath();
    c.arc(0, 0, radius, 0, TAU);
    c.fill();
    c.strokeStyle = `rgba(255, 152, 98, ${0.65 + pulse * 0.25})`;
    c.lineWidth = 8;
    c.beginPath();
    c.arc(0, 0, radius, 0, TAU);
    c.stroke();
    c.strokeStyle = 'rgba(255, 236, 205, .78)';
    c.lineWidth = 4;
    c.beginPath();
    c.arc(0, 0, radius * clamp(progress, 0.08, 1), 0, TAU);
    c.stroke();
    c.restore();
  };

  PS.drawGroundSector = function (c, x, groundY, dir, radius, spread, t, progress) {
    const pulse = 0.5 + Math.sin(t * 15) * 0.5;
    const mid = dir > 0 ? 0 : Math.PI;
    c.save();
    c.translate(x, groundY + 4);
    c.scale(1, 0.34);
    c.beginPath();
    c.moveTo(0, 0);
    c.arc(0, 0, radius, mid - spread, mid + spread);
    c.closePath();
    const grad = c.createRadialGradient(0, 0, radius * 0.25, 0, 0, radius);
    grad.addColorStop(0, 'rgba(201, 47, 30, .08)');
    grad.addColorStop(0.82, `rgba(219, 58, 35, ${0.18 + pulse * 0.07})`);
    grad.addColorStop(1, `rgba(246, 112, 68, ${0.42 + pulse * 0.08})`);
    c.fillStyle = grad;
    c.fill();
    c.strokeStyle = `rgba(255, 150, 96, ${0.62 + pulse * 0.25})`;
    c.lineWidth = 8;
    c.beginPath();
    c.arc(0, 0, radius, mid - spread, mid + spread);
    c.stroke();
    c.strokeStyle = 'rgba(255, 232, 198, .7)';
    c.lineWidth = 4;
    c.beginPath();
    c.arc(0, 0, radius * clamp(progress, 0.06, 1), mid - spread, mid + spread);
    c.stroke();
    c.restore();
  };

  PS.drawDangerBubble = function (c, x, y, t) {
    const bob = Math.sin(t * 11) * 4;
    c.save();
    c.translate(x, y + bob);
    c.shadowColor = 'rgba(0,0,0,.35)';
    c.shadowBlur = 16;
    c.shadowOffsetY = 6;
    c.fillStyle = '#fff2dc';
    PS.roundRectPath(c, -52, -25, 104, 44, 18);
    c.fill();
    c.shadowColor = 'transparent';
    c.strokeStyle = '#c33d27';
    c.lineWidth = 3;
    PS.roundRectPath(c, -52, -25, 104, 44, 18);
    c.stroke();
    c.beginPath();
    c.moveTo(-11, 18);
    c.lineTo(0, 34);
    c.lineTo(11, 18);
    c.closePath();
    c.fillStyle = '#fff2dc';
    c.fill();
    c.strokeStyle = '#c33d27';
    c.beginPath();
    c.moveTo(-11, 19);
    c.lineTo(0, 34);
    c.lineTo(11, 19);
    c.stroke();
    c.fillStyle = '#261a13';
    c.font = `25px ${PS.FONT_CUTE}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('K', -25, -1);
    c.fillStyle = '#c23d27';
    c.font = `24px ${PS.FONT_CUTE}`;
    c.fillText('闪！', 13, -1);
    c.restore();
  };
})();
