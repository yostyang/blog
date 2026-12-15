/* ==========================================================================
   纸上影刃 · config.js
   Constants, tiny utilities, saved progress, chapter scripts and sound.
   Loaded as a classic script so the game also works by double-clicking
   index.html (no build step, no local server required).
   ========================================================================== */
(() => {
  'use strict';

  const PS = (window.PS = window.PS || {});

  // ---------------------------------------------------------------- constants
  PS.W = 1280;
  PS.H = 720;
  PS.GROUND = 568;
  PS.WORLD_W = 2800;
  PS.MAX_HP = 5;
  PS.MAX_INK = 100;
  PS.TAU = Math.PI * 2;

  // ------------------------------------------------------------------- helpers
  PS.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  PS.lerp = (a, b, t) => a + (b - a) * t;
  PS.rand = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
  PS.randInt = (a, b) => Math.floor(a + Math.random() * (b - a + 1));
  PS.mod = (n, m) => ((n % m) + m) % m;
  PS.easeOutCubic = (t) => 1 - Math.pow(1 - PS.clamp(t, 0, 1), 3);
  PS.easeInOut = (t) => {
    t = PS.clamp(t, 0, 1);
    return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  };
  PS.easeOutBack = (t) => {
    t = PS.clamp(t, 0, 1);
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  };
  PS.sign = (n) => (n < 0 ? -1 : 1);
  PS.mulberry32 = (seed) => {
    let a = seed >>> 0;
    return () => {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  PS.fmtTime = (seconds) => {
    const s = Math.max(0, Math.floor(seconds));
    return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  };
  PS.pick = (arr, rnd) => arr[Math.floor((rnd || Math.random)() * arr.length)];
  PS.range = (a, b) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);

  // -------------------------------------------------------------------- saving
  PS.SAVE_KEY = 'paper-shadow-save-v1';
  PS.loadSave = () => {
    const fallback = { tutorialDone: false, best: null, sound: true };
    try {
      const raw = localStorage.getItem(PS.SAVE_KEY);
      if (!raw) return fallback;
      const data = JSON.parse(raw);
      return {
        tutorialDone: !!data.tutorialDone,
        best: data.best && typeof data.best === 'object' ? data.best : null,
        sound: data.sound !== false,
      };
    } catch (err) {
      return fallback;
    }
  };
  PS.store = PS.loadSave();
  PS.writeSave = () => {
    try {
      localStorage.setItem(PS.SAVE_KEY, JSON.stringify(PS.store));
    } catch (err) {
      /* a private / locked-down browser still gets to play; just no memory */
    }
  };

  // ------------------------------------------------------------------ chapters
  PS.CHAPTERS = [
    {
      index: 0,
      page: '第一页',
      number: '壹',
      title: '竹影小径',
      subtitle: '风一吹，竹叶响，墨团醒了。',
      scene: 'bamboo',
      seed: 101,
      waves: [
        { enemies: [{ type: 'inkling', count: 2 }], side: 'both' },
        { enemies: [{ type: 'inkling', count: 3 }], side: 'both' },
        { enemies: [{ type: 'inkling', count: 2 }, { type: 'crane', count: 1 }], side: 'both' },
      ],
    },
    {
      index: 1,
      page: '第二页',
      number: '贰',
      title: '枫桥',
      subtitle: '红枫落在桥上，纸鹤扇了扇翅膀。',
      scene: 'maple',
      seed: 202,
      waves: [
        { enemies: [{ type: 'inkling', count: 2 }, { type: 'crane', count: 1 }], side: 'both' },
        { enemies: [{ type: 'crane', count: 2 }, { type: 'inkling', count: 1 }], side: 'both' },
        { enemies: [{ type: 'inkling', count: 3 }, { type: 'crane', count: 1 }], side: 'both' },
      ],
    },
    {
      index: 2,
      page: '第三页',
      number: '叁',
      title: '月下古塔',
      subtitle: '月亮很亮，塔顶站着一位将军。',
      scene: 'moon',
      seed: 303,
      waves: [
        { enemies: [{ type: 'inkling', count: 2 }, { type: 'crane', count: 2 }], side: 'both' },
        { enemies: [{ type: 'boss', count: 1 }], boss: true, side: 'boss' },
      ],
    },
  ];

  // ---------------------------------------------------------------------- sound
  PS.Sound = (() => {
    const TRACKS = {
      calm: 'assets/music/calm.mp3',
      battle: 'assets/music/battle.mp3',
      boss: 'assets/music/boss.mp3',
    };
    let enabled = PS.store.sound !== false;
    let ac = null;
    let master = null;
    let bus = null;
    let noiseBuf = null;
    const tracks = {};
    const fading = [];
    let active = null;
    let activeName = '';
    let activeVol = 0;
    let activeTarget = 0.4;
    let pausedByGame = false;

    function ensureCtx() {
      if (ac) return ac;
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        ac = new AC();
        master = ac.createGain();
        master.gain.value = 0.55;
        master.connect(ac.destination);
        bus = ac.createGain();
        bus.gain.value = 0.62;
        bus.connect(master);
        const len = Math.floor(ac.sampleRate * 1.2);
        noiseBuf = ac.createBuffer(1, len, ac.sampleRate);
        const data = noiseBuf.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      } catch (err) {
        ac = null;
      }
      return ac;
    }

    function unlock() {
      const c = ensureCtx();
      if (c && c.state === 'suspended') c.resume().catch(() => {});
    }

    function getTrack(name) {
      if (!tracks[name]) {
        const a = new Audio(TRACKS[name]);
        a.loop = true;
        a.preload = 'auto';
        a.volume = 0;
        tracks[name] = a;
      }
      return tracks[name];
    }

    function removeFading(audio) {
      for (let i = fading.length - 1; i >= 0; i--) {
        if (fading[i].a === audio) fading.splice(i, 1);
      }
    }

    function playMusic(name, target = 0.4) {
      pausedByGame = false;
      activeTarget = target;
      if (!enabled) {
        activeName = name;
        return;
      }
      if (activeName === name && active) {
        if (active.paused) {
          active.play().catch(() => {});
        }
        return;
      }
      if (active) {
        fading.push({ a: active, vol: activeVol });
      }
      const a = getTrack(name);
      removeFading(a);
      try {
        a.pause();
        a.currentTime = 0;
      } catch (err) {
        /* nothing sensible to do */
      }
      a.volume = 0;
      active = a;
      activeName = name;
      activeVol = 0;
      const promise = a.play();
      if (promise && promise.catch) promise.catch(() => {});
    }

    function setMusicVolume(target) {
      activeTarget = target;
    }

    function tick(dt) {
      if (active && enabled) {
        const speed = dt * 2.2;
        if (activeVol < activeTarget) activeVol = Math.min(activeTarget, activeVol + speed);
        else if (activeVol > activeTarget) activeVol = Math.max(activeTarget, activeVol - speed);
        active.volume = PS.clamp(activeVol * 0.72, 0, 1);
        if (active.paused && !pausedByGame) {
          active.play().catch(() => {});
        }
      }
      for (let i = fading.length - 1; i >= 0; i--) {
        const f = fading[i];
        f.vol -= dt * 1.8;
        if (f.vol <= 0) {
          try {
            f.a.pause();
          } catch (err) {
            /* ignore */
          }
          fading.splice(i, 1);
        } else {
          f.a.volume = PS.clamp(f.vol * 0.72, 0, 1);
        }
      }
    }

    function pauseMusic() {
      pausedByGame = true;
      if (active) {
        try {
          active.pause();
        } catch (err) {
          /* ignore */
        }
      }
    }

    function resumeMusic() {
      pausedByGame = false;
      if (active && enabled) {
        const promise = active.play();
        if (promise && promise.catch) promise.catch(() => {});
      }
    }

    function setEnabled(value) {
      enabled = !!value;
      PS.store.sound = enabled;
      PS.writeSave();
      if (!enabled) {
        if (active) {
          try {
            active.pause();
          } catch (err) {
            /* ignore */
          }
        }
        for (const f of fading) {
          try {
            f.a.pause();
          } catch (err) {
            /* ignore */
          }
        }
        fading.length = 0;
      } else {
        unlock();
        if (activeName) {
          if (active) {
            removeFading(active);
            try {
              active.currentTime = 0;
            } catch (err) {
              /* ignore */
            }
            active.volume = 0;
            activeVol = 0;
            const promise = active.play();
            if (promise && promise.catch) promise.catch(() => {});
          }
        }
      }
      return enabled;
    }

    // ----- tiny synthesized SFX voices --------------------------------------
    function tone({ freq, end, dur, type = 'sine', vol = 0.1, delay = 0, attack = 0.006 }) {
      if (!ac) return;
      const t = ac.currentTime + delay;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(1, freq), t);
      if (end) osc.frequency.exponentialRampToValueAtTime(Math.max(1, end), t + dur);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + Math.min(attack, dur * 0.5));
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(gain);
      gain.connect(bus);
      osc.start(t);
      osc.stop(t + dur + 0.04);
    }

    function noise({ dur, vol = 0.1, type = 'bandpass', freq = 1200, endFreq, q = 0.8, delay = 0 }) {
      if (!ac || !noiseBuf) return;
      const t = ac.currentTime + delay;
      const src = ac.createBufferSource();
      src.buffer = noiseBuf;
      const filter = ac.createBiquadFilter();
      filter.type = type;
      filter.Q.value = q;
      filter.frequency.setValueAtTime(Math.max(30, freq), t);
      if (endFreq) filter.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), t + dur);
      const gain = ac.createGain();
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(vol, t + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(bus);
      src.start(t, 0, dur + 0.03);
    }

    function arp(notes, step = 0.085, type = 'triangle', vol = 0.06) {
      notes.forEach((freq, i) => tone({ freq, dur: 0.32, type, vol, delay: i * step }));
    }

    function play(name) {
      if (!enabled) return;
      const c = ensureCtx();
      if (!c || c.state === 'suspended') return;
      switch (name) {
        case 'click':
          tone({ freq: 520, dur: 0.05, type: 'triangle', vol: 0.045 });
          noise({ dur: 0.025, vol: 0.012, type: 'highpass', freq: 2400 });
          break;
        case 'start':
          arp([392, 523.25, 659.25, 783.99], 0.085, 'triangle', 0.065);
          noise({ dur: 0.22, vol: 0.035, type: 'bandpass', freq: 700, endFreq: 2200 });
          break;
        case 'page':
          noise({ dur: 0.34, vol: 0.055, type: 'bandpass', freq: 900, endFreq: 320, q: 0.45 });
          break;
        case 'slash1':
          noise({ dur: 0.16, vol: 0.09, type: 'bandpass', freq: 2300, endFreq: 850, q: 0.75 });
          tone({ freq: 880, end: 300, dur: 0.1, type: 'sawtooth', vol: 0.018 });
          break;
        case 'slash2':
          noise({ dur: 0.19, vol: 0.09, type: 'bandpass', freq: 2800, endFreq: 950, q: 0.7 });
          tone({ freq: 760, end: 250, dur: 0.11, type: 'triangle', vol: 0.024 });
          break;
        case 'slash3':
          noise({ dur: 0.28, vol: 0.115, type: 'bandpass', freq: 1800, endFreq: 500, q: 0.55 });
          tone({ freq: 430, end: 120, dur: 0.2, type: 'sawtooth', vol: 0.03 });
          break;
        case 'hit':
          noise({ dur: 0.11, vol: 0.11, type: 'lowpass', freq: 760, endFreq: 260 });
          tone({ freq: 140, end: 58, dur: 0.13, type: 'sine', vol: 0.2 });
          break;
        case 'heavyHit':
          noise({ dur: 0.2, vol: 0.16, type: 'lowpass', freq: 900, endFreq: 180 });
          tone({ freq: 105, end: 42, dur: 0.22, type: 'sine', vol: 0.28 });
          tone({ freq: 320, end: 170, dur: 0.12, type: 'triangle', vol: 0.06 });
          break;
        case 'kill':
          noise({ dur: 0.3, vol: 0.09, type: 'lowpass', freq: 1500, endFreq: 240 });
          tone({ freq: 200, end: 68, dur: 0.28, type: 'sine', vol: 0.15 });
          break;
        case 'hurt':
          tone({ freq: 230, end: 80, dur: 0.3, type: 'sawtooth', vol: 0.075 });
          noise({ dur: 0.16, vol: 0.07, type: 'lowpass', freq: 900, endFreq: 260 });
          break;
        case 'dodge':
          noise({ dur: 0.2, vol: 0.075, type: 'highpass', freq: 900, endFreq: 2600 });
          tone({ freq: 1300, end: 720, dur: 0.13, type: 'sine', vol: 0.016 });
          break;
        case 'shoot':
          tone({ freq: 300, end: 650, dur: 0.15, type: 'triangle', vol: 0.05 });
          noise({ dur: 0.07, vol: 0.02, type: 'highpass', freq: 2000 });
          break;
        case 'deflect':
          tone({ freq: 1580, end: 2450, dur: 0.12, type: 'triangle', vol: 0.07 });
          noise({ dur: 0.05, vol: 0.03, type: 'highpass', freq: 3400 });
          break;
        case 'ult':
          noise({ dur: 0.95, vol: 0.15, type: 'bandpass', freq: 520, endFreq: 130, q: 0.45 });
          tone({ freq: 70, end: 35, dur: 0.9, type: 'sawtooth', vol: 0.12 });
          tone({ freq: 440, end: 1320, dur: 0.45, type: 'triangle', vol: 0.035, delay: 0.05 });
          [110, 165, 198, 264].forEach((f, i) =>
            tone({ freq: f, dur: 1.1, type: 'sine', vol: 0.045 - i * 0.007, attack: 0.012 })
          );
          break;
        case 'ready':
          arp([659.25, 880, 1318.5], 0.075, 'triangle', 0.055);
          break;
        case 'wave':
          tone({ freq: 392, dur: 0.1, type: 'triangle', vol: 0.05 });
          tone({ freq: 523.25, dur: 0.14, type: 'triangle', vol: 0.05, delay: 0.09 });
          break;
        case 'warn':
          tone({ freq: 196, dur: 0.12, type: 'triangle', vol: 0.055 });
          tone({ freq: 196, dur: 0.12, type: 'triangle', vol: 0.055, delay: 0.16 });
          break;
        case 'bossWarn':
          tone({ freq: 98, dur: 0.5, type: 'sawtooth', vol: 0.055, attack: 0.03 });
          tone({ freq: 146.8, dur: 0.5, type: 'sawtooth', vol: 0.028, attack: 0.03 });
          break;
        case 'slam':
          noise({ dur: 0.5, vol: 0.18, type: 'lowpass', freq: 380, endFreq: 70 });
          tone({ freq: 68, end: 28, dur: 0.5, type: 'sine', vol: 0.3, attack: 0.012 });
          break;
        case 'sweep':
          noise({ dur: 0.32, vol: 0.12, type: 'bandpass', freq: 560, endFreq: 180, q: 0.55 });
          tone({ freq: 190, end: 82, dur: 0.24, type: 'sawtooth', vol: 0.045 });
          break;
        case 'summon':
          tone({ freq: 130, end: 190, dur: 0.5, type: 'sawtooth', vol: 0.045, attack: 0.03 });
          noise({ dur: 0.55, vol: 0.06, type: 'bandpass', freq: 450, endFreq: 1000, q: 0.5 });
          break;
        case 'heal':
          arp([523.25, 659.25, 783.99, 1046.5], 0.09, 'sine', 0.045);
          break;
        case 'step':
          arp([659.25, 880], 0.08, 'triangle', 0.05);
          break;
        case 'tutDone':
          arp([523.25, 659.25, 783.99, 1046.5, 1318.5], 0.1, 'triangle', 0.06);
          noise({ dur: 0.3, vol: 0.03, type: 'highpass', freq: 2600 });
          break;
        case 'victory':
          arp([293.66, 440, 587.33, 739.99, 880, 1174.66], 0.115, 'triangle', 0.065);
          [146.83, 220, 293.66].forEach((f) => tone({ freq: f, dur: 1.1, type: 'sine', vol: 0.04, delay: 0.15 }));
          break;
        case 'defeat':
          arp([392, 349.23, 293.66, 261.63, 220], 0.16, 'triangle', 0.05);
          break;
        default:
          break;
      }
    }

    return {
      unlock,
      play,
      playMusic,
      setMusicVolume,
      tick,
      pauseMusic,
      resumeMusic,
      setEnabled,
      isEnabled: () => enabled,
      get activeName() {
        return activeName;
      },
    };
  })();
})();
