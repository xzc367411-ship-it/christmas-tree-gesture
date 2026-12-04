// StarWish 3D Christmas Tree v3.1 — Sketching Reveal & Winter Twilight Edition
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { GestureController } from './gesture.js';
import { MusicBox } from './music.js';

const THEMES = [
  {
    name: '香槟金翠',
    primary: new THREE.Color('#138055'),
    secondary: new THREE.Color('#f5d08a'),
    accent: new THREE.Color('#e04f67'),
    garland: new THREE.Color('#ffe4a8'),
    auroraA: new THREE.Color('#115e46'),
    auroraB: new THREE.Color('#b88b3a'),
    bg: '#0c1e2b',
    bgCss: 'radial-gradient(ellipse at 50% 32%, #163b42 0%, #0e2230 42%, #091524 75%, #07101c 100%)',
  },
  {
    name: '极地冰蓝',
    primary: new THREE.Color('#2284c4'),
    secondary: new THREE.Color('#dbeafe'),
    accent: new THREE.Color('#9688fa'),
    garland: new THREE.Color('#e0f2fe'),
    auroraA: new THREE.Color('#0e4b7a'),
    auroraB: new THREE.Color('#5eead4'),
    bg: '#0b1c30',
    bgCss: 'radial-gradient(ellipse at 50% 32%, #173a5e 0%, #0f243d 45%, #091629 78%, #07101f 100%)',
  },
  {
    name: '丝绒玫瑰金',
    primary: new THREE.Color('#a32446'),
    secondary: new THREE.Color('#f7c6cb'),
    accent: new THREE.Color('#eab308'),
    garland: new THREE.Color('#fde68a'),
    auroraA: new THREE.Color('#5c1630'),
    auroraB: new THREE.Color('#c2651b'),
    bg: '#1c101b',
    bgCss: 'radial-gradient(ellipse at 50% 32%, #3b192d 0%, #241122 45%, #160c1a 78%, #0f0814 100%)',
  },
  {
    name: '午夜极光',
    primary: new THREE.Color('#128c6d'),
    secondary: new THREE.Color('#c4b5fd'),
    accent: new THREE.Color('#38bdf8'),
    garland: new THREE.Color('#a7f3d0'),
    auroraA: new THREE.Color('#0b5c46'),
    auroraB: new THREE.Color('#7c3aed'),
    bg: '#10142b',
    bgCss: 'radial-gradient(ellipse at 50% 32%, #1b2d47 0%, #141b36 45%, #0d1226 78%, #090c1c 100%)',
  },
];

const DEFAULT_WISHES = [
  { title: 'Merry Christmas', subtitle: '愿新年胜旧年 · 所求皆如愿', color: '#f5d08a' },
  { title: 'Peace & Joy', subtitle: '星河长明 · 岁岁安康', color: '#5eead4' },
  { title: 'Warmth', subtitle: '冬日有暖阳 · 身边有良人', color: '#f5c2c7' },
  { title: 'Wonder', subtitle: '保持热爱 · 奔赴下一场山海', color: '#93c5fd' },
  { title: '2026', subtitle: '万事顺遂 · 平安喜乐', color: '#fde68a' },
];

class ChristmasTreeApp {
  constructor() {
    this.canvas = document.getElementById('tree-canvas');
    this.gestureLabel = document.getElementById('gesture-label');
    this.toggleCameraBtn = document.getElementById('toggle-camera-btn');
    this.cameraPlaceholder = document.getElementById('camera-placeholder');
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    this.mode = 'tree'; // 'tree' | 'chaos' | 'focus'
    this.themeIndex = 0;
    this.morphTarget = 0;
    this.morphProgress = 0;
    this.revealProgress = this.reducedMotion ? 1 : 0; // 0..1 bottom-to-top sketching reveal
    this.finaleTriggered = this.reducedMotion;
    this.textRevealProgress = this.reducedMotion ? 1 : 0;
    this.handTargetRotY = 0;
    this.handTargetRotX = 0;
    this.focusCardIndex = 0;

    this.clock = new THREE.Clock();
    this.musicBox = new MusicBox();
    this.cards = [];
    this.fireworks = [];
    this.gifts = [];
    this.softDotTex = this.#createGlowSpriteTexture();

    this.#initRenderer();
    this.#initScene();
    this.#createAuroraSky();
    this.#createStarfield();
    this.#createSketchLine();
    this.#createTreeParticles();
    this.#createStardustSpiral();
    this.#createFairyGarland();
    this.#createBaubles();
    this.#createStarTopper();
    this.#createGifts();
    this.#createSnow();
    this.#createFloorMagic();
    this.#createGreetingScript();
    this.#createDefaultCards();
    this.#bindUI();
    this.#initGesture();
    this.#animate();
  }

  #createGlowSpriteTexture() {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d');
    const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.22, 'rgba(255,255,255,0.65)');
    grad.addColorStop(0.6, 'rgba(255,255,255,0.12)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  }

  #initRenderer() {
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(THEMES[0].bg, 0.011);

    const width = window.innerWidth;
    const height = window.innerHeight;

    this.camera = new THREE.PerspectiveCamera(46, width / height, 0.1, 260);
    const isPortrait = width / height < 0.85;
    this.camera.position.set(0, 5.0, isPortrait ? 30.0 : 24.5);

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;

    // Procedural IBL environment so metallic baubles and satin gifts reflect warm highlights
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.72;
    pmrem.dispose();

    this.controls = new OrbitControls(this.camera, this.canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.05;
    this.controls.maxDistance = 46;
    this.controls.minDistance = 8;
    this.controls.target.set(0, 4.3, 0);

    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    // High-threshold, silky-soft bloom: only star topper and brightest glints halo
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(width, height),
      0.42,
      0.65,
      0.62
    );
    this.composer.addPass(this.bloomPass);
  }

  #initScene() {
    this.worldGroup = new THREE.Group();
    this.scene.add(this.worldGroup);

    this.scene.add(new THREE.AmbientLight('#ffffff', 0.55));

    const keyLight = new THREE.PointLight('#ffe4b5', 32, 55);
    keyLight.position.set(7, 13, 11);
    this.scene.add(keyLight);

    const rimLight = new THREE.PointLight('#5eead4', 18, 48);
    rimLight.position.set(-10, 8, -11);
    this.scene.add(rimLight);

    const fillLight = new THREE.PointLight('#fff0d4', 36, 40);
    fillLight.position.set(0, 3.2, 13);
    this.scene.add(fillLight);

    const floorKey = new THREE.PointLight('#ffe0a3', 24, 24);
    floorKey.position.set(0, 1.2, 5.5);
    this.scene.add(floorKey);
  }

  #createAuroraSky() {
    const theme = THEMES[this.themeIndex];
    const geom = new THREE.PlaneGeometry(150, 70, 1, 1);
    this.auroraMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uColorA: { value: theme.auroraA.clone() },
        uColorB: { value: theme.auroraB.clone() },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uColorA;
        uniform vec3 uColorB;
        varying vec2 vUv;

        void main() {
          float wave1 = sin(vUv.x * 4.5 + uTime * 0.2) * 0.5 + 0.5;
          float wave2 = cos(vUv.x * 7.5 - uTime * 0.14 + vUv.y * 2.5) * 0.5 + 0.5;
          float curtain = pow(wave1 * wave2, 1.8);
          float vMask = smoothstep(0.08, 0.45, vUv.y) * smoothstep(1.0, 0.35, vUv.y);
          float hMask = smoothstep(0.0, 0.22, vUv.x) * smoothstep(1.0, 0.78, vUv.x);
          vec3 col = mix(uColorA, uColorB, wave1);
          gl_FragColor = vec4(col * 0.75, curtain * vMask * hMask * 0.28);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const aurora = new THREE.Mesh(geom, this.auroraMaterial);
    aurora.position.set(0, 16, -50);
    this.scene.add(aurora);
  }

  #createStarfield() {
    const count = 1600;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const r = 48 + Math.random() * 68;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      pos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      pos[i * 3 + 1] = r * Math.cos(phi) * 0.75 + 8;
      pos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      color: '#fff8e7',
      map: this.softDotTex,
      size: 0.34,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.starfield = new THREE.Points(geom, mat);
    this.scene.add(this.starfield);
  }

  #createSketchLine() {
    // Golden light-pen spiral that sketches the tree from bottom to top on load
    this.sketchPointCount = 900;
    const pts = [];
    const turns = 7.5;
    for (let i = 0; i < this.sketchPointCount; i++) {
      const t = i / (this.sketchPointCount - 1); // 0 = bottom, 1 = top
      const y = t * 13.0 - 2.2;
      const r = (1 - t) * 4.95 + 0.08;
      const angle = t * Math.PI * 2 * turns;
      pts.push(new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r));
    }
    const geom = new THREE.BufferGeometry().setFromPoints(pts);
    geom.setDrawRange(0, 0);
    this.sketchMat = new THREE.LineBasicMaterial({
      color: THEMES[this.themeIndex].secondary,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
    });
    this.sketchLine = new THREE.Line(geom, this.sketchMat);
    this.worldGroup.add(this.sketchLine);

    // Bright tip spark at the leading edge of the sketch line
    this.sketchTip = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.softDotTex,
        color: '#fff4d4',
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
      })
    );
    this.sketchTip.scale.set(1.6, 1.6, 1);
    this.sketchPoints = pts;
    this.worldGroup.add(this.sketchTip);
  }

  #createTreeParticles() {
    const count = 24000;
    const treePos = new Float32Array(count * 3);
    const chaosPos = new Float32Array(count * 3);
    const colorMix = new Float32Array(count);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);

    const treeHeight = 12.8;
    const baseRadius = 4.9;

    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      const t = Math.pow(Math.random(), 0.78);
      const y = (1 - t) * treeHeight - 2.2;

      // Crisp layered boughs with delicate negative space
      const tierWave = 0.76 + 0.28 * Math.pow(Math.sin(t * Math.PI * 14) * 0.5 + 0.5, 0.8);
      const maxR = t * baseRadius * tierWave;
      const isOuter = Math.random() > 0.22;
      const r = isOuter ? maxR * (0.78 + Math.random() * 0.22) : maxR * (0.25 + Math.random() * 0.55);
      const angle = Math.random() * Math.PI * 2;

      treePos[i3] = Math.cos(angle) * r;
      treePos[i3 + 1] = y;
      treePos[i3 + 2] = Math.sin(angle) * r;

      const cRadius = 5.5 + Math.random() * 15;
      const cTheta = Math.random() * Math.PI * 2;
      const cPhi = Math.acos(2 * Math.random() - 1);
      chaosPos[i3] = cRadius * Math.sin(cPhi) * Math.cos(cTheta);
      chaosPos[i3 + 1] = cRadius * Math.cos(cPhi) * 0.72 + 3.8;
      chaosPos[i3 + 2] = cRadius * Math.sin(cPhi) * Math.sin(cTheta);

      const mixVal = Math.random();
      colorMix[i] = mixVal;
      sizes[i] = (mixVal > 0.72 ? 1.25 : 0.78) * (0.55 + Math.random() * 0.75);
      phases[i] = Math.random() * Math.PI * 2;
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(treePos, 3));
    geometry.setAttribute('aChaosPos', new THREE.BufferAttribute(chaosPos, 3));
    geometry.setAttribute('aColorMix', new THREE.BufferAttribute(colorMix, 1));
    geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

    const theme = THEMES[this.themeIndex];
    this.treeMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uMorph: { value: 0 },
        uRevealY: { value: -3.0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
        uPrimary: { value: theme.primary.clone() },
        uSecondary: { value: theme.secondary.clone() },
        uAccent: { value: theme.accent.clone() },
      },
      vertexShader: `
        attribute vec3 aChaosPos;
        attribute float aColorMix;
        attribute float aSize;
        attribute float aPhase;

        uniform float uTime;
        uniform float uMorph;
        uniform float uRevealY;
        uniform float uPixelRatio;

        varying float vColorMix;
        varying float vTwinkle;
        varying float vReveal;

        void main() {
          vColorMix = aColorMix;
          vec3 mixed = mix(position, aChaosPos, uMorph);

          float swirl = sin(uMorph * 3.14159) * 2.4;
          float angle = swirl * (0.3 + aColorMix * 0.7);
          float s = sin(angle);
          float c = cos(angle);
          mixed.xz = mat2(c, -s, s, c) * mixed.xz;

          mixed.y += sin(uTime * 1.3 + aPhase) * 0.045;

          vReveal = smoothstep(uRevealY + 0.6, uRevealY - 1.6, position.y);
          float waveBoost = exp(-pow((position.y - uRevealY) * 1.2, 2.0)) * (1.0 - smoothstep(10.5, 12.0, uRevealY));

          vec4 mvPosition = modelViewMatrix * vec4(mixed, 1.0);
          gl_Position = projectionMatrix * mvPosition;

          vTwinkle = 0.5 + 0.5 * sin(uTime * 2.6 + aPhase * 4.0) + waveBoost * 0.9;
          gl_PointSize = aSize * uPixelRatio * (46.0 / -mvPosition.z) * (0.85 + 0.3 * vTwinkle) * vReveal;
        }
      `,
      fragmentShader: `
        uniform vec3 uPrimary;
        uniform vec3 uSecondary;
        uniform vec3 uAccent;

        varying float vColorMix;
        varying float vTwinkle;
        varying float vReveal;

        void main() {
          if (vReveal < 0.01) discard;
          float d = distance(gl_PointCoord, vec2(0.5));
          if (d > 0.5) discard;

          float alpha = pow(1.0 - d * 2.0, 2.8) * vReveal;
          vec3 col = uPrimary * 0.88;
          if (vColorMix > 0.91) {
            col = uAccent * 1.18;
          } else if (vColorMix > 0.72) {
            col = uSecondary * 1.1;
          }

          gl_FragColor = vec4(col * (0.78 + 0.45 * vTwinkle), alpha * 0.44);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    this.treePoints = new THREE.Points(geometry, this.treeMaterial);
    this.worldGroup.add(this.treePoints);
  }

  #createStardustSpiral() {
    const count = 3200;
    const pos = new Float32Array(count * 3);
    const phases = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const t = i / count;
      const y = (1 - t) * 12.6 - 2.1;
      const baseR = t * 5.15 + 0.45;
      const angle = t * Math.PI * 2 * 6.0 + (Math.random() - 0.5) * 0.45;
      const jitterR = baseR + (Math.random() - 0.5) * 0.55;

      pos[i * 3] = Math.cos(angle) * jitterR;
      pos[i * 3 + 1] = y + (Math.random() - 0.5) * 0.25;
      pos[i * 3 + 2] = Math.sin(angle) * jitterR;
      phases[i] = Math.random() * Math.PI * 2;
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geom.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

    this.stardustMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uMorph: { value: 0 },
        uColor: { value: THEMES[this.themeIndex].secondary.clone() },
        uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
      },
      vertexShader: `
        attribute float aPhase;
        uniform float uTime;
        uniform float uMorph;
        uniform float uPixelRatio;
        varying float vAlpha;

        void main() {
          vec3 p = position;
          float rot = uTime * 0.28;
          float s = sin(rot);
          float c = cos(rot);
          p.xz = mat2(c, -s, s, c) * p.xz;
          p.y += sin(uTime * 1.6 + aPhase) * 0.1;
          p *= (1.0 + uMorph * 0.85);

          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          vAlpha = (0.4 + 0.6 * sin(uTime * 3.2 + aPhase)) * (1.0 - uMorph * 0.45);
          gl_PointSize = uPixelRatio * (34.0 / -mv.z);
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        varying float vAlpha;
        void main() {
          float d = distance(gl_PointCoord, vec2(0.5));
          if (d > 0.5) discard;
          float a = pow(1.0 - d * 2.0, 2.6) * vAlpha;
          gl_FragColor = vec4(uColor * 1.15, a * 0.55);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    this.stardustPoints = new THREE.Points(geom, this.stardustMat);
    this.worldGroup.add(this.stardustPoints);
  }

  #createFairyGarland() {
    // Delicate micro-LED fairy light strands instead of thick tubes
    const count = 2400;
    const pos = new Float32Array(count * 3);
    const phases = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const isSecond = i >= count / 2;
      const localIdx = isSecond ? i - count / 2 : i;
      const t = localIdx / (count / 2);
      const y = (1 - t) * 12.1 - 2.0;
      const r = t * 4.92 + (isSecond ? 0.34 : 0.26);
      const turns = isSecond ? -4.5 : 5.5;
      const offset = isSecond ? Math.PI : 0;
      const angle = t * Math.PI * 2 * turns + offset;

      pos[i * 3] = Math.cos(angle) * r;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = Math.sin(angle) * r;
      phases[i] = t * 18.0 + (isSecond ? 1.5 : 0);
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geom.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

    this.garlandMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uMorph: { value: 0 },
        uColor: { value: THEMES[this.themeIndex].garland.clone() },
        uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
      },
      vertexShader: `
        attribute float aPhase;
        uniform float uTime;
        uniform float uMorph;
        uniform float uPixelRatio;
        varying float vGlow;

        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mv;
          vGlow = 0.55 + 0.45 * sin(uTime * 3.4 - aPhase);
          gl_PointSize = uPixelRatio * (38.0 / -mv.z) * (0.75 + 0.45 * vGlow);
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        uniform float uMorph;
        varying float vGlow;

        void main() {
          float d = distance(gl_PointCoord, vec2(0.5));
          if (d > 0.5) discard;
          float a = pow(1.0 - d * 2.0, 2.4) * (1.0 - uMorph);
          gl_FragColor = vec4(uColor * (0.9 + 0.5 * vGlow), a * 0.72);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    this.garlandPoints = new THREE.Points(geom, this.garlandMat);
    this.worldGroup.add(this.garlandPoints);
  }

  #createBaubles() {
    const count = 96;
    const geom = new THREE.SphereGeometry(0.21, 24, 24);
    const mat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      metalness: 0.85,
      roughness: 0.14,
      emissive: '#3b2408',
      emissiveIntensity: 0.35,
    });

    this.baubles = new THREE.InstancedMesh(geom, mat, count);
    this.baubleData = [];
    const dummy = new THREE.Object3D();
    const palette = ['#ffd98a', '#e63e5c', '#18a877', '#f8fafc', '#f0b85b'];

    for (let i = 0; i < count; i++) {
      const t = 0.12 + Math.random() * 0.84;
      const y = (1 - t) * 12.2 - 2.0;
      const r = t * 4.7;
      const angle = Math.random() * Math.PI * 2;
      const treeVec = new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r);
      const chaosVec = new THREE.Vector3(
        (Math.random() - 0.5) * 26,
        Math.random() * 15 - 2,
        (Math.random() - 0.5) * 26
      );
      const scale = 0.65 + Math.random() * 0.7;

      this.baubleData.push({ treeVec, chaosVec, scale });
      dummy.position.copy(treeVec);
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();
      this.baubles.setMatrixAt(i, dummy.matrix);
      this.baubles.setColorAt(i, new THREE.Color(palette[i % palette.length]));
    }
    this.baubles.instanceMatrix.needsUpdate = true;
    this.worldGroup.add(this.baubles);
  }

  #createStarTopper() {
    this.starGroup = new THREE.Group();
    this.starGroup.position.set(0, 10.9, 0);

    const makeStarMesh = (outerR, innerR, depth) => {
      const shape = new THREE.Shape();
      const spikes = 5;
      for (let i = 0; i < spikes * 2; i++) {
        const r = i % 2 === 0 ? outerR : innerR;
        const a = (i * Math.PI) / spikes - Math.PI / 2;
        const x = Math.cos(a) * r;
        const y = Math.sin(a) * r;
        if (i === 0) shape.moveTo(x, y);
        else shape.lineTo(x, y);
      }
      shape.closePath();
      const geom = new THREE.ExtrudeGeometry(shape, {
        depth,
        bevelEnabled: true,
        bevelThickness: 0.05,
        bevelSize: 0.04,
        bevelSegments: 3,
      });
      geom.center();
      return geom;
    };

    const starMat = new THREE.MeshStandardMaterial({
      color: '#fff4d4',
      emissive: '#e6a832',
      emissiveIntensity: 1.35,
      metalness: 0.85,
      roughness: 0.14,
    });

    this.starMesh = new THREE.Mesh(makeStarMesh(0.74, 0.28, 0.14), starMat);
    this.starGroup.add(this.starMesh);

    const innerStar = new THREE.Mesh(
      makeStarMesh(0.42, 0.16, 0.2),
      new THREE.MeshStandardMaterial({
        color: '#ffffff',
        emissive: '#ffe4a8',
        emissiveIntensity: 1.5,
        metalness: 0.9,
        roughness: 0.1,
      })
    );
    innerStar.rotation.z = Math.PI / 5;
    this.starGroup.add(innerStar);

    // Hairline champagne-gold orbital rings
    const haloMat = new THREE.MeshBasicMaterial({
      color: '#f5d08a',
      transparent: true,
      opacity: 0.55,
    });
    this.haloMesh = new THREE.Mesh(new THREE.TorusGeometry(1.06, 0.014, 12, 72), haloMat);
    this.haloMesh.rotation.x = Math.PI / 2.3;
    this.starGroup.add(this.haloMesh);

    this.haloMesh2 = new THREE.Mesh(new THREE.TorusGeometry(1.28, 0.01, 12, 72), haloMat);
    this.haloMesh2.rotation.y = Math.PI / 3;
    this.haloMesh2.rotation.x = Math.PI / 3;
    this.starGroup.add(this.haloMesh2);

    // Subtle restrained apex aura
    const flare = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.softDotTex,
        color: '#f5d08a',
        transparent: true,
        opacity: 0.36,
        blending: THREE.AdditiveBlending,
      })
    );
    flare.scale.set(2.9, 2.9, 1);
    this.starGroup.add(flare);

    this.worldGroup.add(this.starGroup);
  }

  #createGifts() {
    // Rich jewel-toned satin gift boxes with glowing gold ribbons & bows
    const giftColors = ['#a61b34', '#157a54', '#c9933b', '#1e4e8c', '#7a2048', '#d9cfc1'];
    const count = 12;

    for (let i = 0; i < count; i++) {
      const group = new THREE.Group();
      const w = 0.62 + Math.random() * 0.42;
      const h = 0.46 + Math.random() * 0.42;
      const d = 0.62 + Math.random() * 0.42;

      const col = giftColors[i % giftColors.length];
      const boxMat = new THREE.MeshStandardMaterial({
        color: col,
        emissive: col,
        emissiveIntensity: 0.16,
        metalness: 0.25,
        roughness: 0.32,
      });
      group.add(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), boxMat));

      const ribbonMat = new THREE.MeshStandardMaterial({
        color: '#ffe099',
        emissive: '#b57c18',
        emissiveIntensity: 0.55,
        metalness: 0.85,
        roughness: 0.18,
      });
      const rib1 = new THREE.Mesh(new THREE.BoxGeometry(w + 0.03, h + 0.03, 0.08), ribbonMat);
      const rib2 = new THREE.Mesh(new THREE.BoxGeometry(0.08, h + 0.03, d + 0.03), ribbonMat);
      const bow = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.032, 8, 20), ribbonMat);
      bow.position.y = h * 0.5 + 0.05;
      bow.rotation.x = Math.PI / 2.2;
      group.add(rib1, rib2, bow);

      const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.22;
      const radius = 2.7 + Math.random() * 2.2;
      const treePos = new THREE.Vector3(
        Math.cos(angle) * radius,
        -2.3 + h * 0.5,
        Math.sin(angle) * radius
      );
      const chaosPos = new THREE.Vector3(
        Math.cos(angle) * (8 + Math.random() * 6),
        (Math.random() - 0.2) * 10,
        Math.sin(angle) * (8 + Math.random() * 6)
      );

      group.position.copy(treePos);
      group.rotation.y = Math.random() * Math.PI;
      this.gifts.push({ group, treePos, chaosPos, rotY: group.rotation.y });
      this.worldGroup.add(group);
    }
  }

  #createSnow() {
    const count = 1100;
    const positions = new Float32Array(count * 3);
    this.snowSpeeds = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 48;
      positions[i * 3 + 1] = Math.random() * 28 - 4;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 48;
      this.snowSpeeds[i] = 0.55 + Math.random() * 1.1;
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const mat = new THREE.PointsMaterial({
      color: '#e2f1ff',
      map: this.softDotTex,
      size: 0.19,
      transparent: true,
      opacity: 0.58,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    this.snowPoints = new THREE.Points(geom, mat);
    this.scene.add(this.snowPoints);
  }

  #createFloorMagic() {
    this.floorGroup = new THREE.Group();
    this.floorGroup.position.y = -2.32;

    const glowGeom = new THREE.CircleGeometry(9.2, 64);
    const glowMat = new THREE.ShaderMaterial({
      uniforms: {
        uColor: { value: THEMES[this.themeIndex].secondary.clone() },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        varying vec2 vUv;
        void main() {
          float d = distance(vUv, vec2(0.5)) * 2.0;
          float a = pow(max(0.0, 1.0 - d), 2.8) * 0.22;
          gl_FragColor = vec4(uColor, a);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.floorGlowMat = glowMat;
    const glowMesh = new THREE.Mesh(glowGeom, glowMat);
    glowMesh.rotation.x = -Math.PI / 2;
    this.floorGroup.add(glowMesh);

    [5.0, 6.5, 8.2].forEach((radius, idx) => {
      const ringGeom = new THREE.RingGeometry(radius - 0.022, radius, 128);
      const ringMat = new THREE.MeshBasicMaterial({
        color: '#f5d08a',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.28 - idx * 0.07,
      });
      const mesh = new THREE.Mesh(ringGeom, ringMat);
      mesh.rotation.x = -Math.PI / 2;
      this.floorGroup.add(mesh);
    });

    this.worldGroup.add(this.floorGroup);
  }

  #createGreetingScript() {
    // Sample "Merry Christmas" calligraphy into golden stardust particles
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 256;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 1024, 256);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'italic 700 108px "Cinzel", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Merry Christmas', 512, 128);

    const img = ctx.getImageData(0, 0, 1024, 256).data;
    const pts = [];
    const uProgress = [];
    const phases = [];

    for (let y = 0; y < 256; y += 3) {
      for (let x = 0; x < 1024; x += 3) {
        const alpha = img[(y * 1024 + x) * 4 + 3];
        if (alpha > 90) {
          const wx = (x / 1024 - 0.5) * 13.5;
          const wy = (0.5 - y / 256) * 2.8 + 12.35;
          const wz = (Math.random() - 0.5) * 0.16;
          pts.push(wx, wy, wz);
          uProgress.push(x / 1024);
          phases.push(Math.random() * Math.PI * 2);
        }
      }
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    geom.setAttribute('aProgress', new THREE.Float32BufferAttribute(uProgress, 1));
    geom.setAttribute('aPhase', new THREE.Float32BufferAttribute(phases, 1));

    this.greetingMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uTextReveal: { value: this.reducedMotion ? 1 : 0 },
        uColor: { value: THEMES[this.themeIndex].secondary.clone() },
        uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
      },
      vertexShader: `
        attribute float aProgress;
        attribute float aPhase;
        uniform float uTime;
        uniform float uTextReveal;
        uniform float uPixelRatio;
        varying float vAlpha;

        void main() {
          float vis = smoothstep(aProgress - 0.06, aProgress + 0.02, uTextReveal);
          float penGlow = exp(-pow((aProgress - uTextReveal) * 24.0, 2.0)) * step(0.01, uTextReveal) * (1.0 - smoothstep(0.96, 1.0, uTextReveal));
          vec3 p = position;
          p.y += sin(uTime * 1.6 + aPhase) * 0.03;

          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          vAlpha = vis * (0.7 + 0.3 * sin(uTime * 3.0 + aPhase)) + penGlow * 0.8;
          gl_PointSize = uPixelRatio * (34.0 / -mv.z) * (vis + penGlow * 0.9);
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        varying float vAlpha;
        void main() {
          if (vAlpha < 0.02) discard;
          float d = distance(gl_PointCoord, vec2(0.5));
          if (d > 0.5) discard;
          float a = pow(1.0 - d * 2.0, 2.3) * vAlpha;
          gl_FragColor = vec4(uColor * 1.25, a * 0.85);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    this.greetingPoints = new THREE.Points(geom, this.greetingMat);
    this.scene.add(this.greetingPoints);
  }

  #createDefaultCards() {
    DEFAULT_WISHES.forEach((wish, idx) => {
      const tex = this.#makeWishTexture(wish.title, wish.subtitle, wish.color);
      this.#addPhotoCard(tex, idx, DEFAULT_WISHES.length);
    });
  }

  #makeWishTexture(title, subtitle, accent) {
    // Frosted obsidian-gold luxury card (no glaring solid white slab)
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 640;
    const ctx = c.getContext('2d');

    const bgGrad = ctx.createLinearGradient(0, 0, 512, 640);
    bgGrad.addColorStop(0, '#0b1718');
    bgGrad.addColorStop(1, '#09101a');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 512, 640);

    // Outer hairline gold frame
    ctx.strokeStyle = 'rgba(245, 208, 138, 0.55)';
    ctx.lineWidth = 3;
    ctx.strokeRect(18, 18, 476, 604);

    // Inner accent frame
    ctx.strokeStyle = accent;
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(32, 32, 448, 448);
    ctx.globalAlpha = 1;

    ctx.fillStyle = accent;
    ctx.font = '600 40px Cinzel, serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, 256, 240);

    ctx.fillStyle = 'rgba(248, 245, 236, 0.9)';
    ctx.font = '300 22px "Noto Sans SC", sans-serif';
    ctx.fillText(subtitle, 256, 300);

    ctx.fillStyle = 'rgba(245, 208, 138, 0.82)';
    ctx.font = '400 20px "Noto Sans SC", sans-serif';
    ctx.fillText('✦ 圣诞快乐 · 星愿成真 ✦', 256, 558);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  #addPhotoCard(texture, idx, total) {
    const geom = new THREE.PlaneGeometry(1.55, 1.94);
    const mat = new THREE.MeshBasicMaterial({
      map: texture,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.94,
    });
    const mesh = new THREE.Mesh(geom, mat);

    const angle = (idx / Math.max(total, 1)) * Math.PI * 2;
    const radius = 5.65;
    const y = 1.4 + (idx % 3) * 2.4;

    const treePos = new THREE.Vector3(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
    const chaosPos = new THREE.Vector3(
      Math.cos(angle) * 9.8,
      y + (Math.random() - 0.5) * 3,
      Math.sin(angle) * 9.8
    );

    mesh.position.copy(treePos);
    mesh.lookAt(0, y, 0);
    mesh.rotateY(Math.PI);

    this.cards.push({ mesh, treePos, chaosPos, angle, y });
    this.worldGroup.add(mesh);
  }

  spawnFirework(big = false) {
    const origin = new THREE.Vector3(
      (Math.random() - 0.5) * (big ? 14 : 11),
      (big ? 7.5 : 5.5) + Math.random() * 6.0,
      (Math.random() - 0.5) * 8 - (big ? 2 : 0)
    );
    const count = big ? 280 : 150;
    const positions = new Float32Array(count * 3);
    const velocities = [];
    for (let i = 0; i < count; i++) {
      positions[i * 3] = origin.x;
      positions[i * 3 + 1] = origin.y;
      positions[i * 3 + 2] = origin.z;

      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const speed = (big ? 4.2 : 2.6) + Math.random() * (big ? 6.2 : 4.5);
      velocities.push(
        new THREE.Vector3(
          Math.sin(phi) * Math.cos(theta) * speed,
          Math.cos(phi) * speed,
          Math.sin(phi) * Math.sin(theta) * speed
        )
      );
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const theme = THEMES[this.themeIndex];
    const color = big && Math.random() > 0.45 ? theme.accent : theme.secondary;
    const mat = new THREE.PointsMaterial({
      color,
      map: this.softDotTex,
      size: big ? 0.42 : 0.3,
      transparent: true,
      opacity: 1,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const points = new THREE.Points(geom, mat);
    this.scene.add(points);
    this.fireworks.push({ points, velocities, life: big ? 1.35 : 1.0 });
  }

  setMode(mode) {
    this.mode = mode;
    this.morphTarget = mode === 'chaos' ? 1 : 0;

    if (mode === 'focus' && this.cards.length > 0) {
      this.focusCardIndex = (this.focusCardIndex + 1) % this.cards.length;
    }

    const labelMap = {
      tree: '当前模式：圣诞树',
      chaos: '当前模式：星云散开',
      focus: '当前模式：聚焦心愿卡片',
    };
    this.gestureLabel.textContent = labelMap[mode] || '';

    document.querySelectorAll('[data-mode]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.mode === mode);
    });
  }

  cycleTheme() {
    this.themeIndex = (this.themeIndex + 1) % THEMES.length;
    const theme = THEMES[this.themeIndex];

    this.treeMaterial.uniforms.uPrimary.value.copy(theme.primary);
    this.treeMaterial.uniforms.uSecondary.value.copy(theme.secondary);
    this.treeMaterial.uniforms.uAccent.value.copy(theme.accent);
    this.stardustMat.uniforms.uColor.value.copy(theme.secondary);
    this.garlandMat.uniforms.uColor.value.copy(theme.garland);
    this.greetingMat.uniforms.uColor.value.copy(theme.secondary);
    this.sketchMat.color.copy(theme.secondary);
    this.floorGlowMat.uniforms.uColor.value.copy(theme.secondary);
    this.auroraMaterial.uniforms.uColorA.value.copy(theme.auroraA);
    this.auroraMaterial.uniforms.uColorB.value.copy(theme.auroraB);
    this.scene.fog.color.set(theme.bg);
    document.body.style.backgroundImage = theme.bgCss;

    this.gestureLabel.textContent = `切换主题：${theme.name}`;
  }

  #bindUI() {
    window.addEventListener('resize', () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
      this.composer.setSize(w, h);
    });

    document.querySelectorAll('[data-mode]').forEach((btn) => {
      btn.addEventListener('click', () => this.setMode(btn.dataset.mode));
    });

    document.getElementById('theme-btn').addEventListener('click', () => this.cycleTheme());
    document.getElementById('replay-btn').addEventListener('click', () => {
      this.setMode('tree');
      this.revealProgress = 0;
      this.finaleTriggered = false;
      this.textRevealProgress = 0;
    });
    document.getElementById('firework-btn').addEventListener('click', () => {
      this.spawnFirework(true);
      this.spawnFirework(true);
    });

    const musicBtn = document.getElementById('music-btn');
    const syncMusicUI = (playing) => {
      musicBtn.classList.toggle('active', playing);
      musicBtn.setAttribute('aria-pressed', String(playing));
      musicBtn.textContent = playing ? '🎵 暂停音乐' : '🎵 音乐盒';
    };

    // Start "Merry Christmas, Mr. Lawrence" immediately on page open
    this.musicBox.start();
    syncMusicUI(true);

    musicBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const playing = this.musicBox.toggle();
      syncMusicUI(playing);
    });

    const resumeAudio = () => this.musicBox.resumeIfNeeded();
    window.addEventListener('pointerdown', resumeAudio, { once: true });
    window.addEventListener('keydown', resumeAudio, { once: true });

    document.getElementById('audio-upload').addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      this.musicBox.loadAudioFile(file);
      syncMusicUI(true);
      this.gestureLabel.textContent = `正在播放：${file.name}`;
    });

    document.getElementById('photo-upload').addEventListener('change', (e) => {
      const files = Array.from(e.target.files || []);
      if (!files.length) return;
      files.forEach((file) => {
        const url = URL.createObjectURL(file);
        new THREE.TextureLoader().load(url, (tex) => {
          tex.colorSpace = THREE.SRGBColorSpace;
          this.#addPhotoCard(tex, this.cards.length, this.cards.length + 1);
          this.setMode('focus');
        });
      });
    });
  }

  #initGesture() {
    const videoEl = document.getElementById('webcam-video');
    const overlayCanvas = document.getElementById('hand-overlay');

    this.gesture = new GestureController({
      videoEl,
      overlayCanvas,
      onStatus: (msg) => {
        this.gestureLabel.textContent = msg;
      },
      onHandMove: (nx, ny) => {
        this.handTargetRotY = nx * 1.35;
        this.handTargetRotX = ny * 0.35;
      },
      onGesture: (g) => {
        if (g === 'FIST') this.setMode('tree');
        else if (g === 'OPEN_PALM') this.setMode('chaos');
        else if (g === 'PINCH') this.setMode('focus');
        else if (g === 'VICTORY') this.cycleTheme();
        else if (g === 'POINT_UP') {
          this.spawnFirework();
          this.gestureLabel.textContent = '✨ 释放星光烟花！';
        }
      },
    });

    this.toggleCameraBtn.addEventListener('click', async () => {
      if (this.gesture.active) {
        this.gesture.stop();
        this.cameraPlaceholder.classList.remove('hidden');
        this.toggleCameraBtn.textContent = '开启手势识别';
        this.gestureLabel.textContent = '摄像头已关闭';
      } else {
        this.toggleCameraBtn.disabled = true;
        this.toggleCameraBtn.textContent = '正在启动...';
        const ok = await this.gesture.start();
        this.toggleCameraBtn.disabled = false;
        if (ok) {
          this.cameraPlaceholder.classList.add('hidden');
          this.toggleCameraBtn.textContent = '关闭手势识别';
        } else {
          this.toggleCameraBtn.textContent = '重试开启摄像头';
        }
      }
    });
  }

  #animate = () => {
    requestAnimationFrame(this.#animate);
    const dt = Math.min(this.clock.getDelta(), 0.05);
    const elapsed = this.clock.elapsedTime;

    // Bottom-to-top sketching reveal animation (~4.8s)
    if (this.revealProgress < 1) {
      this.revealProgress = Math.min(1, this.revealProgress + dt * 0.21);
    }
    if (this.revealProgress >= 0.84 && !this.finaleTriggered) {
      this.finaleTriggered = true;
      [0, 260, 540, 820, 1100].forEach((delay) => {
        window.setTimeout(() => this.spawnFirework(true), delay);
      });
    }
    if (this.revealProgress >= 0.86 && this.textRevealProgress < 1) {
      this.textRevealProgress = Math.min(1, this.textRevealProgress + dt * 0.42);
    }
    this.greetingMat.uniforms.uTime.value = elapsed;
    this.greetingMat.uniforms.uTextReveal.value = this.textRevealProgress;
    const easedReveal = 1 - Math.pow(1 - this.revealProgress, 2.2);
    const sketchT = Math.min(1, this.revealProgress / 0.62);
    const drawCount = Math.floor(sketchT * this.sketchPointCount);
    this.sketchLine.geometry.setDrawRange(0, drawCount);
    if (drawCount > 0 && sketchT < 1) {
      this.sketchTip.visible = true;
      this.sketchTip.position.copy(this.sketchPoints[Math.min(drawCount - 1, this.sketchPointCount - 1)]);
    } else {
      this.sketchTip.visible = false;
    }
    const fadeOut = this.revealProgress > 0.72 ? Math.max(0, 1 - (this.revealProgress - 0.72) / 0.28) : 1;
    this.sketchMat.opacity = 0.9 * fadeOut * (1 - this.morphProgress);

    const revealY = -2.8 + easedReveal * 15.2; // climbs from -2.8 to +12.4
    const revealAlpha = Math.min(1, this.revealProgress * 1.6);

    this.morphProgress += (this.morphTarget - this.morphProgress) * Math.min(1, dt * 3.5);
    this.treeMaterial.uniforms.uTime.value = elapsed;
    this.treeMaterial.uniforms.uMorph.value = this.morphProgress;
    this.treeMaterial.uniforms.uRevealY.value = revealY;
    this.stardustMat.uniforms.uTime.value = elapsed;
    this.stardustMat.uniforms.uMorph.value = this.morphProgress + (1 - revealAlpha) * 0.8;
    this.garlandMat.uniforms.uTime.value = elapsed;
    this.garlandMat.uniforms.uMorph.value = this.morphProgress + (1 - Math.min(1, Math.max(0, (this.revealProgress - 0.15) / 0.65)));
    this.auroraMaterial.uniforms.uTime.value = elapsed;

    const dummy = new THREE.Object3D();
    for (let i = 0; i < this.baubleData.length; i++) {
      const b = this.baubleData[i];
      const baubleVis = THREE.MathUtils.clamp((revealY - b.treeVec.y) * 0.6, 0, 1);
      dummy.position.lerpVectors(b.treeVec, b.chaosVec, this.morphProgress);
      dummy.scale.setScalar(b.scale * baubleVis);
      dummy.updateMatrix();
      this.baubles.setMatrixAt(i, dummy.matrix);
    }
    this.baubles.instanceMatrix.needsUpdate = true;

    for (const g of this.gifts) {
      g.group.position.lerpVectors(g.treePos, g.chaosPos, this.morphProgress);
      if (this.morphProgress > 0.1 && !this.reducedMotion) {
        g.group.rotation.x += dt * 0.5 * this.morphProgress;
        g.group.rotation.y += dt * 0.6 * this.morphProgress;
      } else {
        g.group.rotation.x += (0 - g.group.rotation.x) * dt * 4;
        g.group.rotation.y += (g.rotY - g.group.rotation.y) * dt * 4;
      }
    }

    if (!this.reducedMotion) {
      this.starMesh.rotation.y = elapsed * 0.7;
      this.haloMesh.rotation.z = elapsed * 0.9;
      this.haloMesh2.rotation.z = -elapsed * 0.7;
    }
    const starScale = THREE.MathUtils.clamp((this.revealProgress - 0.58) / 0.25, 0, 1);
    this.starGroup.scale.setScalar(starScale);
    this.starGroup.position.y = 10.9 + this.morphProgress * 3.5;

    if (this.gesture?.active) {
      this.worldGroup.rotation.y += (this.handTargetRotY - this.worldGroup.rotation.y) * dt * 3.5;
      this.worldGroup.rotation.x += (this.handTargetRotX - this.worldGroup.rotation.x) * dt * 3.5;
    } else if (!this.reducedMotion && this.mode !== 'focus') {
      this.worldGroup.rotation.y += dt * 0.16;
      this.worldGroup.rotation.x += (0 - this.worldGroup.rotation.x) * dt * 2;
    }

    this.cards.forEach((card, idx) => {
      if (this.mode === 'focus' && idx === this.focusCardIndex) {
        const targetPos = new THREE.Vector3(0, 3.8, 12.5);
        this.worldGroup.worldToLocal(targetPos);
        card.mesh.position.lerp(targetPos, dt * 4.5);
        card.mesh.lookAt(this.camera.position);
        card.mesh.scale.lerp(new THREE.Vector3(2.2, 2.2, 2.2), dt * 4.5);
      } else {
        const baseTarget = new THREE.Vector3().lerpVectors(
          card.treePos,
          card.chaosPos,
          this.morphProgress
        );
        baseTarget.y += Math.sin(elapsed * 1.2 + idx) * 0.12;
        card.mesh.position.lerp(baseTarget, dt * 3.5);
        card.mesh.lookAt(0, card.y, 0);
        card.mesh.rotateY(Math.PI);
        card.mesh.scale.lerp(new THREE.Vector3(1, 1, 1), dt * 4.5);
      }
    });

    if (!this.reducedMotion) {
      const snowAttr = this.snowPoints.geometry.getAttribute('position');
      for (let i = 0; i < this.snowSpeeds.length; i++) {
        let y = snowAttr.getY(i) - this.snowSpeeds[i] * dt;
        if (y < -4) y = 24;
        snowAttr.setY(i, y);
      }
      snowAttr.needsUpdate = true;
    }

    for (let i = this.fireworks.length - 1; i >= 0; i--) {
      const fw = this.fireworks[i];
      fw.life -= dt * 0.85;
      if (fw.life <= 0) {
        this.scene.remove(fw.points);
        fw.points.geometry.dispose();
        fw.points.material.dispose();
        this.fireworks.splice(i, 1);
        continue;
      }
      const posAttr = fw.points.geometry.getAttribute('position');
      for (let j = 0; j < fw.velocities.length; j++) {
        fw.velocities[j].y -= dt * 3.2;
        posAttr.setXYZ(
          j,
          posAttr.getX(j) + fw.velocities[j].x * dt,
          posAttr.getY(j) + fw.velocities[j].y * dt,
          posAttr.getZ(j) + fw.velocities[j].z * dt
        );
      }
      posAttr.needsUpdate = true;
      fw.points.material.opacity = fw.life;
    }

    this.controls.update();
    this.composer.render();
  };
}

new ChristmasTreeApp();
