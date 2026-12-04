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
    primary: new THREE.Color('#198754'),
    secondary: new THREE.Color('#ffd97d'),
    accent: new THREE.Color('#e63946'),
    ribbon: '#ffd97d',
    bg: '#04090a',
  },
  {
    name: '冰雪奇缘',
    primary: new THREE.Color('#38bdf8'),
    secondary: new THREE.Color('#e0f2fe'),
    accent: new THREE.Color('#818cf8'),
    ribbon: '#bae6fd',
    bg: '#040914',
  },
  {
    name: '玫瑰红金',
    primary: new THREE.Color('#be123c'),
    secondary: new THREE.Color('#fda4af'),
    accent: new THREE.Color('#fcd34d'),
    ribbon: '#fecdd3',
    bg: '#0e0408',
  },
  {
    name: '极光幻彩',
    primary: new THREE.Color('#10b981'),
    secondary: new THREE.Color('#c084fc'),
    accent: new THREE.Color('#22d3ee'),
    ribbon: '#a7f3d0',
    bg: '#050410',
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
    this.morphTarget = 0; // 0 = tree, 1 = chaos
    this.morphProgress = 0;
    this.handTargetRotY = 0;
    this.handTargetRotX = 0;
    this.focusCardIndex = 0;

    this.clock = new THREE.Clock();
    this.musicBox = new MusicBox();
    this.cards = [];
    this.fireworks = [];

    this.#initRenderer();
    this.#initScene();
    this.#createTreeParticles();
    this.#createRibbon();
    this.#createBaubles();
    this.#createStarTopper();
    this.#createSnow();
    this.#createFloorRings();
    this.#createDefaultCards();
    this.#bindUI();
    this.#initGesture();
    this.#animate();
  }

  #initRenderer() {
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2('#04090a', 0.022);

    const width = window.innerWidth;
    const height = window.innerHeight;

    this.camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 200);
    this.camera.position.set(0, 4.5, 22);

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;

    this.controls = new OrbitControls(this.camera, this.canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.05;
    this.controls.maxDistance = 42;
    this.controls.minDistance = 8;
    this.controls.target.set(0, 3.6, 0);

    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(width, height),
      0.55,
      0.45,
      0.45
    );
    this.composer.addPass(this.bloomPass);
  }

  #initScene() {
    this.worldGroup = new THREE.Group();
    this.scene.add(this.worldGroup);

    const ambient = new THREE.AmbientLight('#ffffff', 0.65);
    this.scene.add(ambient);

    const keyLight = new THREE.PointLight('#ffd97d', 28, 45);
    keyLight.position.set(6, 12, 10);
    this.scene.add(keyLight);

    const rimLight = new THREE.PointLight('#38d9a9', 18, 40);
    rimLight.position.set(-8, 6, -10);
    this.scene.add(rimLight);
  }

  #createTreeParticles() {
    const count = 14000;
    const treePos = new Float32Array(count * 3);
    const chaosPos = new Float32Array(count * 3);
    const colorMix = new Float32Array(count);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);

    const treeHeight = 12.5;
    const baseRadius = 4.6;

    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      const t = Math.pow(Math.random(), 0.78); // denser near base
      const y = (1 - t) * treeHeight - 2.2;

      // Layered pine boughs silhouette
      const tierWave = 0.82 + 0.22 * Math.sin(t * Math.PI * 11);
      const maxR = t * baseRadius * tierWave;
      const isOuter = Math.random() > 0.28;
      const r = isOuter ? maxR * (0.72 + Math.random() * 0.28) : maxR * Math.random();
      const angle = Math.random() * Math.PI * 2;

      treePos[i3] = Math.cos(angle) * r;
      treePos[i3 + 1] = y;
      treePos[i3 + 2] = Math.sin(angle) * r;

      // Chaos: 3D spiral galaxy distribution
      const cRadius = 5 + Math.random() * 14;
      const cTheta = Math.random() * Math.PI * 2;
      const cPhi = Math.acos(2 * Math.random() - 1);
      chaosPos[i3] = cRadius * Math.sin(cPhi) * Math.cos(cTheta);
      chaosPos[i3 + 1] = cRadius * Math.cos(cPhi) * 0.7 + 3.5;
      chaosPos[i3 + 2] = cRadius * Math.sin(cPhi) * Math.sin(cTheta);

      // 0..0.65 foliage, 0.65..0.88 gold lights, 0.88..1.0 accent lights
      colorMix[i] = Math.random();
      sizes[i] = (colorMix[i] > 0.65 ? 1.5 : 0.95) * (0.65 + Math.random() * 0.9);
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

          // Gentle breathing & swirl during morph
          float swirl = sin(uMorph * 3.14159) * 2.2;
          float angle = swirl * (0.3 + aColorMix * 0.7);
          float s = sin(angle);
          float c = cos(angle);
          mixed.xz = mat2(c, -s, s, c) * mixed.xz;

          mixed.y += sin(uTime * 1.4 + aPhase) * 0.06;

          vec4 mvPosition = modelViewMatrix * vec4(mixed, 1.0);
          gl_Position = projectionMatrix * mvPosition;

          vTwinkle = 0.6 + 0.4 * sin(uTime * 2.8 + aPhase * 3.0);
          gl_PointSize = aSize * uPixelRatio * (92.0 / -mvPosition.z) * (0.85 + 0.35 * vTwinkle);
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

          float alpha = pow(1.0 - d * 2.0, 2.5);
          vec3 col = uPrimary * 0.95;
          if (vColorMix > 0.88) {
            col = uAccent * 1.3;
          } else if (vColorMix > 0.65) {
            col = uSecondary * 1.25;
          }

          gl_FragColor = vec4(col * (0.8 + 0.45 * vTwinkle), alpha * 0.58);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    this.treePoints = new THREE.Points(geometry, this.treeMaterial);
    this.worldGroup.add(this.treePoints);
  }

  #createRibbon() {
    const points = [];
    const turns = 5.5;
    const steps = 220;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const y = (1 - t) * 11.8 - 2.0;
      const r = t * 4.75 + 0.25;
      const angle = t * Math.PI * 2 * turns;
      points.push(new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r));
    }
    const curve = new THREE.CatmullRomCurve3(points);
    const geom = new THREE.TubeGeometry(curve, 220, 0.045, 8, false);
    this.ribbonMaterial = new THREE.MeshBasicMaterial({
      color: THEMES[this.themeIndex].ribbon,
      transparent: true,
      opacity: 0.72,
    });
    this.ribbonMesh = new THREE.Mesh(geom, this.ribbonMaterial);
    this.worldGroup.add(this.ribbonMesh);
  }

  #createBaubles() {
    const count = 85;
    const geom = new THREE.SphereGeometry(0.18, 20, 20);
    const mat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      metalness: 0.88,
      roughness: 0.16,
      emissive: '#3a2200',
      emissiveIntensity: 0.35,
    });

    this.baubles = new THREE.InstancedMesh(geom, mat, count);
    this.baubleData = [];
    const dummy = new THREE.Object3D();
    const palette = ['#ffd97d', '#e63946', '#38d9a9', '#f8fafc'];

    for (let i = 0; i < count; i++) {
      const t = 0.12 + Math.random() * 0.84;
      const y = (1 - t) * 12.0 - 2.0;
      const r = t * 4.55;
      const angle = Math.random() * Math.PI * 2;
      const treeVec = new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r);
      const chaosVec = new THREE.Vector3(
        (Math.random() - 0.5) * 24,
        Math.random() * 14 - 2,
        (Math.random() - 0.5) * 24
      );
      const scale = 0.75 + Math.random() * 0.75;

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
    this.starGroup.position.set(0, 10.65, 0);

    const shape = new THREE.Shape();
    const spikes = 5;
    const outerR = 0.78;
    const innerR = 0.34;
    for (let i = 0; i < spikes * 2; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const a = (i * Math.PI) / spikes - Math.PI / 2;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
    shape.closePath();

    const starGeom = new THREE.ExtrudeGeometry(shape, {
      depth: 0.18,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.05,
      bevelSegments: 2,
    });
    starGeom.center();

    const starMat = new THREE.MeshStandardMaterial({
      color: '#fff3c4',
      emissive: '#ffbe3d',
      emissiveIntensity: 1.8,
      metalness: 0.6,
      roughness: 0.15,
    });

    this.starMesh = new THREE.Mesh(starGeom, starMat);
    this.starGroup.add(this.starMesh);

    const haloGeom = new THREE.TorusGeometry(1.05, 0.025, 12, 64);
    const haloMat = new THREE.MeshBasicMaterial({
      color: '#ffd97d',
      transparent: true,
      opacity: 0.65,
    });
    this.haloMesh = new THREE.Mesh(haloGeom, haloMat);
    this.haloMesh.rotation.x = Math.PI / 2.3;
    this.starGroup.add(this.haloMesh);

    this.worldGroup.add(this.starGroup);
  }

  #createSnow() {
    const count = 900;
    const positions = new Float32Array(count * 3);
    this.snowSpeeds = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 44;
      positions[i * 3 + 1] = Math.random() * 26 - 4;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 44;
      this.snowSpeeds[i] = 0.7 + Math.random() * 1.4;
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const mat = new THREE.PointsMaterial({
      color: '#e2f1ff',
      size: 0.12,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    this.snowPoints = new THREE.Points(geom, mat);
    this.scene.add(this.snowPoints);
  }

  #createFloorRings() {
    const group = new THREE.Group();
    group.position.y = -2.3;

    [5.2, 6.8, 8.5].forEach((radius, idx) => {
      const ringGeom = new THREE.RingGeometry(radius - 0.03, radius, 96);
      const ringMat = new THREE.MeshBasicMaterial({
        color: '#ffd97d',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.25 - idx * 0.06,
      });
      const mesh = new THREE.Mesh(ringGeom, ringMat);
      mesh.rotation.x = -Math.PI / 2;
      group.add(mesh);
    });

    this.worldGroup.add(group);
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
    const radius = 5.4;
    const y = 1.2 + (idx % 3) * 2.4;

    const treePos = new THREE.Vector3(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
    const chaosPos = new THREE.Vector3(
      Math.cos(angle) * 9.5,
      y + (Math.random() - 0.5) * 3,
      Math.sin(angle) * 9.5
    );

    mesh.position.copy(treePos);
    mesh.lookAt(0, y, 0);
    mesh.rotateY(Math.PI);

    this.cards.push({ mesh, treePos, chaosPos, angle, y });
    this.worldGroup.add(mesh);
  }

  spawnFirework() {
    const origin = new THREE.Vector3(
      (Math.random() - 0.5) * 10,
      5 + Math.random() * 6,
      (Math.random() - 0.5) * 8
    );
    const count = 140;
    const positions = new Float32Array(count * 3);
    const velocities = [];
    for (let i = 0; i < count; i++) {
      positions[i * 3] = origin.x;
      positions[i * 3 + 1] = origin.y;
      positions[i * 3 + 2] = origin.z;

      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const speed = 2.5 + Math.random() * 4.5;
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
      size: 0.22,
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
    musicBtn.addEventListener('click', () => {
      const playing = this.musicBox.toggle();
      musicBtn.classList.toggle('active', playing);
      musicBtn.setAttribute('aria-pressed', String(playing));
      musicBtn.textContent = playing ? '🎵 暂停音乐' : '🎵 音乐盒';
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

    // Smooth morph interpolation
    this.morphProgress += (this.morphTarget - this.morphProgress) * Math.min(1, dt * 3.5);
    this.treeMaterial.uniforms.uTime.value = elapsed;
    this.treeMaterial.uniforms.uMorph.value = this.morphProgress;

    // Ribbon fades out in chaos mode
    this.ribbonMaterial.opacity = 0.72 * (1 - this.morphProgress);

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

    // Star topper animation
    if (!this.reducedMotion) {
      this.starMesh.rotation.y = elapsed * 0.8;
      this.haloMesh.rotation.z = elapsed * 1.1;
    }
    this.starGroup.position.y = 10.65 + this.morphProgress * 3.5;

    // World rotation (hand tracking or gentle auto-spin)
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
        if (y < -4) y = 22;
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
        fw.velocities[j].y -= dt * 3.2; // gravity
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
