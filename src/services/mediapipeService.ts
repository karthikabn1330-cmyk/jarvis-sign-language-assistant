import { FilesetResolver, HandLandmarker, HandLandmarkerResult } from '@mediapipe/tasks-vision';
import { HandData, HandDetectionResult, Landmark } from '../types';

export const HAND_CONNECTIONS = [
  // Thumb
  [0, 1], [1, 2], [2, 3], [3, 4],
  // Index
  [0, 5], [5, 6], [6, 7], [7, 8],
  // Middle
  [9, 10], [10, 11], [11, 12],
  // Ring
  [13, 14], [14, 15], [15, 16],
  // Pinky
  [0, 17], [17, 18], [18, 19], [19, 20],
  // Palm connections
  [5, 9], [9, 13], [13, 17]
];

class MediaPipeService {
  private handLandmarker: HandLandmarker | null = null;
  private isInitializing: boolean = false;
  private isReady: boolean = false;
  private initError: string | null = null;

  public async initialize(): Promise<boolean> {
    if (this.isReady && this.handLandmarker) return true;
    if (this.isInitializing) {
      // wait until current initialization finishes
      while (this.isInitializing) {
        await new Promise(r => setTimeout(r, 100));
      }
      return this.isReady;
    }

    this.isInitializing = true;
    this.initError = null;

    try {
      console.log('[MediaPipe] Initializing FilesetResolver...');
      const vision = await FilesetResolver.forVisionTasks(
        'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm'
      );

      console.log('[MediaPipe] Creating HandLandmarker with 2 hands support...');
      // Try local model first, then CDN fallback if local path fails
      let landmarkerInstance: HandLandmarker | null = null;
      try {
        landmarkerInstance = await HandLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: '/models/hand_landmarker.task',
            delegate: 'GPU'
          },
          runningMode: 'VIDEO',
          numHands: 2,
          minHandDetectionConfidence: 0.5,
          minHandPresenceConfidence: 0.5,
          minTrackingConfidence: 0.5
        });
      } catch (localErr) {
        console.warn('[MediaPipe] Local model failed, trying CPU or CDN asset...', localErr);
        landmarkerInstance = await HandLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
            delegate: 'CPU'
          },
          runningMode: 'VIDEO',
          numHands: 2,
          minHandDetectionConfidence: 0.5,
          minHandPresenceConfidence: 0.5,
          minTrackingConfidence: 0.5
        });
      }

      this.handLandmarker = landmarkerInstance;
      this.isReady = true;
      console.log('[MediaPipe] Hand Landmarker successfully loaded and ready for 2 hands.');
      return true;
    } catch (err: any) {
      console.error('[MediaPipe] Initialization failed:', err);
      this.initError = err?.message || 'Failed to initialize MediaPipe Hand Landmarker';
      this.isReady = false;
      return false;
    } finally {
      this.isInitializing = false;
    }
  }

  public getStatus(): { isReady: boolean; isInitializing: boolean; error: string | null } {
    return {
      isReady: this.isReady,
      isInitializing: this.isInitializing,
      error: this.initError
    };
  }

  public detectForVideo(videoElement: HTMLVideoElement, timestampMs: number): HandDetectionResult {
    if (!this.handLandmarker || !this.isReady || videoElement.readyState < 2) {
      return {
        hands: [],
        leftHandDetected: false,
        rightHandDetected: false,
        bothHandsDetected: false,
        handCount: 0
      };
    }

    try {
      const results: HandLandmarkerResult = this.handLandmarker.detectForVideo(videoElement, timestampMs);

      const hands: HandData[] = [];
      let leftHandDetected = false;
      let rightHandDetected = false;

      if (results.landmarks && results.landmarks.length > 0) {
        for (let i = 0; i < results.landmarks.length; i++) {
          const lms = results.landmarks[i] as Landmark[];
          let handedness: 'Left' | 'Right' = 'Right';
          let score = 0.9;

          if (results.handedness && results.handedness[i] && results.handedness[i][0]) {
            const h = results.handedness[i][0];
            // MediaPipe mirrors in selfie mode: if categoryName is 'Left', in mirrored view it represents user's right or left.
            handedness = h.categoryName as 'Left' | 'Right';
            score = h.score;
          }

          if (handedness === 'Left') leftHandDetected = true;
          if (handedness === 'Right') rightHandDetected = true;

          hands.push({
            landmarks: lms,
            handedness,
            score
          });
        }
      }

      return {
        hands,
        leftHandDetected,
        rightHandDetected,
        bothHandsDetected: leftHandDetected && rightHandDetected,
        handCount: hands.length
      };
    } catch (err) {
      console.warn('[MediaPipe] Detection frame error:', err);
      return {
        hands: [],
        leftHandDetected: false,
        rightHandDetected: false,
        bothHandsDetected: false,
        handCount: 0
      };
    }
  }

  /**
   * High-tech futuristic canvas visualizer for hand landmarks
   */
  public drawLandmarks(
    ctx: CanvasRenderingContext2D,
    hands: HandData[],
    canvasWidth: number,
    canvasHeight: number,
    isMirrored: boolean = true
  ): void {
    ctx.save();

    // Loop through each detected hand
    hands.forEach((hand, handIdx) => {
      const isLeft = hand.handedness === 'Left';
      // Distinct glowing futuristic colors for Left vs Right hand
      const boneColor = isLeft ? '#00f2fe' : '#a855f7'; // Cyan for Left, Neon Purple for Right
      const glowColor = isLeft ? 'rgba(0, 242, 254, 0.4)' : 'rgba(168, 85, 247, 0.4)';
      const jointFill = '#ffffff';

      // 1. Draw Skeleton Lines
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = boneColor;
      ctx.shadowColor = glowColor;
      ctx.shadowBlur = 8;

      HAND_CONNECTIONS.forEach(([startIndex, endIndex]) => {
        const p1 = hand.landmarks[startIndex];
        const p2 = hand.landmarks[endIndex];
        if (p1 && p2) {
          const x1 = (isMirrored ? (1 - p1.x) : p1.x) * canvasWidth;
          const y1 = p1.y * canvasHeight;
          const x2 = (isMirrored ? (1 - p2.x) : p2.x) * canvasWidth;
          const y2 = p2.y * canvasHeight;

          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();
        }
      });

      // 2. Draw 21 Landmark Joint Points
      hand.landmarks.forEach((landmark, idx) => {
        const x = (isMirrored ? (1 - landmark.x) : landmark.x) * canvasWidth;
        const y = landmark.y * canvasHeight;

        // Key fingertips (4, 8, 12, 16, 20) are slightly larger with glowing rings
        const isFingertip = [4, 8, 12, 16, 20].includes(idx);
        const isWrist = idx === 0;

        ctx.beginPath();
        const radius = isFingertip ? 6 : (isWrist ? 7 : 4);
        ctx.arc(x, y, radius, 0, 2 * Math.PI);
        ctx.fillStyle = isFingertip ? boneColor : jointFill;
        ctx.shadowBlur = 10;
        ctx.shadowColor = boneColor;
        ctx.fill();

        // Outer pulse circle on fingertips
        if (isFingertip) {
          ctx.beginPath();
          ctx.arc(x, y, radius + 3, 0, 2 * Math.PI);
          ctx.strokeStyle = boneColor;
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
      });

      // 3. Hand Label Badge above wrist
      const wrist = hand.landmarks[0];
      if (wrist) {
        const wx = (isMirrored ? (1 - wrist.x) : wrist.x) * canvasWidth;
        const wy = Math.max(25, wrist.y * canvasHeight + 30);

        ctx.font = 'bold 12px "JetBrains Mono", monospace';
        ctx.fillStyle = 'rgba(7, 11, 20, 0.85)';
        const text = `${hand.handedness.toUpperCase()} HAND`;
        const textWidth = ctx.measureText(text).width;

        ctx.fillRect(wx - textWidth / 2 - 6, wy - 14, textWidth + 12, 20);
        ctx.strokeStyle = boneColor;
        ctx.lineWidth = 1;
        ctx.strokeRect(wx - textWidth / 2 - 6, wy - 14, textWidth + 12, 20);

        ctx.fillStyle = boneColor;
        ctx.textAlign = 'center';
        ctx.fillText(text, wx, wy);
      }
    });

    ctx.restore();
  }
}

export const mediaPipeService = new MediaPipeService();
