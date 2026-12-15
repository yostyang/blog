/* ==========================================================================
   纸上影刃 · game.js
   Game flow, combat, tutorial, menus, HUD and input.
   ========================================================================== */
(() => {
  'use strict';

  const PS = window.PS;
  const {
    W, H, GROUND, WORLD_W, MAX_HP, MAX_INK, TAU,
    clamp, lerp, rand, randInt, mod, easeOutCubic, easeInOut, easeOutBack, sign, fmtTime,
  } = PS;
  const Sound = PS.Sound;

  // ---------------------------------------------------------------- durations
  const INTRO_DUR = 2.15;
  const BOSS_INTRO_DUR = 2.25;
  const INTERMISSION_DUR = 1.18;
  const CHAPTER_CLEAR_DUR = 2.15;
  const DYING_DUR = 1.05;
  const BOSS_DEFEAT_DUR = 1.55;
  const TUT_END_DELAY = 1.45;

  const PLAYER_SPEED = 252;
  const PLAYER_DMG = [12, 15, 23];
  const WAVE_DMG = 12;
  const ULT_DMG = 58;
  const ULT_RADIUS = 540;

  const BOSS = {
    hp: 160,
    speed: 74,
    sweep: { windup: 0.95, active: 0.14, recover: 0.55, radius: 258 },
    slam: { windup: 1.05, active: 0.12, recover: 0.64, radius: 172 },
    rain: { total: 2.6, radius: 118 },
    summon: { total: 1.25 },
  };
  const BOSS_SPREAD = 0.9;

  const HEART_SVG = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 27.8C16 27.8 3.2 20 3.2 11.3 3.2 7.1 6.4 4 10.4 4c2.4 0 4.5 1.1 6 3 1.5-1.9 3.6-3 6-3C26.4 4 29.6 7.1 29.6 11.3 29.6 20 16 27.8 16 27.8z"/></svg>';
  const STAR_SVG = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 2.4l4.2 8.5 9.4 1.4-6.8 6.6 1.6 9.4L16 23.8 7.6 28.3l1.6-9.4L2.4 12.3l9.4-1.4z"/></svg>';

  // --------------------------------------------------------------------- DOM
  const $ = (id) => document.getElementById(id);
  const ui = {
    stage: $('stage'),
    canvas: $('game'),
    hud: $('hud'),
    hearts: $('hearts'),
    combo: $('combo'),
    comboNum: $('combo-num'),
    pageLabel: $('page-label'),
    bossBar: $('boss-bar'),
    bossBreak: $('boss-break'),
    bossFill: $('boss-fill'),
    btnHudHelp: $('btn-hud-help'),
    btnHudSound: $('btn-hud-sound'),
    btnPause: $('btn-pause'),
    hint: $('hint-banner'),
    inkWrap: $('ink-wrap'),
    inkFill: $('ink-fill'),
    inkText: $('ink-text'),
    titleScreen: $('screen-title'),
    titleCanvas: $('title-canvas'),
    btnStart: $('btn-start'),
    btnTutorial: $('btn-tutorial'),
    btnHelp: $('btn-help'),
    btnTitleSound: $('btn-title-sound'),
    screenPause: $('screen-pause'),
    btnResume: $('btn-resume'),
    btnPauseHelp: $('btn-pause-help'),
    btnRestartChapter: $('btn-restart-chapter'),
    btnPauseTitle: $('btn-pause-title'),
    screenDefeat: $('screen-defeat'),
    btnRetry: $('btn-retry'),
    btnDefeatTitle: $('btn-defeat-title'),
    screenVictory: $('screen-victory'),
    victoryStars: $('victory-stars'),
    victoryStats: $('victory-stats'),
    btnPlayAgain: $('btn-play-again'),
    btnVictoryTitle: $('btn-victory-title'),
    screenTutDone: $('screen-tutdone'),
    btnTutGo: $('btn-tut-go'),
    btnTutAgain: $('btn-tut-again'),
    screenHelp: $('screen-help'),
    btnHelpClose: $('btn-help-close'),
    btnOpenVideo: $('btn-open-video'),
    btnHelpTutorial: $('btn-help-tutorial'),
    screenVideo: $('screen-video'),
    btnVideoClose: $('btn-video-close'),
    video: $('tutorial-video'),
    touchButtons: Array.from(document.querySelectorAll('[data-touch]')),
  };
  const ctx = ui.canvas.getContext('2d');
  const titleCtx = ui.titleCanvas.getContext('2d');

  // ------------------------------------------------------------------- state
  const G = {
    state: 'menu',
    paused: false,
    titleT: 0,
    titleLeaving: false,
    time: 0,
    mode: 'adventure',
    chapterIndex: 0,
    chapterData: PS.CHAPTERS[0],
    player: null,
    enemies: [],
    projectiles: [],
    particles: [],
    effects: [],
    floats: [],
    ghosts: [],
    tutorial: null,
    camX: 0,
    stateT: 0,
    flipT: 0,
    waveIndex: -1,
    nextWave: 0,
    lastWave: 0,
    introFast: false,
    boss: null,
    bossX: 0,
    banner: null,
    hitstop: 0,
    shake: 0,
    flash: 0,
    flashColor: '255,244,224',
    combo: 0,
    comboTimer: 0,
    run: { time: 0, deaths: 0, kills: 0, maxCombo: 0, tips: { dodge: false, ult: false, break: false } },
    readyNotified: false,
    playerDanger: false,
    victoryStars: 0,
  };

  const hudCache = {
    hp: -1, ink: -1, ready: null, combo: -1, bossVisible: null, bossHp: -1, bossBreak: null,
  };

  // input
  const keys = { left: false, right: false };
  const buffers = { attack: 0, dodge: 0, ult: 0 };
  let isTouch = false;
  let helpResumeOnClose = false;
  let hintVisible = false;
  let hintTimer = 0;
  let hintHideTimer = 0;

  // ---------------------------------------------------------------- tiny utils
  function isModalOpen() {
    return (
      !ui.screenPause.classList.contains('hidden') ||
      !ui.screenHelp.classList.contains('hidden') ||
      !ui.screenVideo.classList.contains('hidden') ||
      !ui.screenDefeat.classList.contains('hidden') ||
      !ui.screenVictory.classList.contains('hidden') ||
      !ui.screenTutDone.classList.contains('hidden')
    );
  }

  function isPausableState() {
    return ['intro', 'playing', 'bossIntro', 'intermission', 'chapterClear', 'tutorial'].includes(G.state);
  }

  function canAct() {
    return !G.paused && (G.state === 'playing' || G.state === 'tutorial');
  }

  function clearInputs() {
    keys.left = false;
    keys.right = false;
    buffers.attack = 0;
    buffers.dodge = 0;
    buffers.ult = 0;
  }

  function pushBuffer(name) {
    if (!canAct()) return;
    buffers[name] = name === 'attack' ? 0.46 : 0.24;
  }

  function showModal(el) {
    el.classList.remove('hidden');
    Sound.play('click');
  }

  function hideModal(el) {
    el.classList.add('hidden');
  }

  // ----------------------------------------------------------------- sound UI
  function updateSoundUI() {
    const on = Sound.isEnabled();
    ui.btnTitleSound.textContent = on ? '♪ 音效开' : '♪ 音效关';
    ui.btnHudSound.textContent = on ? '♪' : '×';
    ui.btnHudSound.setAttribute('aria-label', on ? '关闭音效' : '打开音效');
  }

  function syncTutorialBadge() {
    const small = ui.btnTutorial.querySelector('small');
    if (small) small.textContent = PS.store.tutorialDone ? '已毕业 · 随时再练' : '30 秒，包教包会';
  }

  function ensureMusicForState() {
    if (!Sound.isEnabled()) return;
    if (G.paused) return;
    if (G.state === 'menu') {
      Sound.playMusic('calm', 0.34);
      return;
    }
    if (!['playing', 'intro', 'bossIntro', 'intermission', 'bossDefeat', 'chapterClear'].includes(G.state)) {
      Sound.playMusic('calm', 0.34);
      return;
    }
    if (G.chapterIndex === 2) Sound.playMusic('boss', 0.43);
    else Sound.playMusic('battle', 0.38);
  }

  function toggleSound() {
    const next = !Sound.isEnabled();
    Sound.unlock();
    Sound.setEnabled(next);
    updateSoundUI();
    if (next) {
      ensureMusicForState();
      if (G.paused) Sound.pauseMusic();
    }
  }

  // -------------------------------------------------------------------- hints
  function showHint(html, duration = 0) {
    window.clearTimeout(hintTimer);
    window.clearTimeout(hintHideTimer);
    ui.hint.innerHTML = html;
    ui.hint.classList.remove('hidden', 'leaving');
    hintVisible = true;
    if (duration > 0) {
      hintTimer = window.setTimeout(() => hideHint(), duration);
    }
  }

  function hideHint() {
    if (!hintVisible) return;
    hintVisible = false;
    window.clearTimeout(hintTimer);
    ui.hint.classList.add('leaving');
    hintHideTimer = window.setTimeout(() => {
      ui.hint.classList.add('hidden');
      ui.hint.classList.remove('leaving');
    }, 220);
  }

  function hideHintNow() {
    window.clearTimeout(hintTimer);
    window.clearTimeout(hintHideTimer);
    hintVisible = false;
    ui.hint.classList.add('hidden');
    ui.hint.classList.remove('leaving');
  }

  function updateHintCount(n) {
    const el = ui.hint.querySelector('#hint-count');
    if (el) el.textContent = `${n} / 3`;
  }

  // -------------------------------------------------------------------- HUD
  function buildHearts() {
    ui.hearts.innerHTML = Array.from({ length: MAX_HP }, () => `<span class="heart">${HEART_SVG}</span>`).join('');
  }

  function setHudVisible(visible) {
    ui.hud.classList.toggle('hidden', !visible);
  }

  function showHud() {
    setHudVisible(true);
    ui.inkWrap.classList.remove('hidden');
    refreshTouchPlay();
  }

  function hideHud() {
    setHudVisible(false);
    document.body.classList.remove('touch-play');
  }

  function refreshTouchPlay() {
    const modal = isModalOpen();
    document.body.classList.toggle(
      'touch-play',
      isTouch && !ui.hud.classList.contains('hidden') && !G.paused && !modal
    );
  }

  function syncHud() {
    if (ui.hud.classList.contains('hidden') || !G.player) {
      refreshTouchPlay();
      return;
    }
    const p = G.player;

    if (p.hp !== hudCache.hp) {
      const nodes = ui.hearts.children;
      for (let i = 0; i < nodes.length; i++) {
        const lost = i >= p.hp;
        const wasLost = nodes[i].classList.contains('lost');
        nodes[i].classList.toggle('lost', lost);
        if (lost && !wasLost) {
          nodes[i].classList.remove('pop');
          void nodes[i].offsetWidth;
          nodes[i].classList.add('pop');
        }
      }
      ui.hearts.setAttribute('aria-label', `生命值：${p.hp} / ${MAX_HP}`);
      hudCache.hp = p.hp;
    }

    const ink = Math.round(p.ink);
    if (ink !== hudCache.ink) {
      ui.inkFill.style.width = `${clamp(ink, 0, 100)}%`;
      hudCache.ink = ink;
    }
    const ready = ink >= MAX_INK;
    if (ready !== hudCache.ready) {
      ui.inkWrap.classList.toggle('ready', ready);
      if (ready) ui.inkText.innerHTML = '<kbd>L</kbd> 墨影斩，就绪！';
      else ui.inkText.textContent = '斩击积攒';
      ui.touchButtons.forEach((b) => {
        if (b.dataset.touch === 'ult') b.classList.toggle('ready', ready);
      });
      hudCache.ready = ready;
    }

    const showCombo = G.combo >= 2 && G.comboTimer > 0 && G.state === 'playing';
    ui.combo.classList.toggle('hidden', !showCombo);
    if (showCombo) {
      if (G.combo !== hudCache.combo) {
        ui.comboNum.textContent = String(G.combo);
        ui.combo.classList.remove('pulse');
        void ui.combo.offsetWidth;
        ui.combo.classList.add('pulse');
        hudCache.combo = G.combo;
      }
    } else if (hudCache.combo !== -1) {
      hudCache.combo = -1;
    }

    const boss = G.boss;
    const bossVisible = !!(boss && !boss.dead);
    if (bossVisible !== hudCache.bossVisible) {
      ui.bossBar.classList.toggle('hidden', !bossVisible);
      ui.hud.classList.toggle('boss-on', bossVisible);
      hudCache.bossVisible = bossVisible;
      hudCache.bossBreak = null;
    }
    if (bossVisible) {
      const pct = Math.max(0, Math.round((boss.hp / boss.maxHp) * 1000) / 10);
      if (pct !== hudCache.bossHp) {
        ui.bossFill.style.width = `${pct}%`;
        hudCache.bossHp = pct;
      }
      const breaking = boss.breakT > 0;
      if (breaking !== hudCache.bossBreak) {
        ui.bossBreak.classList.toggle('hidden', !breaking);
        hudCache.bossBreak = breaking;
      }
    }

    refreshTouchPlay();
  }

  function updatePageLabel(text) {
    ui.pageLabel.textContent = text;
  }

  // ----------------------------------------------------------------- flow: menu
  function leaveTitle() {
    if (G.titleLeaving) return false;
    G.titleLeaving = true;
    ui.titleScreen.classList.add('leaving');
    window.setTimeout(() => {
      ui.titleScreen.classList.add('hidden');
      ui.titleScreen.classList.remove('leaving');
      G.titleLeaving = false;
    }, 320);
    return true;
  }

  function resetScreens() {
    [ui.screenPause, ui.screenDefeat, ui.screenVictory, ui.screenTutDone, ui.screenHelp, ui.screenVideo].forEach(
      (el) => el.classList.add('hidden')
    );
    if (ui.video) {
      try {
        ui.video.pause();
      } catch (err) {
        /* ignore */
      }
    }
  }

  function startAdventure() {
    if (G.titleLeaving) return;
    leaveTitle();
    resetScreens();
    G.mode = 'adventure';
    G.run = { time: 0, deaths: 0, kills: 0, maxCombo: 0, tips: { dodge: false, ult: false, break: false } };
    clearInputs();
    showHud();
    Sound.unlock();
    Sound.play('start');
    startChapter(0, { ink: 0 });
  }

  function startTutorial() {
    if (G.titleLeaving) return;
    leaveTitle();
    resetScreens();
    G.mode = 'tutorial';
    G.paused = false;
    G.chapterIndex = 0;
    G.chapterData = PS.CHAPTERS[0];
    G.player = createPlayer();
    G.player.x = 360;
    G.enemies = [];
    G.projectiles = [];
    G.particles = [];
    G.effects = [];
    G.floats = [];
    G.ghosts = [];
    G.boss = null;
    G.camX = 0;
    G.time = 0;
    G.state = 'tutorial';
    G.stateT = 0;
    G.flipT = 0;
    G.waveIndex = -1;
    G.banner = null;
    G.hitstop = 0;
    G.shake = 0;
    G.flash = 0;
    G.combo = 0;
    G.comboTimer = 0;
    G.readyNotified = false;
    G.playerDanger = false;
    G.run.tips = { dodge: false, ult: false, break: false };
    G.tutorial = {
      step: 0,
      stepT: 0,
      hits: 0,
      dummy: { x: 790, y: GROUND, hitRadius: 48, wobble: 0, flash: 0 },
      dangerActive: false,
      dangerT: 0,
      dangerMax: 1.0,
      dangerX: 0,
      nextDanger: 0.7,
    };
    clearInputs();
    showHud();
    hideHintNow();
    updatePageLabel('三招课堂 · 30 秒包会');
    hideHintNow();
    setTutorialStep(0);
    Sound.unlock();
    Sound.play('start');
    Sound.playMusic('calm', 0.4);
  }

  function returnToTitle() {
    G.state = 'menu';
    G.paused = false;
    G.player = createPlayer();
    G.mode = 'adventure';
    G.enemies = [];
    G.projectiles = [];
    G.particles = [];
    G.effects = [];
    G.floats = [];
    G.ghosts = [];
    G.boss = null;
    G.tutorial = null;
    G.banner = null;
    G.titleLeaving = false;
    G.introFast = false;
    resetScreens();
    hideHud();
    hideHintNow();
    ui.titleScreen.classList.remove('hidden', 'leaving');
    clearInputs();
    syncTutorialBadge();
    updateSoundUI();
    Sound.playMusic('calm', 0.34);
    refreshTouchPlay();
  }

  // -------------------------------------------------------------- flow: chapter
  function startChapter(index, opts = {}) {
    const safeIndex = clamp(index, 0, PS.CHAPTERS.length - 1);
    const ch = PS.CHAPTERS[safeIndex];
    G.chapterIndex = safeIndex;
    G.chapterData = ch;
    G.player = createPlayer();
    G.player.x = 300;
    G.player.ink = clamp(opts.ink || 0, 0, MAX_INK);
    G.readyNotified = G.player.ink >= MAX_INK;
    G.enemies = [];
    G.projectiles = [];
    G.particles = [];
    G.effects = [];
    G.floats = [];
    G.ghosts = [];
    G.boss = null;
    G.bossX = 0;
    G.waveIndex = -1;
    G.nextWave = opts.startWave !== undefined ? clamp(opts.startWave, 0, ch.waves.length - 1) : 0;
    G.lastWave = G.nextWave;
    G.introFast = !!opts.fastIntro;
    G.camX = 0;
    G.time = 0;
    G.state = 'intro';
    G.stateT = 0;
    G.flipT = 0.55;
    G.banner = null;
    G.hitstop = 0;
    G.shake = 0;
    G.flash = 0;
    G.combo = 0;
    G.comboTimer = 0;
    G.playerDanger = false;
    G.tutorial = null;
    hudCache.hp = -1;
    hudCache.ink = -1;
    hudCache.ready = null;
    hudCache.combo = -1;
    hudCache.bossVisible = null;
    clearInputs();
    G.paused = false;
    resetScreens();
    hideHintNow();
    setHudVisible(false);
    refreshTouchPlay();
    updatePageLabel(`${ch.page} · ${ch.title}`);
    ensureMusicForState();
    Sound.unlock();
    Sound.play('page');
  }

  function spawnWave(index) {
    const ch = G.chapterData;
    const cfg = ch.waves[index];
    if (!cfg) return;
    G.banner = null;
    G.waveIndex = index;
    G.lastWave = index;
    G.nextWave = index;
    G.hitstop = 0;
    G.playerDanger = false;
    clearInputs();

    if (cfg.boss) {
      spawnBossWave();
      return;
    }

    const types = [];
    for (const group of cfg.enemies) {
      for (let i = 0; i < group.count; i++) types.push(group.type);
    }
    let rightCount = 0;
    let leftCount = 0;
    const p = G.player;
    types.forEach((type, i) => {
      const side = cfg.side === 'both' ? (i % 2 === 0 ? 'right' : 'left') : 'right';
      let x;
      if (side === 'left') x = G.camX + 86 + (leftCount++ % 3) * 68;
      else x = G.camX + W - 94 - (rightCount++ % 3) * 72;
      x = clamp(x, 80, WORLD_W - 80);
      if (Math.abs(x - p.x) < 130) {
        x = clamp(x + (x < p.x ? -150 : 150), 80, WORLD_W - 80);
      }
      const e = makeEnemy(type, x);
      if (type === 'crane') e.y = GROUND - 142 - rand(0, 18);
      e.dir = p.x >= e.x ? 1 : -1;
      G.enemies.push(e);
      burstInk(e.x, GROUND - (type === 'crane' ? 120 : 34), 14, 'spawn');
    });

    G.state = 'playing';
    G.stateT = 0;
    Sound.play('page');
  }

  function spawnBossWave() {
    const p = G.player;
    const bx = clamp(G.camX + W - 330, 700, WORLD_W - 180);
    const boss = makeEnemy('boss', bx);
    boss.y = GROUND;
    boss.dir = p.x >= boss.x ? 1 : -1;
    boss.scale = 1;
    G.boss = boss;
    G.bossX = boss.x;
    G.state = 'bossIntro';
    G.stateT = 0;
    G.banner = null;
    G.playerDanger = false;
    hideHud();
    G.enemies.push(boss);
    burstInk(boss.x, GROUND - 80, 46, 'spawn');
    hideHint();
    Sound.play('bossWarn');
    Sound.playMusic('boss', 0.43);
  }

  function startChapterClear() {
    if (G.state === 'chapterClear' || G.state === 'victory') return;
    G.state = 'chapterClear';
    G.stateT = 0;
    G.playerDanger = false;
    G.player.invincible = 3;
    G.player.state = 'idle';
    G.player.stateT = 0;
    hideHud();
    G.combo = 0;
    G.comboTimer = 0;
    hideHintNow();
    hideHint();
    Sound.play('page');
  }

  function finishRun() {
    G.state = 'victory';
    G.stateT = 0;
    G.playerDanger = false;
    hideHintNow();
    const stars = G.run.deaths === 0 ? 3 : G.run.deaths <= 1 ? 2 : 1;
    G.victoryStars = stars;
    const best = PS.store.best;
    const better =
      !best ||
      stars > best.stars ||
      (stars === best.stars && Math.floor(G.run.time) < (best.time || 99999));
    if (better) {
      PS.store.best = {
        stars,
        time: Math.floor(G.run.time),
        deaths: G.run.deaths,
        maxCombo: G.run.maxCombo,
      };
      PS.writeSave();
    }
    ui.victoryStars.innerHTML = [0, 1, 2]
      .map((i) => `<div class="victory-star${i < stars ? '' : ' dim'}">${STAR_SVG}</div>`)
      .join('');
    ui.victoryStats.innerHTML = `
      <div class="stat-card"><b>${fmtTime(G.run.time)}</b><span>总用时</span></div>
      <div class="stat-card"><b>×${G.run.maxCombo}</b><span>最高连斩</span></div>
      <div class="stat-card"><b>${G.run.deaths}</b><span>摔倒次数</span></div>
    `;
    const eyebrow = ui.screenVictory.querySelector('.panel-eyebrow');
    if (eyebrow) eyebrow.textContent = better ? '三页都合上啦 · 新纪录！' : '三页都合上啦';

    G.enemies = [];
    G.projectiles = [];
    G.particles = [];
    G.effects = [];
    G.floats = [];
    G.boss = null;
    G.flash = 0;
    hideHud();
    clearInputs();
    showModal(ui.screenVictory);
    Sound.play('victory');
    Sound.playMusic('calm', 0.28);
    refreshTouchPlay();
  }

  function showDefeat() {
    if (G.state === 'dead') return;
    G.state = 'dead';
    G.stateT = 0;
    G.playerDanger = false;
    hideHintNow();
    hideHud();
    clearInputs();
    showModal(ui.screenDefeat);
    Sound.play('defeat');
    Sound.playMusic('calm', 0.22);
    refreshTouchPlay();
  }

  function retryChapter() {
    hideModal(ui.screenDefeat);
    hideModal(ui.screenPause);
    G.paused = false;
    Sound.resumeMusic();
    Sound.play('click');
    startChapter(G.chapterIndex, { ink: 0, startWave: G.lastWave, fastIntro: true });
  }

  // --------------------------------------------------------------- pause / help
  function pauseGame(showScreen = true) {
    if (G.paused) return;
    if (!isPausableState()) return;
    G.paused = true;
    clearInputs();
    if (showScreen) ui.screenPause.classList.remove('hidden');
    Sound.pauseMusic();
    refreshTouchPlay();
  }

  function resumeGame() {
    if (!G.paused) return;
    G.paused = false;
    hideModal(ui.screenPause);
    hideModal(ui.screenHelp);
    Sound.resumeMusic();
    clearInputs();
    refreshTouchPlay();
  }

  function openHelp() {
    const inGame = isPausableState() && !G.paused;
    if (inGame) {
      pauseGame(false);
      helpResumeOnClose = true;
    } else {
      helpResumeOnClose = false;
    }
    ui.btnHelpTutorial.classList.toggle('hidden', G.state !== 'menu' || inGame);
    ui.screenHelp.classList.remove('hidden');
    Sound.play('click');
    refreshTouchPlay();
  }

  function closeHelp() {
    hideModal(ui.screenHelp);
    hideModal(ui.screenVideo);
    try {
      ui.video.pause();
    } catch (err) {
      /* ignore */
    }
    if (helpResumeOnClose) {
      helpResumeOnClose = false;
      G.paused = false;
      Sound.resumeMusic();
      clearInputs();
    }
    Sound.play('click');
    refreshTouchPlay();
  }

  function openVideo() {
    ui.screenVideo.classList.remove('hidden');
    Sound.pauseMusic();
    try {
      ui.video.currentTime = 0;
      const promise = ui.video.play();
      if (promise && promise.catch) promise.catch(() => {});
    } catch (err) {
      /* the video can still be started with its own play button */
    }
    refreshTouchPlay();
  }

  function closeVideo() {
    hideModal(ui.screenVideo);
    try {
      ui.video.pause();
    } catch (err) {
      /* ignore */
    }
    if (!G.paused) Sound.resumeMusic();
    Sound.play('click');
    refreshTouchPlay();
  }

  function togglePauseByKey() {
    if (G.paused) {
      resumeGame();
      return;
    }
    if (isPausableState()) pauseGame(true);
  }

  // ------------------------------------------------------------- JSON entities
  function createPlayer() {
    return {
      type: 'player',
      x: 300,
      y: GROUND,
      dir: 1,
      scale: 1,
      hp: MAX_HP,
      ink: 0,
      state: 'idle',
      stateT: 0,
      attackStage: 1,
      attackDur: 0.3,
      attackHit: false,
      hitTime: 0.09,
      hitSet: new Set(),
      chain: 0,
      chainTimer: 0,
      invincible: 0,
      runT: 0,
      walk: false,
      dodgeCd: 0,
      dodgeDir: 1,
      lungeFromX: 0,
      lungeToX: 0,
      lungeDone: false,
      justDodged: false,
      justUlt: false,
      hurtVx: 0,
      bobSeed: rand(0, 1),
      dead: false,
    };
  }

  function makeEnemy(type, x) {
    const e = {
      type,
      x: clamp(x, 80, WORLD_W - 80),
      y: GROUND,
      groundY: GROUND,
      dir: -1,
      scale: 1,
      hp: 34,
      maxHp: 34,
      phase: 'idle',
      pt: 0,
      windup: 0.55,
      recover: 0.3,
      cooldown: rand(0.35, 0.85),
      speed: 76,
      hitRadius: 44,
      seed: rand(0, 100),
      hurtT: 0,
      dead: false,
      deadT: 0,
      aimX: 0,
      aimY: 0,
      stage: 1,
      action: 'idle',
      breakT: 0,
      weaponAngle: -0.85,
      attackCount: 0,
      summon1: false,
      summon2: false,
      summoned: false,
      summonType: 0,
      rainCasts: [],
      targetX: 0,
      hitDone: false,
    };
    if (type === 'inkling') {
      e.hp = e.maxHp = 34;
      e.speed = 76;
      e.hitRadius = 44;
    } else if (type === 'crane') {
      e.hp = e.maxHp = 30;
      e.y = GROUND - 142;
      e.speed = 102;
      e.hitRadius = 48;
      e.cooldown = rand(0.9, 1.6);
    } else if (type === 'boss') {
      e.hp = e.maxHp = BOSS.hp;
      e.hitRadius = 118;
      e.speed = BOSS.speed;
      e.dir = -1;
      e.cooldown = 1.0;
      e.phase = 'boss';
    }
    return e;
  }

  function findNearestTarget(maxDist) {
    const p = G.player;
    if (!p) return null;
    let best = null;
    let bestDist = maxDist;
    for (const e of G.enemies) {
      if (e.dead) continue;
      const d = Math.abs(e.x - p.x);
      if (d < bestDist) {
        best = e;
        bestDist = d;
      }
    }
    if (G.state === 'tutorial' && G.tutorial) {
      const d = G.tutorial.dummy;
      const dist = Math.abs(d.x - p.x);
      if (dist < bestDist) {
        best = d;
        bestDist = dist;
      }
    }
    return best;
  }

  // ------------------------------------------------------------- world effects
  function addInk(amount, silent = false) {
    const p = G.player;
    if (!p || p.dead) return;
    const before = p.ink;
    p.ink = clamp(p.ink + amount, 0, MAX_INK);
    if (
      !silent &&
      G.mode === 'adventure' &&
      before < MAX_INK &&
      p.ink >= MAX_INK &&
      !G.readyNotified
    ) {
      G.readyNotified = true;
      Sound.play('ready');
      if (G.state === 'playing') {
        showHint('墨气满啦！按 <kbd>L</kbd> 放【墨影斩】！', 2800);
      }
    }
    if (p.ink < MAX_INK) G.readyNotified = false;
  }

  function gainCombo() {
    if (G.mode !== 'adventure') return;
    G.combo += 1;
    G.comboTimer = 1.55;
    if (G.combo > G.run.maxCombo) G.run.maxCombo = G.combo;
  }

  function addFloat(x, y, text, color = '#fff3df', size = 26, opts = {}) {
    G.floats.push({
      x,
      y,
      text,
      color,
      size,
      vx: opts.vx !== undefined ? opts.vx : rand(-8, 8),
      vy: opts.vy !== undefined ? opts.vy : -52,
      life: opts.life || 0.9,
      maxLife: opts.life || 0.9,
      gravity: opts.gravity !== undefined ? opts.gravity : 40,
    });
    if (G.floats.length > 30) G.floats.shift();
  }

  function addParticles(x, y, count, opts = {}) {
    const kind = opts.kind || 'ink';
    const dir = opts.dir || 0;
    const area = opts.area || 1;
    for (let i = 0; i < count; i++) {
      if (G.particles.length > 620) G.particles.shift();
      const a = rand(0, TAU);
      const speed =
        kind === 'hit' ? rand(110, 420) : kind === 'dust' ? rand(20, 90) : rand(50, 340) * (opts.power || 1);
      const colors =
        kind === 'hit'
          ? ['#fff5e2', '#ffe0a8', '#ff8e5e', '#e24d2f']
          : kind === 'dust'
            ? ['#ffe9c9', '#ffcf8f', '#fff6e5']
            : kind === 'gold'
              ? ['#ffd37a', '#ffb84e', '#fff0c2']
              : kind === 'ink'
                ? ['#2a252e', '#17141b', '#3e3038', '#b33b25']
                : ['#2a252e', '#17141b', '#4b3c39', '#d4512f'];
      const color = colors[Math.floor(rand(0, colors.length))];
      const maxLife = kind === 'dust' ? rand(0.35, 0.65) : rand(0.35, 0.82);
      const shape = kind === 'ink' || kind === 'spawn' ? (i % 4 === 0 ? 'shard' : i % 7 === 0 ? 'ring' : 'dot') : 'dot';
      G.particles.push({
        x: x + rand(-18, 18) * area,
        y: y + rand(-22, 22) * area,
        vx: Math.cos(a) * speed + dir * 70,
        vy: Math.sin(a) * speed - rand(20, 150),
        life: maxLife,
        maxLife,
        size: kind === 'dust' ? rand(3, 7) : kind === 'spawn' ? rand(3, 10) : rand(2.2, 7.5),
        color,
        gravity: kind === 'dust' ? -35 : rand(520, 900),
        shape,
        rot: rand(0, TAU),
        vr: rand(-9, 9),
        drag: kind === 'hit' ? 0.976 : 0.985,
      });
    }
  }

  function burstInk(x, y, count, kind = 'spawn', power = 1) {
    addParticles(x, y, count, { kind, power, area: kind === 'spawn' ? 1.3 : 1 });
  }

  function addDamageFloat(x, y, amount, isBoss, breaking) {
    addFloat(x, y, String(amount), breaking ? '#ffe08a' : isBoss ? '#ffe8ba' : '#fff3df', isBoss ? 31 : 24, {
      vy: -62,
      life: 0.82,
    });
  }

  // ------------------------------------------------------------- attack / hit
  function startAttack(p) {
    const target = findNearestTarget(330);
    if (target) p.dir = sign(target.x - p.x) || p.dir;
    else if (keys.left && !keys.right) p.dir = -1;
    else if (keys.right && !keys.left) p.dir = 1;

    const stage = p.chainTimer > 0 ? (p.chain === 3 ? 1 : p.chain + 1) : 1;
    const durations = [0.3, 0.31, 0.43];
    const hitTimes = [0.085, 0.095, 0.13];
    p.chain = stage;
    p.chainTimer = 0;
    p.state = 'attack';
    p.stateT = 0;
    p.attackStage = stage;
    p.attackDur = durations[stage - 1];
    p.hitTime = hitTimes[stage - 1];
    p.attackHit = false;
    p.hitSet = new Set();
    p.lungeFromX = p.x;
    p.lungeToX = p.x;
    p.lungeDone = false;

    if (target) {
      const dir = sign(target.x - p.x) || p.dir;
      p.dir = dir;
      const stop = target.x - dir * (target.hitRadius + 68);
      const delta = clamp(stop - p.x, -190, 190);
      p.lungeToX = clamp(p.x + delta, 60, WORLD_W - 60);
    }
    buffers.attack = 0;
    Sound.play(`slash${stage}`);
    G.effects.push({
      type: 'slash',
      x: p.x + (stage === 3 ? 0 : p.dir * 70),
      y: GROUND - 68,
      stage,
      dir: p.dir,
      life: stage === 3 ? 0.34 : 0.24,
      maxLife: stage === 3 ? 0.34 : 0.24,
    });
  }

  function resolveAttack(p) {
    p.attackHit = true;
    const stage = p.attackStage;
    const dir = p.dir;
    const reachFront = stage === 1 ? 128 : stage === 2 ? 146 : 200;
    const hitRadius = stage === 3 ? 205 : reachFront;

    // enemies
    for (const e of G.enemies) {
      if (e.dead) continue;
      const dx = Math.abs(e.x - p.x);
      let hit = false;
      if (stage === 3) {
        hit = dx <= e.hitRadius + hitRadius;
      } else {
        hit = dx <= e.hitRadius + reachFront && (e.x - p.x) * dir >= -e.hitRadius * 0.85;
      }
      if (hit) {
        applyDamage(e, PLAYER_DMG[stage - 1], {
          knock: stage === 3 ? 92 : 42,
          dir: sign(e.x - p.x) || dir,
          stage,
        });
        p.hitSet.add(e);
      }
    }

    // training dummy
    if (G.state === 'tutorial' && G.tutorial) {
      const d = G.tutorial.dummy;
      const dx = Math.abs(d.x - p.x);
      let hit = false;
      if (stage === 3) hit = dx <= d.hitRadius + hitRadius;
      else hit = dx <= d.hitRadius + reachFront && (d.x - p.x) * dir >= -d.hitRadius * 0.85;
      if (hit) hitDummy(p, stage);
    }

    // deflect flying ink
    const deflectReach = stage === 3 ? 215 : 175;
    for (const pr of G.projectiles) {
      if (pr.dead || pr.from !== 'enemy') continue;
      if (Math.abs(pr.x - p.x) <= deflectReach && pr.y > GROUND - 260) {
        pr.dead = true;
        addParticles(pr.x, pr.y, 10, { kind: 'hit' });
        addFloat(pr.x, pr.y - 20, '弹开！', '#ffe3a1', 22, { life: 0.65, vy: -46 });
        Sound.play('deflect');
        addInk(3);
      }
    }

    if (stage === 3) {
      G.projectiles.push({
        type: 'wave',
        from: 'player',
        x: p.x + dir * 52,
        y: GROUND - 72,
        vx: dir * 660,
        dir,
        life: 0.56,
        maxLife: 0.56,
        radius: 40,
        hitSet: new Set(),
        dead: false,
      });
      G.shake = Math.max(G.shake, 5);
    }
  }

  function applyDamage(e, amount, opts = {}) {
    if (!e || e.dead || e.hp <= 0) return;
    const isBoss = e.type === 'boss';
    let dmg = amount;
    if (isBoss) dmg = Math.round(amount * (e.breakT > 0 ? 1.45 : 1));
    e.hp = Math.max(0, e.hp - dmg);
    e.hurtT = isBoss ? 0.16 : 0.14;
    if (!isBoss) {
      e.x = clamp(e.x + (opts.knock || 32) * (opts.dir || 1), 70, WORLD_W - 70);
    }
    G.hitstop = Math.max(G.hitstop, isBoss ? 0.065 : 0.045);
    G.shake = Math.max(G.shake, isBoss ? 8 : 4.2);
    Sound.play(isBoss ? 'heavyHit' : 'hit');
    const fy = GROUND - (isBoss ? 250 : e.type === 'crane' ? 152 : 104);
    addDamageFloat(e.x + rand(-14, 14), fy + rand(-8, 8), dmg, isBoss, isBoss && e.breakT > 0);
    addParticles(e.x, GROUND - (isBoss ? 120 : e.type === 'crane' ? 125 : 50), isBoss ? 18 : 9, {
      kind: 'hit',
      dir: opts.dir || 1,
    });
    gainCombo();
    addInk(5);
    if (e.hp <= 0) killEnemy(e);
  }

  function killEnemy(e) {
    if (e.dead) return;
    const isBoss = e.type === 'boss';
    e.dead = true;
    e.deadT = 0;
    e.hp = 0;
    G.run.kills += 1;
    G.shake = Math.max(G.shake, isBoss ? 24 : 7);
    Sound.play(isBoss ? 'ult' : 'kill');
    burstInk(e.x, GROUND - (isBoss ? 95 : e.type === 'crane' ? 110 : 48), isBoss ? 110 : 30, isBoss ? 'gold' : 'ink', isBoss ? 1.8 : 1.1);
    if (isBoss) {
      if (G.player) {
        G.player.state = 'idle';
        G.player.stateT = 0;
        G.player.attackHit = false;
      }
      G.flash = 0.62;
      G.flashColor = '255,236,204';
      G.boss = null;
      G.bossX = e.x;
      G.state = 'bossDefeat';
      G.stateT = 0;
      G.playerDanger = false;
      hideHintNow();
      hideHud();
      for (const other of G.enemies) {
        if (other !== e && !other.dead) {
          other.dead = true;
          other.deadT = 0.2;
          other.hp = 0;
          burstInk(other.x, GROUND - 40, 16, 'ink', 0.8);
        }
      }
    } else {
      addInk(8);
      addFloat(e.x, GROUND - 140, '墨怪退散', '#ffe3b3', 22, { life: 0.75, vy: -52 });
    }
  }

  function damages(dx, radius) {
    return Math.abs(dx) <= radius;
  }

  function damagePlayer(amount, sourceX) {
    const p = G.player;
    if (!p || p.dead) return;
    if (p.invincible > 0) return;
    if (p.state === 'dodge' || p.state === 'ult') return;
    if (['dying', 'dead', 'victory', 'chapterClear', 'bossDefeat'].includes(G.state)) return;

    p.hp = Math.max(0, p.hp - amount);
    p.invincible = 1.25;
    p.state = 'hurt';
    p.stateT = 0;
    p.hurtVx = (sourceX !== undefined ? sign(p.x - sourceX) || 1 : -p.dir) * 420;
    p.attackHit = false;
    G.combo = 0;
    G.comboTimer = 0;
    G.hitstop = Math.max(G.hitstop, 0.03);
    G.shake = Math.max(G.shake, 14);
    G.flash = 0.36;
    G.flashColor = '213,63,42';
    Sound.play('hurt');
    addParticles(p.x, GROUND - 70, 16, { kind: 'hit', dir: -p.hurtVx / 420 });
    addFloat(p.x, GROUND - 150, '-1', '#ffe3a1', 30, { life: 0.8, vy: -72 });
    if (p.hp <= 0) {
      p.dead = true;
      p.state = 'hurt';
      p.stateT = 0;
      G.state = 'dying';
      G.stateT = 0;
      G.run.deaths += 1;
      G.playerDanger = false;
      hideHintNow();
      Sound.play('defeat');
    }
  }

  // --------------------------------------------------------------- tutorial
  function setTutorialStep(n) {
    const tut = G.tutorial;
    if (!tut) return;
    tut.step = n;
    tut.stepT = 0;
    if (n >= 3) {
      tut.dangerActive = false;
      tut.dangerT = 0;
    }
    if (n === 0) {
      showHint('按住 <kbd>D</kbd> 或点 <kbd>▶</kbd>，走到木人桩旁边', 0);
    } else if (n === 1) {
      tut.hits = 0;
      showHint('连按 <kbd>J</kbd> 或点【斩】斩击 3 次 <span id="hint-count">0 / 3</span>', 0);
    } else if (n === 2) {
      tut.dangerActive = false;
      tut.dangerT = 0;
      tut.nextDanger = 0.65;
      tut.dangerX = clamp(G.player.x, 130, 1060);
      showHint('看到红圈亮起，按 <kbd>K</kbd> 或点【闪】闪开！', 0);
    } else if (n === 3) {
      G.player.ink = MAX_INK;
      G.readyNotified = true;
      Sound.play('ready');
      showHint('墨气满啦！按 <kbd>L</kbd> 或点【绝】放【墨影斩】！', 0);
    } else if (n === 4) {
      // the level is complete; hide the hint after a moment in updateTutorial
      hideHintNow();
    }
  }

  function hitDummy(p, stage) {
    const tut = G.tutorial;
    if (!tut) return;
    tut.dummy.flash = 0.22;
    tut.dummy.wobble = (stage === 3 ? 0.15 : 0.1) * sign(tut.dummy.x - p.x || 1);
    G.hitstop = Math.max(G.hitstop, 0.035);
    G.shake = Math.max(G.shake, 3);
    Sound.play('hit');
    addParticles(tut.dummy.x, GROUND - 90, 8, { kind: 'hit', dir: -p.dir });
    addFloat(tut.dummy.x + rand(-12, 12), GROUND - 185, '咚！', '#fff3df', 22, { life: 0.6, vy: -48 });
    if (tut.step === 1) {
      tut.hits += 1;
      addInk(8, true);
      updateHintCount(Math.min(3, tut.hits));
      if (tut.hits >= 3) {
        setTutorialStep(2);
      }
    }
  }

  function completeTutorial() {
    if (G.state !== 'tutorial') return;
    G.state = 'tutDone';
    G.stateT = 0;
    G.paused = false;
    G.player.ink = 0;
    G.playerDanger = false;
    PS.store.tutorialDone = true;
    PS.writeSave();
    syncTutorialBadge();
    hideHintNow();
    hideHud();
    clearInputs();
    updatePageLabel('三招课堂 · 毕业啦');
    ui.screenTutDone.classList.remove('hidden');
    Sound.play('tutDone');
    Sound.playMusic('calm', 0.3);
    refreshTouchPlay();
  }

  function updateTutorial(dt) {
    const p = G.player;
    const tut = G.tutorial;
    if (!p || !tut) return;

    G.run.time += dt;
    updatePlayer(dt, true);
    if (G.state !== 'tutorial') return;

    const d = tut.dummy;
    d.wobble += (0 - d.wobble) * Math.min(1, dt * 10);
    d.flash = Math.max(0, d.flash - dt * 3.4);

    tut.stepT += dt;
    if (tut.step === 0) {
      G.playerDanger = false;
      if (p.x >= 560) setTutorialStep(1);
    } else if (tut.step === 1) {
      G.playerDanger = false;
    } else if (tut.step === 2) {
      if (!tut.dangerActive) {
        tut.nextDanger -= dt;
        if (tut.nextDanger <= 0) {
          tut.dangerActive = true;
          tut.dangerT = tut.dangerMax;
          tut.dangerX = clamp(p.x, 130, 1060);
          Sound.play('warn');
        }
      } else {
        tut.dangerT -= dt;
        if (p.justDodged) {
          addFloat(p.x, GROUND - 135, '好身法！', '#ffe3a1', 26, { life: 0.8, vy: -52 });
          Sound.play('step');
          setTutorialStep(3);
          G.playerDanger = false;
        } else if (tut.dangerT <= 0) {
          tut.dangerActive = false;
          tut.nextDanger = 0.7;
        }
      }
      if (tut.step === 2) {
        G.playerDanger =
          tut.dangerActive &&
          p.invincible <= 0.2 &&
          p.state !== 'dodge' &&
          p.state !== 'hurt' &&
          Math.abs(p.x - tut.dangerX) <= 132;
      }
    } else if (tut.step === 3) {
      G.playerDanger = false;
      if (p.justUlt) {
        Sound.play('step');
        setTutorialStep(4);
      }
    } else if (tut.step === 4) {
      G.playerDanger = false;
      if (tut.stepT > TUT_END_DELAY && p.state !== 'ult') {
        completeTutorial();
        return;
      }
    }

    updateCommon(dt);
    updateCamera(dt);
  }

  // ------------------------------------------------------------- player update
  function consumeAction() {
    const p = G.player;
    if (!p) return false;

    if (buffers.ult > 0 && p.ink >= MAX_INK) {
      startUlt(p);
      return true;
    }
    if (buffers.ult > 0) {
      buffers.ult = 0;
    }
    if (buffers.dodge > 0) {
      startDodge(p);
      return true;
    }
    if (buffers.attack > 0) {
      startAttack(p);
      return true;
    }
    return false;
  }

  function startDodge(p) {
    if (p.dodgeCd > 0) return false;
    let dir;
    if (keys.left && !keys.right) dir = -1;
    else if (keys.right && !keys.left) dir = 1;
    else dir = -sign(p.dir || 1);
    const target = findNearestTarget(330);
    if (target && !(keys.left || keys.right)) dir = -sign(target.x - p.x) || dir;
    p.state = 'dodge';
    p.stateT = 0;
    p.dodgeDir = dir;
    p.dodgeCd = 0.34;
    p.invincible = Math.max(p.invincible, 0.36);
    p.justDodged = true;
    buffers.dodge = 0;
    Sound.play('dodge');
  }

  function startUlt(p) {
    p.state = 'ult';
    p.stateT = 0;
    p.justUlt = true;
    p.attackHit = false;
    p.ultHit = false;
    p.invincible = Math.max(p.invincible, 1.35);
    p.ink = 0;
    G.readyNotified = false;
    buffers.ult = 0;
    p.dir = (() => {
      const target = findNearestTarget(700);
      return target ? sign(target.x - p.x) || p.dir : p.dir;
    })();
    G.flash = 0.42;
    G.flashColor = '255,224,176';
    G.shake = Math.max(G.shake, 16);
    G.effects.push({
      type: 'ult',
      x: p.x,
      y: GROUND,
      dir: p.dir,
      life: 1.15,
      maxLife: 1.15,
    });
    Sound.play('ult');
    addFloat(p.x, GROUND - 170, '墨影斩！', '#ffe3a1', 40, { life: 1.0, vy: -42 });
  }

  function resolveUlt(p) {
    if (p.ultHit) return;
    p.ultHit = true;
    G.hitstop = Math.max(G.hitstop, 0.08);
    G.shake = Math.max(G.shake, 18);
    for (const e of G.enemies) {
      if (e.dead) continue;
      if (Math.abs(e.x - p.x) <= ULT_RADIUS) {
        applyDamage(e, ULT_DMG, { knock: 110, dir: sign(e.x - p.x) || p.dir, stage: 0 });
      }
    }
    for (const pr of G.projectiles) {
      if (pr.from === 'enemy' && !pr.dead) {
        pr.dead = true;
        addParticles(pr.x, pr.y, 6, { kind: 'hit' });
      }
    }
    addParticles(p.x, GROUND - 70, 34, { kind: 'gold', power: 1.6, area: 1.4 });
    if (G.state === 'tutorial' && G.tutorial) {
      const d = G.tutorial.dummy;
      if (Math.abs(d.x - p.x) <= ULT_RADIUS) {
        d.flash = 0.3;
        d.wobble = 0.17 * (sign(d.x - p.x) || 1);
        addParticles(d.x, GROUND - 90, 18, { kind: 'gold', power: 1.3, area: 1.1 });
      }
    }
  }

  function updatePlayer(dt, allowInput = true) {
    const p = G.player;
    if (!p) return;

    p.justDodged = false;
    p.justUlt = false;
    p.invincible = Math.max(0, p.invincible - dt);
    p.chainTimer = Math.max(0, p.chainTimer - dt);
    p.dodgeCd = Math.max(0, p.dodgeCd - dt);
    p.hurtT = Math.max(0, p.hurtT - dt);

    const speed = PLAYER_SPEED;
    const bounds = G.state === 'tutorial' || G.state === 'tutDone' ? [120, 1080] : [60, WORLD_W - 60];
    const moveDir = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);

    if (p.state === 'idle' || p.state === 'run') {
      let acted = false;
      if (allowInput) {
        acted = consumeAction();
        if (!acted) {
          if (moveDir !== 0) {
            p.x = clamp(p.x + moveDir * speed * dt, bounds[0], bounds[1]);
            p.dir = moveDir;
            p.state = 'run';
            p.walk = true;
            p.runT += dt;
            if (G.state === 'playing' || G.state === 'tutorial') {
              G.effectDust = (G.effectDust || 0) + dt;
              if (G.effectDust > 0.12) {
                G.effectDust = 0;
                addParticles(p.x - p.dir * 18, GROUND, 1, { kind: 'dust' });
              }
            }
          } else {
            p.state = 'idle';
            p.walk = false;
          }
        }
      } else {
        p.state = 'idle';
        p.walk = false;
      }
      if (acted) {
        // state now attack / dodge / ult
      }
    } else if (p.state === 'attack') {
      p.stateT += dt;
      if (!p.lungeDone) {
        if (p.stateT <= 0.11) {
          const u = clamp(p.stateT / 0.11, 0, 1);
          p.x = lerp(p.lungeFromX, p.lungeToX, easeOutCubic(u));
        } else {
          p.lungeDone = true;
        }
      }
      if (!p.attackHit && p.stateT >= p.hitTime) resolveAttack(p);
      if (p.state === 'attack' && p.stateT >= p.attackDur) {
        p.state = 'idle';
        p.stateT = 0;
        p.chainTimer = 0.5;
        p.attackHit = false;
      }
    } else if (p.state === 'dodge') {
      p.stateT += dt;
      p.x = clamp(p.x + p.dodgeDir * 780 * dt, bounds[0], bounds[1]);
      G.ghostClock = (G.ghostClock || 0) + dt;
      if (G.ghostClock > 0.035) {
        G.ghostClock = 0;
        G.ghosts.push({
          x: p.x, y: p.y, dir: p.dir, state: 'dodge', stateT: p.stateT,
          attackStage: 1, attackDur: 0.3, runT: p.runT, bobSeed: p.bobSeed, life: 0.24, maxLife: 0.24,
        });
      }
      if (p.stateT >= 0.26) {
        p.state = 'idle';
        p.stateT = 0;
      }
    } else if (p.state === 'ult') {
      p.stateT += dt;
      if (!p.ultHit && p.stateT >= 0.34) {
        resolveUlt(p);
        if (G.state === 'tutorial' && p.state === 'ult') {
          // resolution keeps state as ult; the tutorial advance is sensed via justUlt below
        }
      }
      if (p.stateT >= 1.12) {
        p.state = 'idle';
        p.stateT = 0;
        p.chain = 0;
        p.chainTimer = 0;
      }
      if (allowInput && buffers.ult > 0) buffers.ult = 0;
    } else if (p.state === 'hurt') {
      p.stateT += dt;
      p.x = clamp(p.x + p.hurtVx * dt, bounds[0], bounds[1]);
      p.hurtVx *= Math.pow(0.02, dt);
      if (p.stateT >= 0.34) {
        if (p.dead) {
          // the dying state controls the rest
        } else {
          p.state = 'idle';
          p.stateT = 0;
        }
      }
    }

    if (buffers.attack > 0) buffers.attack = Math.max(0, buffers.attack - dt);
    if (buffers.dodge > 0) buffers.dodge = Math.max(0, buffers.dodge - dt);
    if (buffers.ult > 0) buffers.ult = Math.max(0, buffers.ult - dt);
  }

  // -------------------------------------------------------------- enemy AI
  function updateEnemies(dt) {
    for (const e of G.enemies) {
      if (e.dead) continue;
      e.hurtT = Math.max(0, e.hurtT - dt);
      if (e.type === 'inkling') updateInkling(e, dt);
      else if (e.type === 'crane') updateCrane(e, dt);
      else if (e.type === 'boss') updateBoss(e, dt);
      if (G.state !== 'playing') break;
    }
  }

  function updateInkling(e, dt) {
    const p = G.player;
    const dx = p.x - e.x;
    const ad = Math.abs(dx);
    if (ad > 4) e.dir = sign(dx);
    e.pt += dt;

    if (e.phase === 'windup') {
      if (e.pt >= e.windup) {
        if (ad <= 108 && p.invincible <= 0 && p.state !== 'dodge' && p.state !== 'ult') {
          damagePlayer(1, e.x);
        }
        G.shake = Math.max(G.shake, 3);
        addParticles(e.x + e.dir * 38, GROUND - 30, 5, { kind: 'ink', dir: e.dir, power: 0.5 });
        e.phase = 'recover';
        e.pt = 0;
        e.cooldown = rand(0.75, 1.15);
      }
      return;
    }
    if (e.phase === 'recover') {
      if (e.pt >= 0.28) {
        e.phase = 'idle';
        e.pt = 0;
      }
      return;
    }

    e.cooldown -= dt;
    if (ad > 84) {
      e.x = clamp(e.x + e.dir * e.speed * dt, 70, WORLD_W - 70);
    } else if (e.cooldown <= 0) {
      e.phase = 'windup';
      e.pt = 0;
      e.windup = 0.55;
    }
  }

  function updateCrane(e, dt) {
    const p = G.player;
    const dx = p.x - e.x;
    const ad = Math.abs(dx);
    if (ad > 4) e.dir = sign(dx);
    e.pt += dt;

    if (e.phase === 'windup') {
      if (e.pt >= 0.86) {
        const startX = e.x + e.dir * 28;
        const startY = e.y - 22;
        const tx = e.aimX;
        const ty = e.aimY;
        const len = Math.hypot(tx - startX, ty - startY) || 1;
        const speed = 355;
        G.projectiles.push({
          type: 'feather',
          from: 'enemy',
          x: startX,
          y: startY,
          vx: ((tx - startX) / len) * speed,
          vy: ((ty - startY) / len) * speed,
          life: 4.2,
          radius: 15,
          dead: false,
          spin: rand(0, TAU),
        });
        e.phase = 'recover';
        e.pt = 0;
        e.cooldown = rand(1.9, 2.5);
        Sound.play('shoot');
        addParticles(startX, startY, 4, { kind: 'ink', dir: e.dir, power: 0.5 });
      }
      return;
    }
    if (e.phase === 'recover') {
      if (e.pt >= 0.34) {
        e.phase = 'idle';
        e.pt = 0;
      }
      return;
    }

    // hover at a pleasing distance
    if (ad < 250) e.x = clamp(e.x - e.dir * e.speed * dt, 70, WORLD_W - 70);
    else if (ad > 490) e.x = clamp(e.x + e.dir * e.speed * dt, 70, WORLD_W - 70);

    e.cooldown -= dt;
    if (e.cooldown <= 0 && ad < 700) {
      e.phase = 'windup';
      e.pt = 0;
      e.aimX = p.x;
      e.aimY = GROUND - 68;
    }
  }

  function bossFinishAction(b, breakTime, cooldown) {
    b.action = 'idle';
    b.pt = 0;
    b.cooldown = cooldown;
    b.breakT = breakTime;
    b.weaponAngle = -0.85;
    b.hitDone = false;
  }

  function spawnBossAdds(b, typeIndex) {
    const p = G.player;
    const specs =
      typeIndex === 1
        ? [{ type: 'inkling', offset: -220 }, { type: 'inkling', offset: 200 }]
        : [{ type: 'inkling', offset: -260 }, { type: 'inkling', offset: 250 }, { type: 'crane', offset: -420 }];
    for (const spec of specs) {
      let x = clamp(b.x + spec.offset, 120, WORLD_W - 120);
      if (Math.abs(x - p.x) < 110) x = clamp(p.x + (spec.offset < 0 ? -180 : 180), 120, WORLD_W - 120);
      const add = makeEnemy(spec.type, x);
      if (spec.type === 'crane') add.y = GROUND - 142 - rand(0, 20);
      add.dir = p.x >= x ? 1 : -1;
      G.enemies.push(add);
      burstInk(x, GROUND - 40, 18, 'spawn', 1.1);
    }
  }

  function updateBoss(b, dt) {
    const p = G.player;
    b.weaponAngle = b.weaponAngle === undefined ? -0.85 : b.weaponAngle;
    b.pt += dt;
    b.breakT = Math.max(0, b.breakT - dt);

    if (b.action === 'summon') {
      b.weaponAngle = lerp(b.weaponAngle, -1.58, Math.min(1, dt * 8));
      if (!b.summoned && b.pt > 0.42) {
        b.summoned = true;
        spawnBossAdds(b, b.summonType);
        Sound.play('summon');
      }
      if (b.pt >= BOSS.summon.total) {
        if (b.summonType === 1) {
          b.summon1 = true;
          b.stage = 2;
        } else {
          b.summon2 = true;
        }
        bossFinishAction(b, 1.65, 0.8);
        G.shake = Math.max(G.shake, 10);
      }
      return;
    }

    if (b.action === 'sweep') {
      const cfg = BOSS.sweep;
      if (b.pt < cfg.windup) {
        b.weaponAngle = lerp(-0.85, -2.15, easeOutCubic(clamp(b.pt / cfg.windup, 0, 1)));
      } else if (b.pt < cfg.windup + cfg.active) {
        b.weaponAngle = lerp(-2.15, 0.66, easeInOut(clamp((b.pt - cfg.windup) / cfg.active, 0, 1)));
        if (!b.hitDone) {
          b.hitDone = true;
          Sound.play('sweep');
          G.shake = Math.max(G.shake, 12);
          const onFrontSide = (p.x - b.x) * b.dir > 0;
          if (onFrontSide && Math.abs(p.x - b.x) <= cfg.radius && p.invincible <= 0 && p.state !== 'dodge' && p.state !== 'ult') {
            damagePlayer(1, b.x);
          }
          addParticles(b.x + b.dir * 170, GROUND - 30, 18, { kind: 'ink', dir: b.dir, power: 1.2 });
        }
      } else if (b.pt < cfg.windup + cfg.active + cfg.recover) {
        b.weaponAngle = lerp(0.66, -0.4, easeInOut(clamp((b.pt - cfg.windup - cfg.active) / cfg.recover, 0, 1)));
      } else {
        bossFinishAction(b, 2.15, 0.35);
      }
      return;
    }

    if (b.action === 'slam') {
      const cfg = BOSS.slam;
      if (b.pt < cfg.windup) {
        b.weaponAngle = lerp(-0.85, -2.42, easeOutCubic(clamp(b.pt / cfg.windup, 0, 1)));
      } else if (b.pt < cfg.windup + cfg.active) {
        b.weaponAngle = lerp(-2.42, 1.06, easeOutCubic(clamp((b.pt - cfg.windup) / cfg.active, 0, 1)));
        if (!b.hitDone) {
          b.hitDone = true;
          Sound.play('slam');
          G.shake = Math.max(G.shake, 18);
          addParticles(b.targetX, GROUND - 20, 36, { kind: 'ink', power: 1.5, area: 1.5 });
          addParticles(b.targetX, GROUND - 20, 12, { kind: 'gold', power: 1.1, area: 1.1 });
          if (Math.abs(p.x - b.targetX) <= cfg.radius && p.invincible <= 0 && p.state !== 'dodge' && p.state !== 'ult') {
            damagePlayer(1, b.targetX);
          }
        }
      } else if (b.pt < cfg.windup + cfg.active + cfg.recover) {
        b.weaponAngle = lerp(1.06, -0.85, easeInOut(clamp((b.pt - cfg.windup - cfg.active) / cfg.recover, 0, 1)));
      } else {
        bossFinishAction(b, 2.2, 0.35);
      }
      return;
    }

    if (b.action === 'rain') {
      b.weaponAngle = -2.34 + Math.sin(b.pt * 5.2) * 0.1;
      for (const cast of b.rainCasts) {
        if (!cast.hit && b.pt >= cast.t - 0.9 && b.pt <= cast.t) {
          // telegraph is rendered elsewhere using cast coordinates
        }
        if (!cast.hit && b.pt >= cast.t) {
          cast.hit = true;
          G.shake = Math.max(G.shake, 9);
          addParticles(cast.x, GROUND - 20, 24, { kind: 'ink', power: 1.2, area: 1.3 });
          Sound.play('slam');
          if (
            Math.abs(p.x - cast.x) <= cast.radius &&
            p.invincible <= 0 &&
            p.state !== 'dodge' &&
            p.state !== 'ult'
          ) {
            damagePlayer(1, cast.x);
          }
        }
      }
      if (b.pt >= BOSS.rain.total) {
        bossFinishAction(b, 2.2, 0.45);
      }
      return;
    }

    // idle
    b.dir = sign(p.x - b.x) || b.dir;
    b.weaponAngle = lerp(b.weaponAngle, -0.85, Math.min(1, dt * 7));

    if (b.breakT > 0) {
      return;
    }

    if (!b.summon1 && b.hp <= b.maxHp * 0.66) {
      b.action = 'summon';
      b.pt = 0;
      b.summoned = false;
      b.summonType = 1;
      b.breakT = 0;
      Sound.play('bossWarn');
      return;
    }
    if (!b.summon2 && b.stage >= 2 && b.hp <= b.maxHp * 0.33) {
      b.action = 'summon';
      b.pt = 0;
      b.summoned = false;
      b.summonType = 2;
      b.breakT = 0;
      Sound.play('bossWarn');
      return;
    }

    b.cooldown -= dt;
    const ad = Math.abs(p.x - b.x);
    if (ad > 350) {
      b.x = clamp(b.x + sign(p.x - b.x) * BOSS.speed * dt, 180, WORLD_W - 180);
      return;
    }
    if (b.cooldown > 0) return;

    const sequence = b.stage >= 2 ? ['sweep', 'slam', 'rain'] : ['sweep', 'slam'];
    const action = sequence[b.attackCount % sequence.length];
    b.attackCount += 1;
    b.action = action;
    b.pt = 0;
    b.hitDone = false;
    b.breakT = 0;
    b.dir = sign(p.x - b.x) || b.dir;
    b.weaponAngle = -0.85;
    if (action === 'slam') {
      b.targetX = clamp(p.x, 160, WORLD_W - 160);
    } else if (action === 'rain') {
      const base = clamp(p.x, 170, WORLD_W - 170);
      b.rainCasts = [
        { t: 0.9, x: clamp(base, 150, WORLD_W - 150), radius: BOSS.rain.radius, hit: false },
        { t: 1.4, x: clamp(base + 172, 150, WORLD_W - 150), radius: BOSS.rain.radius, hit: false },
        { t: 1.9, x: clamp(base - 172, 150, WORLD_W - 150), radius: BOSS.rain.radius, hit: false },
      ];
    }
    Sound.play('bossWarn');
  }

  // ------------------------------------------------------------- player danger
  function isPlayerInDanger() {
    const p = G.player;
    if (!p || p.dead) return false;
    if (p.invincible > 0 || p.state === 'dodge' || p.state === 'ult' || p.state === 'hurt') return false;
    for (const e of G.enemies) {
      if (e.dead) continue;
      if (e.type === 'inkling') {
        if (e.phase === 'windup' && e.pt > e.windup - 0.32 && Math.abs(p.x - e.x) <= 112) return true;
      } else if (e.type === 'boss') {
        if (e.action === 'sweep' && e.pt < BOSS.sweep.windup) {
          if ((p.x - e.x) * e.dir > 0 && Math.abs(p.x - e.x) <= BOSS.sweep.radius) return true;
        } else if (e.action === 'slam' && e.pt < BOSS.slam.windup) {
          if (Math.abs(p.x - e.targetX) <= BOSS.slam.radius) return true;
        } else if (e.action === 'rain') {
          for (const cast of e.rainCasts) {
            if (!cast.hit && e.pt < cast.t && cast.t - e.pt < 0.6 && Math.abs(p.x - cast.x) <= cast.radius) {
              return true;
            }
          }
        }
      }
    }
    return false;
  }

  function updateBanner(dt) {
    if (!G.banner) return;
    G.banner.t += dt;
    if (G.banner.t >= G.banner.dur) G.banner = null;
  }

  // --------------------------------------------------------------- basics update
  function updateCommon(dt) {
    // dead enemies linger for a splash, then vanish
    for (const e of G.enemies) {
      if (e.dead) {
        e.deadT += dt;
      }
    }
    G.enemies = G.enemies.filter((e) => !e.dead || e.deadT < (e.type === 'boss' ? 1.8 : 0.74));

    updateParticles(dt);
    updateEffects(dt);
    updateFloats(dt);
    updateGhosts(dt);
    updateBanner(dt);
  }

  function updateParticles(dt) {
    for (const prt of G.particles) {
      prt.life -= dt;
      prt.vx *= Math.pow(prt.drag, dt * 60);
      prt.vy += prt.gravity * dt;
      prt.x += prt.vx * dt;
      prt.y += prt.vy * dt;
      prt.rot += prt.vr * dt;
    }
    if (G.particles.length) G.particles = G.particles.filter((p) => p.life > 0);
  }

  function updateEffects(dt) {
    for (const ef of G.effects) ef.life -= dt;
    if (G.effects.length) G.effects = G.effects.filter((e) => e.life > 0);
  }

  function updateFloats(dt) {
    for (const f of G.floats) {
      f.life -= dt;
      f.vy += f.gravity * dt;
      f.x += f.vx * dt;
      f.y += f.vy * dt;
    }
    if (G.floats.length) G.floats = G.floats.filter((f) => f.life > 0);
  }

  function updateGhosts(dt) {
    for (const g of G.ghosts) g.life -= dt;
    if (G.ghosts.length) G.ghosts = G.ghosts.filter((g) => g.life > 0);
  }

  function updateProjectiles(dt) {
    const p = G.player;
    for (const pr of G.projectiles) {
      if (pr.dead) continue;
      pr.life -= dt;
      if (pr.life <= 0) {
        pr.dead = true;
        continue;
      }
      if (pr.from === 'enemy') {
        pr.x += pr.vx * dt;
        pr.y += pr.vy * dt;
        pr.spin = (pr.spin || 0) + dt * 9;
        if (
          p.invincible <= 0 &&
          p.state !== 'dodge' &&
          p.state !== 'ult' &&
          G.state === 'playing'
        ) {
          const dx = p.x - pr.x;
          const dy = GROUND - 65 - pr.y;
          if (dx * dx + dy * dy <= (pr.radius + 32) * (pr.radius + 32)) {
            pr.dead = true;
            damagePlayer(1, pr.x);
            if (G.state !== 'playing') break;
          }
        }
        if (pr.x < -80 || pr.x > WORLD_W + 80 || pr.y < -100 || pr.y > H + 120) pr.dead = true;
      } else if (pr.type === 'wave') {
        pr.x += pr.vx * dt;
        for (const e of G.enemies) {
          if (e.dead || pr.hitSet.has(e)) continue;
          if (Math.abs(e.x - pr.x) <= e.hitRadius + 58) {
            pr.hitSet.add(e);
            applyDamage(e, WAVE_DMG, { knock: 34, dir: pr.dir, stage: 3 });
            if (G.state !== 'playing') break;
          }
        }
        if (G.state === 'playing') {
          for (const other of G.projectiles) {
            if (other !== pr && !other.dead && other.from === 'enemy') {
              if (Math.abs(other.x - pr.x) <= 60) {
                other.dead = true;
                addParticles(other.x, other.y, 5, { kind: 'hit' });
              }
            }
          }
        }
        if (pr.x < -100 || pr.x > WORLD_W + 100) pr.dead = true;
      }
    }
    if (G.projectiles.length) G.projectiles = G.projectiles.filter((pr) => !pr.dead);
  }

  function updateCamera(dt) {
    let target;
    if (G.state === 'tutorial' || G.state === 'tutDone') {
      target = 0;
    } else if (G.state === 'intro') {
      target = clamp(G.player.x - W * 0.38, 0, WORLD_W - W);
    } else if (G.boss) {
      target = clamp((G.player.x + G.boss.x) / 2 - W * 0.5, 0, WORLD_W - W);
    } else if (G.state === 'bossDefeat' && G.bossX) {
      target = clamp((G.player.x + G.bossX) / 2 - W * 0.5, 0, WORLD_W - W);
    } else {
      target = clamp(G.player.x - W * 0.38, 0, WORLD_W - W);
    }
    G.camX += (target - G.camX) * (1 - Math.exp(-5.5 * dt));
    if (Math.abs(target - G.camX) < 0.05) G.camX = target;
  }

  // ------------------------------------------------------------------- update
  function updateIntro(dt) {
    G.stateT += dt;
    G.flipT = Math.max(0, G.flipT - dt);
    G.camX = 0;
    updateCommon(dt);
    const introLimit = G.introFast ? 0.62 : INTRO_DUR;
    if (G.stateT >= introLimit) {
      showHud();
      const wave = G.nextWave;
      G.introFast = false;
      spawnWave(wave);
      if (G.state === 'playing') showChapterStartHint();
    }
  }

  function showChapterStartHint() {
    if (G.chapterIndex === 0) showHint('靠近墨团，连按 <kbd>J</kbd> 斩击！', 4300);
    else if (G.chapterIndex === 1) showHint('看到红圈或红弧，按 <kbd>K</kbd> 闪开！', 4300);
    else showHint('墨气满了，按 <kbd>L</kbd> 放【墨影斩】！', 4300);
  }

  function updateBossIntro(dt) {
    G.stateT += dt;
    updateCommon(dt);
    updateCamera(dt);
    if (G.boss) {
      G.boss.dir = sign(G.player.x - G.boss.x) || G.boss.dir;
      G.boss.weaponAngle = -0.85;
    }
    if (G.stateT >= BOSS_INTRO_DUR) {
      G.state = 'playing';
      G.stateT = 0;
      showHud();
      if (G.boss) {
        G.boss.action = 'idle';
        G.boss.cooldown = 0.8;
        showHint('等将军露出<b>【破绽】</b>，再连按 <kbd>J</kbd> 出剑！', 3600);
      }
    }
  }

  function updateIntermission(dt) {
    G.stateT += dt;
    G.run.time += dt;
    updatePlayer(dt, false);
    updateCommon(dt);
    updateCamera(dt);
    if (G.stateT >= INTERMISSION_DUR) {
      G.state = 'playing';
      G.stateT = 0;
      const idx = G.nextWave;
      spawnWave(idx);
    }
  }

  function updateChapterClear(dt) {
    G.stateT += dt;
    updateCommon(dt);
    if (G.stateT >= CHAPTER_CLEAR_DUR) {
      if (G.chapterIndex >= PS.CHAPTERS.length - 1) {
        finishRun();
      } else {
        const carry = G.player ? G.player.ink : 0;
        startChapter(G.chapterIndex + 1, { ink: carry });
      }
    }
  }

  function updateBossDefeat(dt) {
    G.stateT += dt;
    G.shake = Math.max(0, G.shake - dt * 70);
    updateCommon(dt);
    updateCamera(dt);
    if (G.stateT >= BOSS_DEFEAT_DUR) {
      startChapterClear();
    }
  }

  function updateDying(dt) {
    G.stateT += dt;
    updateCommon(dt);
    if (G.stateT >= DYING_DUR) {
      showDefeat();
    }
  }

  function updatePlaying(dt) {
    if (G.hitstop > 0) {
      G.hitstop = Math.max(0, G.hitstop - dt);
      updateParticles(dt * 0.22);
      updateFloats(dt * 0.25);
      return;
    }
    G.run.time += dt;
    if (G.comboTimer > 0) {
      G.comboTimer -= dt;
      if (G.comboTimer <= 0) G.combo = 0;
    }

    updatePlayer(dt, true);
    if (G.state !== 'playing') {
      updateCommon(dt);
      return;
    }

    updateEnemies(dt);
    if (G.state !== 'playing') {
      updateCommon(dt);
      return;
    }

    updateProjectiles(dt);
    if (G.state !== 'playing') {
      updateCommon(dt);
      return;
    }

    G.playerDanger = isPlayerInDanger();
    if (G.playerDanger && !G.run.tips.dodge && G.mode === 'adventure') {
      G.run.tips.dodge = true;
      showHint('看见红圈或<b>「闪！」</b>，马上按 <kbd>K</kbd> 闪开！', 2400);
    }

    updateCommon(dt);
    updateCamera(dt);

    if (G.state === 'playing' && !G.enemies.some((e) => !e.dead)) {
      if (G.waveIndex >= G.chapterData.waves.length - 1) {
        startChapterClear();
      } else {
        G.nextWave = G.waveIndex + 1;
        G.state = 'intermission';
        G.stateT = 0;
        G.combo = 0;
        G.comboTimer = 0;
        G.playerDanger = false;
        G.banner = { text: `第${G.nextWave + 1}波`, t: 0, dur: INTERMISSION_DUR };
        G.projectiles = G.projectiles.filter((pr) => pr.from !== 'enemy');
        hideHint();
        clearInputs();
        Sound.play('wave');
      }
    }
  }

  function updateTutorialWrapper(dt) {
    updateTutorial(dt);
  }

  function tickScreenFx(dt) {
    if (G.shake > 0) G.shake = Math.max(0, G.shake - dt * 62);
    if (G.flash > 0) G.flash = Math.max(0, G.flash - dt * 2.4);
  }

  function update(dt) {
    Sound.tick(dt);
    if (G.paused) return;
    tickScreenFx(dt);

    if (G.state === 'menu') {
      G.titleT = (G.titleT + dt) % 1000;
      return;
    }

    G.time += dt;

    switch (G.state) {
      case 'tutorial':
        updateTutorialWrapper(dt);
        break;
      case 'intro':
        updateIntro(dt);
        break;
      case 'playing':
        updatePlaying(dt);
        break;
      case 'bossIntro':
        updateBossIntro(dt);
        break;
      case 'intermission':
        updateIntermission(dt);
        break;
      case 'bossDefeat':
        updateBossDefeat(dt);
        break;
      case 'chapterClear':
        updateChapterClear(dt);
        break;
      case 'dying':
        updateDying(dt);
        break;
      case 'dead':
      case 'victory':
      case 'tutDone':
      default:
        // frozen tableau behind a results panel
        break;
    }
  }

  // -------------------------------------------------------------------- render
  function renderGame() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, W, H);
    if (G.state === 'menu') return;

    const ch = G.chapterData;
    const shake = G.shake;
    ctx.save();
    if (shake > 0.05) {
      const s = 1 + Math.min(0.032, shake * 0.0032);
      ctx.translate(W / 2, H / 2);
      ctx.scale(s, s);
      ctx.rotate((Math.random() - 0.5) * shake * 0.0018);
      ctx.translate(-W / 2 + rand(-1, 1) * shake, -H / 2 + rand(-1, 1) * shake);
    }

    PS.drawScene(ctx, ch, G.camX, G.time);
    drawTelegraphs();

    // dead and live enemies; boss first
    for (const e of G.enemies) {
      if (e.type === 'boss') drawEnemyEntity(e);
    }
    for (const e of G.enemies) {
      if (e.type !== 'boss') drawEnemyEntity(e);
    }

    // tutorial dummy
    if (G.tutorial && (G.state === 'tutorial' || G.state === 'tutDone')) {
      PS.drawDummy(ctx, G.tutorial.dummy, G.time, G.camX);
    }

    // projectiles
    for (const pr of G.projectiles) {
      if (pr.from === 'enemy') drawProjectile(pr, false);
    }
    for (const pr of G.projectiles) {
      if (pr.from === 'player') drawProjectile(pr, true);
    }

    // dodge echoes and the hero
    for (const gh of G.ghosts) {
      const a = clamp(gh.life / gh.maxLife, 0, 1) * 0.22;
      PS.drawHero(ctx, gh, G.time, G.camX, a, true);
    }
    const p = G.player;
    if (p) {
      let heroAlpha = 1;
      if (G.state === 'dying') heroAlpha = clamp(1 - G.stateT / DYING_DUR, 0, 1);
      else if (G.state === 'dead' || G.state === 'victory' || G.state === 'tutDone') heroAlpha = G.state === 'victory' ? 1 : 0;
      if (heroAlpha > 0.01) {
        PS.drawHero(ctx, p, G.time, G.camX, heroAlpha, false);
      }
    }

    drawEffects();
    drawParticles();
    drawFloats();
    PS.drawForegroundAmbient(ctx, ch.scene, G.camX, G.time);

    // boss "break" callout and player's dodge cue are drawn above the world
    if (G.boss && !G.boss.dead && G.boss.breakT > 0) {
      const bx = G.boss.x - G.camX;
      const by = G.boss.y - 304 + Math.sin(G.time * 7) * 5;
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `46px ${PS.FONT_CUTE}`;
      ctx.lineWidth = 9;
      ctx.strokeStyle = 'rgba(24,15,10,.72)';
      ctx.strokeText('破绽！', bx, by);
      ctx.fillStyle = '#ffd67c';
      ctx.fillText('破绽！', bx, by);
      ctx.restore();
    }

    if (G.playerDanger && p && !p.dead) {
      PS.drawDangerBubble(ctx, p.x - G.camX, p.y - 170, G.time);
    }

    ctx.restore();

    drawScreenOverlays();
  }

  function drawEnemyEntity(e) {
    const alpha = e.dead
      ? clamp(1 - e.deadT / (e.type === 'boss' ? 1.7 : 0.65), 0, 1)
      : 1;
    if (alpha <= 0) return;
    PS.drawEnemy(ctx, e, G.time, G.camX, alpha);
  }

  function drawProjectile(pr, isPlayer) {
    if (pr.dead) return;
    const x = pr.x - G.camX;
    const y = pr.y;
    ctx.save();
    if (!isPlayer) {
      const ang = Math.atan2(pr.vy, pr.vx);
      ctx.translate(x, y);
      ctx.rotate(ang);
      // ink trail
      for (let i = 1; i <= 4; i++) {
        ctx.fillStyle = `rgba(22,17,20,${0.22 - i * 0.035})`;
        ctx.beginPath();
        ctx.arc(-i * 11, Math.sin((pr.spin || 0) + i) * 2, 8 - i * 1.2, 0, TAU);
        ctx.fill();
      }
      // feather
      ctx.fillStyle = '#1e191c';
      ctx.strokeStyle = 'rgba(255,234,200,.28)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-18, 0);
      ctx.quadraticCurveTo(-2, -13, 18, -2);
      ctx.quadraticCurveTo(4, 12, -18, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,236,205,.55)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-16, 0);
      ctx.lineTo(15, -1);
      ctx.stroke();
      ctx.fillStyle = '#dd4d2f';
      ctx.beginPath();
      ctx.ellipse(18, -1, 4, 2.2, 0, 0, TAU);
      ctx.fill();
    } else {
      const u = clamp(pr.life / pr.maxLife, 0, 1);
      const a = Math.sin(Math.min(1, (1 - u) * 2.2) * Math.PI);
      ctx.translate(x, y);
      ctx.scale(pr.dir, 1);
      PS.drawSlashArc(ctx, 0, 0, 72, -0.92, 0.95, 24, a, true);
      PS.drawSlashArc(ctx, 4, 0, 54, -0.82, 0.85, 11, a * 0.9, false);
    }
    ctx.restore();
  }

  function drawEffects() {
    for (const ef of G.effects) {
      const u = 1 - clamp(ef.life / ef.maxLife, 0, 1);
      if (ef.type === 'slash') {
        const a = clamp((1 - u) * 1.3, 0, 1) * (u < 0.18 ? u / 0.18 : 1);
        ctx.save();
        ctx.translate(ef.x - G.camX, ef.y);
        ctx.scale(ef.dir, 1);
        if (ef.stage === 1) {
          PS.drawSlashArc(ctx, 30, 0, 152, -1.36, 0.8, 30, a, false);
          PS.drawSlashArc(ctx, 24, 4, 128, -1.0, 0.6, 12, a * 0.55, true);
        } else if (ef.stage === 2) {
          PS.drawSlashArc(ctx, 22, -6, 148, 1.05, -1.33, 30, a, false);
          PS.drawSlashArc(ctx, 15, 0, 122, 0.8, -1.0, 11, a * 0.5, true);
        } else {
          PS.drawSlashArc(ctx, 0, -6, 192, -1.55, 1.25, 31, a, false);
          PS.drawSlashArc(ctx, 0, -4, 174, 1.3, 4.15, 27, a * 0.9, false);
          PS.drawSlashArc(ctx, 0, -2, 206, -0.4, 1.8, 15, a * 0.62, true);
        }
        ctx.restore();
      } else if (ef.type === 'ult') {
        const x = ef.x - G.camX;
        // widening ink double slash
        const grow = easeOutCubic(clamp(u / 0.45, 0, 1));
        const a = clamp(1 - u, 0, 1) * (u < 0.1 ? u / 0.1 : 1);
        ctx.save();
        ctx.translate(x, ef.y - 70);
        PS.drawSlashArc(ctx, 0, 0, 300 * grow + 80, -1.5, 1.12, 70, a, true);
        PS.drawSlashArc(ctx, -12, -8, 430 * grow + 70, 2.1, 4.55, 46, a * 0.78, false);
        PS.drawSlashArc(ctx, 12, 10, 250 * grow + 60, 1.25, 4.2, 28, a * 0.92, false);
        ctx.restore();
      }
    }
  }

  function drawParticles() {
    for (const prt of G.particles) {
      const a = clamp(prt.life / prt.maxLife, 0, 1);
      if (a <= 0) continue;
      const x = prt.x - G.camX;
      const y = prt.y;
      ctx.save();
      ctx.globalAlpha = Math.min(1, a * 1.25);
      ctx.translate(x, y);
      ctx.rotate(prt.rot);
      ctx.fillStyle = prt.color;
      if (prt.shape === 'shard') {
        ctx.beginPath();
        ctx.moveTo(prt.size * 1.6, 0);
        ctx.lineTo(-prt.size, -prt.size * 0.7);
        ctx.lineTo(-prt.size * 0.5, prt.size);
        ctx.closePath();
        ctx.fill();
      } else if (prt.shape === 'ring') {
        ctx.strokeStyle = prt.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, prt.size * 1.5, 0, TAU);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, prt.size, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  function drawFloats() {
    for (const f of G.floats) {
      const a = clamp(f.life / f.maxLife, 0, 1);
      const appear = clamp((1 - a) / 0.14, 0, 1);
      ctx.save();
      ctx.globalAlpha = Math.min(1, a * 1.35) * appear;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `${f.size}px ${PS.FONT_CUTE}`;
      ctx.lineWidth = Math.max(4, f.size * 0.2);
      ctx.strokeStyle = 'rgba(26,16,11,.72)';
      ctx.strokeText(f.text, f.x - G.camX, f.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x - G.camX, f.y);
      ctx.restore();
    }
  }

  function drawTelegraphs() {
    for (const e of G.enemies) {
      if (e.dead) continue;
      if (e.type === 'inkling' && e.phase === 'windup') {
        PS.drawGroundCircle(ctx, e.x - G.camX, GROUND, 110, G.time, clamp(1 - e.pt / e.windup, 0.05, 1));
      } else if (e.type === 'crane' && e.phase === 'windup') {
        const sx = e.x - G.camX + e.dir * 28;
        const sy = e.y - 22;
        const tx = e.aimX - G.camX;
        const ty = e.aimY;
        ctx.save();
        ctx.strokeStyle = `rgba(214, 65, 40, ${0.46 + Math.sin(G.time * 16) * 0.18})`;
        ctx.lineWidth = 3;
        ctx.setLineDash([13, 11]);
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(tx, ty);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.strokeStyle = 'rgba(255, 194, 136, .45)';
        ctx.beginPath();
        ctx.arc(tx, ty, 24 + Math.sin(G.time * 12) * 4, 0, TAU);
        ctx.stroke();
        ctx.restore();
      } else if (e.type === 'boss') {
        if (e.action === 'sweep' && e.pt < BOSS.sweep.windup) {
          PS.drawGroundSector(
            ctx,
            e.x - G.camX,
            GROUND,
            e.dir,
            BOSS.sweep.radius,
            BOSS_SPREAD,
            G.time,
            clamp(1 - e.pt / BOSS.sweep.windup, 0.05, 1)
          );
        } else if (e.action === 'slam' && e.pt < BOSS.slam.windup) {
          PS.drawGroundCircle(
            ctx,
            e.targetX - G.camX,
            GROUND,
            BOSS.slam.radius,
            G.time,
            clamp(1 - e.pt / BOSS.slam.windup, 0.05, 1)
          );
        } else if (e.action === 'rain') {
          for (const cast of e.rainCasts) {
            if (cast.hit) continue;
            const remaining = cast.t - e.pt;
            if (remaining <= 0.92) {
              PS.drawGroundCircle(
                ctx,
                cast.x - G.camX,
                GROUND,
                cast.radius,
                G.time,
                clamp(1 - remaining / 0.92, 0.05, 1)
              );
            }
          }
        } else if (e.action === 'summon') {
          for (const off of [-220, 200]) {
            const cx = clamp(e.x + off, 120, WORLD_W - 120) - G.camX;
            PS.drawGroundCircle(ctx, cx, GROUND, 88, G.time, 0.6 + Math.sin(G.time * 6 + off) * 0.25);
          }
        }
      }
    }
    if (G.tutorial && G.tutorial.dangerActive && G.state === 'tutorial') {
      PS.drawGroundCircle(
        ctx,
        G.tutorial.dangerX - G.camX,
        GROUND,
        126,
        G.time,
        clamp(G.tutorial.dangerT / G.tutorial.dangerMax, 0.05, 1)
      );
    }
  }

  function drawScreenOverlays() {
    const p = G.player;
    if (G.state === 'intro' && !G.introFast) drawChapterIntro();
    if (G.state === 'bossIntro') drawBossIntro();
    if (G.state === 'chapterClear') drawChapterClear();
    if (G.state === 'intermission') drawWaveBanner();
    if (G.state === 'dying') {
      ctx.fillStyle = `rgba(120, 24, 14, ${0.28 * clamp(G.stateT / DYING_DUR, 0, 1)})`;
      ctx.fillRect(0, 0, W, H);
    }
    if (G.effects.some((e) => e.type === 'ult')) drawUltCallout();
    if (G.flipT > 0) drawPageFlip();
    if (G.flash > 0.004) {
      ctx.save();
      ctx.fillStyle = `rgba(${G.flashColor},${Math.min(0.5, G.flash).toFixed(3)})`;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }
  }

  function drawChapterIntro() {
    const ch = G.chapterData;
    const t = G.stateT;
    const fadeIn = clamp((t - 0.24) / 0.28, 0, 1);
    const fadeOut = clamp((INTRO_DUR - t) / 0.32, 0, 1);
    const a = Math.min(fadeIn, fadeOut);
    if (a <= 0.01) return;
    const rise = 1 - easeOutCubic(clamp((t - 0.24) / 0.55, 0, 1));

    const g = ctx.createRadialGradient(W / 2, H * 0.46, 80, W / 2, H * 0.5, 720);
    g.addColorStop(0, 'rgba(16,11,8,.58)');
    g.addColorStop(0.62, 'rgba(16,11,8,.55)');
    g.addColorStop(1, 'rgba(16,11,8,.78)');
    ctx.save();
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    ctx.globalAlpha = a;
    // seal
    const sealY = H / 2 - 128 + rise * 26;
    ctx.save();
    ctx.translate(W / 2, sealY);
    ctx.rotate(-0.05);
    ctx.fillStyle = 'rgba(190,55,36,.95)';
    PS.roundRectPath(ctx, -33, -33, 66, 66, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,225,185,.82)';
    ctx.lineWidth = 2.4;
    PS.roundRectPath(ctx, -28, -28, 56, 56, 6);
    ctx.stroke();
    ctx.fillStyle = '#ffeed5';
    ctx.font = `40px ${PS.FONT_BRUSH}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(ch.number, 0, 2);
    ctx.restore();

    // title
    ctx.save();
    ctx.translate(W / 2, H / 2 - 18 + rise * 22);
    ctx.rotate(-0.012);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `112px ${PS.FONT_BRUSH}`;
    ctx.lineWidth = 12;
    ctx.strokeStyle = 'rgba(12,8,6,.68)';
    ctx.strokeText(ch.title, 0, 0);
    ctx.fillStyle = '#fff2da';
    ctx.fillText(ch.title, 0, 0);
    ctx.restore();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `27px ${PS.FONT_CUTE}`;
    ctx.fillStyle = 'rgba(255,228,188,.94)';
    ctx.fillText(ch.subtitle, W / 2, H / 2 + 85);
    ctx.font = `16px ${PS.FONT_BODY}`;
    ctx.fillStyle = 'rgba(255,230,195,.58)';
    ctx.fillText('翻开书页 · 墨色渐浓', W / 2, H / 2 + 129);
    ctx.restore();
  }

  function drawBossIntro() {
    const t = G.stateT;
    const fadeIn = clamp((t - 0.15) / 0.3, 0, 1);
    const fadeOut = clamp((BOSS_INTRO_DUR - t) / 0.32, 0, 1);
    const a = Math.min(fadeIn, fadeOut);
    if (a <= 0.01) return;
    const rise = 1 - easeOutCubic(clamp((t - 0.15) / 0.55, 0, 1));

    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, 'rgba(6,7,11,.9)');
    g.addColorStop(0.4, 'rgba(8,8,12,.64)');
    g.addColorStop(0.62, 'rgba(8,8,12,.66)');
    g.addColorStop(1, 'rgba(4,5,9,.92)');
    ctx.save();
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    // red warning brush strokes
    ctx.globalAlpha = a * 0.5;
    ctx.strokeStyle = '#9d2f20';
    ctx.lineWidth = 44;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(W / 2 - 500, H / 2 + 74);
    ctx.quadraticCurveTo(W / 2, H / 2 + 40, W / 2 + 500, H / 2 + 78);
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.globalAlpha = a;
    // vertical seal
    ctx.save();
    ctx.translate(W / 2 - 360, H / 2 - 54 + rise * 20);
    ctx.rotate(0.05);
    ctx.fillStyle = 'rgba(169,45,28,.96)';
    PS.roundRectPath(ctx, -35, -66, 70, 132, 9);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,220,173,.72)';
    ctx.lineWidth = 2.5;
    PS.roundRectPath(ctx, -29, -60, 58, 120, 5);
    ctx.stroke();
    ctx.fillStyle = '#ffe8c3';
    ctx.font = `52px ${PS.FONT_BRUSH}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('将', 0, -32);
    ctx.fillText('军', 0, 28);
    ctx.restore();

    ctx.save();
    ctx.translate(W / 2, H / 2 - 18 + rise * 22);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `112px ${PS.FONT_BRUSH}`;
    ctx.lineWidth = 12;
    ctx.strokeStyle = 'rgba(8,5,5,.8)';
    ctx.strokeText('墨影将军', 0, 0);
    ctx.fillStyle = '#fff1d7';
    ctx.fillText('墨影将军', 0, 0);
    ctx.restore();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `27px ${PS.FONT_CUTE}`;
    ctx.fillStyle = 'rgba(255,207,138,.95)';
    ctx.fillText('第三页的守门人', W / 2, H / 2 + 86);
    ctx.font = `17px ${PS.FONT_BODY}`;
    ctx.fillStyle = 'rgba(255,232,200,.64)';
    ctx.fillText('红圈亮起就闪开，等他露出破绽再出剑', W / 2, H / 2 + 128);
    ctx.restore();
  }

  function drawChapterClear() {
    const ch = G.chapterData;
    const t = G.stateT;
    const fadeIn = clamp(t / 0.3, 0, 1);
    const fadeOut = clamp((CHAPTER_CLEAR_DUR - t) / 0.36, 0, 1);
    const a = Math.min(fadeIn, fadeOut);
    if (a <= 0.01) return;
    const rise = 1 - easeOutCubic(clamp(t / 0.55, 0, 1));
    ctx.save();
    const g = ctx.createRadialGradient(W / 2, H * 0.46, 90, W / 2, H * 0.5, 700);
    g.addColorStop(0, 'rgba(19,13,9,.66)');
    g.addColorStop(1, 'rgba(10,7,5,.86)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = a;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.save();
    ctx.translate(W / 2, H / 2 - 152 + rise * 18);
    ctx.rotate(-0.04);
    ctx.strokeStyle = 'rgba(255,224,176,.75)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 58 + Math.sin(t * 4) * 2, 0, TAU);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 68, 0.2, 2.3);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 68, 3.34, 5.44);
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.translate(W / 2, H / 2 - 14 + rise * 16);
    ctx.font = `88px ${PS.FONT_BRUSH}`;
    ctx.lineWidth = 10;
    ctx.strokeStyle = 'rgba(9,6,5,.8)';
    ctx.strokeText('这一页，合上了', 0, 0);
    ctx.fillStyle = '#fff2dc';
    ctx.fillText('这一页，合上了', 0, 0);
    ctx.restore();

    ctx.font = `30px ${PS.FONT_CUTE}`;
    ctx.fillStyle = 'rgba(255,218,164,.95)';
    ctx.fillText(`${ch.page} · ${ch.title}`, W / 2, H / 2 + 88);
    ctx.font = `18px ${PS.FONT_BODY}`;
    ctx.fillStyle = 'rgba(255,232,200,.6)';
    ctx.fillText(
      G.chapterIndex >= PS.CHAPTERS.length - 1 ? '把书轻轻合上…' : '翻到下一页，还有新的墨怪在等你',
      W / 2,
      H / 2 + 132
    );
    ctx.restore();
  }

  function drawWaveBanner() {
    const b = G.banner;
    if (!b) return;
    const u = clamp(b.t / b.dur, 0, 1);
    const a = Math.min(clamp(b.t / 0.16, 0, 1), clamp((b.dur - b.t) / 0.22, 0, 1));
    ctx.save();
    ctx.globalAlpha = a;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.translate(W / 2, H * 0.33 - (1 - easeOutCubic(clamp(b.t / 0.3, 0, 1))) * 24);
    ctx.font = `78px ${PS.FONT_BRUSH}`;
    ctx.lineWidth = 10;
    ctx.strokeStyle = 'rgba(20,13,9,.7)';
    ctx.strokeText(b.text, 0, 0);
    ctx.fillStyle = '#fff1d8';
    ctx.fillText(b.text, 0, 0);
    ctx.font = `20px ${PS.FONT_CUTE}`;
    ctx.fillStyle = 'rgba(255,211,147,.92)';
    ctx.fillText('墨怪又冒出来了', 0, 62);
    ctx.restore();
  }

  function drawUltCallout() {
    let best = null;
    for (const ef of G.effects) {
      if (ef.type === 'ult' && (!best || ef.life > best.life)) best = ef;
    }
    if (!best) return;
    const u = 1 - best.life / best.maxLife;
    if (u > 0.76) return;
    const a = clamp(u / 0.12, 0, 1) * clamp((0.76 - u) / 0.22, 0, 1);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.translate(W / 2, H * 0.4);
    ctx.rotate(-0.035);
    ctx.scale(1 + (1 - easeOutCubic(clamp(u / 0.25, 0, 1))) * 0.28, 1 + (1 - easeOutCubic(clamp(u / 0.25, 0, 1))) * 0.28);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `122px ${PS.FONT_BRUSH}`;
    ctx.lineWidth = 14;
    ctx.strokeStyle = 'rgba(27,9,6,.8)';
    ctx.strokeText('墨影斩', 0, 0);
    ctx.fillStyle = '#ffe0a1';
    ctx.fillText('墨影斩', 0, 0);
    ctx.restore();
  }

  function drawPageFlip() {
    const u = clamp(1 - G.flipT / 0.55, 0, 1);
    const edge = W * (1 - easeInOut(u));
    ctx.save();
    const g = ctx.createLinearGradient(edge - 160, 0, edge + 40, 0);
    g.addColorStop(0, '#f7eedb');
    g.addColorStop(0.7, '#fbf5e7');
    g.addColorStop(1, '#e2cfae');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-20, -10);
    ctx.lineTo(edge, -10);
    ctx.quadraticCurveTo(edge + 90, H * 0.45, edge, H + 10);
    ctx.lineTo(-20, H + 10);
    ctx.closePath();
    ctx.fill();
    // page edge shadow and line
    ctx.strokeStyle = 'rgba(82,51,25,.3)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(edge, 0);
    ctx.quadraticCurveTo(edge + 90, H * 0.45, edge, H);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(edge - 28, 0);
    ctx.quadraticCurveTo(edge + 55, H * 0.45, edge - 28, H);
    ctx.stroke();
    ctx.font = `44px ${PS.FONT_BRUSH}`;
    ctx.fillStyle = 'rgba(66,44,26,.35)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (u < 0.72) ctx.fillText('翻 开 书 页', Math.max(edge * 0.5, 150), H / 2);
    ctx.restore();
  }

  // ---------------------------------------------------------------------- loop
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.034, Math.max(0.001, (now - last) / 1000));
    last = now;

    update(dt);
    if (G.state === 'menu') {
      PS.drawTitle(titleCtx, G.titleT);
    } else {
      renderGame();
      syncHud();
    }
    refreshTouchPlay();
    requestAnimationFrame(frame);
  }

  // -------------------------------------------------------------------- resize
  function resizeUI() {
    const width = ui.stage.clientWidth || W;
    document.documentElement.style.setProperty('--u', `${width / 100}px`);
  }

  // --------------------------------------------------------------- input binding
  function onFirstGesture() {
    Sound.unlock();
    if (!Sound.isEnabled()) return;
    if (G.state === 'menu' && Sound.activeName !== 'calm') {
      Sound.playMusic('calm', 0.34);
    }
  }

  function handleKeyDown(e) {
    const code = e.code;

    if (code === 'Escape') {
      if (!ui.screenVideo.classList.contains('hidden')) {
        closeVideo();
      } else if (!ui.screenHelp.classList.contains('hidden')) {
        closeHelp();
      } else if (!ui.screenPause.classList.contains('hidden')) {
        resumeGame();
      } else if (G.paused && !isModalOpen()) {
        resumeGame();
      } else if (isPausableState() && !isModalOpen()) {
        pauseGame(true);
      }
      return;
    }

    if (code === 'KeyP') {
      if (!isModalOpen()) togglePauseByKey();
      return;
    }

    if (G.paused || isModalOpen()) return;

    if (code === 'KeyA' || code === 'ArrowLeft') {
      keys.left = true;
      if (canAct()) e.preventDefault();
      return;
    }
    if (code === 'KeyD' || code === 'ArrowRight') {
      keys.right = true;
      if (canAct()) e.preventDefault();
      return;
    }
    if (!canAct()) return;

    if (code === 'KeyJ' || code === 'Space') {
      if (!e.repeat) pushBuffer('attack');
      e.preventDefault();
    } else if (code === 'KeyK' || code === 'ShiftLeft' || code === 'ShiftRight') {
      if (!e.repeat) pushBuffer('dodge');
      e.preventDefault();
    } else if (code === 'KeyL' || code === 'KeyE') {
      if (!e.repeat) pushBuffer('ult');
      e.preventDefault();
    }
  }

  function handleKeyUp(e) {
    const code = e.code;
    if (code === 'KeyA' || code === 'ArrowLeft') keys.left = false;
    else if (code === 'KeyD' || code === 'ArrowRight') keys.right = false;
  }

  function bindHoldButton(btn, onDown, onUp) {
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      try {
        btn.setPointerCapture(e.pointerId);
      } catch (err) {
        /* ignore */
      }
      btn.classList.add('pressed');
      onDown(e);
    });
    const release = (e) => {
      btn.classList.remove('pressed');
      onUp(e);
    };
    btn.addEventListener('pointerup', release);
    btn.addEventListener('pointercancel', release);
    btn.addEventListener('lostpointercapture', release);
    btn.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  function bindGlobalInput() {
    window.addEventListener('keydown', (e) => {
      onFirstGesture();
      handleKeyDown(e);
    });
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('pointerdown', onFirstGesture, { passive: true });
    window.addEventListener('blur', () => {
      keys.left = false;
      keys.right = false;
    });
    window.addEventListener('resize', resizeUI);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && !G.paused && isPausableState() && !isModalOpen()) {
        pauseGame(true);
      }
    });

    ui.canvas.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (canAct()) {
        pushBuffer('attack');
        e.preventDefault();
      }
    });

    ui.touchButtons.forEach((btn) => {
      const action = btn.dataset.touch;
      if (action === 'left' || action === 'right') {
        bindHoldButton(
          btn,
          () => {
            if (!canAct()) return;
            if (action === 'left') keys.left = true;
            else keys.right = true;
          },
          () => {
            if (action === 'left') keys.left = false;
            else keys.right = false;
          }
        );
      } else {
        btn.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          if (!canAct()) return;
          pushBuffer(action);
        });
        btn.addEventListener('contextmenu', (e) => e.preventDefault());
      }
    });

    window.addEventListener('touchstart', () => {
      if (!isTouch) {
        isTouch = true;
        document.body.classList.add('touch-mode');
        refreshTouchPlay();
      }
    }, { passive: true });
  }

  // ------------------------------------------------------------------ UI binding
  function withBlur(fn) {
    return (e) => {
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
      fn(e);
    };
  }

  function bindUI() {
    ui.btnStart.addEventListener('click', withBlur(() => startAdventure()));
    ui.btnTutorial.addEventListener('click', withBlur(() => startTutorial()));
    ui.btnHelp.addEventListener('click', withBlur(() => openHelp()));
    ui.btnTitleSound.addEventListener('click', withBlur(() => toggleSound()));
    ui.btnHudSound.addEventListener('click', withBlur(() => toggleSound()));
    ui.btnHelpClose.addEventListener('click', withBlur(() => closeHelp()));
    ui.btnOpenVideo.addEventListener('click', withBlur(() => openVideo()));
    ui.btnHelpTutorial.addEventListener('click', withBlur(() => {
      hideModal(ui.screenHelp);
      helpResumeOnClose = false;
      G.paused = false;
      startTutorial();
    }));
    ui.btnVideoClose.addEventListener('click', withBlur(() => closeVideo()));
    ui.btnHudHelp.addEventListener('click', withBlur(() => openHelp()));
    ui.btnPause.addEventListener('click', withBlur(() => togglePauseByKey()));
    ui.btnResume.addEventListener('click', withBlur(() => resumeGame()));
    ui.btnPauseHelp.addEventListener('click', withBlur(() => openHelp()));
    ui.btnRestartChapter.addEventListener('click', withBlur(() => retryChapter()));
    ui.btnPauseTitle.addEventListener('click', withBlur(() => returnToTitle()));
    ui.btnRetry.addEventListener('click', withBlur(() => retryChapter()));
    ui.btnDefeatTitle.addEventListener('click', withBlur(() => returnToTitle()));
    ui.btnPlayAgain.addEventListener('click', withBlur(() => {
      ui.screenVictory.classList.add('hidden');
      startAdventure();
    }));
    ui.btnVictoryTitle.addEventListener('click', withBlur(() => returnToTitle()));
    ui.btnTutGo.addEventListener('click', withBlur(() => {
      ui.screenTutDone.classList.add('hidden');
      startAdventure();
    }));
    ui.btnTutAgain.addEventListener('click', withBlur(() => {
      ui.screenTutDone.classList.add('hidden');
      startTutorial();
    }));

    [ui.screenPause, ui.screenDefeat, ui.screenVictory, ui.screenTutDone, ui.screenHelp, ui.screenVideo].forEach((modal) => {
      modal.addEventListener('pointerdown', (e) => {
        if (e.target === modal && modal !== ui.screenVictory && modal !== ui.screenVictory) {
          // clicking the dim backdrop does not dismiss important result panels
        }
      });
    });
  }

  // -------------------------------------------------------------------- init
  function init() {
    PS.buildScenes();
    PS.initTitleArt();
    buildHearts();
    updateSoundUI();
    syncTutorialBadge();
    bindGlobalInput();
    bindUI();
    resizeUI();
    if ('ResizeObserver' in window) {
      new ResizeObserver(resizeUI).observe(ui.stage);
    }
    const coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    if (coarse) {
      isTouch = true;
      document.body.classList.add('touch-mode');
    }
    // expose a small debug API for automated tests and video capture
    const params = new URLSearchParams(window.location.search);
    if (params.has('debug')) {
      window.__ps = {
        G,
        startAdventure,
        startTutorial,
        startChapter,
        spawnWave,
        applyDamage,
        killEnemy,
        finishRun,
        completeTutorial,
        get state() {
          return G.state;
        },
        get chapter() {
          return G.chapterIndex;
        },
      };
    }
    requestAnimationFrame(frame);
  }

  init();
})();
