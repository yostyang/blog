/* =========================================================================
   火柴人翻页大作战 · 2023 手绘版
   Inspired by the 2023 kindergarten sticky-note flipbook (game-pao-2023.mp4)
   ========================================================================= */

(() => {
  'use strict';

  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  const W = canvas.width;   // 900
  const H = canvas.height;  // 540

  // DOM elements
  const flipLeaf = document.getElementById('flip-leaf');
  const pageCounterEl = document.getElementById('page-counter');
  const screenTitle = document.getElementById('screen-title');
  const screenResult = document.getElementById('screen-result');
  const screenFlipbook = document.getElementById('screen-flipbook');
  const resultEyebrow = document.getElementById('result-eyebrow');
  const resultTitle = document.getElementById('result-title');
  const resultSub = document.getElementById('result-sub');
  const resultStats = document.getElementById('result-stats');
  const flipbookCaption = document.getElementById('flipbook-caption');
  const btnSound = document.getElementById('btn-sound');
  const btnFlipbook = document.getElementById('btn-flipbook');
  const btnMenu = document.getElementById('btn-menu');
  const p2CtrlHint = document.getElementById('p2-ctrl-hint');

  // =========================================================================
  // 1. WEB AUDIO SYNTHESIZED SFX (Paper flip, pencil, pew, gulp, boom!)
  // =========================================================================
  const SFX = (() => {
    let audioCtx = null;
    let enabled = true;

    function ensure() {
      if (!enabled) return null;
      if (!audioCtx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) audioCtx = new AC();
      }
      if (audioCtx && audioCtx.state === 'suspended') {
        audioCtx.resume().catch(() => {});
      }
      return audioCtx;
    }

    function noiseBuffer(ac, duration) {
      const len = Math.floor(ac.sampleRate * duration);
      const buf = ac.createBuffer(1, len, ac.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      return buf;
    }

    return {
      isEnabled: () => enabled,
      toggle() {
        enabled = !enabled;
        btnSound.textContent = enabled ? '🔊 音效开' : '🔇 音效关';
        if (enabled) this.pencilClick();
      },
      pageFlip() {
        const ac = ensure();
        if (!ac) return;
        const now = ac.currentTime;
        const src = ac.createBufferSource();
        src.buffer = noiseBuffer(ac, 0.28);
        const filter = ac.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(1400, now);
        filter.frequency.exponentialRampToValueAtTime(3200, now + 0.14);
        filter.frequency.exponentialRampToValueAtTime(900, now + 0.26);
        filter.Q.value = 1.2;
        const gain = ac.createGain();
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.18, now + 0.06);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.27);
        src.connect(filter).connect(gain).connect(ac.destination);
        src.start(now);
      },
      pencilClick() {
        const ac = ensure();
        if (!ac) return;
        const now = ac.currentTime;
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.exponentialRampToValueAtTime(220, now + 0.05);
        gain.gain.setValueAtTime(0.09, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
        osc.connect(gain).connect(ac.destination);
        osc.start(now);
        osc.stop(now + 0.06);
      },
      slash() {
        const ac = ensure();
        if (!ac) return;
        const now = ac.currentTime;
        const src = ac.createBufferSource();
        src.buffer = noiseBuffer(ac, 0.14);
        const filter = ac.createBiquadFilter();
        filter.type = 'highpass';
        filter.frequency.setValueAtTime(1800, now);
        filter.frequency.exponentialRampToValueAtTime(500, now + 0.12);
        const gain = ac.createGain();
        gain.gain.setValueAtTime(0.14, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
        src.connect(filter).connect(gain).connect(ac.destination);
        src.start(now);
      },
      pew() {
        const ac = ensure();
        if (!ac) return;
        const now = ac.currentTime;
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(780, now);
        osc.frequency.exponentialRampToValueAtTime(190, now + 0.11);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
        osc.connect(gain).connect(ac.destination);
        osc.start(now);
        osc.stop(now + 0.13);
      },
      hit(heavy = false) {
        const ac = ensure();
        if (!ac) return;
        const now = ac.currentTime;
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.type = heavy ? 'sawtooth' : 'triangle';
        osc.frequency.setValueAtTime(heavy ? 180 : 260, now);
        osc.frequency.exponentialRampToValueAtTime(48, now + (heavy ? 0.18 : 0.1));
        gain.gain.setValueAtTime(heavy ? 0.22 : 0.14, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.2 : 0.11));
        osc.connect(gain).connect(ac.destination);
        osc.start(now);
        osc.stop(now + (heavy ? 0.21 : 0.12));
      },
      clash() {
        const ac = ensure();
        if (!ac) return;
        const now = ac.currentTime;
        [920, 1380].forEach((freq) => {
          const osc = ac.createOscillator();
          const gain = ac.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, now);
          osc.frequency.exponentialRampToValueAtTime(freq * 0.6, now + 0.14);
          gain.gain.setValueAtTime(0.09, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
          osc.connect(gain).connect(ac.destination);
          osc.start(now);
          osc.stop(now + 0.16);
        });
      },
      gulp() {
        const ac = ensure();
        if (!ac) return;
        const now = ac.currentTime;
        [0, 0.16, 0.32].forEach((offset, i) => {
          const osc = ac.createOscillator();
          const gain = ac.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(280 + i * 65, now + offset);
          osc.frequency.exponentialRampToValueAtTime(520 + i * 80, now + offset + 0.09);
          gain.gain.setValueAtTime(0.001, now + offset);
          gain.gain.linearRampToValueAtTime(0.11, now + offset + 0.03);
          gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.11);
          osc.connect(gain).connect(ac.destination);
          osc.start(now + offset);
          osc.stop(now + offset + 0.12);
        });
      },
      dash() {
        const ac = ensure();
        if (!ac) return;
        const now = ac.currentTime;
        const src = ac.createBufferSource();
        src.buffer = noiseBuffer(ac, 0.18);
        const filter = ac.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(600, now);
        filter.frequency.exponentialRampToValueAtTime(2200, now + 0.16);
        const gain = ac.createGain();
        gain.gain.setValueAtTime(0.12, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
        src.connect(filter).connect(gain).connect(ac.destination);
        src.start(now);
      },
      cannon() {
        const ac = ensure();
        if (!ac) return;
        const now = ac.currentTime;
        // Deep thump + paper crackle
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(160, now);
        osc.frequency.exponentialRampToValueAtTime(34, now + 0.36);
        gain.gain.setValueAtTime(0.24, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
        osc.connect(gain).connect(ac.destination);
        osc.start(now);
        osc.stop(now + 0.4);

        const src = ac.createBufferSource();
        src.buffer = noiseBuffer(ac, 0.32);
        const filter = ac.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1100, now);
        filter.frequency.exponentialRampToValueAtTime(240, now + 0.3);
        const ng = ac.createGain();
        ng.gain.setValueAtTime(0.2, now);
        ng.gain.exponentialRampToValueAtTime(0.001, now + 0.31);
        src.connect(filter).connect(ng).connect(ac.destination);
        src.start(now);
      },
      win() {
        const ac = ensure();
        if (!ac) return;
        const now = ac.currentTime;
        [523, 659, 784, 1046].forEach((freq, i) => {
          const osc = ac.createOscillator();
          const gain = ac.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, now + i * 0.09);
          gain.gain.setValueAtTime(0.11, now + i * 0.09);
          gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.09 + 0.24);
          osc.connect(gain).connect(ac.destination);
          osc.start(now + i * 0.09);
          osc.stop(now + i * 0.09 + 0.25);
        });
      }
    };
  })();

  // =========================================================================
  // 2. PENCIL & PAPER RENDERING PRIMITIVES (Authentic 2B Graphite + Line Boil)
  // =========================================================================
  let boilTick = 0;
  let boilTimer = 0;

  // Deterministic pseudo-random for consistent wobble within a boil frame
  function hash(n) {
    const x = Math.sin(n * 127.1 + boilTick * 311.7) * 43758.5453;
    return x - Math.floor(x);
  }

  function jitter(seed, amp = 1.2) {
    return (hash(seed) - 0.5) * 2 * amp;
  }

  // Subtle paper grain offscreen texture
  const paperGrain = (() => {
    const off = document.createElement('canvas');
    off.width = 180;
    off.height = 180;
    const octx = off.getContext('2d');
    for (let i = 0; i < 650; i++) {
      const x = Math.random() * 180;
      const y = Math.random() * 180;
      const a = Math.random() * 0.032;
      octx.fillStyle = Math.random() > 0.5 ? `rgba(60,65,75,${a})` : `rgba(255,255,255,${a * 1.4})`;
      octx.fillRect(x, y, 1.5, 1.5);
    }
    return ctx.createPattern(off, 'repeat');
  })();

  // Exact wavy pencil ground contour inspired by game-pao-2023.mp4
  function getGroundY(x) {
    const t = x / W;
    return 442
      - Math.sin(t * Math.PI * 1.35) * 9
      - Math.sin(t * Math.PI * 3.1 + 0.6) * 3.5
      + Math.sin(t * Math.PI * 6.5) * 1.4
      + (t > 0.72 ? (t - 0.72) * 26 : 0);
  }

  function setPencilStyle(alpha = 1, width = 2.3, color = '#454850') {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.globalAlpha = alpha;
  }

  function sketchLine(x1, y1, x2, y2, seed = 1, amp = 1.1, width = 2.3, alpha = 1, color = '#454850') {
    ctx.save();
    setPencilStyle(alpha, width, color);
    const mx = (x1 + x2) * 0.5 + jitter(seed + 1, amp);
    const my = (y1 + y2) * 0.5 + jitter(seed + 2, amp);
    ctx.beginPath();
    ctx.moveTo(x1 + jitter(seed + 3, amp * 0.5), y1 + jitter(seed + 4, amp * 0.5));
    ctx.quadraticCurveTo(mx, my, x2 + jitter(seed + 5, amp * 0.5), y2 + jitter(seed + 6, amp * 0.5));
    ctx.stroke();

    // Subtle secondary graphite pass for authentic pencil tooth
    if (alpha > 0.35) {
      ctx.globalAlpha = alpha * 0.28;
      ctx.lineWidth = width * 0.65;
      ctx.beginPath();
      ctx.moveTo(x1 + jitter(seed + 9, amp * 0.7), y1 + jitter(seed + 10, amp * 0.7));
      ctx.lineTo(x2 + jitter(seed + 11, amp * 0.7), y2 + jitter(seed + 12, amp * 0.7));
      ctx.stroke();
    }
    ctx.restore();
  }

  function sketchCircle(cx, cy, r, seed = 1, amp = 1.0, width = 2.3, alpha = 1, color = '#454850') {
    ctx.save();
    setPencilStyle(alpha, width, color);
    const steps = 16;
    ctx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const ang = (i / steps) * Math.PI * 2 + 0.15;
      const rad = r + jitter(seed + i * 3, amp);
      const px = cx + Math.cos(ang) * rad;
      const py = cy + Math.sin(ang) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.restore();
  }

  function sketchRect(x, y, w, h, seed = 1, width = 2.0, alpha = 1) {
    sketchLine(x, y, x + w, y, seed + 1, 0.9, width, alpha);
    sketchLine(x + w, y, x + w, y + h, seed + 2, 0.9, width, alpha);
    sketchLine(x + w, y + h, x, y + h, seed + 3, 0.9, width, alpha);
    sketchLine(x, y + h, x, y, seed + 4, 0.9, width, alpha);
  }

  function sketchHatchedBar(x, y, w, h, ratio, seed = 10, accent = '#454850') {
    const clamped = Math.max(0, Math.min(1, ratio));
    // Fill with diagonal pencil hatching!
    if (clamped > 0.005) {
      const fillW = w * clamped;
      ctx.save();
      ctx.beginPath();
      ctx.rect(x + 1, y + 1, Math.max(0, fillW - 2), h - 2);
      ctx.clip();

      // Light graphite smudge base
      ctx.fillStyle = accent === '#454850' ? 'rgba(85, 88, 98, 0.18)' : 'rgba(180, 62, 28, 0.16)';
      ctx.fillRect(x, y, fillW, h);

      // Diagonal pencil hatch lines
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.6;
      ctx.globalAlpha = 0.78;
      const spacing = 6;
      for (let hx = x - h; hx < x + fillW + h; hx += spacing) {
        ctx.beginPath();
        ctx.moveTo(hx, y + h + 1);
        ctx.lineTo(hx + h * 0.85, y - 1);
        ctx.stroke();
      }
      ctx.restore();
    }
    sketchRect(x, y, w, h, seed, 2.0, 0.92);
  }

  function drawGroundLine() {
    ctx.save();
    setPencilStyle(0.82, 2.2, '#5a5d66');
    ctx.beginPath();
    for (let x = 0; x <= W; x += 14) {
      const y = getGroundY(x) + jitter(x * 0.37, 0.45);
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Very faint second graphite trace
    setPencilStyle(0.24, 1.3, '#6b6f7a');
    ctx.beginPath();
    for (let x = 0; x <= W; x += 22) {
      const y = getGroundY(x) + 1.2 + jitter(x * 0.51 + 9, 0.6);
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();
  }

  // =========================================================================
  // 3. PAGE FLIP HELPER
  // =========================================================================
  let pageCount = 1;
  function triggerPageFlip(inc = true) {
    if (inc) {
      pageCount++;
      pageCounterEl.textContent = `第 ${pageCount} 页`;
    }
    SFX.pageFlip();
    flipLeaf.classList.remove('flipping');
    void flipLeaf.offsetWidth; // reflow
    flipLeaf.classList.add('flipping');
  }

  // =========================================================================
  // 4. GAME STATE & CONFIGURATION
  // =========================================================================
  const MODE = {
    TITLE: 'title',
    PLAYING: 'playing',
    ROUND_OVER: 'round_over',
    MATCH_OVER: 'match_over',
    FLIPBOOK: 'flipbook'
  };

  let gameState = MODE.TITLE;
  let playMode = '1p-sword'; // '1p-sword' | '1p-cannon' | '2p'
  let aiDifficulty = 'normal'; // 'easy' | 'normal' | 'hard'

  let roundNum = 1;
  let roundTimer = 60;
  let roundBannerText = '';
  let roundBannerTimer = 0;
  let roundEndDelay = 0;
  let hitstopTimer = 0;
  let shakeTime = 0;
  let shakeMag = 0;

  let projectiles = [];
  let effects = [];
  let floatingTexts = [];

  // Keyboard & Touch input tracking
  const keys = {};
  const justPressed = {};
  const touchState = { left: false, right: false, up: false, atk: false, spc: false, ult: false };
  const touchJust = { up: false, atk: false, spc: false, ult: false };

  window.addEventListener('keydown', (e) => {
    const code = e.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
      e.preventDefault();
    }
    if (!keys[code]) justPressed[code] = true;
    keys[code] = true;
  });

  window.addEventListener('keyup', (e) => {
    keys[e.code] = false;
  });

  // =========================================================================
  // 5. FIGHTER CLASS (Authentic Stickman Proportions + Flipbook Moves)
  // =========================================================================
  class Fighter {
    constructor(role, isLeft) {
      this.role = role; // 'sword' | 'cannon'
      this.name = role === 'sword' ? '药水剑客' : '大炮射手';
      this.isLeft = isLeft;
      this.wins = 0;
      this.stats = { hits: 0, ults: 0, heals: 0 };
      this.resetForRound();
    }

    resetForRound() {
      this.x = this.isLeft ? 210 : W - 210;
      this.y = getGroundY(this.x);
      this.vx = 0;
      this.vy = 0;
      this.facing = this.isLeft ? 1 : -1;
      this.onGround = true;

      this.maxHp = 100;
      this.hp = 100;
      this.maxEnergy = 100;
      this.energy = 25;

      this.state = 'idle'; // idle, walk, jump, attack, dive, special, ult, hurt, knocked, ko, win
      this.stateTimer = 0;
      this.stateDuration = 0;
      this.attackHasHit = false;
      this.invulnTimer = 0;
      this.specialCooldown = 0;
      this.attackCooldown = 0;
      this.walkPhase = 0;
      this.bubbleTimer = 0;
      this.ghosts = []; // Onion-skin previous frames!
      this.ghostTick = 0;

      // AI internal state
      this.aiThinkTimer = 0;
      this.aiDesiredMove = 0;
    }

    getHeadPos() {
      const lean = this.state === 'knocked' || this.state === 'ko' ? -22 * this.facing : 0;
      const drop = this.state === 'knocked' || this.state === 'ko' ? 42 : (this.state === 'special' && this.role === 'sword' ? 14 : 0);
      return { x: this.x + lean, y: this.y - 62 + drop };
    }

    getHitbox() {
      if (this.state === 'knocked' || this.state === 'ko') {
        return { x: this.x - 24, y: this.y - 26, w: 48, h: 26 };
      }
      return { x: this.x - 18, y: this.y - 74, w: 36, h: 74 };
    }

    addEnergy(amount) {
      this.energy = Math.min(this.maxEnergy, Math.max(0, this.energy + amount));
    }

    recordGhost() {
      this.ghostTick++;
      if (this.ghostTick % 3 === 0) {
        this.ghosts.push({
          x: this.x,
          y: this.y,
          facing: this.facing,
          state: this.state,
          stateTimer: this.stateTimer,
          stateDuration: this.stateDuration,
          walkPhase: this.walkPhase
        });
        if (this.ghosts.length > 2) this.ghosts.shift();
      }
    }

    takeDamage(dmg, knockVx, knockVy, heavy = false, attacker = null) {
      if (this.invulnTimer > 0 || this.state === 'ko') return false;

      // Clash check if both are in active melee frames!
      if (attacker && (this.state === 'attack' || this.state === 'dive') && this.stateTimer > 0.05 && this.stateTimer < 0.22 && !heavy) {
        SFX.clash();
        hitstopTimer = 0.08;
        this.vx = -this.facing * 260;
        attacker.vx = -attacker.facing * 260;
        spawnClashCloud((this.x + attacker.x) * 0.5, this.y - 46);
        spawnFloatText((this.x + attacker.x) * 0.5, this.y - 86, '拼刀!');
        return false;
      }

      this.hp = Math.max(0, this.hp - dmg);
      this.addEnergy(dmg * 0.55);
      if (attacker) {
        attacker.stats.hits++;
        attacker.addEnergy(dmg * 0.7);
      }

      SFX.hit(heavy);
      hitstopTimer = heavy ? 0.095 : 0.045;
      triggerShake(heavy ? 7 : 3, heavy ? 0.2 : 0.1);
      spawnHitSparks(this.x, this.y - 44, heavy ? 11 : 6);
      spawnFloatText(this.x, this.y - 82, `-${Math.round(dmg)}`);

      this.vx = knockVx;
      this.vy = knockVy;
      if (knockVy < -60) this.onGround = false;

      if (this.hp <= 0) {
        this.state = 'ko';
        this.stateTimer = 0;
        this.vx = knockVx * 1.3;
        this.vy = -260;
        this.onGround = false;
        spawnClashCloud(this.x, this.y - 48);
        return true;
      }

      this.state = heavy ? 'knocked' : 'hurt';
      this.stateTimer = 0;
      this.stateDuration = heavy ? 0.58 : 0.24;
      if (heavy) this.invulnTimer = 0.55;
      return true;
    }

    update(dt, opponent, input) {
      this.stateTimer += dt;
      if (this.invulnTimer > 0) this.invulnTimer -= dt;
      if (this.specialCooldown > 0) this.specialCooldown -= dt;
      if (this.attackCooldown > 0) this.attackCooldown -= dt;

      // Record onion-skin ghost frame when moving/acting fast
      if (Math.abs(this.vx) > 60 || this.state === 'attack' || this.state === 'dive' || this.state === 'ult') {
        this.recordGhost();
      } else if (this.ghosts.length > 0 && Math.random() < 0.2) {
        this.ghosts.shift();
      }

      // Passive small energy trickle so fights stay lively
      if (gameState === MODE.PLAYING && this.state !== 'ko') {
        this.addEnergy(dt * 3.2);
      }

      const canAct = (this.state === 'idle' || this.state === 'walk' || this.state === 'jump') && gameState === MODE.PLAYING;

      // Auto-face opponent when neutral
      if (canAct && opponent) {
        this.facing = opponent.x >= this.x ? 1 : -1;
      }

      // Handle actions
      if (canAct && input) {
        // Ultimate!
        if (input.ult && this.energy >= this.maxEnergy) {
          this.startUltimate(opponent);
        }
        // Special!
        else if (input.spc && this.specialCooldown <= 0) {
          this.startSpecial(opponent);
        }
        // Light / Aerial Attack!
        else if (input.atk && this.attackCooldown <= 0) {
          this.startAttack(opponent);
        }
        // Jump
        else if (input.up && this.onGround) {
          this.vy = -515;
          this.onGround = false;
          this.state = 'jump';
          this.stateTimer = 0;
          SFX.pencilClick();
        }
      }

      // Horizontal movement when neutral
      if (canAct && input) {
        const moveSpeed = this.role === 'sword' ? 245 : 220;
        const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
        if (dir !== 0) {
          this.vx = dir * moveSpeed;
          this.facing = dir;
          if (this.onGround) {
            this.state = 'walk';
            this.walkPhase += dt * 13;
          }
        } else {
          this.vx *= 0.72;
          if (Math.abs(this.vx) < 8) this.vx = 0;
          if (this.onGround && this.state === 'walk') this.state = 'idle';
        }
      }

      // State-specific active behavior
      this.updateActiveState(dt, opponent);

      // Physics integration
      const gravity = 1280;
      if (!this.onGround) {
        this.vy += gravity * dt;
      }

      this.x += this.vx * dt;
      this.y += this.vy * dt;

      // Friction during non-movement states
      if (!canAct && this.onGround && this.state !== 'ult') {
        this.vx *= Math.pow(0.06, dt);
      }

      // Clamp to paper margins
      const margin = 44;
      if (this.x < margin) {
        this.x = margin;
        if (this.vx < 0) this.vx = 0;
      } else if (this.x > W - margin) {
        this.x = W - margin;
        if (this.vx > 0) this.vx = 0;
      }

      // Ground collision along the exact wavy pencil line
      const gy = getGroundY(this.x);
      if (this.y >= gy) {
        this.y = gy;
        if (!this.onGround) {
          this.onGround = true;
          this.vy = 0;
          if (this.state === 'jump') this.state = 'idle';
          if (this.state === 'dive') {
            // Landing slam shockwave!
            spawnDustPuff(this.x, this.y);
            this.state = 'idle';
            this.attackCooldown = 0.22;
          }
        }
      }

      // Soft body separation so fighters don't overlap completely
      if (opponent && this.state !== 'ko' && opponent.state !== 'ko' && this.state !== 'ult') {
        const dx = this.x - opponent.x;
        const dist = Math.abs(dx);
        const minDist = 34;
        if (dist < minDist && Math.abs(this.y - opponent.y) < 52) {
          const push = (minDist - dist) * 0.5;
          const sign = dx === 0 ? (this.isLeft ? -1 : 1) : Math.sign(dx);
          this.x += sign * push;
          opponent.x -= sign * push;
        }
      }
    }

    startAttack(opponent) {
      if (opponent) this.facing = opponent.x >= this.x ? 1 : -1;
      this.attackHasHit = false;

      if (this.role === 'sword') {
        if (!this.onGround) {
          // Frame 10-11: Aerial diagonal dive slam!
          this.state = 'dive';
          this.stateTimer = 0;
          this.stateDuration = 0.55;
          this.vx = this.facing * 360;
          this.vy = 320;
          SFX.slash();
        } else {
          // Ground sword slash
          this.state = 'attack';
          this.stateTimer = 0;
          this.stateDuration = 0.32;
          this.attackCooldown = 0.36;
          this.vx = this.facing * 120;
          SFX.slash();
        }
      } else {
        // Cannon fighter: close hook-swing OR ranged hook-gun shot!
        const dist = opponent ? Math.abs(opponent.x - this.x) : 999;
        if (dist < 76 && Math.abs((opponent?.y || this.y) - this.y) < 55) {
          // Frame 8-9: Close-range hook-gun smack!
          this.state = 'attack';
          this.stateTimer = 0;
          this.stateDuration = 0.32;
          this.attackCooldown = 0.4;
          this.vx = this.facing * 90;
          SFX.slash();
        } else {
          // Frame 4-7: Ranged hook-gun shot!
          this.state = 'shoot';
          this.stateTimer = 0;
          this.stateDuration = 0.28;
          this.attackCooldown = 0.44;
          this.vx = -this.facing * 45;
          SFX.pew();
          projectiles.push({
            owner: this,
            type: 'pellet',
            x: this.x + this.facing * 36,
            y: this.y - 40,
            vx: this.facing * 520,
            vy: 0,
            r: 5.5,
            dmg: 10,
            heavy: false,
            life: 1.6
          });
          spawnDustPuff(this.x + this.facing * 34, this.y - 40);
        }
      }
    }

    startSpecial(opponent) {
      if (opponent) this.facing = opponent.x >= this.x ? 1 : -1;

      if (this.role === 'sword') {
        // Frame 1-6: Drink potion from the little bottle! (o O bubbles!)
        this.state = 'special';
        this.stateTimer = 0;
        this.stateDuration = 0.68;
        this.specialCooldown = 3.4;
        this.vx = 0;
        this.bubbleTimer = 0;
        this.stats.heals++;
        SFX.gulp();
      } else {
        // Frame 13: Rapid tactical backdash to the edge of the paper!
        this.state = 'special';
        this.stateTimer = 0;
        this.stateDuration = 0.3;
        this.specialCooldown = 2.2;
        this.invulnTimer = 0.22;
        this.vx = -this.facing * 540;
        this.vy = -120;
        this.onGround = false;
        this.addEnergy(14);
        SFX.dash();
        spawnDustPuff(this.x, this.y);
      }
    }

    startUltimate(opponent) {
      if (opponent) this.facing = opponent.x >= this.x ? 1 : -1;
      this.energy = 0;
      this.stats.ults++;
      this.attackHasHit = false;
      this.invulnTimer = 0.42;

      if (this.role === 'sword') {
        // Frame 14 Left: Spiky aura dash-slash across the page!
        this.state = 'ult';
        this.stateTimer = 0;
        this.stateDuration = 0.65;
        this.vx = 0;
        SFX.dash();
        spawnFloatText(this.x, this.y - 96, '爆发冲刺!');
        triggerShake(4, 0.16);
      } else {
        // Frame 14 Right: Iconic 3-barrel super cannon! (三管大炮!)
        this.state = 'ult';
        this.stateTimer = 0;
        this.stateDuration = 0.72;
        this.vx = 0;
        SFX.cannon();
        spawnFloatText(this.x, this.y - 96, '三管大炮!');
        triggerShake(6, 0.22);
      }
    }

    updateActiveState(dt, opponent) {
      if (this.state === 'attack') {
        // Active melee hit window
        if (!this.attackHasHit && this.stateTimer >= 0.08 && this.stateTimer <= 0.22 && opponent) {
          const reach = this.role === 'sword' ? 76 : 66;
          const dx = (opponent.x - this.x) * this.facing;
          const dy = Math.abs(opponent.y - this.y);
          if (dx > -10 && dx < reach && dy < 58) {
            this.attackHasHit = true;
            const dmg = this.role === 'sword' ? 12 : 10;
            opponent.takeDamage(dmg, this.facing * 240, -140, false, this);
          }
        }
        if (this.stateTimer >= this.stateDuration) this.state = 'idle';
      }
      else if (this.state === 'shoot') {
        if (this.stateTimer >= this.stateDuration) this.state = 'idle';
      }
      else if (this.state === 'dive') {
        if (!this.attackHasHit && opponent) {
          const dx = Math.abs(opponent.x - this.x);
          const dy = Math.abs(opponent.y - this.y);
          if (dx < 52 && dy < 62) {
            this.attackHasHit = true;
            opponent.takeDamage(16, this.facing * 310, -220, true, this);
            spawnClashCloud((this.x + opponent.x) * 0.5, this.y - 40);
          }
        }
        if (this.stateTimer >= this.stateDuration) this.state = 'idle';
      }
      else if (this.state === 'special') {
        if (this.role === 'sword') {
          // Spawn o O bubbles floating up from head while drinking!
          this.bubbleTimer += dt;
          if (this.bubbleTimer >= 0.16) {
            this.bubbleTimer = 0;
            effects.push({
              type: 'bubble',
              x: this.x + this.facing * 4 + (Math.random() - 0.5) * 14,
              y: this.y - 72,
              vy: -42 - Math.random() * 18,
              r: 4 + Math.random() * 5,
              life: 0.75,
              maxLife: 0.75
            });
          }
          if (this.stateTimer >= this.stateDuration) {
            const heal = Math.min(15, this.maxHp - this.hp);
            this.hp += heal;
            this.addEnergy(28);
            if (heal > 0) spawnFloatText(this.x, this.y - 86, `+${Math.round(heal)} 体力`);
            else spawnFloatText(this.x, this.y - 86, '+蓄力!');
            this.state = 'idle';
          }
        } else {
          if (this.stateTimer >= this.stateDuration) this.state = this.onGround ? 'idle' : 'jump';
        }
      }
      else if (this.state === 'ult') {
        if (this.role === 'sword') {
          // Charge 0..0.18s -> Dash 0.18..0.52s -> Recover
          if (this.stateTimer >= 0.18 && this.stateTimer <= 0.50) {
            this.vx = this.facing * 680;
            if (!this.attackHasHit && opponent) {
              const dx = Math.abs(opponent.x - this.x);
              const dy = Math.abs(opponent.y - this.y);
              if (dx < 68 && dy < 72) {
                this.attackHasHit = true;
                opponent.takeDamage(28, this.facing * 430, -300, true, this);
                spawnClashCloud(opponent.x, opponent.y - 46);
              }
            }
          } else {
            this.vx *= 0.8;
          }
        } else {
          // Cannon Ult: fire 3 huge pencil cannonballs at 0.24s!
          if (!this.attackHasHit && this.stateTimer >= 0.24) {
            this.attackHasHit = true;
            this.vx = -this.facing * 260; // Recoil!
            SFX.cannon();
            triggerShake(9, 0.26);
            const angles = [-0.22, 0, 0.18];
            angles.forEach((ang) => {
              const speed = 500;
              projectiles.push({
                owner: this,
                type: 'cannonball',
                x: this.x + this.facing * 44,
                y: this.y - 44,
                vx: Math.cos(ang) * speed * this.facing,
                vy: Math.sin(ang) * speed - 35,
                r: 11,
                dmg: 14,
                heavy: true,
                life: 2.0
              });
            });
            spawnClashCloud(this.x + this.facing * 44, this.y - 44);
          }
        }
        if (this.stateTimer >= this.stateDuration) this.state = 'idle';
      }
      else if (this.state === 'hurt' || this.state === 'knocked') {
        if (this.stateTimer >= this.stateDuration && this.onGround) {
          this.state = 'idle';
        }
      }
    }

    // Draw the authentic kindergarten pencil stickman!
    draw(alphaOverride = 1, poseOverride = null) {
      const p = poseOverride || this;
      const x = p.x;
      const y = p.y;
      const f = p.facing;
      const st = p.state;
      const t = p.stateTimer;
      const dur = p.stateDuration || 0.3;
      const wp = p.walkPhase || 0;

      // Draw onion-skin ghosts first (only for live render)
      if (!poseOverride && this.ghosts.length > 0) {
        this.ghosts.forEach((g, idx) => {
          this.draw(0.08 + idx * 0.04, g);
        });
      }

      const seedBase = this.isLeft ? 100 : 500;
      const alpha = alphaOverride * (this.invulnTimer > 0 && !poseOverride && Math.floor(t * 25) % 2 === 0 ? 0.45 : 1);
      const strokeW = 2.4;

      ctx.save();

      // Subtle pencil shadow on the ground line
      if (!poseOverride) {
        const gy = getGroundY(x);
        const heightAbove = Math.max(0, gy - y);
        const shadowW = Math.max(8, 22 - heightAbove * 0.08);
        sketchLine(x - shadowW, gy + 2, x + shadowW, gy + 2, seedBase + 88, 0.4, 2.0, 0.22);
      }

      // Knocked down / KO crumpled pose (like Frames 9 & 13 in the flipbook!)
      if (st === 'knocked' || st === 'ko') {
        const cx = x;
        const cy = y - 14;
        sketchCircle(cx - f * 18, cy - 6, 10, seedBase + 1, 0.9, strokeW, alpha);
        sketchLine(cx - f * 8, cy - 2, cx + f * 14, cy + 4, seedBase + 2, 1.0, strokeW, alpha);
        // Tangled legs & arms
        sketchLine(cx + f * 14, cy + 4, cx + f * 26, cy - 6, seedBase + 3, 1.0, strokeW, alpha);
        sketchLine(cx + f * 14, cy + 4, cx + f * 24, cy + 12, seedBase + 4, 1.0, strokeW, alpha);
        sketchLine(cx - f * 2, cy, cx + f * 6, cy - 14, seedBase + 5, 1.0, strokeW, alpha);
        // Little dizzy stars/scribbles above head when KO
        if (st === 'ko' && !poseOverride) {
          const ang = performance.now() * 0.005;
          sketchCircle(cx - f * 18 + Math.cos(ang) * 14, cy - 24, 3, seedBase + 70, 0.4, 1.5, 0.7);
          sketchCircle(cx - f * 18 - Math.cos(ang) * 14, cy - 22, 2.5, seedBase + 71, 0.4, 1.5, 0.7);
        }
        ctx.restore();
        return;
      }

      // Compute body joint positions
      const crouch = (st === 'special' && this.role === 'sword') ? 10 : 0;
      const lean = st === 'dive' ? f * 16 : (st === 'ult' && this.role === 'sword' ? f * 14 : (st === 'hurt' ? -f * 8 : 0));

      const hipX = x;
      const hipY = y - 24 + crouch;
      const neckX = x + lean * 0.6;
      const neckY = y - 50 + crouch;
      const headX = neckX + lean * 0.25;
      const headY = neckY - 12;

      // 1. Spiky aura behind P1 during Ultimate (exact look from Frame 14 Left!)
      if (this.role === 'sword' && st === 'ult' && !poseOverride) {
        for (let i = 0; i < 6; i++) {
          const sy = neckY - 14 + i * 8;
          const len = 26 + (i % 2) * 18 + jitter(seedBase + 40 + i, 5);
          sketchLine(neckX - f * 8, sy, neckX - f * (8 + len), sy + (i - 2.5) * 4, seedBase + 45 + i, 1.4, 2.1, 0.85);
        }
      }

      // 2. Legs (classic inverted-V child stickman legs)
      const stride = st === 'walk' ? Math.sin(wp) * 12 : (st === 'jump' || st === 'dive' ? 10 : 0);
      const liftL = st === 'walk' ? Math.max(0, -Math.cos(wp) * 6) : (st === 'jump' ? 8 : 0);
      const liftR = st === 'walk' ? Math.max(0, Math.cos(wp) * 6) : (st === 'dive' ? 12 : 0);

      sketchLine(hipX, hipY, hipX - 11 - stride, y - liftL, seedBase + 10, 0.9, strokeW, alpha);
      sketchLine(hipX, hipY, hipX + 11 + stride, y - liftR, seedBase + 11, 0.9, strokeW, alpha);

      // 3. Torso
      sketchLine(hipX, hipY, neckX, neckY, seedBase + 12, 0.9, strokeW, alpha);

      // 4. Round slightly imperfect hand-drawn head
      sketchCircle(headX, headY, 11.5, seedBase + 13, 0.95, strokeW, alpha);

      // 5. Arms & Signature Weapons!
      const shX = neckX;
      const shY = neckY + 5;

      if (this.role === 'sword') {
        // --- LEFT FIGHTER: POTION + LONG SWORD ---
        if (st === 'special') {
          // Drinking from the little bottle (Frames 1-6!)
          const handX = headX + f * 11;
          const handY = headY + 4;
          sketchLine(shX, shY, handX, handY, seedBase + 20, 0.8, strokeW, alpha);
          sketchLine(shX, shY, shX - f * 10, shY + 14, seedBase + 21, 0.8, strokeW, alpha);
          // Little bottle tilted toward mouth
          sketchRect(handX - 3, handY - 7, 7, 13, seedBase + 22, 1.8, alpha);
          sketchLine(handX, handY - 7, handX - f * 2, handY - 12, seedBase + 23, 0.5, 1.8, alpha);
        } else if (st === 'attack' || st === 'dive' || st === 'ult') {
          // Swinging the long pencil sword (Frame 10!)
          const prog = Math.min(1, t / Math.max(0.01, dur));
          const swingAng = st === 'dive'
            ? (f === 1 ? 0.65 : Math.PI - 0.65)
            : (f === 1 ? -1.4 + prog * 2.4 : Math.PI + 1.4 - prog * 2.4);
          const handX = shX + Math.cos(swingAng) * 18;
          const handY = shY + Math.sin(swingAng) * 18;
          const tipX = handX + Math.cos(swingAng) * 44;
          const tipY = handY + Math.sin(swingAng) * 44;

          sketchLine(shX, shY, handX, handY, seedBase + 24, 0.9, strokeW, alpha);
          sketchLine(shX, shY, shX - f * 14, shY + 10, seedBase + 25, 0.9, strokeW, alpha);
          // Sword blade (double-edged pencil sword like Frame 10)
          sketchLine(handX, handY, tipX, tipY, seedBase + 26, 0.9, 3.0, alpha);
          // Crossguard
          const perpX = -Math.sin(swingAng) * 6;
          const perpY = Math.cos(swingAng) * 6;
          sketchLine(handX - perpX, handY - perpY, handX + perpX, handY + perpY, seedBase + 27, 0.6, 2.2, alpha);

          // Sketchy slash arc trail!
          if (!poseOverride && prog > 0.12 && prog < 0.78) {
            ctx.save();
            setPencilStyle(0.55, 2.0, '#4a4d57');
            ctx.beginPath();
            ctx.arc(shX, shY, 54, swingAng - f * 0.9, swingAng, f < 0);
            ctx.stroke();
            ctx.restore();
          }
        } else {
          // Idle/Walk: Holding the little bottle/sword upright (exact Frame 1 pose!)
          const handX = shX + f * 16;
          const handY = shY + 3;
          sketchLine(shX, shY, handX, handY, seedBase + 28, 0.9, strokeW, alpha);
          sketchLine(shX, shY, shX - f * 10, shY + 14, seedBase + 29, 0.9, strokeW, alpha);
          // Upright bottle / dagger-hilt silhouette from Frame 1
          sketchRect(handX - 3, handY - 9, 6, 12, seedBase + 30, 1.8, alpha);
          sketchLine(handX, handY - 9, handX, handY - 24, seedBase + 31, 0.7, 2.2, alpha);
        }
      } else {
        // --- RIGHT FIGHTER: HOOK-GUN + 3-BARREL SUPER CANNON ---
        if (st === 'ult') {
          // Frame 14 Right: HUGE 3-PRONGED SUPER CANNON (三管大炮!)
          const recoil = t > 0.24 ? -f * 8 : 0;
          const gx = shX + f * 16 + recoil;
          const gy = shY - 2;
          // Both arms holding the cannon
          sketchLine(shX, shY, gx, gy + 5, seedBase + 32, 0.9, strokeW, alpha);
          sketchLine(shX, shY + 5, gx + f * 6, gy + 8, seedBase + 33, 0.9, strokeW, alpha);
          // Cannon body box
          sketchRect(gx - (f < 0 ? 18 : 0), gy - 9, 18, 18, seedBase + 34, 2.2, alpha);
          // Three barrels flaring out (exact Frame 14 drawing!)
          const bx = gx + (f > 0 ? 18 : -18);
          sketchLine(bx, gy - 6, bx + f * 20, gy - 15, seedBase + 35, 0.8, 2.4, alpha);
          sketchLine(bx, gy, bx + f * 24, gy, seedBase + 36, 0.8, 2.4, alpha);
          sketchLine(bx, gy + 6, bx + f * 20, gy + 15, seedBase + 37, 0.8, 2.4, alpha);
        } else if (st === 'attack') {
          // Close-range swing
          const prog = Math.min(1, t / Math.max(0.01, dur));
          const ang = f === 1 ? -1.1 + prog * 2.1 : Math.PI + 1.1 - prog * 2.1;
          const handX = shX + Math.cos(ang) * 20;
          const handY = shY + Math.sin(ang) * 20;
          sketchLine(shX, shY, handX, handY, seedBase + 38, 0.9, strokeW, alpha);
          sketchLine(shX, shY, shX - f * 12, shY + 12, seedBase + 39, 0.9, strokeW, alpha);
          // Curved hook-gun
          sketchLine(handX, handY, handX + Math.cos(ang) * 20, handY + Math.sin(ang) * 20, seedBase + 40, 0.8, 2.5, alpha);
        } else {
          // Standard aiming pose with curved pistol / hook-gun (Frames 4-7!)
          const recoil = st === 'shoot' && t < 0.12 ? -f * 5 : 0;
          const handX = shX + f * 17 + recoil;
          const handY = shY + 1;
          sketchLine(shX, shY, handX, handY, seedBase + 41, 0.9, strokeW, alpha);
          sketchLine(shX, shY, shX - f * 10, shY + 14, seedBase + 42, 0.9, strokeW, alpha);
          // Pistol grip + curved barrel (matching the exact curved gun silhouette in the video!)
          sketchLine(handX, handY, handX + f * 15, handY - 2, seedBase + 43, 0.7, 2.4, alpha);
          sketchLine(handX + f * 15, handY - 2, handX + f * 21, handY + 5, seedBase + 44, 0.7, 2.2, alpha);
          sketchLine(handX + f * 2, handY, handX - f * 1, handY + 8, seedBase + 45, 0.6, 2.2, alpha);
        }
      }

      // Ready aura sparkle when Energy is 100%!
      if (!poseOverride && this.energy >= this.maxEnergy && gameState === MODE.PLAYING && st !== 'ko') {
        const pulse = Math.sin(performance.now() * 0.01) * 3;
        sketchLine(headX - 18, headY - 12, headX - 24, headY - 18 - pulse, seedBase + 90, 0.6, 1.6, 0.65);
        sketchLine(headX + 18, headY - 12, headX + 24, headY - 18 - pulse, seedBase + 91, 0.6, 1.6, 0.65);
      }

      ctx.restore();
    }
  }

  // =========================================================================
  // 6. EFFECTS & FLOATING TEXTS
  // =========================================================================
  function spawnHitSparks(x, y, count = 7) {
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + Math.random() * 0.5;
      const spd = 90 + Math.random() * 170;
      effects.push({
        type: 'spark',
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        len: 7 + Math.random() * 9,
        life: 0.24 + Math.random() * 0.14,
        maxLife: 0.36
      });
    }
  }

  function spawnClashCloud(x, y) {
    // Iconic pencil cloud / explosion puff from Frame 8!
    effects.push({
      type: 'cloud',
      x, y,
      r: 22,
      life: 0.42,
      maxLife: 0.42
    });
  }

  function spawnDustPuff(x, y) {
    for (let i = 0; i < 4; i++) {
      effects.push({
        type: 'dust',
        x: x + (Math.random() - 0.5) * 16,
        y: y - 4,
        vx: (Math.random() - 0.5) * 65,
        vy: -25 - Math.random() * 35,
        r: 4 + Math.random() * 4,
        life: 0.32,
        maxLife: 0.32
      });
    }
  }

  function spawnFloatText(x, y, text) {
    floatingTexts.push({ x, y, text, vy: -46, life: 0.85, maxLife: 0.85 });
  }

  function triggerShake(mag, time) {
    shakeMag = Math.max(shakeMag, mag);
    shakeTime = Math.max(shakeTime, time);
  }

  // =========================================================================
  // 7. INPUT & SMART FUN AI
  // =========================================================================
  function getHumanInput(playerNum) {
    if (playerNum === 1) {
      return {
        left: !!keys.KeyA || touchState.left,
        right: !!keys.KeyD || touchState.right,
        up: !!justPressed.KeyW || touchJust.up,
        atk: !!justPressed.KeyF || touchJust.atk,
        spc: !!justPressed.KeyG || touchJust.spc,
        ult: !!justPressed.KeyH || touchJust.ult
      };
    } else {
      return {
        left: !!keys.ArrowLeft,
        right: !!keys.ArrowRight,
        up: !!justPressed.ArrowUp,
        atk: !!justPressed.KeyJ || !!justPressed.Digit1 || !!justPressed.Numpad1,
        spc: !!justPressed.KeyK || !!justPressed.Digit2 || !!justPressed.Numpad2,
        ult: !!justPressed.KeyL || !!justPressed.Digit3 || !!justPressed.Numpad3
      };
    }
  }

  function getAIInput(me, foe, dt) {
    const inp = { left: false, right: false, up: false, atk: false, spc: false, ult: false };
    if (!foe || gameState !== MODE.PLAYING) return inp;

    const cfg = {
      easy: { think: 0.32, aggro: 0.42, ultChance: 0.22 },
      normal: { think: 0.18, aggro: 0.68, ultChance: 0.55 },
      hard: { think: 0.10, aggro: 0.88, ultChance: 0.85 }
    }[aiDifficulty];

    me.aiThinkTimer -= dt;
    const dx = foe.x - me.x;
    const dist = Math.abs(dx);
    const dirToFoe = Math.sign(dx) || 1;

    // React to incoming projectiles by jumping!
    const dangerProj = projectiles.find(p => p.owner !== me && Math.abs(p.x - me.x) < 110 && Math.sign(p.vx) === -dirToFoe);
    if (dangerProj && me.onGround && Math.random() < cfg.aggro * 0.35) {
      inp.up = true;
    }

    if (me.aiThinkTimer <= 0) {
      me.aiThinkTimer = cfg.think + Math.random() * 0.1;

      // Use Ultimate when ready!
      if (me.energy >= me.maxEnergy && Math.random() < cfg.ultChance) {
        if ((me.role === 'sword' && dist < 380) || (me.role === 'cannon' && dist > 95)) {
          inp.ult = true;
          return inp;
        }
      }

      if (me.role === 'sword') {
        // Sword AI: close in, leap-slam, or drink potion when far & hurt
        if (me.hp < 70 && dist > 230 && me.specialCooldown <= 0 && Math.random() < 0.45) {
          inp.spc = true;
          me.aiDesiredMove = 0;
        } else if (dist < 76) {
          me.aiDesiredMove = 0;
          if (Math.random() < cfg.aggro) inp.atk = true;
        } else if (dist < 170 && me.onGround && Math.random() < cfg.aggro * 0.32) {
          inp.up = true;
          me.aiDesiredMove = dirToFoe;
        } else {
          me.aiDesiredMove = dirToFoe;
        }
      } else {
        // Cannon AI: keep mid-range, shoot hook-gun, backdash if crowded!
        if (dist < 72) {
          if (me.specialCooldown <= 0 && Math.random() < cfg.aggro * 0.65) {
            inp.spc = true;
          } else if (Math.random() < cfg.aggro) {
            inp.atk = true;
          }
          me.aiDesiredMove = -dirToFoe;
        } else if (dist < 165) {
          me.aiDesiredMove = -dirToFoe;
          if (Math.random() < cfg.aggro * 0.5) inp.atk = true;
        } else if (dist > 390) {
          me.aiDesiredMove = dirToFoe;
          if (Math.random() < cfg.aggro * 0.45) inp.atk = true;
        } else {
          me.aiDesiredMove = Math.random() < 0.35 ? -dirToFoe : 0;
          if (Math.random() < cfg.aggro * 0.72) inp.atk = true;
        }
      }
    }

    // Aerial dive slam for sword AI
    if (me.role === 'sword' && !me.onGround && me.vy > 0 && dist < 130 && Math.random() < cfg.aggro * 0.4) {
      inp.atk = true;
    }

    if (me.aiDesiredMove < 0) inp.left = true;
    if (me.aiDesiredMove > 0) inp.right = true;
    return inp;
  }

  // =========================================================================
  // 8. MATCH & ROUND FLOW
  // =========================================================================
  let p1 = new Fighter('sword', true);
  let p2 = new Fighter('cannon', false);

  function startMatch(mode) {
    playMode = mode;
    p1 = new Fighter('sword', true);
    p2 = new Fighter('cannon', false);
    roundNum = 1;

    p2CtrlHint.style.opacity = mode === '2p' ? '1' : '0.45';
    screenTitle.classList.add('hidden');
    screenResult.classList.add('hidden');
    screenFlipbook.classList.add('hidden');

    startRound();
  }

  function startRound() {
    triggerPageFlip(true);
    p1.resetForRound();
    p2.resetForRound();
    projectiles = [];
    effects = [];
    floatingTexts = [];
    roundTimer = 60;
    roundBannerText = `第 ${roundNum} 回合 · 开战!`;
    roundBannerTimer = 1.45;
    gameState = MODE.PLAYING;
  }

  function finishRound(winner) {
    if (gameState !== MODE.PLAYING) return;
    gameState = MODE.ROUND_OVER;
    roundEndDelay = 1.65;
    if (winner) {
      winner.wins++;
      roundBannerText = `${winner.name} 拿下这一页!`;
    } else {
      roundBannerText = '时间到 · 平局!';
    }
    roundBannerTimer = 1.65;
    SFX.win();
  }

  function showMatchResult(winner) {
    gameState = MODE.MATCH_OVER;
    triggerPageFlip(true);
    resultEyebrow.textContent = `总比分 ${p1.wins} : ${p2.wins}`;
    resultTitle.textContent = `${winner.name} 获胜!`;
    resultSub.textContent = winner.role === 'sword'
      ? '喝完药水再一记跃空斩，帅翻整本便签纸！'
      : '三管超级大炮火力全开，完美守住纸面边缘！';
    resultStats.innerHTML = `
      <span>剑客命中: <b>${p1.stats.hits}</b> · 喝药: <b>${p1.stats.heals}</b></span>
      <span>炮手命中: <b>${p2.stats.hits}</b> · 大招: <b>${p2.stats.ults}</b></span>
    `;
    screenResult.classList.remove('hidden');
  }

  // =========================================================================
  // 9. ORIGINAL 2023 FLIPBOOK STORY VIEWER (📖 翻看原画)
  // =========================================================================
  const STORY_PAGES = [
    {
      caption: '第 1 页：药水剑客独自站在铅笔草地上，手里举着他的小瓶子。',
      p1: { x: 185, state: 'idle', facing: 1 },
      p2: null
    },
    {
      caption: '第 2 页：他把小瓶子凑到嘴边，咕嘟咕嘟喝了一口！',
      p1: { x: 195, state: 'special', facing: 1 },
      p2: null,
      bubbles: true
    },
    {
      caption: '第 3 页：纸页右边突然走来一个拿着弯钩枪的火柴人！',
      p1: { x: 210, state: 'idle', facing: 1 },
      p2: { x: 840, state: 'walk', facing: -1 }
    },
    {
      caption: '第 4 页：炮手举起弯钩枪瞄准，剑客还在冒泡泡呢 o O',
      p1: { x: 215, state: 'special', facing: 1 },
      p2: { x: 740, state: 'shoot', facing: -1 },
      bubbles: true
    },
    {
      caption: '第 5 页：炮手一步步逼近，举枪对准了剑客！',
      p1: { x: 240, state: 'special', facing: 1 },
      p2: { x: 420, state: 'shoot', facing: -1 },
      bubbles: true
    },
    {
      caption: '第 6 页：砰！两人在纸上正面交锋，头顶炸开一团漫画云！',
      p1: { x: 300, state: 'attack', facing: 1 },
      p2: { x: 365, state: 'attack', facing: -1 },
      cloud: { x: 332, y: 360 }
    },
    {
      caption: '第 7 页：剑客一跃而起！举起长剑从空中狠狠劈下！',
      p1: { x: 325, yOffset: -58, state: 'dive', facing: 1 },
      p2: { x: 430, state: 'attack', facing: -1 }
    },
    {
      caption: '第 8 页：激烈拼刀后，剑客跌倒在地，炮手疾速后撤到纸页最右边！',
      p1: { x: 310, state: 'knocked', facing: 1 },
      p2: { x: 830, state: 'idle', facing: -1 }
    },
    {
      caption: '第 9 页（终极名场面）：剑客背后爆出尖刺气焰，炮手掏出三管超级大炮！',
      p1: { x: 265, state: 'ult', facing: 1 },
      p2: { x: 675, state: 'ult', facing: -1 }
    }
  ];

  let fbIndex = 0;
  let fbAutoPlay = false;
  let fbAutoTimer = 0;

  function openFlipbook() {
    gameState = MODE.FLIPBOOK;
    fbIndex = 0;
    fbAutoPlay = false;
    fbAutoTimer = 0;
    document.getElementById('fb-play').textContent = '▶ 自动翻页';
    screenTitle.classList.add('hidden');
    screenResult.classList.add('hidden');
    screenFlipbook.classList.remove('hidden');
    updateFlipbookCaption();
    triggerPageFlip(false);
    pageCounterEl.textContent = `原画 ${fbIndex + 1} / ${STORY_PAGES.length}`;
  }

  function setFlipbookPage(idx) {
    fbIndex = (idx + STORY_PAGES.length) % STORY_PAGES.length;
    updateFlipbookCaption();
    triggerPageFlip(false);
    pageCounterEl.textContent = `原画 ${fbIndex + 1} / ${STORY_PAGES.length}`;
  }

  function updateFlipbookCaption() {
    flipbookCaption.textContent = STORY_PAGES[fbIndex].caption;
  }

  // =========================================================================
  // 10. MAIN UPDATE & DRAW LOOP
  // =========================================================================
  function update(dt) {
    // Line boil cadence (~9 FPS hand-drawn flipbook wobble)
    boilTimer += dt;
    if (boilTimer >= 0.11) {
      boilTimer = 0;
      boilTick++;
    }

    if (shakeTime > 0) shakeTime = Math.max(0, shakeTime - dt);

    if (gameState === MODE.FLIPBOOK) {
      if (fbAutoPlay) {
        fbAutoTimer += dt;
        if (fbAutoTimer >= 1.4) {
          fbAutoTimer = 0;
          setFlipbookPage(fbIndex + 1);
        }
      }
      return;
    }

    if (gameState === MODE.TITLE) {
      // Gentle idle animation on the title background
      p1.state = 'idle';
      p2.state = 'idle';
      p1.x = 190;
      p1.y = getGroundY(p1.x);
      p2.x = W - 190;
      p2.y = getGroundY(p2.x);
      return;
    }

    if (hitstopTimer > 0) {
      hitstopTimer -= dt;
      return;
    }

    if (roundBannerTimer > 0) roundBannerTimer -= dt;

    // Determine inputs for P1 and P2
    let in1 = null;
    let in2 = null;
    if (gameState === MODE.PLAYING) {
      if (playMode === '2p') {
        in1 = getHumanInput(1);
        in2 = getHumanInput(2);
      } else if (playMode === '1p-sword') {
        in1 = getHumanInput(1);
        in2 = getAIInput(p2, p1, dt);
      } else {
        in1 = getAIInput(p1, p2, dt);
        // Allow player controlling cannon to use WASD+FGH OR Arrows+JKL!
        const h1 = getHumanInput(1);
        const h2 = getHumanInput(2);
        in2 = {
          left: h1.left || h2.left,
          right: h1.right || h2.right,
          up: h1.up || h2.up,
          atk: h1.atk || h2.atk,
          spc: h1.spc || h2.spc,
          ult: h1.ult || h2.ult
        };
      }
    }

    p1.update(dt, p2, in1);
    p2.update(dt, p1, in2);

    // Update projectiles
    for (let i = projectiles.length - 1; i >= 0; i--) {
      const pr = projectiles[i];
      pr.life -= dt;
      if (pr.type === 'cannonball') pr.vy += 190 * dt;
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;

      // Ground hit
      if (pr.y >= getGroundY(pr.x)) {
        spawnHitSparks(pr.x, getGroundY(pr.x), pr.heavy ? 8 : 4);
        if (pr.heavy) spawnClashCloud(pr.x, getGroundY(pr.x) - 10);
        projectiles.splice(i, 1);
        continue;
      }

      // Off-paper
      if (pr.life <= 0 || pr.x < -20 || pr.x > W + 20) {
        projectiles.splice(i, 1);
        continue;
      }

      // Hit opponent
      const target = pr.owner === p1 ? p2 : p1;
      const hb = target.getHitbox();
      if (pr.x + pr.r > hb.x && pr.x - pr.r < hb.x + hb.w && pr.y + pr.r > hb.y && pr.y - pr.r < hb.y + hb.h) {
        const dir = Math.sign(pr.vx) || 1;
        target.takeDamage(pr.dmg, dir * (pr.heavy ? 320 : 140), pr.heavy ? -220 : -80, pr.heavy, pr.owner);
        if (pr.heavy) spawnClashCloud(pr.x, pr.y);
        projectiles.splice(i, 1);
      }
    }

    // Update effects
    for (let i = effects.length - 1; i >= 0; i--) {
      const ef = effects[i];
      ef.life -= dt;
      if (ef.vx) ef.x += ef.vx * dt;
      if (ef.vy) ef.y += ef.vy * dt;
      if (ef.type === 'cloud') ef.r += dt * 32;
      if (ef.life <= 0) effects.splice(i, 1);
    }

    // Update floating texts
    for (let i = floatingTexts.length - 1; i >= 0; i--) {
      const ft = floatingTexts[i];
      ft.life -= dt;
      ft.y += ft.vy * dt;
      if (ft.life <= 0) floatingTexts.splice(i, 1);
    }

    // Round timer & KO checks
    if (gameState === MODE.PLAYING) {
      roundTimer = Math.max(0, roundTimer - dt);
      if (p1.hp <= 0) {
        finishRound(p2);
      } else if (p2.hp <= 0) {
        finishRound(p1);
      } else if (roundTimer <= 0) {
        if (p1.hp > p2.hp) finishRound(p1);
        else if (p2.hp > p1.hp) finishRound(p2);
        else finishRound(null);
      }
    } else if (gameState === MODE.ROUND_OVER) {
      roundEndDelay -= dt;
      if (roundEndDelay <= 0) {
        if (p1.wins >= 2) showMatchResult(p1);
        else if (p2.wins >= 2) showMatchResult(p2);
        else {
          roundNum++;
          startRound();
        }
      }
    }
  }

  function drawHUD() {
    if (gameState === MODE.TITLE || gameState === MODE.FLIPBOOK) return;

    ctx.save();
    ctx.font = 'bold 16px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillStyle = '#3d4048';

    // P1 Left HUD
    const barW = 270;
    const barH = 18;
    const lx = 34;
    const ly = 34;
    ctx.textAlign = 'left';
    const p1Tag = playMode === '1p-cannon' ? '药水剑客 (电脑)' : '药水剑客 (1P)';
    ctx.fillText(p1Tag, lx, ly - 8);
    sketchHatchedBar(lx, ly, barW, barH, p1.hp / p1.maxHp, 101);
    // Energy bar
    sketchHatchedBar(lx, ly + 25, barW * 0.72, 10, p1.energy / p1.maxEnergy, 102, p1.energy >= 100 ? '#b83c18' : '#454850');
    if (p1.energy >= 100) {
      ctx.font = 'bold 12px "PingFang SC", sans-serif';
      ctx.fillStyle = '#a83816';
      ctx.fillText('★ 大招就绪 (H)', lx + barW * 0.72 + 8, ly + 34);
      ctx.fillStyle = '#3d4048';
    }
    // Round win stars
    drawWinStars(lx + barW - 44, ly - 14, p1.wins, 120);

    // P2 Right HUD
    const rx = W - 34 - barW;
    ctx.font = 'bold 16px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'right';
    const p2Tag = playMode === '2p' ? '大炮射手 (2P)' : (playMode === '1p-cannon' ? '大炮射手 (1P)' : '大炮射手 (电脑)');
    ctx.fillText(p2Tag, rx + barW, ly - 8);
    sketchHatchedBar(rx, ly, barW, barH, p2.hp / p2.maxHp, 201);
    sketchHatchedBar(rx + barW * 0.28, ly + 25, barW * 0.72, 10, p2.energy / p2.maxEnergy, 202, p2.energy >= 100 ? '#b83c18' : '#454850');
    if (p2.energy >= 100) {
      ctx.font = 'bold 12px "PingFang SC", sans-serif';
      ctx.fillStyle = '#a83816';
      ctx.fillText(playMode === '1p-cannon' ? '大招就绪 (H/L) ★' : '大招就绪 (L/3) ★', rx + barW * 0.28 - 8, ly + 34);
      ctx.fillStyle = '#3d4048';
    }
    drawWinStars(rx + 8, ly - 14, p2.wins, 220);

    // Center hand-sketched timer circle
    sketchCircle(W / 2, ly + 12, 24, 301, 0.9, 2.0, 0.85);
    ctx.font = 'bold 20px "PingFang SC", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#3d4048';
    ctx.fillText(Math.ceil(roundTimer), W / 2, ly + 19);

    // Round Banner
    if (roundBannerTimer > 0 && roundBannerText) {
      const a = Math.min(1, roundBannerTimer * 2);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.font = 'bold 34px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#353840';
      ctx.fillText(roundBannerText, W / 2, 165);
      sketchLine(W / 2 - 130, 178, W / 2 + 130, 178, 333, 1.5, 2.2, a * 0.75);
      ctx.restore();
    }
    ctx.restore();
  }

  function drawWinStars(x, y, wins, seed) {
    for (let i = 0; i < 2; i++) {
      const cx = x + i * 22;
      sketchCircle(cx, y, 7, seed + i, 0.6, 1.7, 0.85);
      if (i < wins) {
        sketchLine(cx - 4, y - 4, cx + 4, y + 4, seed + 10 + i, 0.4, 2.2, 0.9);
        sketchLine(cx + 4, y - 4, cx - 4, y + 4, seed + 20 + i, 0.4, 2.2, 0.9);
      }
    }
  }

  function drawFlipbookStoryScene() {
    const page = STORY_PAGES[fbIndex];
    if (page.p1) {
      const temp1 = new Fighter('sword', true);
      temp1.x = page.p1.x;
      temp1.y = getGroundY(page.p1.x) + (page.p1.yOffset || 0);
      temp1.facing = page.p1.facing;
      temp1.state = page.p1.state;
      temp1.stateTimer = 0.16;
      temp1.stateDuration = 0.35;
      temp1.draw();

      if (page.bubbles) {
        sketchCircle(temp1.x + 8, temp1.y - 84, 4.5, 801, 0.5, 1.7, 0.75);
        sketchCircle(temp1.x + 15, temp1.y - 102, 7, 802, 0.6, 1.7, 0.7);
      }
    }
    if (page.p2) {
      const temp2 = new Fighter('cannon', false);
      temp2.x = page.p2.x;
      temp2.y = getGroundY(page.p2.x) + (page.p2.yOffset || 0);
      temp2.facing = page.p2.facing;
      temp2.state = page.p2.state;
      temp2.stateTimer = 0.14;
      temp2.stateDuration = 0.35;
      temp2.draw();
    }
    if (page.cloud) {
      sketchCircle(page.cloud.x, page.cloud.y, 26, 810, 2.4, 2.0, 0.75);
      sketchCircle(page.cloud.x - 16, page.cloud.y + 4, 14, 811, 1.6, 1.8, 0.65);
      sketchCircle(page.cloud.x + 18, page.cloud.y + 3, 15, 812, 1.6, 1.8, 0.65);
    }
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);

    // Paper grain overlay
    ctx.save();
    ctx.fillStyle = paperGrain;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();

    // Subtle screen shake on heavy impact
    ctx.save();
    if (shakeTime > 0) {
      const sx = (Math.random() - 0.5) * 2 * shakeMag;
      const sy = (Math.random() - 0.5) * 2 * shakeMag;
      ctx.translate(sx, sy);
    }

    // Authentic wavy pencil ground line
    drawGroundLine();

    if (gameState === MODE.FLIPBOOK) {
      drawFlipbookStoryScene();
      ctx.restore();
      return;
    }

    // Draw fighters
    p1.draw();
    p2.draw();

    // Draw projectiles
    projectiles.forEach((pr, idx) => {
      if (pr.type === 'pellet') {
        sketchCircle(pr.x, pr.y, pr.r, 600 + idx, 0.6, 2.2, 0.9);
        sketchLine(pr.x, pr.y, pr.x - Math.sign(pr.vx) * 18, pr.y, 650 + idx, 0.8, 1.6, 0.5);
      } else {
        // Giant sketchy cannonball with pencil hatching + smoke trail!
        sketchCircle(pr.x, pr.y, pr.r, 700 + idx, 1.1, 2.5, 0.95);
        sketchLine(pr.x - 5, pr.y - 5, pr.x + 5, pr.y + 5, 710 + idx, 0.5, 1.8, 0.8);
        sketchLine(pr.x + 5, pr.y - 5, pr.x - 5, pr.y + 5, 720 + idx, 0.5, 1.8, 0.8);
        sketchLine(pr.x, pr.y, pr.x - pr.vx * 0.055, pr.y - pr.vy * 0.055, 730 + idx, 1.3, 2.0, 0.45);
      }
    });

    // Draw pencil effects
    effects.forEach((ef, idx) => {
      const a = Math.max(0, ef.life / ef.maxLife);
      if (ef.type === 'spark') {
        sketchLine(ef.x, ef.y, ef.x + ef.vx * 0.06, ef.y + ef.vy * 0.06, 900 + idx, 0.7, 2.0, a);
      } else if (ef.type === 'bubble') {
        sketchCircle(ef.x, ef.y, ef.r, 950 + idx, 0.5, 1.7, a * 0.85);
      } else if (ef.type === 'dust') {
        sketchCircle(ef.x, ef.y, ef.r, 970 + idx, 0.7, 1.5, a * 0.55);
      } else if (ef.type === 'cloud') {
        // Comic clash / explosion cloud (Frame 8!)
        sketchCircle(ef.x, ef.y, ef.r, 980 + idx, 2.8, 2.2, a * 0.85);
        sketchCircle(ef.x - ef.r * 0.55, ef.y + 4, ef.r * 0.5, 981 + idx, 1.8, 1.8, a * 0.7);
        sketchCircle(ef.x + ef.r * 0.55, ef.y + 3, ef.r * 0.52, 982 + idx, 1.8, 1.8, a * 0.7);
      }
    });

    // Draw floating texts
    floatingTexts.forEach((ft) => {
      const a = Math.max(0, ft.life / ft.maxLife);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.font = 'bold 18px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = ft.text.startsWith('+') ? '#3b5d3f' : (ft.text.includes('!') ? '#a63814' : '#3a3d45');
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    });

    ctx.restore();

    // Draw pencil HUD on top
    drawHUD();
  }

  // =========================================================================
  // 11. UI WIRING & GAME LOOP
  // =========================================================================
  document.getElementById('btn-1p-sword').addEventListener('click', () => startMatch('1p-sword'));
  document.getElementById('btn-1p-cannon').addEventListener('click', () => startMatch('1p-cannon'));
  document.getElementById('btn-2p').addEventListener('click', () => startMatch('2p'));

  document.getElementById('btn-rematch').addEventListener('click', () => startMatch(playMode));
  document.getElementById('btn-back-title').addEventListener('click', returnToTitle);
  btnMenu.addEventListener('click', returnToTitle);
  btnSound.addEventListener('click', () => SFX.toggle());
  btnFlipbook.addEventListener('click', openFlipbook);

  document.getElementById('fb-prev').addEventListener('click', () => setFlipbookPage(fbIndex - 1));
  document.getElementById('fb-next').addEventListener('click', () => setFlipbookPage(fbIndex + 1));
  document.getElementById('fb-close').addEventListener('click', returnToTitle);
  document.getElementById('fb-play').addEventListener('click', (e) => {
    fbAutoPlay = !fbAutoPlay;
    fbAutoTimer = 0;
    e.currentTarget.textContent = fbAutoPlay ? '⏸ 暂停翻页' : '▶ 自动翻页';
  });

  document.querySelectorAll('.diff-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.diff-pill').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      aiDifficulty = btn.dataset.diff;
      SFX.pencilClick();
    });
  });

  // Touch buttons
  document.querySelectorAll('.touch-btn').forEach((btn) => {
    const k = btn.dataset.key;
    const press = (e) => {
      e.preventDefault();
      if (!touchState[k]) touchJust[k] = true;
      touchState[k] = true;
    };
    const release = (e) => {
      e.preventDefault();
      touchState[k] = false;
    };
    btn.addEventListener('touchstart', press, { passive: false });
    btn.addEventListener('touchend', release, { passive: false });
    btn.addEventListener('mousedown', press);
    btn.addEventListener('mouseup', release);
    btn.addEventListener('mouseleave', release);
  });

  function returnToTitle() {
    fbAutoPlay = false;
    gameState = MODE.TITLE;
    screenResult.classList.add('hidden');
    screenFlipbook.classList.add('hidden');
    screenTitle.classList.remove('hidden');
    pageCounterEl.textContent = `第 ${pageCount} 页`;
    triggerPageFlip(false);
  }

  let lastTime = performance.now();
  function loop(now) {
    const dt = Math.min(0.04, (now - lastTime) / 1000);
    lastTime = now;

    update(dt);
    draw();

    // Clear one-shot key presses
    for (const k in justPressed) justPressed[k] = false;
    for (const k in touchJust) touchJust[k] = false;

    requestAnimationFrame(loop);
  }

  requestAnimationFrame(loop);
})();
