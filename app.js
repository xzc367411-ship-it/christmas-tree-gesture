// StarWish 3D Christmas Tree v2.1
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { GestureController } from './gesture.js';
import { MusicBox } from './music.js';

const THEMES = [
  {
    name: '经典金绿',
    primary: new THREE.Color('#148f5a'),
    secondary: new THREE.Color('#ffd97d'),
    accent: new THREE.Color('#ff3b5c'),
    ribbon: '#ffd97d',
    auroraA: new THREE.Color('#0f5132'),
    auroraB: new THREE.Color('#d4af37'),
    bg: '#030809',
  },
  {
    name: '冰雪奇缘',
    primary: new THREE.Color('#38bdf8'),
    secondary: new THREE.Color('#e0f2fe'),
    accent: new THREE.Color('#a78bfa'),
    ribbon: '#bae6fd',
    auroraA: new THREE.Color('#0369a1'),
    auroraB: new THREE.Color('#a5f3fc'),
    bg: '#030814',
  },
  {
    name: '玫瑰红金',
    primary: new THREE.Color('#be123c'),
    secondary: new THREE.Color('#fecdd3'),
    accent: new THREE.Color('#fcd34d'),
    ribbon: '#fda4af',
    auroraA: new THREE.Color('#881337'),
    auroraB: new THREE.Color('#fbbf24'),
    bg: '#0c0307',
  },
  {
    name: '极光幻彩',
    primary: new THREE.Color('#10b981'),
    secondary: new THREE.Color('#c084fc'),
    accent: new THREE.Color('#22d3ee'),
    ribbon: '#a7f3d0',
    auroraA: new THREE.Color('#065f46'),
    auroraB: new THREE.Color('#9333ea'),
    bg: '#040310',
  },
];

const DEFAULT_WISHES = [
  { title: 'Merry Christmas', subtitle: '愿新年胜旧年 · 所求皆如愿', color: '#ffd97d' },
  { title: 'Peace & Joy', subtitle: '星河长明 · 岁岁安康', color: '#38d9a9' },
  { title: 'Warmth', subtitle: '冬日有暖阳 · 身边有良人', color: '#fda4af' },
  { title: 'Wonder', subtitle: '保持热爱 · 奔赴下一场山海', color: '#7dd3fc' },
  { title: '2026', subtitle: '万事顺遂 · 平安喜乐', color: '#fcd34d' },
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
    this.#createTreeParticles();
    this.#createStardustSpiral();
    this.#createRibbonsAndGarland();
    this.#createBaubles();
    this.#createStarTopper();
    this.#createGifts();
    this.#createSnow();
    this.#createFloorMagic();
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
    grad.addColorStop(0.3, 'rgba(255,255,255,0.75)');
    grad.addColorStop(0.7, 'rgba(255,255,255,0.18)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(c);
    return tex;
  }

  #initRenderer() {
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2('#030809', 0.018);

    const width = window.innerWidth;
    const height = window.innerHeight;

    this.camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 260);
    const isPortrait = width / height < 0.85;
    this.camera.position.set(0, 4.6, isPortrait ? 28.5 : 22.5);

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.18;

    this.controls = new OrbitControls(this.camera, this.canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.05;
    this.controls.maxDistance = 46;
    this.controls.minDistance = 8;
    this.controls.target.set(0, 3.6, 0);

    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(width, height),
      0.68,
      0.52,
      0.38
    );
    this.composer.addPass(this.bloomPass);
  }

  #initScene() {
    this.worldGroup = new THREE.Group();
    this.scene.add(this.worldGroup);

    this.scene.add(new THREE.AmbientLight('#ffffff', 0.7));

    const keyLight = new THREE.PointLight('#ffd97d', 36, 55);
    keyLight.position.set(6, 13, 10);
    this.scene.add(keyLight);

    const rimLight = new THREE.PointLight('#38d9a9', 22, 48);
    rimLight.position.set(-9, 7, -11);
    this.scene.add(rimLight);

    const baseLight = new THREE.PointLight('#ffbe3d', 18, 25);
    baseLight.position.set(0, -1, 4);
    this.scene.add(baseLight);
  }

  #createAuroraSky() {
    const theme = THEMES[this.themeIndex];
    const geom = new THREE.PlaneGeometry(140, 65, 1, 1);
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
          float wave1 = sin(vUv.x * 5.0 + uTime * 0.25) * 0.5 + 0.5;
          float wave2 = cos(vUv.x * 8.5 - uTime * 0.18 + vUv.y * 3.0) * 0.5 + 0.5;
          float curtain = pow(wave1 * wave2, 1.6);
          float vMask = smoothstep(0.05, 0.45, vUv.y) * smoothstep(1.0, 0.35, vUv.y);
          float hMask = smoothstep(0.0, 0.2, vUv.x) * smoothstep(1.0, 0.8, vUv.x);
          vec3 col = mix(uColorA, uColorB, wave1);
          gl_FragColor = vec4(col * 0.85, curtain * vMask * hMask * 0.38);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const aurora = new THREE.Mesh(geom, this.auroraMaterial);
    aurora.position.set(0, 16, -48);
    this.scene.add(aurora);
  }

  #createStarfield() {
    const count = 1800;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const r = 45 + Math.random() * 65;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      pos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      pos[i * 3 + 1] = r * Math.cos(phi) * 0.75 + 8;
      pos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      color: '#fff9e6',
      map: this.softDotTex,
      size: 0.42,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.starfield = new THREE.Points(geom, mat);
    this.scene.add(this.starfield);
  }

  #createTreeParticles() {
    const count = 22000;
    const treePos = new Float32Array(count * 3);
    const chaosPos = new Float32Array(count * 3);
    const colorMix = new Float32Array(count);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);

    const treeHeight = 12.8;
    const baseRadius = 4.9;

    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      const t = Math.pow(Math.random(), 0.76);
      const y = (1 - t) * treeHeight - 2.2;

      const tierWave = 0.8 + 0.24 * Math.sin(t * Math.PI * 13);
      const maxR = t * baseRadius * tierWave;
      const isOuter = Math.random() > 0.25;
      const r = isOuter ? maxR * (0.74 + Math.random() * 0.26) : maxR * Math.random();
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

      colorMix[i] = Math.random();
      sizes[i] = (colorMix[i] > 0.62 ? 1.55 : 0.95) * (0.6 + Math.random() * 0.95);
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
        uniform float uPixelRatio;

        varying float vColorMix;
        varying float vTwinkle;

        void main() {
          vColorMix = aColorMix;
          vec3 mixed = mix(position, aChaosPos, uMorph);

          float swirl = sin(uMorph * 3.14159) * 2.4;
          float angle = swirl * (0.3 + aColorMix * 0.7);
          float s = sin(angle);
          float c = cos(angle);
          mixed.xz = mat2(c, -s, s, c) * mixed.xz;

          mixed.y += sin(uTime * 1.5 + aPhase) * 0.06;

          vec4 mvPosition = modelViewMatrix * vec4(mixed, 1.0);
          gl_Position = projectionMatrix * mvPosition;

          vTwinkle = 0.55 + 0.45 * sin(uTime * 3.0 + aPhase * 3.5);
          gl_PointSize = aSize * uPixelRatio * (88.0 / -mvPosition.z) * (0.85 + 0.35 * vTwinkle);
        }
      `,
      fragmentShader: `
        uniform vec3 uPrimary;
        uniform vec3 uSecondary;
        uniform vec3 uAccent;

        varying float vColorMix;
        varying float vTwinkle;

        void main() {
          float d = distance(gl_PointCoord, vec2(0.5));
          if (d > 0.5) discard;

          float alpha = pow(1.0 - d * 2.0, 2.4);
          vec3 col = uPrimary * 0.95;
          if (vColorMix > 0.87) {
            col = uAccent * 1.38;
          } else if (vColorMix > 0.62) {
            col = uSecondary * 1.32;
          }

          gl_FragColor = vec4(col * (0.82 + 0.48 * vTwinkle), alpha * 0.56);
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
    const count = 4200;
    const pos = new Float32Array(count * 3);
    const phases = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const t = i / count;
      const y = (1 - t) * 12.6 - 2.1;
      const baseR = t * 5.2 + 0.45;
      const angle = t * Math.PI * 2 * 6.5 + (Math.random() - 0.5) * 0.55;
      const jitterR = baseR + (Math.random() - 0.5) * 0.7;

      pos[i * 3] = Math.cos(angle) * jitterR;
      pos[i * 3 + 1] = y + (Math.random() - 0.5) * 0.35;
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
          float rot = uTime * 0.35;
          float s = sin(rot);
          float c = cos(rot);
          p.xz = mat2(c, -s, s, c) * p.xz;
          p.y += sin(uTime * 1.8 + aPhase) * 0.14;
          p *= (1.0 + uMorph * 0.85);

          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          vAlpha = (0.45 + 0.55 * sin(uTime * 3.5 + aPhase)) * (1.0 - uMorph * 0.4);
          gl_PointSize = uPixelRatio * (58.0 / -mv.z);
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        varying float vAlpha;
        void main() {
          float d = distance(gl_PointCoord, vec2(0.5));
          if (d > 0.5) discard;
          float a = pow(1.0 - d * 2.0, 2.2) * vAlpha;
          gl_FragColor = vec4(uColor * 1.4, a * 0.72);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    this.stardustPoints = new THREE.Points(geom, this.stardustMat);
    this.worldGroup.add(this.stardustPoints);
  }

  #createRibbonsAndGarland() {
    // Primary golden ribbon
    const makeSpiral = (turns, offsetAngle, radiusOffset) => {
      const pts = [];
      for (let i = 0; i <= 240; i++) {
        const t = i / 240;
        const y = (1 - t) * 12.1 - 2.0;
        const r = t * 4.95 + radiusOffset;
        const angle = t * Math.PI * 2 * turns + offsetAngle;
        pts.push(new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r));
      }
      return new THREE.CatmullRomCurve3(pts);
    };

    const curve1 = makeSpiral(5.5, 0, 0.28);
    this.ribbonMaterial = new THREE.MeshBasicMaterial({
      color: THEMES[this.themeIndex].ribbon,
      transparent: true,
      opacity: 0.78,
    });
    this.ribbonMesh = new THREE.Mesh(
      new THREE.TubeGeometry(curve1, 240, 0.048, 8, false),
      this.ribbonMaterial
    );
    this.worldGroup.add(this.ribbonMesh);

    // Secondary counter-twisting thinner ribbon
    const curve2 = makeSpiral(-4.5, Math.PI, 0.36);
    this.ribbon2Mat = new THREE.MeshBasicMaterial({
      color: '#ffffff',
      transparent: true,
      opacity: 0.42,
    });
    this.ribbon2Mesh = new THREE.Mesh(
      new THREE.TubeGeometry(curve2, 220, 0.024, 6, false),
      this.ribbon2Mat
    );
    this.worldGroup.add(this.ribbon2Mesh);

    // Crystal bead garland along curve1
    const beadCount = 110;
    const beadGeom = new THREE.OctahedronGeometry(0.085, 1);
    const beadMat = new THREE.MeshStandardMaterial({
      color: '#fff9e6',
      emissive: '#ffd97d',
      emissiveIntensity: 0.9,
      metalness: 0.9,
      roughness: 0.1,
    });
    this.beads = new THREE.InstancedMesh(beadGeom, beadMat, beadCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < beadCount; i++) {
      const p = curve1.getPointAt(i / (beadCount - 1));
      dummy.position.copy(p);
      dummy.updateMatrix();
      this.beads.setMatrixAt(i, dummy.matrix);
    }
    this.beads.instanceMatrix.needsUpdate = true;
    this.worldGroup.add(this.beads);
  }

  #createBaubles() {
    const count = 115;
    const geom = new THREE.SphereGeometry(0.18, 22, 22);
    const mat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      metalness: 0.92,
      roughness: 0.12,
      emissive: '#442800',
      emissiveIntensity: 0.45,
    });

    this.baubles = new THREE.InstancedMesh(geom, mat, count);
    this.baubleData = [];
    const dummy = new THREE.Object3D();
    const palette = ['#ffd97d', '#ff3b5c', '#38d9a9', '#f8fafc', '#fbbf24'];

    for (let i = 0; i < count; i++) {
      const t = 0.1 + Math.random() * 0.86;
      const y = (1 - t) * 12.2 - 2.0;
      const r = t * 4.72;
      const angle = Math.random() * Math.PI * 2;
      const treeVec = new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r);
      const chaosVec = new THREE.Vector3(
        (Math.random() - 0.5) * 26,
        Math.random() * 15 - 2,
        (Math.random() - 0.5) * 26
      );
      const scale = 0.72 + Math.random() * 0.85;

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
    this.starGroup.position.set(0, 10.95, 0);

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
        bevelThickness: 0.06,
        bevelSize: 0.05,
        bevelSegments: 2,
      });
      geom.center();
      return geom;
    };

    const starMat = new THREE.MeshStandardMaterial({
      color: '#fff6d6',
      emissive: '#ffbe3d',
      emissiveIntensity: 2.0,
      metalness: 0.7,
      roughness: 0.12,
    });

    this.starMesh = new THREE.Mesh(makeStarMesh(0.86, 0.36, 0.18), starMat);
    this.starGroup.add(this.starMesh);

    const innerStar = new THREE.Mesh(
      makeStarMesh(0.52, 0.22, 0.24),
      new THREE.MeshBasicMaterial({ color: '#ffffff' })
    );
    innerStar.rotation.z = Math.PI / 5;
    this.starGroup.add(innerStar);

    // Double tilted halo rings
    const haloMat = new THREE.MeshBasicMaterial({
      color: '#ffd97d',
      transparent: true,
      opacity: 0.72,
    });
    this.haloMesh = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.028, 12, 64), haloMat);
    this.haloMesh.rotation.x = Math.PI / 2.3;
    this.starGroup.add(this.haloMesh);

    this.haloMesh2 = new THREE.Mesh(new THREE.TorusGeometry(1.42, 0.018, 12, 64), haloMat);
    this.haloMesh2.rotation.y = Math.PI / 3;
    this.haloMesh2.rotation.x = Math.PI / 3;
    this.starGroup.add(this.haloMesh2);

    // Soft apex glow sprite
    const flare = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.softDotTex,
        color: '#ffd97d',
        transparent: true,
        opacity: 0.8,
        blending: THREE.AdditiveBlending,
      })
    );
    flare.scale.set(4.5, 4.5, 1);
    this.starGroup.add(flare);

    this.worldGroup.add(this.starGroup);
  }

  #createGifts() {
    const giftColors = ['#b91c1c', '#047857', '#1d4ed8', '#d97706', '#9d174d', '#f59e0b'];
    const count = 14;

    for (let i = 0; i < count; i++) {
      const group = new THREE.Group();
      const w = 0.65 + Math.random() * 0.55;
      const h = 0.5 + Math.random() * 0.55;
      const d = 0.65 + Math.random() * 0.55;

      const boxMat = new THREE.MeshStandardMaterial({
        color: giftColors[i % giftColors.length],
        metalness: 0.35,
        roughness: 0.35,
      });
      const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), boxMat);
      group.add(box);

      const ribbonMat = new THREE.MeshStandardMaterial({
        color: '#ffd97d',
        emissive: '#855800',
        emissiveIntensity: 0.4,
        metalness: 0.85,
        roughness: 0.2,
      });
      const rib1 = new THREE.Mesh(new THREE.BoxGeometry(w + 0.03, h + 0.03, 0.1), ribbonMat);
      const rib2 = new THREE.Mesh(new THREE.BoxGeometry(0.1, h + 0.03, d + 0.03), ribbonMat);
      group.add(rib1, rib2);

      const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
      const radius = 2.6 + Math.random() * 2.4;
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
    const count = 1200;
    const positions = new Float32Array(count * 3);
    this.snowSpeeds = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 48;
      positions[i * 3 + 1] = Math.random() * 28 - 4;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 48;
      this.snowSpeeds[i] = 0.65 + Math.random() * 1.35;
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const mat = new THREE.PointsMaterial({
      color: '#e2f1ff',
      map: this.softDotTex,
      size: 0.24,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    this.snowPoints = new THREE.Points(geom, mat);
    this.scene.add(this.snowPoints);
  }

  #createFloorMagic() {
    this.floorGroup = new THREE.Group();
    this.floorGroup.position.y = -2.32;

    // Soft radial floor glow
    const glowGeom = new THREE.CircleGeometry(9.5, 64);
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
          float a = pow(max(0.0, 1.0 - d), 2.4) * 0.34;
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

    [5.1, 6.6, 8.4].forEach((radius, idx) => {
      const ringGeom = new THREE.RingGeometry(radius - 0.035, radius, 96);
      const ringMat = new THREE.MeshBasicMaterial({
        color: '#ffd97d',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.34 - idx * 0.08,
      });
      const mesh = new THREE.Mesh(ringGeom, ringMat);
      mesh.rotation.x = -Math.PI / 2;
      this.floorGroup.add(mesh);
    });

    this.worldGroup.add(this.floorGroup);
  }

  #createDefaultCards() {
    DEFAULT_WISHES.forEach((wish, idx) => {
      const tex = this.#makeWishTexture(wish.title, wish.subtitle, wish.color);
      this.#addPhotoCard(tex, idx, DEFAULT_WISHES.length);
    });
  }

  #makeWishTexture(title, subtitle, accent) {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 640;
    const ctx = c.getContext('2d');

    ctx.fillStyle = '#faf6ee';
    ctx.fillRect(0, 0, 512, 640);

    const grad = ctx.createLinearGradient(32, 32, 480, 480);
    grad.addColorStop(0, '#0c2320');
    grad.addColorStop(1, '#101828');
    ctx.fillStyle = grad;
    ctx.fillRect(28, 28, 456, 456);

    ctx.strokeStyle = accent;
    ctx.lineWidth = 4;
    ctx.strokeRect(44, 44, 424, 424);

    ctx.fillStyle = accent;
    ctx.font = 'bold 42px Cinzel, serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, 256, 240);

    ctx.fillStyle = '#f8f5ec';
    ctx.font = '24px "Noto Sans SC", sans-serif';
    ctx.fillText(subtitle, 256, 300);

    ctx.fillStyle = '#2d3748';
    ctx.font = '500 24px "Noto Sans SC", sans-serif';
    ctx.fillText('★ 圣诞快乐 · 星愿成真 ★', 256, 565);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  #addPhotoCard(texture, idx, total) {
    const geom = new THREE.PlaneGeometry(1.65, 2.05);
    const mat = new THREE.MeshBasicMaterial({
      map: texture,
      side: THREE.DoubleSide,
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

  spawnFirework() {
    const origin = new THREE.Vector3(
      (Math.random() - 0.5) * 11,
      5.5 + Math.random() * 6.5,
      (Math.random() - 0.5) * 8
    );
    const count = 160;
    const positions = new Float32Array(count * 3);
    const velocities = [];
    for (let i = 0; i < count; i++) {
      positions[i * 3] = origin.x;
      positions[i * 3 + 1] = origin.y;
      positions[i * 3 + 2] = origin.z;

      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const speed = 2.6 + Math.random() * 4.8;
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
    const mat = new THREE.PointsMaterial({
      color: THEMES[this.themeIndex].secondary,
      map: this.softDotTex,
      size: 0.36,
      transparent: true,
      opacity: 1,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const points = new THREE.Points(geom, mat);
    this.scene.add(points);
    this.fireworks.push({ points, velocities, life: 1.0 });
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
    this.floorGlowMat.uniforms.uColor.value.copy(theme.secondary);
    this.auroraMaterial.uniforms.uColorA.value.copy(theme.auroraA);
    this.auroraMaterial.uniforms.uColorB.value.copy(theme.auroraB);
    this.ribbonMaterial.color.set(theme.ribbon);
    this.scene.fog.color.set(theme.bg);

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
    document.getElementById('firework-btn').addEventListener('click', () => {
      this.spawnFirework();
      this.spawnFirework();
    });

    const musicBtn = document.getElementById('music-btn');
    const syncMusicUI = (playing) => {
      musicBtn.classList.toggle('active', playing);
      musicBtn.setAttribute('aria-pressed', String(playing));
      musicBtn.textContent = playing ? '🎵 暂停音乐' : '🎵 音乐盒';
    };

    musicBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      syncMusicUI(this.musicBox.toggle());
    });

    // Auto-start music on first user interaction (browser autoplay policy)
    let musicDismissed = false;
    musicBtn.addEventListener('click', () => {
      if (!this.musicBox.playing) musicDismissed = true;
    });
    const autoStartMusic = () => {
      if (musicDismissed || this.musicBox.playing) return;
      this.musicBox.start();
      syncMusicUI(true);
    };
    window.addEventListener('pointerdown', autoStartMusic, { once: true });
    window.addEventListener('keydown', autoStartMusic, { once: true });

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

    // Smooth morph interpolation
    this.morphProgress += (this.morphTarget - this.morphProgress) * Math.min(1, dt * 3.5);
    this.treeMaterial.uniforms.uTime.value = elapsed;
    this.treeMaterial.uniforms.uMorph.value = this.morphProgress;
    this.stardustMat.uniforms.uTime.value = elapsed;
    this.stardustMat.uniforms.uMorph.value = this.morphProgress;
    this.auroraMaterial.uniforms.uTime.value = elapsed;

    // Ribbons & beads fade out in chaos mode
    const treeVis = 1 - this.morphProgress;
    this.ribbonMaterial.opacity = 0.78 * treeVis;
    this.ribbon2Mat.opacity = 0.42 * treeVis;
    this.beads.visible = treeVis > 0.05;

    // Update instanced baubles
    const dummy = new THREE.Object3D();
    for (let i = 0; i < this.baubleData.length; i++) {
      const b = this.baubleData[i];
      dummy.position.lerpVectors(b.treeVec, b.chaosVec, this.morphProgress);
      dummy.scale.setScalar(b.scale);
      dummy.updateMatrix();
      this.baubles.setMatrixAt(i, dummy.matrix);
    }
    this.baubles.instanceMatrix.needsUpdate = true;

    // Update gift boxes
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

    // Star topper animation
    if (!this.reducedMotion) {
      this.starMesh.rotation.y = elapsed * 0.85;
      this.haloMesh.rotation.z = elapsed * 1.15;
      this.haloMesh2.rotation.z = -elapsed * 0.9;
    }
    this.starGroup.position.y = 10.95 + this.morphProgress * 3.5;

    // World rotation
    if (this.gesture?.active) {
      this.worldGroup.rotation.y += (this.handTargetRotY - this.worldGroup.rotation.y) * dt * 3.5;
      this.worldGroup.rotation.x += (this.handTargetRotX - this.worldGroup.rotation.x) * dt * 3.5;
    } else if (!this.reducedMotion && this.mode !== 'focus') {
      this.worldGroup.rotation.y += dt * 0.18;
      this.worldGroup.rotation.x += (0 - this.worldGroup.rotation.x) * dt * 2;
    }

    // Update floating photo cards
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
        baseTarget.y += Math.sin(elapsed * 1.2 + idx) * 0.15;
        card.mesh.position.lerp(baseTarget, dt * 3.5);
        card.mesh.lookAt(0, card.y, 0);
        card.mesh.rotateY(Math.PI);
        card.mesh.scale.lerp(new THREE.Vector3(1, 1, 1), dt * 4.5);
      }
    });

    // Update falling snow
    if (!this.reducedMotion) {
      const snowAttr = this.snowPoints.geometry.getAttribute('position');
      for (let i = 0; i < this.snowSpeeds.length; i++) {
        let y = snowAttr.getY(i) - this.snowSpeeds[i] * dt;
        if (y < -4) y = 24;
        snowAttr.setY(i, y);
      }
      snowAttr.needsUpdate = true;
    }

    // Update fireworks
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
