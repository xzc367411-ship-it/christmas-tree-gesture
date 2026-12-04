import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';

const HAND_CONNECTIONS = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [0, 17], [17, 18], [18, 19], [19, 20],
];

/**
 * Webcam hand gesture recognizer powered by MediaPipe HandLandmarker.
 */
export class GestureController {
  constructor({ videoEl, overlayCanvas, onGesture, onHandMove, onStatus }) {
    this.videoEl = videoEl;
    this.overlayCanvas = overlayCanvas;
    this.ctx = overlayCanvas.getContext('2d');
    this.onGesture = onGesture;
    this.onHandMove = onHandMove;
    this.onStatus = onStatus;

    this.landmarker = null;
    this.stream = null;
    this.active = false;
    this.rafId = 0;
    this.lastVideoTime = -1;

    this.pendingGesture = null;
    this.pendingFrames = 0;
    this.currentGesture = null;
    this.lastActionAt = 0;
  }

  async start() {
    if (this.active) return true;
    this.onStatus('正在加载手势模型...');

    try {
      if (!this.landmarker) {
        const vision = await FilesetResolver.forVisionTasks(
          'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18/wasm'
        );
        this.landmarker = await HandLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath:
              'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
            delegate: 'GPU',
          },
          runningMode: 'VIDEO',
          numHands: 1,
          minHandDetectionConfidence: 0.55,
          minHandPresenceConfidence: 0.55,
          minTrackingConfidence: 0.55,
        });
      }

      this.stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' },
        audio: false,
      });

      this.videoEl.srcObject = this.stream;
      await this.videoEl.play();

      this.active = true;
      this.onStatus('手势识别已开启');
      this.#loop();
      return true;
    } catch (err) {
      console.error('Gesture start failed:', err);
      this.onStatus('无法访问摄像头，请检查权限');
      this.stop();
      return false;
    }
  }

  stop() {
    this.active = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
    if (this.stream) {
      this.stream.getTracks().forEach((t) => t.stop());
      this.stream = null;
    }
    this.videoEl.srcObject = null;
    this.ctx.clearRect(0, 0, this.overlayCanvas.width, this.overlayCanvas.height);
    this.currentGesture = null;
  }

  #loop = () => {
    if (!this.active) return;

    const now = performance.now();
    if (this.videoEl.readyState >= 2 && this.videoEl.currentTime !== this.lastVideoTime) {
      this.lastVideoTime = this.videoEl.currentTime;
      const results = this.landmarker.detectForVideo(this.videoEl, now);
      this.#processResults(results, now);
    }

    this.rafId = requestAnimationFrame(this.#loop);
  };

  #processResults(results, now) {
    const { width, height } = this.overlayCanvas;
    this.ctx.clearRect(0, 0, width, height);

    const landmarks = results?.landmarks?.[0];
    if (!landmarks) {
      this.pendingGesture = null;
      this.pendingFrames = 0;
      return;
    }

    this.#drawSkeleton(landmarks, width, height);

    // Palm center (landmark 9) mapped to [-1, 1] for smooth scene rotation
    const palm = landmarks[9];
    this.onHandMove?.((0.5 - palm.x) * 2, (palm.y - 0.5) * 2);

    const gesture = this.#classify(landmarks);
    if (!gesture) return;

    if (gesture === this.pendingGesture) {
      this.pendingFrames += 1;
    } else {
      this.pendingGesture = gesture;
      this.pendingFrames = 1;
    }

    // Require 5 consistent frames (~150ms) to avoid jitter
    const isOneShot = gesture === 'VICTORY' || gesture === 'POINT_UP';
    const cooldownOk = !isOneShot || now - this.lastActionAt > 1100;

    if (this.pendingFrames >= 5 && (gesture !== this.currentGesture || isOneShot) && cooldownOk) {
      this.currentGesture = gesture;
      if (isOneShot) this.lastActionAt = now;
      this.onGesture?.(gesture);
    }
  }

  #classify(lm) {
    const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
    const wrist = lm[0];
    const palmScale = Math.max(dist(wrist, lm[9]), 0.05);

    const isExtended = (tipIdx, pipIdx) =>
      dist(wrist, lm[tipIdx]) > dist(wrist, lm[pipIdx]) * 1.12;

    const indexUp = isExtended(8, 6);
    const middleUp = isExtended(12, 10);
    const ringUp = isExtended(16, 14);
    const pinkyUp = isExtended(20, 18);

    // Thumb-index pinch
    const pinchDist = dist(lm[4], lm[8]) / palmScale;
    if (pinchDist < 0.34 && (middleUp || ringUp)) {
      return 'PINCH';
    }

    // Victory / Peace sign: index + middle up, ring + pinky curled
    if (indexUp && middleUp && !ringUp && !pinkyUp) {
      return 'VICTORY';
    }

    // Pointing up: only index finger extended
    if (indexUp && !middleUp && !ringUp && !pinkyUp) {
      return 'POINT_UP';
    }

    // Open palm: 4 fingers extended
    if (indexUp && middleUp && ringUp && pinkyUp) {
      return 'OPEN_PALM';
    }

    // Fist: all 4 fingers curled
    if (!indexUp && !middleUp && !ringUp && !pinkyUp) {
      return 'FIST';
    }

    return null;
  }

  #drawSkeleton(lm, w, h) {
    const ctx = this.ctx;
    ctx.save();
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(255, 217, 125, 0.85)';
    ctx.shadowColor = '#ffd97d';
    ctx.shadowBlur = 8;

    for (const [a, b] of HAND_CONNECTIONS) {
      ctx.beginPath();
      ctx.moveTo(lm[a].x * w, lm[a].y * h);
      ctx.lineTo(lm[b].x * w, lm[b].y * h);
      ctx.stroke();
    }

    ctx.fillStyle = '#38d9a9';
    for (const pt of lm) {
      ctx.beginPath();
      ctx.arc(pt.x * w, pt.y * h, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
