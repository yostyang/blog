/* =========================================================================
   影之刃：翻页破局 3D (Phantom Blade: Flipbook 3D)
   Dark Wuxia / Kungfu-Punk 3D Action Fighter powered by Three.js + Bloom
   Honoring the 2023 kindergarten flipbook (game-pao-2023.mp4)
   ========================================================================= */

import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

// =========================================================================
// 1. DOM REFERENCES
// =========================================================================
const viewport = document.getElementById('viewport');
const combatHud = document.getElementById('combat-hud');
const screenTitle = document.getElementById('screen-title');
const screenResult = document.getElementById('screen-result');
const bannerCallout = document.getElementById('banner-callout');
const bannerSub = document.getElementById('banner-sub');
const bannerMain = document.getElementById('banner-main');

const p1NameEl = document.getElementById('p1-name');
const p2NameEl = document.getElementById('p2-name');
const p1HpEl = document.getElementById('p1-hp');
const p1HpGhostEl = document.getElementById('p1-hp-ghost');
const p1QiEl = document.getElementById('p1-qi');
const p1UltTag = document.getElementById('p1-ult-tag');
const p1GemsEl = document.getElementById('p1-gems');
const p1ComboBox = document.getElementById('p1-combo');
const p1ComboNum = document.getElementById('p1-combo-num');

const p2HpEl = document.getElementById('p2-hp');
const p2HpGhostEl = document.getElementById('p2-hp-ghost');
const p2QiEl = document.getElementById('p2-qi');
const p2UltTag = document.getElementById('p2-ult-tag');
const p2GemsEl = document.getElementById('p2-gems');
const p2ComboBox = document.getElementById('p2-combo');
const p2ComboNum = document.getElementById('p2-combo-num');

const roundLabelEl = document.getElementById('round-label');
const timerValEl = document.getElementById('timer-val');
const p2CtrlSide = document.getElementById('p2-ctrl-side');

const resScoreEl = document.getElementById('res-score');
const resTitleEl = document.getElementById('res-title');
const resDescEl = document.getElementById('res-desc');
const resStatsEl = document.getElementById('res-stats');

const btnSound = document.getElementById('btn-sound');
const btnCamera = document.getElementById('btn-camera');
const btnMenu = document.getElementById('btn-menu');

// =========================================================================
// 2. WUXIA SYNTHESIZED AUDIO ENGINE (Rain, Steel, Taiko, Parry, Cannon)
// =========================================================================
const SFX = (() => {
  let ac = null;
  let enabled = true;
  let rainNode = null;
  let rainGain = null;

  function ensure() {
    if (!enabled) return null;
    if (!ac) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ac = new AC();
    }
    if (ac && ac.state === 'suspended') ac.resume().catch(() => {});
    if (ac && !rainNode) startRainAmbience();
    return ac;
  }

  function makeNoise(duration) {
    const len = Math.floor(ac.sampleRate * duration);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }

  function startRainAmbience() {
    const src = ac.createBufferSource();
    src.buffer = makeNoise(3.0);
    src.loop = true;
    const filter = ac.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1100;
    filter.Q.value = 0.5;
    rainGain = ac.createGain();
    rainGain.gain.value = enabled ? 0.032 : 0;
    src.connect(filter).connect(rainGain).connect(ac.destination);
    src.start();
    rainNode = src;
  }

  return {
    toggle() {
      enabled = !enabled;
      btnSound.textContent = enabled ? '🔊 音效开' : '🔇 音效关';
      if (rainGain && ac) rainGain.gain.setTargetAtTime(enabled ? 0.032 : 0, ac.currentTime, 0.1);
      if (enabled) this.uiClick();
    },
    uiClick() {
      const a = ensure();
      if (!a) return;
      const t = a.currentTime;
      const o = a.createOscillator();
      const g = a.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(640, t);
      o.frequency.exponentialRampToValueAtTime(260, t + 0.06);
      g.gain.setValueAtTime(0.08, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.065);
      o.connect(g).connect(a.destination);
      o.start(t);
      o.stop(t + 0.07);
    },
    taiko() {
      const a = ensure();
      if (!a) return;
      const t = a.currentTime;
      const o = a.createOscillator();
      const g = a.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(125, t);
      o.frequency.exponentialRampToValueAtTime(42, t + 0.42);
      g.gain.setValueAtTime(0.32, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
      o.connect(g).connect(a.destination);
      o.start(t);
      o.stop(t + 0.46);
    },
    slash(combo = 1) {
      const a = ensure();
      if (!a) return;
      const t = a.currentTime;
      const src = a.createBufferSource();
      src.buffer = makeNoise(0.18);
      const f = a.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.setValueAtTime(2400 + combo * 350, t);
      f.frequency.exponentialRampToValueAtTime(420, t + 0.16);
      f.Q.value = 1.6;
      const g = a.createGain();
      g.gain.setValueAtTime(0.18, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.17);
      src.connect(f).connect(g).connect(a.destination);
      src.start(t);
    },
    parry() {
      const a = ensure();
      if (!a) return;
      const t = a.currentTime;
      // Sharp resonant steel clang!
      [1480, 2210, 3120].forEach((freq, i) => {
        const o = a.createOscillator();
        const g = a.createGain();
        o.type = i === 0 ? 'triangle' : 'sine';
        o.frequency.setValueAtTime(freq, t);
        o.frequency.exponentialRampToValueAtTime(freq * 0.92, t + 0.45);
        g.gain.setValueAtTime(0.11 / (i + 1), t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.46);
        o.connect(g).connect(a.destination);
        o.start(t);
        o.stop(t + 0.48);
      });
    },
    hit(heavy = false) {
      const a = ensure();
      if (!a) return;
      const t = a.currentTime;
      const o = a.createOscillator();
      const g = a.createGain();
      o.type = heavy ? 'sawtooth' : 'triangle';
      o.frequency.setValueAtTime(heavy ? 170 : 240, t);
      o.frequency.exponentialRampToValueAtTime(38, t + (heavy ? 0.22 : 0.11));
      g.gain.setValueAtTime(heavy ? 0.26 : 0.16, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + (heavy ? 0.24 : 0.12));
      o.connect(g).connect(a.destination);
      o.start(t);
      o.stop(t + (heavy ? 0.25 : 0.13));
    },
    blaster() {
      const a = ensure();
      if (!a) return;
      const t = a.currentTime;
      const o = a.createOscillator();
      const g = a.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(860, t);
      o.frequency.exponentialRampToValueAtTime(140, t + 0.13);
      g.gain.setValueAtTime(0.1, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      o.connect(g).connect(a.destination);
      o.start(t);
      o.stop(t + 0.15);
    },
    cannon() {
      const a = ensure();
      if (!a) return;
      const t = a.currentTime;
      const o = a.createOscillator();
      const g = a.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(140, t);
      o.frequency.exponentialRampToValueAtTime(28, t + 0.48);
      g.gain.setValueAtTime(0.3, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
      o.connect(g).connect(a.destination);
      o.start(t);
      o.stop(t + 0.52);

      const src = a.createBufferSource();
      src.buffer = makeNoise(0.42);
      const f = a.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.setValueAtTime(950, t);
      f.frequency.exponentialRampToValueAtTime(180, t + 0.4);
      const ng = a.createGain();
      ng.gain.setValueAtTime(0.24, t);
      ng.gain.exponentialRampToValueAtTime(0.001, t + 0.41);
      src.connect(f).connect(ng).connect(a.destination);
      src.start(t);
    },
    elixir() {
      const a = ensure();
      if (!a) return;
      const t = a.currentTime;
      [523, 659, 784].forEach((freq, i) => {
        const o = a.createOscillator();
        const g = a.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(freq, t + i * 0.12);
        g.gain.setValueAtTime(0.001, t + i * 0.12);
        g.gain.linearRampToValueAtTime(0.1, t + i * 0.12 + 0.04);
        g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.12 + 0.25);
        o.connect(g).connect(a.destination);
        o.start(t + i * 0.12);
        o.stop(t + i * 0.12 + 0.26);
      });
    },
    dash() {
      const a = ensure();
      if (!a) return;
      const t = a.currentTime;
      const src = a.createBufferSource();
      src.buffer = makeNoise(0.22);
      const f = a.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.setValueAtTime(550, t);
      f.frequency.exponentialRampToValueAtTime(2400, t + 0.2);
      const g = a.createGain();
      g.gain.setValueAtTime(0.16, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.21);
      src.connect(f).connect(g).connect(a.destination);
      src.start(t);
    }
  };
})();

// =========================================================================
// 3. THREE.JS SCENE, BLOOM COMPOSER & DARK WUXIA ARENA (暗雨古刹)
// =========================================================================
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x151e30);
scene.fog = new THREE.FogExp2(0x182236, 0.021);

const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 160);
camera.position.set(0, 3.8, 12.2);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.48;
viewport.appendChild(renderer.domElement);

// Post-processing with UnrealBloomPass for glowing blades, sparks & lanterns!
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.72,  // strength
  0.52,  // radius
  0.62   // threshold
);
composer.addPass(bloomPass);

// Lighting Setup (Bright Moonlit Twilight + Warm Lanterns + Crisp Front Fill)
const hemiLight = new THREE.HemisphereLight(0xa8c6f5, 0x364058, 1.65);
scene.add(hemiLight);

const moonLight = new THREE.DirectionalLight(0xd4e6ff, 2.25);
moonLight.position.set(-5, 16, -12);
moonLight.castShadow = true;
moonLight.shadow.mapSize.set(1024, 1024);
moonLight.shadow.camera.near = 2;
moonLight.shadow.camera.far = 42;
moonLight.shadow.camera.left = -14;
moonLight.shadow.camera.right = 14;
moonLight.shadow.camera.top = 12;
moonLight.shadow.camera.bottom = -8;
scene.add(moonLight);

// Crisp front fill so characters' armor, weapons, and expressions always read clearly
const frontRim = new THREE.DirectionalLight(0xc2d8f8, 1.95);
frontRim.position.set(2, 7, 13);
scene.add(frontRim);

// Dynamic combat impact point light (flashes gold on parry, crimson on ult, orange on cannon!)
const impactLight = new THREE.PointLight(0xffaa44, 0, 14, 1.6);
impactLight.position.set(0, 2, 1.5);
scene.add(impactLight);
let impactLightDecay = 0;

function flashLight(x, y, z, color, intensity = 14) {
  impactLight.position.set(x, y, z);
  impactLight.color.setHex(color);
  impactLight.intensity = intensity;
  impactLightDecay = intensity * 4.5;
}

// Procedural wet-stone courtyard textures
function createWetStoneTextures() {
  const size = 512;
  const colCanvas = document.createElement('canvas');
  colCanvas.width = colCanvas.height = size;
  const cctx = colCanvas.getContext('2d');

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = roughCanvas.height = size;
  const rctx = roughCanvas.getContext('2d');

  cctx.fillStyle = '#2d3648';
  cctx.fillRect(0, 0, size, size);
  rctx.fillStyle = '#7a7a7a';
  rctx.fillRect(0, 0, size, size);

  const tiles = 4;
  const step = size / tiles;
  for (let gx = 0; gx < tiles; gx++) {
    for (let gy = 0; gy < tiles; gy++) {
      const shade = 48 + Math.floor(Math.random() * 20);
      cctx.fillStyle = `rgb(${shade}, ${shade + 7}, ${shade + 18})`;
      cctx.fillRect(gx * step + 3, gy * step + 3, step - 6, step - 6);

      // Wet rain puddle patches (low roughness = glossy dark reflection)
      const wet = Math.random() > 0.45 ? 36 : 145;
      rctx.fillStyle = `rgb(${wet},${wet},${wet})`;
      rctx.fillRect(gx * step + 5, gy * step + 5, step - 10, step - 10);
    }
  }

  // Subtle puddles
  for (let i = 0; i < 14; i++) {
    const px = Math.random() * size;
    const py = Math.random() * size;
    const pr = 25 + Math.random() * 55;
    const grd = rctx.createRadialGradient(px, py, 4, px, py, pr);
    grd.addColorStop(0, 'rgba(15,15,15,0.95)');
    grd.addColorStop(1, 'rgba(140,140,140,0)');
    rctx.fillStyle = grd;
    rctx.beginPath();
    rctx.arc(px, py, pr, 0, Math.PI * 2);
    rctx.fill();
  }

  const colorTex = new THREE.CanvasTexture(colCanvas);
  colorTex.wrapS = colorTex.wrapT = THREE.RepeatWrapping;
  colorTex.repeat.set(6, 3);

  const roughTex = new THREE.CanvasTexture(roughCanvas);
  roughTex.wrapS = roughTex.wrapT = THREE.RepeatWrapping;
  roughTex.repeat.set(6, 3);

  return { colorTex, roughTex };
}

const lanternLights = [];

function buildArena() {
  const { colorTex, roughTex } = createWetStoneTextures();

  // Main courtyard / stone bridge platform
  const floorMat = new THREE.MeshStandardMaterial({
    map: colorTex,
    roughnessMap: roughTex,
    roughness: 0.45,
    metalness: 0.35
  });
  const floor = new THREE.Mesh(new THREE.BoxGeometry(24, 1.2, 9.5), floorMat);
  floor.position.set(0, -0.6, 0);
  floor.receiveShadow = true;
  scene.add(floor);

  // Subtle ink-crimson & gold carved arena edge trim
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x424d63, roughness: 0.55, metalness: 0.35 });
  const frontTrim = new THREE.Mesh(new THREE.BoxGeometry(24.2, 0.24, 0.35), trimMat);
  frontTrim.position.set(0, -0.05, 4.7);
  scene.add(frontTrim);

  // Back ancient stone balustrade & broken wuxia bridge pillars
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x353f52, roughness: 0.78, metalness: 0.18 });
  const rail = new THREE.Mesh(new THREE.BoxGeometry(22, 0.25, 0.32), stoneMat);
  rail.position.set(0, 0.85, -3.6);
  rail.castShadow = true;
  scene.add(rail);

  for (let x = -10; x <= 10; x += 2.5) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.36, 1.25, 0.36), stoneMat);
    post.position.set(x, 0.62, -3.6);
    post.castShadow = true;
    scene.add(post);
  }

  // 4 Ancient Stone Lantern Pillars with glowing warm fire cores
  const lanternXs = [-8.5, -3.2, 3.2, 8.5];
  const fireMat = new THREE.MeshBasicMaterial({ color: 0xff6e30 });
  lanternXs.forEach((lx, idx) => {
    const g = new THREE.Group();
    g.position.set(lx, 0, -4.1);

    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.44, 2.3, 6), stoneMat);
    base.position.y = 1.15;
    base.castShadow = true;
    g.add(base);

    const core = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.52, 0.38), fireMat);
    core.position.y = 2.55;
    g.add(core);

    const roof = new THREE.Mesh(new THREE.ConeGeometry(0.72, 0.55, 6), stoneMat);
    roof.position.y = 3.08;
    g.add(roof);

    const pt = new THREE.PointLight(0xff8442, 8.5, 14, 1.5);
    pt.position.set(0, 2.55, 0.55);
    g.add(pt);
    lanternLights.push({ light: pt, base: 8.5, phase: idx * 1.7 });

    scene.add(g);
  });

  // Distant colossal glowing pale moon (影之刃 iconic moonlit sky!)
  const moonGeo = new THREE.SphereGeometry(5.6, 32, 32);
  const moonMat = new THREE.MeshBasicMaterial({ color: 0xdde8ff });
  const moon = new THREE.Mesh(moonGeo, moonMat);
  moon.position.set(0, 11.5, -42);
  scene.add(moon);

  // Outer moon mist halo
  const haloMat = new THREE.MeshBasicMaterial({
    color: 0x5c7aa8,
    transparent: true,
    opacity: 0.16,
    side: THREE.DoubleSide
  });
  const halo = new THREE.Mesh(new THREE.RingGeometry(5.8, 9.8, 40), haloMat);
  halo.position.set(0, 11.5, -42.5);
  scene.add(halo);

  // Ink-wash silhouette jagged mountain peaks behind the courtyard
  const mtnMat = new THREE.MeshBasicMaterial({ color: 0x182338 });
  const peakSpecs = [
    [-22, 5.5, -28, 12, 13],
    [-11, 4.2, -24, 9, 10],
    [12, 4.8, -25, 10, 11.5],
    [23, 6.2, -29, 13, 14],
    [0, 3.0, -32, 16, 7.5]
  ];
  peakSpecs.forEach(([px, py, pz, r, h]) => {
    const peak = new THREE.Mesh(new THREE.ConeGeometry(r, h, 5), mtnMat);
    peak.position.set(px, py - 1.5, pz);
    peak.rotation.y = Math.random() * Math.PI;
    scene.add(peak);
  });

  // Dark Torii / Ancient Temple Gate arch silhouette in mid-background
  const archMat = new THREE.MeshStandardMaterial({ color: 0x2a3346, roughness: 0.82 });
  const leftCol = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 7.2, 8), archMat);
  leftCol.position.set(-4.6, 3.6, -8.5);
  const rightCol = leftCol.clone();
  rightCol.position.x = 4.6;
  const topBeam = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.45, 0.7), archMat);
  topBeam.position.set(0, 6.8, -8.5);
  const subBeam = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.28, 0.45), archMat);
  subBeam.position.set(0, 5.7, -8.5);
  scene.add(leftCol, rightCol, topBeam, subBeam);
}

buildArena();

// =========================================================================
// 4. RAIN STREAKS & FLOATING EMBER PARTICLES
// =========================================================================
const RAIN_COUNT = 420;
const rainPositions = new Float32Array(RAIN_COUNT * 6);
const rainSpeeds = new Float32Array(RAIN_COUNT);

for (let i = 0; i < RAIN_COUNT; i++) {
  const rx = (Math.random() - 0.5) * 32;
  const ry = Math.random() * 14;
  const rz = (Math.random() - 0.5) * 18 - 2;
  rainSpeeds[i] = 15 + Math.random() * 9;
  rainPositions[i * 6] = rx;
  rainPositions[i * 6 + 1] = ry;
  rainPositions[i * 6 + 2] = rz;
  rainPositions[i * 6 + 3] = rx - 0.14;
  rainPositions[i * 6 + 4] = ry - 0.65;
  rainPositions[i * 6 + 5] = rz;
}
const rainGeo = new THREE.BufferGeometry();
rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
const rainLines = new THREE.LineSegments(
  rainGeo,
  new THREE.LineBasicMaterial({ color: 0x8ea8cf, transparent: true, opacity: 0.28 })
);
scene.add(rainLines);

const EMBER_COUNT = 55;
const emberPos = new Float32Array(EMBER_COUNT * 3);
for (let i = 0; i < EMBER_COUNT; i++) {
  emberPos[i * 3] = (Math.random() - 0.5) * 20;
  emberPos[i * 3 + 1] = Math.random() * 6;
  emberPos[i * 3 + 2] = (Math.random() - 0.5) * 10 - 1;
}
const emberGeo = new THREE.BufferGeometry();
emberGeo.setAttribute('position', new THREE.BufferAttribute(emberPos, 3));
const embers = new THREE.Points(
  emberGeo,
  new THREE.PointsMaterial({ color: 0xff7638, size: 0.09, transparent: true, opacity: 0.78 })
);
scene.add(embers);

function updateWeather(dt, time) {
  const pos = rainGeo.attributes.position.array;
  for (let i = 0; i < RAIN_COUNT; i++) {
    const spd = rainSpeeds[i] * dt;
    pos[i * 6] -= spd * 0.2;
    pos[i * 6 + 1] -= spd;
    if (pos[i * 6 + 1] < 0) {
      pos[i * 6] = (Math.random() - 0.5) * 32;
      pos[i * 6 + 1] = 12 + Math.random() * 4;
    }
    pos[i * 6 + 3] = pos[i * 6] - 0.14;
    pos[i * 6 + 4] = pos[i * 6 + 1] - 0.68;
  }
  rainGeo.attributes.position.needsUpdate = true;

  const ep = emberGeo.attributes.position.array;
  for (let i = 0; i < EMBER_COUNT; i++) {
    ep[i * 3] += Math.sin(time * 0.8 + i) * 0.3 * dt;
    ep[i * 3 + 1] += (0.55 + (i % 5) * 0.12) * dt;
    if (ep[i * 3 + 1] > 7.5) {
      ep[i * 3] = (Math.random() - 0.5) * 20;
      ep[i * 3 + 1] = 0.2;
    }
  }
  emberGeo.attributes.position.needsUpdate = true;

  // Flicker lantern lights
  lanternLights.forEach((l) => {
    l.light.intensity = l.base + Math.sin(time * 7.5 + l.phase) * 0.7 + Math.sin(time * 17 + l.phase) * 0.35;
  });

  // Decay dynamic impact light
  if (impactLight.intensity > 0) {
    impactLight.intensity = Math.max(0, impactLight.intensity - impactLightDecay * dt);
  }
}

// =========================================================================
// 5. 3D VFX POOL (Sparks, Shockwave Rings, Orbs, Ink Afterimages)
// =========================================================================
const vfxList = [];
const sparkGeo = new THREE.BoxGeometry(0.06, 0.06, 0.34);
const orbGeo = new THREE.SphereGeometry(0.11, 10, 10);
const ringGeo = new THREE.RingGeometry(0.25, 0.42, 28);

function spawnSparks(x, y, z, color = 0xffcc55, count = 16, speed = 8) {
  const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 1 });
  for (let i = 0; i < count; i++) {
    const m = new THREE.Mesh(sparkGeo, mat.clone());
    m.position.set(x, y, z);
    const theta = Math.random() * Math.PI * 2;
    const phi = (Math.random() - 0.35) * Math.PI;
    const spd = speed * (0.45 + Math.random() * 0.9);
    const vx = Math.cos(theta) * Math.cos(phi) * spd;
    const vy = Math.sin(phi) * spd + 2.2;
    const vz = Math.sin(theta) * Math.cos(phi) * spd * 0.5;
    m.lookAt(x + vx, y + vy, z + vz);
    scene.add(m);
    vfxList.push({ mesh: m, type: 'spark', vx, vy, vz, life: 0.32 + Math.random() * 0.22, maxLife: 0.54 });
  }
}

function spawnShockwave(x, y, z, color = 0xff4433, maxScale = 4.2, flat = false) {
  const mat = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.92,
    side: THREE.DoubleSide
  });
  const m = new THREE.Mesh(ringGeo, mat);
  m.position.set(x, y, z);
  if (flat) m.rotation.x = -Math.PI / 2;
  scene.add(m);
  vfxList.push({ mesh: m, type: 'ring', maxScale, life: 0.34, maxLife: 0.34 });
}

function spawnElixirOrb(x, y, z) {
  const mat = new THREE.MeshBasicMaterial({ color: 0x3ef2b0, transparent: true, opacity: 0.95 });
  const m = new THREE.Mesh(orbGeo, mat);
  m.position.set(x, y, z);
  scene.add(m);
  vfxList.push({
    mesh: m,
    type: 'orb',
    angle: Math.random() * Math.PI * 2,
    cx: x,
    vy: 2.0 + Math.random() * 1.1,
    life: 0.72,
    maxLife: 0.72
  });
}

function spawnAfterimage(x, y, facing, color = 0xd93026) {
  const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.42, wireframe: false });
  const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.26, 0.95, 6, 10), mat);
  m.position.set(x, y + 1.05, 0);
  m.rotation.z = -facing * 0.25;
  scene.add(m);
  vfxList.push({ mesh: m, type: 'fade', life: 0.26, maxLife: 0.26 });
}

function updateVFX(dt) {
  for (let i = vfxList.length - 1; i >= 0; i--) {
    const v = vfxList[i];
    v.life -= dt;
    const t = Math.max(0, v.life / v.maxLife);
    if (v.life <= 0) {
      scene.remove(v.mesh);
      v.mesh.material.dispose();
      vfxList.splice(i, 1);
      continue;
    }
    if (v.type === 'spark') {
      v.vy -= 14 * dt;
      v.mesh.position.x += v.vx * dt;
      v.mesh.position.y += v.vy * dt;
      v.mesh.position.z += v.vz * dt;
      v.mesh.material.opacity = t;
      v.mesh.scale.setScalar(0.4 + t * 0.8);
    } else if (v.type === 'ring') {
      const s = 0.5 + (1 - t) * v.maxScale;
      v.mesh.scale.setScalar(s);
      v.mesh.material.opacity = t * 0.9;
    } else if (v.type === 'orb') {
      v.angle += dt * 7;
      v.mesh.position.x = v.cx + Math.cos(v.angle) * 0.55;
      v.mesh.position.y += v.vy * dt;
      v.mesh.position.z = Math.sin(v.angle) * 0.55;
      v.mesh.material.opacity = t;
      v.mesh.scale.setScalar(t);
    } else if (v.type === 'fade') {
      v.mesh.material.opacity = t * 0.42;
      v.mesh.scale.y = 1 + (1 - t) * 0.15;
    }
  }
}

// =========================================================================
// 6. 3D RIBBON SWORD TRAIL (Signature Phantom Blade Glowing Ink Slash!)
// =========================================================================
class BladeTrail {
  constructor(color = 0xff2f26, maxPoints = 14) {
    this.maxPoints = maxPoints;
    this.history = [];
    this.active = false;

    const vertCount = maxPoints * 2;
    this.positions = new Float32Array(vertCount * 3);
    const indices = [];
    for (let i = 0; i < maxPoints - 1; i++) {
      const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
      indices.push(a, b, c, b, d, c);
    }
    this.geo = new THREE.BufferGeometry();
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    this.geo.setIndex(indices);

    this.mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    this.mesh = new THREE.Mesh(this.geo, this.mat);
    this.mesh.frustumCulled = false;
    scene.add(this.mesh);
  }

  sample(basePos, tipPos, isActive) {
    if (isActive) {
      this.history.unshift({ base: basePos.clone(), tip: tipPos.clone() });
      if (this.history.length > this.maxPoints) this.history.pop();
    } else if (this.history.length > 0) {
      this.history.pop();
    }

    if (this.history.length < 2) {
      this.mesh.visible = false;
      return;
    }
    this.mesh.visible = true;
    for (let i = 0; i < this.maxPoints; i++) {
      const h = this.history[Math.min(i, this.history.length - 1)];
      this.positions[i * 6] = h.base.x;
      this.positions[i * 6 + 1] = h.base.y;
      this.positions[i * 6 + 2] = h.base.z;
      this.positions[i * 6 + 3] = h.tip.x;
      this.positions[i * 6 + 4] = h.tip.y;
      this.positions[i * 6 + 5] = h.tip.z;
    }
    this.geo.attributes.position.needsUpdate = true;
  }

  clear() {
    this.history = [];
    this.mesh.visible = false;
  }
}

// =========================================================================
// 7. 3D ARTICULATED WUXIA FIGHTER CLASS
// =========================================================================
const ARENA_HALF_W = 9.2;

class Fighter3D {
  constructor(role, isLeft) {
    this.role = role; // 'sword' | 'cannon'
    this.name = role === 'sword' ? '影剑客' : '机关炮侠';
    this.isLeft = isLeft;
    this.wins = 0;
    this.stats = { hits: 0, parries: 0, ults: 0 };

    this.root = new THREE.Group();
    scene.add(this.root);

    this.buildModel();
    if (role === 'sword') {
      this.trail = new BladeTrail(0xff3026, 14);
    } else {
      this.trail = new BladeTrail(0xffb833, 10);
    }

    this.resetForRound();
  }

  buildModel() {
    const isSword = this.role === 'sword';
    const armorMat = new THREE.MeshStandardMaterial({
      color: isSword ? 0x3d4860 : 0x4f4438,
      emissive: isSword ? 0x131928 : 0x1c150e,
      roughness: 0.3,
      metalness: 0.65
    });
    const clothMat = new THREE.MeshStandardMaterial({
      color: isSword ? 0x4e5b76 : 0x5d4f40,
      emissive: isSword ? 0x0d121d : 0x14100a,
      roughness: 0.68,
      metalness: 0.16
    });
    const accentColor = isSword ? 0xf03d32 : 0xf7c252;
    const accentMat = new THREE.MeshStandardMaterial({
      color: accentColor,
      emissive: accentColor,
      emissiveIntensity: 1.05,
      roughness: 0.28
    });
    const eyeMat = new THREE.MeshBasicMaterial({ color: isSword ? 0xff5245 : 0xffd65a });
    const steelMat = new THREE.MeshStandardMaterial({
      color: 0xeaf0ff,
      emissive: 0x222a3a,
      roughness: 0.18,
      metalness: 0.9
    });

    // Subtle personal rim light so each fighter always pops clearly
    const selfLight = new THREE.PointLight(isSword ? 0xff9888 : 0xffdc90, 2.4, 4.5, 1.5);
    selfLight.position.set(0.3, 1.6, 1.3);
    this.root.add(selfLight);

    // Body rig container (moves for crouching/leaning/KO)
    this.body = new THREE.Group();
    this.root.add(this.body);

    // Torso (tapered armored martial vest)
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.22, 0.82, 8), armorMat);
    torso.position.y = 1.24;
    torso.castShadow = true;
    this.body.add(torso);

    // Shoulder pauldrons
    const pauldronGeo = new THREE.SphereGeometry(0.16, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.6);
    const pL = new THREE.Mesh(pauldronGeo, armorMat);
    pL.position.set(0, 1.56, 0.32);
    const pR = pL.clone();
    pR.position.z = -0.32;
    this.body.add(pL, pR);

    // Waist belt with glowing buckle
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.25, 0.12, 8), accentMat);
    belt.position.y = 0.86;
    this.body.add(belt);

    // Head
    this.headGroup = new THREE.Group();
    this.headGroup.position.set(0, 1.82, 0);
    this.body.add(this.headGroup);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.21, 14, 12), armorMat);
    head.castShadow = true;
    this.headGroup.add(head);

    // Glowing eyes facing +X (local forward)
    const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.045, 0.08), eyeMat);
    eyeL.position.set(0.18, 0.03, 0.07);
    const eyeR = eyeL.clone();
    eyeR.position.z = -0.07;
    this.headGroup.add(eyeL, eyeR);

    // Role-specific headgear & flowing cloth!
    if (isSword) {
      // Hair topknot / ninja headband + 5-segment animated flowing crimson scarf!
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.20, 0.03, 6, 16), accentMat);
      band.rotation.x = Math.PI / 2;
      band.position.y = 0.06;
      this.headGroup.add(band);

      this.scarfSegs = [];
      const scarfMat = new THREE.MeshStandardMaterial({
        color: 0xb81d18,
        emissive: 0x550806,
        roughness: 0.6,
        side: THREE.DoubleSide
      });
      for (let i = 0; i < 5; i++) {
        const seg = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.05, 0.14 - i * 0.015), scarfMat);
        seg.position.set(-0.22 - i * 0.26, 1.62 - i * 0.05, 0);
        this.body.add(seg);
        this.scarfSegs.push(seg);
      }

      // 3D Crimson-Ink Spiky Aura on back (Hidden until Ultimate — Frame 14 Left homage!)
      this.auraGroup = new THREE.Group();
      this.auraGroup.position.set(-0.25, 1.35, 0);
      this.auraGroup.visible = false;
      const spikeMat = new THREE.MeshBasicMaterial({ color: 0xff3228, transparent: true, opacity: 0.92 });
      for (let i = 0; i < 7; i++) {
        const sp = new THREE.Mesh(new THREE.ConeGeometry(0.08, 1.15 + (i % 2) * 0.45, 5), spikeMat);
        sp.rotation.z = Math.PI * 0.5 + (i - 3) * 0.24;
        sp.position.y = (i - 3) * 0.15;
        this.auraGroup.add(sp);
      }
      this.body.add(this.auraGroup);
    } else {
      // Iconic Wuxia Ronin Bamboo-Steel Hat (斗笠) with glowing gold rim!
      const hat = new THREE.Mesh(new THREE.ConeGeometry(0.68, 0.34, 16), clothMat);
      hat.position.y = 0.22;
      hat.castShadow = true;
      this.headGroup.add(hat);

      const hatRim = new THREE.Mesh(new THREE.TorusGeometry(0.67, 0.022, 6, 24), accentMat);
      hatRim.rotation.x = Math.PI / 2;
      hatRim.position.y = 0.06;
      this.headGroup.add(hatRim);

      this.scarfSegs = [];
    }

    // Legs
    const legGeo = new THREE.CapsuleGeometry(0.095, 0.58, 5, 8);
    this.legL = new THREE.Group();
    this.legL.position.set(0, 0.82, 0.14);
    const legLMesh = new THREE.Mesh(legGeo, clothMat);
    legLMesh.position.y = -0.38;
    legLMesh.castShadow = true;
    this.legL.add(legLMesh);

    this.legR = new THREE.Group();
    this.legR.position.set(0, 0.82, -0.14);
    const legRMesh = new THREE.Mesh(legGeo, clothMat);
    legRMesh.position.y = -0.38;
    legRMesh.castShadow = true;
    this.legR.add(legRMesh);
    this.body.add(this.legL, this.legR);

    // Arms
    const armGeo = new THREE.CapsuleGeometry(0.075, 0.48, 5, 8);
    this.armL = new THREE.Group();
    this.armL.position.set(0, 1.52, 0.3);
    const armLMesh = new THREE.Mesh(armGeo, armorMat);
    armLMesh.position.y = -0.28;
    this.armL.add(armLMesh);

    this.armR = new THREE.Group();
    this.armR.position.set(0, 1.52, -0.3);
    const armRMesh = new THREE.Mesh(armGeo, armorMat);
    armRMesh.position.y = -0.28;
    this.armR.add(armRMesh);
    this.body.add(this.armL, this.armR);

    // Weapons!
    if (isSword) {
      // Katana / Phantom Blade attached to armR
      this.weaponGroup = new THREE.Group();
      this.weaponGroup.position.set(0, -0.52, 0);
      this.armR.add(this.weaponGroup);

      const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.34, 8), armorMat);
      const guard = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.18), accentMat);
      guard.position.y = 0.16;
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.55, 0.02), steelMat);
      blade.position.y = 0.96;
      const glowEdge = new THREE.Mesh(
        new THREE.BoxGeometry(0.025, 1.52, 0.024),
        new THREE.MeshBasicMaterial({ color: 0xff3b2f })
      );
      glowEdge.position.set(0.032, 0.96, 0);
      this.weaponGroup.add(hilt, guard, blade, glowEdge);

      this.bladeBase = new THREE.Object3D();
      this.bladeBase.position.set(0, 0.25, 0);
      this.bladeTip = new THREE.Object3D();
      this.bladeTip.position.set(0, 1.72, 0);
      this.weaponGroup.add(this.bladeBase, this.bladeTip);

      // Jade Spirit Gourd (灵葫芦 — evolved from the little bottle in Frame 1-6!)
      this.gourdGroup = new THREE.Group();
      const gourdMat = new THREE.MeshStandardMaterial({
        color: 0x2cc98d,
        emissive: 0x168055,
        emissiveIntensity: 0.9,
        roughness: 0.25
      });
      const gBot = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 10), gourdMat);
      const gTop = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 10), gourdMat);
      gTop.position.y = 0.15;
      this.gourdGroup.add(gBot, gTop);
      this.gourdGroup.position.set(0, -0.52, 0);
      this.armL.add(this.gourdGroup);
    } else {
      // Clockwork Curved Hook-Blaster (机关弯钩铳)
      this.blasterGroup = new THREE.Group();
      this.blasterGroup.position.set(0, -0.52, 0);
      this.armR.add(this.blasterGroup);

      const gunBody = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.15, 0.12), armorMat);
      gunBody.position.set(0.24, 0, 0);
      const hookTip = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.34, 6), accentMat);
      hookTip.position.set(0.56, -0.1, 0);
      hookTip.rotation.z = -Math.PI * 0.72;
      const muzzleGlow = new THREE.Mesh(
        new THREE.SphereGeometry(0.065, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0xffc440 })
      );
      muzzleGlow.position.set(0.54, 0.03, 0);
      this.blasterGroup.add(gunBody, hookTip, muzzleGlow);

      this.bladeBase = new THREE.Object3D();
      this.bladeBase.position.set(0.15, 0, 0);
      this.bladeTip = new THREE.Object3D();
      this.bladeTip.position.set(0.65, -0.15, 0);
      this.blasterGroup.add(this.bladeBase, this.bladeTip);

      // Colossal 3-Barrel Dragon Heavy Cannon (三管玄铁重炮 — Frame 14 Right!)
      this.cannonGroup = new THREE.Group();
      this.cannonGroup.position.set(0.35, 1.38, 0.12);
      this.cannonGroup.visible = false;
      const coreBox = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.48, 0.44), armorMat);
      this.cannonGroup.add(coreBox);
      [-0.28, 0, 0.28].forEach((ang, idx) => {
        const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 1.25, 10), armorMat);
        barrel.rotation.z = Math.PI / 2 + ang;
        barrel.position.set(0.78, Math.sin(-ang) * 0.36, (idx - 1) * 0.06);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.025, 6, 12), accentMat);
        ring.rotation.y = Math.PI / 2;
        ring.rotation.x = ang;
        ring.position.set(1.36, Math.sin(-ang) * 0.62, (idx - 1) * 0.06);
        this.cannonGroup.add(barrel, ring);
      });
      this.body.add(this.cannonGroup);
    }

    // Translucent Golden Guard / Parry Ring
    this.guardRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.72, 0.035, 8, 28),
      new THREE.MeshBasicMaterial({ color: 0xffd25a, transparent: true, opacity: 0.0 })
    );
    this.guardRing.position.set(0.45, 1.25, 0);
    this.guardRing.rotation.y = Math.PI / 2;
    this.body.add(this.guardRing);
  }

  resetForRound() {
    this.x = this.isLeft ? -4.2 : 4.2;
    this.y = 0;
    this.vx = 0;
    this.vy = 0;
    this.facing = this.isLeft ? 1 : -1;
    this.onGround = true;

    this.maxHp = 100;
    this.hp = 100;
    this.maxQi = 100;
    this.qi = 25;

    this.state = 'idle'; // idle, walk, jump, guard, attack, dive, shoot, special, ult, hurt, knocked, ko
    this.stateTimer = 0;
    this.stateDuration = 0;
    this.comboStep = 0;
    this.comboWindow = 0;
    this.hitCount = 0;
    this.comboDisplayTimer = 0;
    this.attackHasHit = false;
    this.parryWindow = 0;
    this.invulnTimer = 0;
    this.specialCooldown = 0;
    this.attackCooldown = 0;
    this.walkPhase = 0;
    this.orbTimer = 0;
    this.afterimageTimer = 0;

    this.aiThinkTimer = 0;
    this.aiMove = 0;

    if (this.auraGroup) this.auraGroup.visible = false;
    if (this.cannonGroup) this.cannonGroup.visible = false;
    if (this.blasterGroup) this.blasterGroup.visible = true;
    this.trail.clear();
    this.syncTransform(0);
  }

  addQi(v) {
    this.qi = Math.min(this.maxQi, Math.max(0, this.qi + v));
  }

  takeDamage(dmg, knockVx, knockVy, heavy = false, attacker = null, projectile = null) {
    if (this.invulnTimer > 0 || this.state === 'ko') return 'ignored';

    // Check Guard / Perfect Parry!
    if (this.state === 'guard') {
      if (this.parryWindow > 0) {
        // PERFECT PARRY (完美弹反!)
        this.stats.parries++;
        this.addQi(35);
        this.invulnTimer = 0.25;
        SFX.parry();
        hitstopTimer = 0.14;
        triggerShake(0.35, 0.22);
        flashLight(this.x + this.facing * 0.5, this.y + 1.3, 0.5, 0xffd25a, 18);
        spawnSparks(this.x + this.facing * 0.4, this.y + 1.3, 0, 0xffdd66, 26, 11);
        spawnShockwave(this.x + this.facing * 0.4, this.y + 1.3, 0.2, 0xffd25a, 3.8);
        showBanner('完美弹反!', `${this.name} 识破杀招`, 0.85);

        // Stagger melee attacker or reflect projectile!
        if (projectile) {
          projectile.owner = this;
          projectile.vx = -projectile.vx * 1.45;
          projectile.vy = Math.abs(projectile.vy) * 0.2;
          projectile.dmg *= 1.3;
          return 'reflected';
        } else if (attacker) {
          attacker.state = 'hurt';
          attacker.stateTimer = 0;
          attacker.stateDuration = 0.52;
          attacker.vx = -attacker.facing * 6.5;
        }
        return 'parried';
      } else {
        // Regular block (reduces damage by 70%)
        const chip = Math.max(2, dmg * 0.28);
        this.hp = Math.max(1, this.hp - chip);
        this.vx = knockVx * 0.45;
        this.addQi(8);
        SFX.parry();
        spawnSparks(this.x + this.facing * 0.4, this.y + 1.25, 0, 0xbfd4ff, 10, 6);
        return 'blocked';
      }
    }

    // Normal Hit
    this.hp = Math.max(0, this.hp - dmg);
    this.addQi(dmg * 0.5);
    if (attacker) {
      attacker.stats.hits++;
      attacker.addQi(dmg * 0.72);
      attacker.hitCount++;
      attacker.comboDisplayTimer = 1.8;
    }

    SFX.hit(heavy);
    hitstopTimer = heavy ? 0.11 : 0.05;
    triggerShake(heavy ? 0.36 : 0.14, heavy ? 0.24 : 0.11);
    flashLight(this.x, this.y + 1.25, 0.5, heavy ? 0xff3b26 : 0xffaa66, heavy ? 14 : 7);
    spawnSparks(this.x, this.y + 1.25, 0, heavy ? 0xff4530 : 0xffcc88, heavy ? 22 : 12, heavy ? 10 : 7);
    if (heavy) spawnShockwave(this.x, this.y + 1.2, 0.2, 0xff3c28, 3.6);

    this.vx = knockVx;
    this.vy = knockVy;
    if (knockVy > 1.5) this.onGround = false;

    if (this.hp <= 0) {
      this.state = 'ko';
      this.stateTimer = 0;
      this.vx = knockVx * 1.25;
      this.vy = 6.2;
      this.onGround = false;
      if (this.auraGroup) this.auraGroup.visible = false;
      if (this.cannonGroup) this.cannonGroup.visible = false;
      return 'ko';
    }

    this.state = heavy ? 'knocked' : 'hurt';
    this.stateTimer = 0;
    this.stateDuration = heavy ? 0.62 : 0.24;
    if (heavy) this.invulnTimer = 0.52;
    if (this.auraGroup) this.auraGroup.visible = false;
    if (this.cannonGroup) {
      this.cannonGroup.visible = false;
      if (this.blasterGroup) this.blasterGroup.visible = true;
    }
    return 'hit';
  }

  update(dt, opponent, input, time) {
    this.stateTimer += dt;
    if (this.invulnTimer > 0) this.invulnTimer -= dt;
    if (this.specialCooldown > 0) this.specialCooldown -= dt;
    if (this.attackCooldown > 0) this.attackCooldown -= dt;
    if (this.parryWindow > 0) this.parryWindow -= dt;
    if (this.comboWindow > 0) {
      this.comboWindow -= dt;
      if (this.comboWindow <= 0) this.comboStep = 0;
    }
    if (this.comboDisplayTimer > 0) {
      this.comboDisplayTimer -= dt;
      if (this.comboDisplayTimer <= 0) this.hitCount = 0;
    }

    if (gameState === MODE.PLAYING && this.state !== 'ko') {
      this.addQi(dt * 3.8);
    }

    const canAct = (this.state === 'idle' || this.state === 'walk' || this.state === 'jump') && gameState === MODE.PLAYING;

    if (canAct && opponent) {
      this.facing = opponent.x >= this.x ? 1 : -1;
    }

    // Guard release
    if (this.state === 'guard' && (!input || !input.guard)) {
      this.state = 'idle';
    }

    if (canAct && input) {
      if (input.ult && this.qi >= this.maxQi) {
        this.startUltimate(opponent);
      } else if (input.guard && this.onGround) {
        this.state = 'guard';
        this.stateTimer = 0;
        this.parryWindow = 0.24;
        this.vx *= 0.3;
      } else if (input.spc && this.specialCooldown <= 0) {
        this.startSpecial(opponent);
      } else if (input.atk && this.attackCooldown <= 0) {
        this.startAttack(opponent);
      } else if (input.up && this.onGround) {
        this.vy = 11.4;
        this.onGround = false;
        this.state = 'jump';
        this.stateTimer = 0;
        spawnShockwave(this.x, 0.06, 0, 0x99b8e0, 1.5, true);
        SFX.dash();
      }
    }

    // Movement
    if (canAct && input) {
      const speed = this.role === 'sword' ? 6.6 : 5.9;
      const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      if (dir !== 0) {
        this.vx = dir * speed;
        this.facing = dir;
        if (this.onGround) {
          this.state = 'walk';
          this.walkPhase += dt * 13;
        }
      } else {
        this.vx *= 0.72;
        if (Math.abs(this.vx) < 0.15) this.vx = 0;
        if (this.onGround && this.state === 'walk') this.state = 'idle';
      }
    }

    this.updateActiveState(dt, opponent);

    // Physics
    if (!this.onGround) {
      this.vy -= 28.5 * dt;
    }
    this.x += this.vx * dt;
    this.y += this.vy * dt;

    if (!canAct && this.onGround && this.state !== 'ult') {
      this.vx *= Math.pow(0.05, dt);
    }

    // Clamp to stone courtyard
    if (this.x < -ARENA_HALF_W) { this.x = -ARENA_HALF_W; if (this.vx < 0) this.vx = 0; }
    if (this.x > ARENA_HALF_W) { this.x = ARENA_HALF_W; if (this.vx > 0) this.vx = 0; }

    // Ground landing
    if (this.y <= 0) {
      this.y = 0;
      if (!this.onGround) {
        this.onGround = true;
        this.vy = 0;
        if (this.state === 'jump') this.state = 'idle';
        if (this.state === 'dive') {
          spawnShockwave(this.x, 0.08, 0, 0xff3b2f, 3.0, true);
          spawnSparks(this.x, 0.2, 0, 0xff5a3a, 14, 7);
          triggerShake(0.22, 0.14);
          this.state = 'idle';
          this.attackCooldown = 0.22;
        }
      }
    }

    // Soft body separation
    if (opponent && this.state !== 'ko' && opponent.state !== 'ko' && this.state !== 'ult') {
      const dx = this.x - opponent.x;
      const dist = Math.abs(dx);
      if (dist < 1.05 && Math.abs(this.y - opponent.y) < 1.6) {
        const push = (1.05 - dist) * 0.5;
        const sign = dx === 0 ? (this.isLeft ? -1 : 1) : Math.sign(dx);
        this.x += sign * push;
        opponent.x -= sign * push;
      }
    }

    this.syncTransform(time);
  }

  startAttack(opponent) {
    if (opponent) this.facing = opponent.x >= this.x ? 1 : -1;
    this.attackHasHit = false;

    if (this.role === 'sword') {
      if (!this.onGround) {
        this.state = 'dive';
        this.stateTimer = 0;
        this.stateDuration = 0.55;
        this.vx = this.facing * 9.5;
        this.vy = -8.5;
        SFX.slash(3);
      } else {
        this.comboStep = (this.comboStep % 3) + 1;
        this.comboWindow = 0.72;
        this.state = 'attack';
        this.stateTimer = 0;
        this.stateDuration = this.comboStep === 3 ? 0.36 : 0.26;
        this.attackCooldown = this.comboStep === 3 ? 0.34 : 0.18;
        this.vx = this.facing * (this.comboStep === 3 ? 6.2 : 3.6);
        SFX.slash(this.comboStep);
      }
    } else {
      const dist = opponent ? Math.abs(opponent.x - this.x) : 99;
      if (dist < 2.25 && Math.abs((opponent?.y || 0) - this.y) < 1.8) {
        this.state = 'attack';
        this.stateTimer = 0;
        this.stateDuration = 0.28;
        this.attackCooldown = 0.34;
        this.vx = this.facing * 3.2;
        SFX.slash(1);
      } else {
        this.state = 'shoot';
        this.stateTimer = 0;
        this.stateDuration = 0.24;
        this.attackCooldown = 0.38;
        this.vx = -this.facing * 1.6;
        SFX.blaster();
        spawnProjectile(this, 'bolt', this.x + this.facing * 0.95, this.y + 1.28, this.facing * 15.5, 0);
        flashLight(this.x + this.facing * 0.95, this.y + 1.28, 0.3, 0xffc440, 8);
      }
    }
  }

  startSpecial(opponent) {
    if (opponent) this.facing = opponent.x >= this.x ? 1 : -1;
    if (this.role === 'sword') {
      this.state = 'special';
      this.stateTimer = 0;
      this.stateDuration = 0.65;
      this.specialCooldown = 3.2;
      this.vx = 0;
      this.orbTimer = 0;
      SFX.elixir();
    } else {
      this.state = 'special';
      this.stateTimer = 0;
      this.stateDuration = 0.3;
      this.specialCooldown = 2.0;
      this.invulnTimer = 0.25;
      this.vx = -this.facing * 14.5;
      this.vy = 3.5;
      this.onGround = false;
      this.addQi(15);
      SFX.dash();
      spawnAfterimage(this.x, this.y, this.facing, 0xeab349);
    }
  }

  startUltimate(opponent) {
    if (opponent) this.facing = opponent.x >= this.x ? 1 : -1;
    this.qi = 0;
    this.stats.ults++;
    this.attackHasHit = false;
    this.invulnTimer = 0.55;
    this.vx = 0;

    SFX.taiko();
    cinematicCamTimer = 0.72;
    cinematicFocusX = this.x;

    if (this.role === 'sword') {
      this.state = 'ult';
      this.stateTimer = 0;
      this.stateDuration = 0.72;
      if (this.auraGroup) this.auraGroup.visible = true;
      showBanner('奥义 · 墨焰破空斩', '影剑客 · 杀意爆发', 0.9);
      flashLight(this.x, this.y + 1.5, 0.6, 0xff2b20, 18);
      spawnShockwave(this.x, this.y + 1.3, 0.2, 0xff2b20, 4.5);
    } else {
      this.state = 'ult';
      this.stateTimer = 0;
      this.stateDuration = 0.82;
      if (this.blasterGroup) this.blasterGroup.visible = false;
      if (this.cannonGroup) this.cannonGroup.visible = true;
      showBanner('奥义 · 三管玄铁重炮', '机关炮侠 · 火力全开', 0.9);
      flashLight(this.x + this.facing * 0.8, this.y + 1.4, 0.6, 0xffb830, 18);
      spawnShockwave(this.x + this.facing * 0.8, this.y + 1.4, 0.2, 0xffb830, 4.2);
    }
  }

  updateActiveState(dt, opponent) {
    if (this.state === 'attack') {
      if (!this.attackHasHit && this.stateTimer >= 0.07 && this.stateTimer <= 0.22 && opponent) {
        const reach = this.role === 'sword' ? 2.45 : 2.15;
        const dx = (opponent.x - this.x) * this.facing;
        const dy = Math.abs(opponent.y - this.y);
        if (dx > -0.4 && dx < reach && dy < 1.85) {
          this.attackHasHit = true;
          const isFinisher = this.role === 'sword' && this.comboStep === 3;
          const dmg = isFinisher ? 15 : 10;
          opponent.takeDamage(dmg, this.facing * (isFinisher ? 8.5 : 4.2), isFinisher ? 4.8 : 1.5, isFinisher, this);
        }
      }
      if (this.stateTimer >= this.stateDuration) this.state = 'idle';
    } else if (this.state === 'shoot') {
      if (this.stateTimer >= this.stateDuration) this.state = 'idle';
    } else if (this.state === 'dive') {
      if (!this.attackHasHit && opponent) {
        if (Math.abs(opponent.x - this.x) < 1.9 && Math.abs(opponent.y - this.y) < 1.9) {
          this.attackHasHit = true;
          opponent.takeDamage(16, this.facing * 8.0, 4.5, true, this);
        }
      }
      if (this.stateTimer >= this.stateDuration) this.state = 'idle';
    } else if (this.state === 'special') {
      if (this.role === 'sword') {
        this.orbTimer += dt;
        if (this.orbTimer >= 0.11) {
          this.orbTimer = 0;
          spawnElixirOrb(this.x, this.y + 1.0, 0);
        }
        if (this.stateTimer >= this.stateDuration) {
          this.hp = Math.min(this.maxHp, this.hp + 16);
          this.addQi(30);
          flashLight(this.x, this.y + 1.3, 0.4, 0x3ef2b0, 10);
          this.state = 'idle';
        }
      } else {
        this.afterimageTimer += dt;
        if (this.afterimageTimer >= 0.06) {
          this.afterimageTimer = 0;
          spawnAfterimage(this.x, this.y, this.facing, 0xeab349);
        }
        if (this.stateTimer >= this.stateDuration) this.state = this.onGround ? 'idle' : 'jump';
      }
    } else if (this.state === 'ult') {
      if (this.role === 'sword') {
        if (this.stateTimer >= 0.2 && this.stateTimer <= 0.56) {
          this.vx = this.facing * 20.5;
          this.afterimageTimer += dt;
          if (this.afterimageTimer >= 0.045) {
            this.afterimageTimer = 0;
            spawnAfterimage(this.x, this.y, this.facing, 0xff2f26);
          }
          if (!this.attackHasHit && opponent) {
            if (Math.abs(opponent.x - this.x) < 2.3 && Math.abs(opponent.y - this.y) < 2.1) {
              this.attackHasHit = true;
              opponent.takeDamage(28, this.facing * 12.0, 6.2, true, this);
            }
          }
        } else {
          this.vx *= 0.8;
        }
        if (this.stateTimer >= this.stateDuration) {
          if (this.auraGroup) this.auraGroup.visible = false;
          this.state = 'idle';
        }
      } else {
        if (!this.attackHasHit && this.stateTimer >= 0.28) {
          this.attackHasHit = true;
          this.vx = -this.facing * 7.0;
          SFX.cannon();
          triggerShake(0.42, 0.3);
          flashLight(this.x + this.facing * 1.4, this.y + 1.4, 0.6, 0xff7b22, 22);
          [-0.2, 0, 0.2].forEach((ang) => {
            const spd = 14.5;
            spawnProjectile(
              this,
              'cannonball',
              this.x + this.facing * 1.5,
              this.y + 1.42,
              Math.cos(ang) * spd * this.facing,
              Math.sin(ang) * spd + 1.2
            );
          });
        }
        if (this.stateTimer >= this.stateDuration) {
          if (this.cannonGroup) this.cannonGroup.visible = false;
          if (this.blasterGroup) this.blasterGroup.visible = true;
          this.state = 'idle';
        }
      }
    } else if (this.state === 'hurt' || this.state === 'knocked') {
      if (this.stateTimer >= this.stateDuration && this.onGround) {
        this.state = 'idle';
      }
    }
  }

  syncTransform(time) {
    this.root.position.set(this.x, this.y, 0);
    // Rotate character so local +X faces right (0) or left (PI)
    const targetRotY = this.facing === 1 ? 0 : Math.PI;
    this.root.rotation.y += (targetRotY - this.root.rotation.y) * 0.35;

    // Procedural martial arts animation
    const st = this.state;
    const t = this.stateTimer;
    const dur = this.stateDuration || 0.3;
    const prog = Math.min(1, t / dur);

    // Reset body defaults
    this.body.position.y = 0;
    this.body.rotation.set(0, 0, 0);
    this.legL.rotation.set(0, 0, 0);
    this.legR.rotation.set(0, 0, 0);
    this.armL.rotation.set(0, 0, 0);
    this.armR.rotation.set(0, 0, 0);
    this.guardRing.material.opacity = 0;

    if (st === 'knocked' || st === 'ko') {
      this.body.position.y = 0.25;
      this.body.rotation.z = Math.PI * 0.48;
      this.legL.rotation.z = 0.35;
      this.legR.rotation.z = -0.25;
      this.armR.rotation.z = 1.2;
    } else if (st === 'walk') {
      this.body.rotation.z = -0.16;
      this.body.position.y = Math.abs(Math.sin(this.walkPhase)) * 0.08;
      this.legL.rotation.z = Math.sin(this.walkPhase) * 0.65;
      this.legR.rotation.z = -Math.sin(this.walkPhase) * 0.65;
      this.armL.rotation.z = -Math.sin(this.walkPhase) * 0.45;
      this.armR.rotation.z = this.role === 'sword' ? -0.45 : 1.35;
    } else if (st === 'jump') {
      this.legL.rotation.z = 0.45;
      this.legR.rotation.z = -0.35;
      this.armL.rotation.z = 0.7;
      this.armR.rotation.z = this.role === 'sword' ? -0.8 : 1.2;
    } else if (st === 'guard') {
      this.body.position.y = -0.1;
      this.armR.rotation.z = 1.35;
      this.armL.rotation.z = 1.1;
      this.guardRing.material.opacity = this.parryWindow > 0 ? 0.92 : 0.35;
      this.guardRing.material.color.setHex(this.parryWindow > 0 ? 0xffe066 : 0x7ca2d6);
    } else if (st === 'attack') {
      this.body.rotation.z = -0.22;
      if (this.role === 'sword') {
        const swing = this.comboStep === 2 ? (-0.9 + prog * 2.8) : (2.3 - prog * 3.2);
        this.armR.rotation.z = swing;
        this.armR.rotation.y = (prog - 0.5) * 1.4;
        this.armL.rotation.z = -0.6;
      } else {
        this.armR.rotation.z = 2.1 - prog * 2.5;
      }
    } else if (st === 'dive') {
      this.body.rotation.z = -0.55;
      this.armR.rotation.z = 1.6;
      this.legL.rotation.z = -0.5;
    } else if (st === 'shoot') {
      this.armR.rotation.z = 1.55 + (t < 0.09 ? 0.22 : 0);
      this.armL.rotation.z = -0.4;
    } else if (st === 'special' && this.role === 'sword') {
      this.body.position.y = -0.12;
      this.armL.rotation.z = 2.35; // Lift spirit gourd to mouth!
      this.armR.rotation.z = -0.35;
    } else if (st === 'ult') {
      if (this.role === 'sword') {
        this.body.rotation.z = -0.36;
        this.armR.rotation.z = 2.4 - prog * 3.6;
      } else {
        this.body.rotation.z = 0.14;
        this.armR.rotation.z = 1.45;
        this.armL.rotation.z = 1.35;
      }
    } else {
      // Breathing martial idle stance
      const breath = Math.sin(time * 3.2 + (this.isLeft ? 0 : 2)) * 0.04;
      this.body.position.y = breath;
      this.legL.rotation.z = 0.18;
      this.legR.rotation.z = -0.18;
      this.armL.rotation.z = 0.25 + breath;
      this.armR.rotation.z = this.role === 'sword' ? -0.3 + breath : 1.42 + breath;
    }

    // Animate flowing crimson scarf segments!
    if (this.scarfSegs.length > 0) {
      this.scarfSegs.forEach((seg, i) => {
        const wave = Math.sin(time * 8 - i * 0.9) * (0.06 + i * 0.025);
        const speedPull = Math.min(0.45, Math.abs(this.vx) * 0.04);
        seg.position.x = -0.22 - i * (0.24 + speedPull * 0.08);
        seg.position.y = 1.62 - i * 0.04 + wave;
        seg.rotation.z = wave * 1.4;
      });
    }

    // Update 3D Glowing Blade Trail!
    const trailOn = st === 'attack' || st === 'dive' || (st === 'ult' && this.role === 'sword');
    if (this.bladeBase && this.bladeTip) {
      this.root.updateMatrixWorld(true);
      const bPos = new THREE.Vector3();
      const tPos = new THREE.Vector3();
      this.bladeBase.getWorldPosition(bPos);
      this.bladeTip.getWorldPosition(tPos);
      this.trail.sample(bPos, tPos, trailOn);
    }
  }
}

// =========================================================================
// 8. 3D PROJECTILES (Energy Bolts & Triple Dragon Cannonballs)
// =========================================================================
const projectiles = [];
const boltGeo = new THREE.CapsuleGeometry(0.08, 0.36, 4, 8);
const cannonballGeo = new THREE.SphereGeometry(0.28, 14, 12);

function spawnProjectile(owner, type, x, y, vx, vy) {
  const isCannon = type === 'cannonball';
  const mat = new THREE.MeshBasicMaterial({ color: isCannon ? 0xff621e : 0xffcc44 });
  const mesh = new THREE.Mesh(isCannon ? cannonballGeo : boltGeo, mat);
  mesh.position.set(x, y, 0);
  if (!isCannon) mesh.rotation.z = Math.PI / 2;
  scene.add(mesh);

  projectiles.push({
    owner,
    type,
    mesh,
    x, y, vx, vy,
    r: isCannon ? 0.34 : 0.16,
    dmg: isCannon ? 15 : 10,
    heavy: isCannon,
    life: 2.2
  });
}

function clearProjectiles() {
  projectiles.forEach((p) => {
    scene.remove(p.mesh);
    p.mesh.material.dispose();
  });
  projectiles.length = 0;
}

// =========================================================================
// 9. GAME STATE, INPUT, AI & CAMERA CONTROLLER
// =========================================================================
const MODE = { TITLE: 'title', PLAYING: 'playing', ROUND_OVER: 'round_over', MATCH_OVER: 'match_over' };
let gameState = MODE.TITLE;
let playMode = '1p-sword';
let aiDifficulty = 'normal';
let dynamicCameraEnabled = true;

let roundNum = 1;
let roundTimer = 60;
let roundEndDelay = 0;
let hitstopTimer = 0;
let shakeMag = 0;
let shakeTime = 0;
let bannerTimer = 0;
let cinematicCamTimer = 0;
let cinematicFocusX = 0;

const keys = {};
const justPressed = {};

window.addEventListener('keydown', (e) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  if (!keys[e.code]) justPressed[e.code] = true;
  keys[e.code] = true;
});
window.addEventListener('keyup', (e) => { keys[e.code] = false; });

function getHumanInput(num) {
  if (num === 1) {
    return {
      left: !!keys.KeyA,
      right: !!keys.KeyD,
      up: !!justPressed.KeyW,
      guard: !!keys.KeyS,
      atk: !!justPressed.KeyF,
      spc: !!justPressed.KeyG,
      ult: !!justPressed.KeyH
    };
  }
  return {
    left: !!keys.ArrowLeft,
    right: !!keys.ArrowRight,
    up: !!justPressed.ArrowUp,
    guard: !!keys.ArrowDown,
    atk: !!justPressed.KeyJ || !!justPressed.Digit1 || !!justPressed.Numpad1,
    spc: !!justPressed.KeyK || !!justPressed.Digit2 || !!justPressed.Numpad2,
    ult: !!justPressed.KeyL || !!justPressed.Digit3 || !!justPressed.Numpad3
  };
}

function getAIInput(me, foe, dt) {
  const inp = { left: false, right: false, up: false, guard: false, atk: false, spc: false, ult: false };
  if (!foe || gameState !== MODE.PLAYING) return inp;

  const cfg = {
    easy: { think: 0.34, aggro: 0.42, parry: 0.14, ult: 0.25 },
    normal: { think: 0.18, aggro: 0.68, parry: 0.32, ult: 0.58 },
    hard: { think: 0.10, aggro: 0.88, parry: 0.55, ult: 0.85 }
  }[aiDifficulty];

  me.aiThinkTimer -= dt;
  const dx = foe.x - me.x;
  const dist = Math.abs(dx);
  const dir = Math.sign(dx) || 1;

  // Smart reaction: Parry incoming projectiles or close slashes!
  const incomingProj = projectiles.find((p) => p.owner !== me && Math.abs(p.x - me.x) < 2.8 && Math.sign(p.vx) === -dir);
  if (incomingProj && me.onGround) {
    if (Math.random() < cfg.parry * 0.25) inp.guard = true;
    else if (Math.random() < cfg.aggro * 0.18) inp.up = true;
  }

  if (me.aiThinkTimer <= 0) {
    me.aiThinkTimer = cfg.think + Math.random() * 0.08;

    if (me.qi >= me.maxQi && Math.random() < cfg.ult) {
      if ((me.role === 'sword' && dist < 8.5) || (me.role === 'cannon' && dist > 2.4)) {
        inp.ult = true;
        return inp;
      }
    }

    if (me.role === 'sword') {
      if (me.hp < 68 && dist > 5.5 && me.specialCooldown <= 0 && Math.random() < 0.45) {
        inp.spc = true;
        me.aiMove = 0;
      } else if (dist < 2.4) {
        me.aiMove = 0;
        if (foe.state === 'attack' && Math.random() < cfg.parry) inp.guard = true;
        else if (Math.random() < cfg.aggro) inp.atk = true;
      } else if (dist < 4.5 && me.onGround && Math.random() < cfg.aggro * 0.28) {
        inp.up = true;
        me.aiMove = dir;
      } else {
        me.aiMove = dir;
      }
    } else {
      if (dist < 2.2) {
        if (me.specialCooldown <= 0 && Math.random() < cfg.aggro * 0.65) inp.spc = true;
        else if (Math.random() < cfg.aggro) inp.atk = true;
        me.aiMove = -dir;
      } else if (dist < 4.5) {
        me.aiMove = -dir;
        if (Math.random() < cfg.aggro * 0.52) inp.atk = true;
      } else if (dist > 9.5) {
        me.aiMove = dir;
        if (Math.random() < cfg.aggro * 0.4) inp.atk = true;
      } else {
        me.aiMove = Math.random() < 0.3 ? -dir : 0;
        if (Math.random() < cfg.aggro * 0.72) inp.atk = true;
      }
    }
  }

  if (me.role === 'sword' && !me.onGround && me.vy < 0 && dist < 3.4 && Math.random() < cfg.aggro * 0.35) {
    inp.atk = true;
  }

  if (me.aiMove < 0) inp.left = true;
  if (me.aiMove > 0) inp.right = true;
  return inp;
}

function triggerShake(mag, duration) {
  shakeMag = Math.max(shakeMag, mag);
  shakeTime = Math.max(shakeTime, duration);
}

function showBanner(main, sub = '', duration = 1.35) {
  bannerMain.textContent = main;
  bannerSub.textContent = sub;
  bannerCallout.classList.remove('hidden');
  bannerTimer = duration;
}

// Instantiate the two fighters
const p1 = new Fighter3D('sword', true);
const p2 = new Fighter3D('cannon', false);

// =========================================================================
// 10. MATCH FLOW & HUD SYNC
// =========================================================================
function startMatch(mode) {
  playMode = mode;
  p1.wins = 0;
  p2.wins = 0;
  p1.stats = { hits: 0, parries: 0, ults: 0 };
  p2.stats = { hits: 0, parries: 0, ults: 0 };
  roundNum = 1;

  p1NameEl.textContent = mode === '1p-cannon' ? '影剑客 · 电脑' : '影剑客 · 1P';
  p2NameEl.textContent = mode === '2p' ? '机关炮侠 · 2P' : (mode === '1p-cannon' ? '机关炮侠 · 1P' : '机关炮侠 · 电脑');
  p2UltTag.textContent = mode === '1p-cannon' ? '奥义就绪 [H/L]' : '奥义就绪 [L/3]';
  p2CtrlSide.style.opacity = mode === '2p' ? '1' : '0.45';

  screenTitle.classList.add('hidden');
  screenResult.classList.add('hidden');
  combatHud.classList.remove('hidden');

  startRound();
}

function startRound() {
  clearProjectiles();
  p1.resetForRound();
  p2.resetForRound();
  roundTimer = 60;
  gameState = MODE.PLAYING;
  const cn = ['一', '二', '三'][roundNum - 1] || roundNum;
  roundLabelEl.textContent = `第${cn}局`;
  SFX.taiko();
  showBanner(`第${cn}局 · 破局`, '暗雨古刹 · 决战开始', 1.4);
  syncHUD();
}

function finishRound(winner) {
  if (gameState !== MODE.PLAYING) return;
  gameState = MODE.ROUND_OVER;
  roundEndDelay = 1.9;
  if (winner) {
    winner.wins++;
    showBanner(`${winner.name} 胜出`, '一击定音 · 胜负已分', 1.8);
  } else {
    showBanner('时限已至 · 平局', '旗鼓相当', 1.8);
  }
  SFX.taiko();
  syncHUD();
}

function showMatchResult(winner) {
  gameState = MODE.MATCH_OVER;
  resScoreEl.textContent = `最终战绩 · ${p1.wins} : ${p2.wins}`;
  resTitleEl.textContent = `${winner.name} · 破局称雄`;
  resDescEl.textContent = winner.role === 'sword'
    ? '暗雨之中一剑破空，墨焰惊鸿照彻古刹！'
    : '三管玄铁重炮轰鸣震天，机关术威震江湖！';
  resStatsEl.innerHTML = `
    <span>影剑客 命中:${p1.stats.hits} · 弹反:${p1.stats.parries}</span>
    <span>机关炮侠 命中:${p2.stats.hits} · 弹反:${p2.stats.parries}</span>
  `;
  screenResult.classList.remove('hidden');
}

function syncHUD() {
  p1HpEl.style.width = `${p1.hp}%`;
  p1HpGhostEl.style.width = `${p1.hp}%`;
  p1QiEl.style.width = `${p1.qi}%`;
  p1UltTag.classList.toggle('hidden', p1.qi < 100);

  p2HpEl.style.width = `${p2.hp}%`;
  p2HpGhostEl.style.width = `${p2.hp}%`;
  p2QiEl.style.width = `${p2.qi}%`;
  p2UltTag.classList.toggle('hidden', p2.qi < 100);

  timerValEl.textContent = Math.ceil(roundTimer);

  [...p1GemsEl.children].forEach((g, i) => g.classList.toggle('won', i < p1.wins));
  [...p2GemsEl.children].forEach((g, i) => g.classList.toggle('won', i < p2.wins));

  if (p1.hitCount >= 2 && p1.comboDisplayTimer > 0) {
    p1ComboBox.classList.remove('hidden');
    p1ComboNum.textContent = p1.hitCount;
  } else {
    p1ComboBox.classList.add('hidden');
  }

  if (p2.hitCount >= 2 && p2.comboDisplayTimer > 0) {
    p2ComboBox.classList.remove('hidden');
    p2ComboNum.textContent = p2.hitCount;
  } else {
    p2ComboBox.classList.add('hidden');
  }
}

// =========================================================================
// 11. MAIN SIMULATION & RENDER LOOP
// =========================================================================
const clock = new THREE.Clock();

function updateCamera(dt, time) {
  let targetX = 0;
  let targetY = 3.1;
  let targetZ = 14.5;
  let lookX = 0;
  let lookY = 1.55;

  const vFovRad = THREE.MathUtils.degToRad(camera.fov);
  const hFovTan = Math.tan(vFovRad * 0.5) * camera.aspect;

  if (gameState === MODE.TITLE) {
    // Cinematic slow orbit showcase on title screen!
    targetX = Math.sin(time * 0.25) * 2.8;
    targetY = 3.2 + Math.sin(time * 0.4) * 0.2;
    targetZ = Math.max(11.5, 6.2 / Math.max(0.45, hFovTan));
    lookX = 0;
    lookY = 1.5;
  } else {
    const midX = (p1.x + p2.x) * 0.5;
    const halfSpan = Math.abs(p1.x - p2.x) * 0.5 + 2.8;
    const minZForBoth = halfSpan / Math.max(0.45, hFovTan);

    if (dynamicCameraEnabled) {
      if (cinematicCamTimer > 0) {
        cinematicCamTimer -= dt;
        targetX = THREE.MathUtils.clamp(cinematicFocusX * 0.75, -5.5, 5.5);
        targetY = 2.65;
        targetZ = Math.max(9.2, minZForBoth * 0.75);
        lookX = targetX;
        lookY = 1.65;
      } else {
        targetX = THREE.MathUtils.clamp(midX, -5.5, 5.5);
        targetY = 3.05 + Math.min(0.85, Math.max(p1.y, p2.y) * 0.16);
        targetZ = THREE.MathUtils.clamp(minZForBoth, 10.6, 19.5);
        lookX = targetX;
        lookY = 1.55 + Math.min(0.55, Math.max(p1.y, p2.y) * 0.1);
      }
    } else {
      targetX = 0;
      targetY = 3.2;
      targetZ = THREE.MathUtils.clamp((ARENA_HALF_W + 1.4) / Math.max(0.45, hFovTan), 13.0, 21.0);
      lookX = 0;
      lookY = 1.55;
    }
  }

  camera.position.x += (targetX - camera.position.x) * Math.min(1, dt * 6.0);
  camera.position.y += (targetY - camera.position.y) * Math.min(1, dt * 6.0);
  camera.position.z += (targetZ - camera.position.z) * Math.min(1, dt * 6.0);

  if (shakeTime > 0) {
    shakeTime = Math.max(0, shakeTime - dt);
    camera.position.x += (Math.random() - 0.5) * shakeMag;
    camera.position.y += (Math.random() - 0.5) * shakeMag;
  }

  camera.lookAt(lookX, lookY, 0);
}

function animate() {
  requestAnimationFrame(animate);
  const rawDt = Math.min(0.04, clock.getDelta());
  const time = clock.elapsedTime;

  updateWeather(rawDt, time);

  if (bannerTimer > 0) {
    bannerTimer -= rawDt;
    if (bannerTimer <= 0) bannerCallout.classList.add('hidden');
  }

  if (gameState === MODE.TITLE) {
    p1.syncTransform(time);
    p2.syncTransform(time);
    updateVFX(rawDt);
    updateCamera(rawDt, time);
    composer.render();
    for (const k in justPressed) justPressed[k] = false;
    return;
  }

  // Hitstop slow-mo feel
  if (hitstopTimer > 0) {
    hitstopTimer -= rawDt;
    updateVFX(rawDt * 0.25);
    updateCamera(rawDt, time);
    composer.render();
    return;
  }

  // Gather inputs
  let in1 = null;
  let in2 = null;
  if (gameState === MODE.PLAYING) {
    if (playMode === '2p') {
      in1 = getHumanInput(1);
      in2 = getHumanInput(2);
    } else if (playMode === '1p-sword') {
      in1 = getHumanInput(1);
      in2 = getAIInput(p2, p1, rawDt);
    } else {
      in1 = getAIInput(p1, p2, rawDt);
      const h1 = getHumanInput(1);
      const h2 = getHumanInput(2);
      in2 = {
        left: h1.left || h2.left,
        right: h1.right || h2.right,
        up: h1.up || h2.up,
        guard: h1.guard || h2.guard,
        atk: h1.atk || h2.atk,
        spc: h1.spc || h2.spc,
        ult: h1.ult || h2.ult
      };
    }
  }

  p1.update(rawDt, p2, in1, time);
  p2.update(rawDt, p1, in2, time);

  // Update 3D Projectiles
  for (let i = projectiles.length - 1; i >= 0; i--) {
    const pr = projectiles[i];
    pr.life -= rawDt;
    if (pr.type === 'cannonball') pr.vy -= 5.8 * rawDt;
    pr.x += pr.vx * rawDt;
    pr.y += pr.vy * rawDt;
    pr.mesh.position.set(pr.x, pr.y, 0);

    // Hit ground
    if (pr.y <= 0.15) {
      spawnSparks(pr.x, 0.2, 0, 0xff7722, pr.heavy ? 18 : 8, 8);
      if (pr.heavy) spawnShockwave(pr.x, 0.08, 0, 0xff621e, 3.2, true);
      scene.remove(pr.mesh);
      pr.mesh.material.dispose();
      projectiles.splice(i, 1);
      continue;
    }

    if (pr.life <= 0 || Math.abs(pr.x) > ARENA_HALF_W + 3) {
      scene.remove(pr.mesh);
      pr.mesh.material.dispose();
      projectiles.splice(i, 1);
      continue;
    }

    // Hit target
    const target = pr.owner === p1 ? p2 : p1;
    if (Math.abs(pr.x - target.x) < 0.78 + pr.r && pr.y > target.y + 0.1 && pr.y < target.y + 2.1) {
      const dir = Math.sign(pr.vx) || 1;
      const res = target.takeDamage(pr.dmg, dir * (pr.heavy ? 8.5 : 3.5), pr.heavy ? 5.0 : 1.5, pr.heavy, pr.owner, pr);
      if (res !== 'reflected') {
        if (pr.heavy) {
          spawnShockwave(pr.x, pr.y, 0.2, 0xff5a1f, 3.8);
          flashLight(pr.x, pr.y, 0.6, 0xff6b22, 16);
        }
        scene.remove(pr.mesh);
        pr.mesh.material.dispose();
        projectiles.splice(i, 1);
      }
    }
  }

  updateVFX(rawDt);

  // Round timer & victory check
  if (gameState === MODE.PLAYING) {
    roundTimer = Math.max(0, roundTimer - rawDt);
    if (p1.hp <= 0) finishRound(p2);
    else if (p2.hp <= 0) finishRound(p1);
    else if (roundTimer <= 0) {
      if (p1.hp > p2.hp) finishRound(p1);
      else if (p2.hp > p1.hp) finishRound(p2);
      else finishRound(null);
    }
  } else if (gameState === MODE.ROUND_OVER) {
    roundEndDelay -= rawDt;
    if (roundEndDelay <= 0) {
      if (p1.wins >= 2) showMatchResult(p1);
      else if (p2.wins >= 2) showMatchResult(p2);
      else {
        roundNum++;
        startRound();
      }
    }
  }

  syncHUD();
  updateCamera(rawDt, time);
  composer.render();

  for (const k in justPressed) justPressed[k] = false;
}

// =========================================================================
// 12. UI EVENT LISTENERS & RESIZE
// =========================================================================
document.getElementById('btn-1p-sword').addEventListener('click', () => startMatch('1p-sword'));
document.getElementById('btn-1p-cannon').addEventListener('click', () => startMatch('1p-cannon'));
document.getElementById('btn-2p').addEventListener('click', () => startMatch('2p'));
document.getElementById('btn-rematch').addEventListener('click', () => startMatch(playMode));
document.getElementById('btn-back-title').addEventListener('click', returnToTitle);
btnMenu.addEventListener('click', returnToTitle);
btnSound.addEventListener('click', () => SFX.toggle());
btnCamera.addEventListener('click', () => {
  dynamicCameraEnabled = !dynamicCameraEnabled;
  btnCamera.textContent = dynamicCameraEnabled ? '🎥 动态镜头: 开' : '🎥 动态镜头: 关';
  SFX.uiClick();
});

document.querySelectorAll('.diff-chip').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.diff-chip').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    aiDifficulty = btn.dataset.diff;
    SFX.uiClick();
  });
});

function returnToTitle() {
  gameState = MODE.TITLE;
  clearProjectiles();
  p1.resetForRound();
  p2.resetForRound();
  combatHud.classList.add('hidden');
  screenResult.classList.add('hidden');
  bannerCallout.classList.add('hidden');
  screenTitle.classList.remove('hidden');
  SFX.uiClick();
}

window.addEventListener('resize', () => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  composer.setSize(w, h);
});

animate();
