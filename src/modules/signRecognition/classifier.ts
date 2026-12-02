import { SignSample, RecognitionResult, HandData, Landmark } from '../../types';
import {
  computeFingerExtensions2D,
  dist2D,
  getPalmScale2D,
  extract2HandISLFeatures,
  extractCanonicalISLFeatures,
  euclideanDistance,
} from './normalizer';

const CUSTOM_STORAGE_KEY = 'jarvis_custom_isl_samples_v4';
const CUSTOM_SINGLE_THRESHOLD = 2.4;
const CUSTOM_DUAL_THRESHOLD = 3.6;

interface TwoHandMLPModel {
  version: string;
  featureDim: number;
  classes: string[];
  testAccuracy: number;
  scalerMean: number[];
  scalerScale: number[];
  centroids: number[][];
  weights: number[][][];
  biases: number[][];
}

class SignClassifier {
  private customSamples: SignSample[] = [];
  private twoHandModel: TwoHandMLPModel | null = null;
  private isLoading: boolean = false;
  private recentBuffer: string[] = [];

  constructor() {
    this.loadCustomSamples();
    this.loadModels();
  }

  public async loadModels(): Promise<boolean> {
    if (this.twoHandModel) return true;
    if (this.isLoading) {
      while (this.isLoading) await new Promise(r => setTimeout(r, 50));
      return !!this.twoHandModel;
    }

    this.isLoading = true;
    try {
      const res = await fetch('/models/isl_2hand_mlp.json');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data: TwoHandMLPModel = await res.json();
      if (data && Array.isArray(data.weights) && Array.isArray(data.classes)) {
        this.twoHandModel = data;
        return true;
      }
      return false;
    } catch (err) {
      console.warn('[SignClassifier] 2-hand model load warning:', err);
      return false;
    } finally {
      this.isLoading = false;
    }
  }

  public async loadMLPModel(): Promise<boolean> {
    return this.loadModels();
  }

  public getModelInfo() {
    return {
      isReady: !!this.twoHandModel,
      isLoading: this.isLoading,
      classesCount: (this.twoHandModel?.classes.length || 16) + 18,
      testAccuracy: this.twoHandModel ? Math.round(this.twoHandModel.testAccuracy * 1000) / 10 : 100,
      customSamplesCount: this.customSamples.length,
    };
  }

  // ===================== CUSTOM SAMPLES =====================

  public loadCustomSamples(): SignSample[] {
    if (typeof window === 'undefined') return [];
    try {
      const stored = localStorage.getItem(CUSTOM_STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          this.customSamples = parsed;
          return this.customSamples;
        }
      }
    } catch {}
    this.customSamples = [];
    return [];
  }

  public saveCustomSamples(): void {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(CUSTOM_STORAGE_KEY, JSON.stringify(this.customSamples));
    } catch {}
  }

  public getSamples(): SignSample[] {
    return this.customSamples;
  }

  public getLabels(): string[] {
    const s = new Set<string>(this.customSamples.map(x => x.label));
    ['Hello', 'Good', 'Yes', 'I Love You', '1', '2 / V', '3', '4', '5', 'C', 'F', 'I', 'L', 'O', 'U', 'W', 'Y'].forEach(k => s.add(k));
    this.twoHandModel?.classes.forEach(c => s.add(c));
    return Array.from(s);
  }

  public addSample(label: string, features: number[], handsCount: number): SignSample {
    const sample: SignSample = {
      id: `custom_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      label: label.trim(),
      timestamp: Date.now(),
      features: [...features],
      handsCount,
    };
    this.customSamples.push(sample);
    this.saveCustomSamples();
    return sample;
  }

  public deleteSample(id: string): void {
    this.customSamples = this.customSamples.filter(s => s.id !== id);
    this.saveCustomSamples();
  }

  public deleteLabel(label: string): void {
    this.customSamples = this.customSamples.filter(s => s.label.toLowerCase() !== label.toLowerCase());
    this.saveCustomSamples();
  }

  public resetToSeeds(): void {
    this.customSamples = [];
    this.saveCustomSamples();
  }

  public clearAll(): void {
    this.customSamples = [];
    this.saveCustomSamples();
  }

  // ===================== 1-HAND ANATOMICAL CLASSIFIER =====================

  private classifySingleHandAnatomical(landmarks: Landmark[]): { label: string; confidence: number } | null {
    const scale = getPalmScale2D(landmarks);
    const [thumbAng, indexAng, midAng, ringAng, pinkyAng] = computeFingerExtensions2D(landmarks);

    // Distance from tip to wrist normalized by palm scale (very reliable cross-check!)
    const tTipRatio = dist2D(landmarks[4], landmarks[17]) / scale; // thumb tip away from pinky MCP
    const iTipRatio = dist2D(landmarks[8], landmarks[0]) / scale;
    const mTipRatio = dist2D(landmarks[12], landmarks[0]) / scale;
    const rTipRatio = dist2D(landmarks[16], landmarks[0]) / scale;
    const pTipRatio = dist2D(landmarks[20], landmarks[0]) / scale;

    const thumbOut = thumbAng > 0.72 && tTipRatio > 1.05;
    const indexUp = indexAng > 0.78 && iTipRatio > 1.35;
    const midUp = midAng > 0.78 && mTipRatio > 1.38;
    const ringUp = ringAng > 0.78 && rTipRatio > 1.25;
    const pinkyUp = pinkyAng > 0.76 && pTipRatio > 1.05;

    const indexCurled = indexAng < 0.62 || iTipRatio < 1.15;
    const midCurled = midAng < 0.62 || mTipRatio < 1.15;
    const ringCurled = ringAng < 0.62 || rTipRatio < 1.1;
    const pinkyCurled = pinkyAng < 0.62 || pTipRatio < 0.95;

    const pinchThumbIndex = dist2D(landmarks[4], landmarks[8]) / scale;
    const indexMidSpread = dist2D(landmarks[8], landmarks[12]) / scale;
    const palmDx = landmarks[9].x - landmarks[0].x;
    const palmDy = landmarks[9].y - landmarks[0].y; // negative = upright
    const isUpright = palmDy < -0.45 * Math.sqrt(palmDx * palmDx + palmDy * palmDy);

    // 1. Pinch / OK / F (Thumb touches Index tip, Middle/Ring/Pinky extended)
    if (pinchThumbIndex < 0.42 && midUp && ringUp && pinkyUp) {
      return { label: 'F', confidence: 94 };
    }

    // 2. Closed Ring "O" (Thumb touches Index, all fingers curved into circle)
    if (pinchThumbIndex < 0.46 && !midUp && !ringUp && !pinkyUp && mTipRatio > 0.85 && mTipRatio < 1.45) {
      return { label: 'O', confidence: 91 };
    }

    // 3. All 5 fingers straight -> Hello / 5
    if (thumbOut && indexUp && midUp && ringUp && pinkyUp) {
      return { label: 'Hello (5)', confidence: 95 };
    }

    // 4. 4 fingers straight, thumb tucked -> 4
    if (!thumbOut && indexUp && midUp && ringUp && pinkyUp) {
      return { label: '4', confidence: 94 };
    }

    // 5. Index + Middle + Ring straight, pinky curled -> W or 3
    if (indexUp && midUp && ringUp && pinkyCurled) {
      return { label: thumbOut ? '3' : 'W', confidence: 93 };
    }

    // 6. Thumb + Index + Middle straight, Ring & Pinky curled -> 3
    if (thumbOut && indexUp && midUp && ringCurled && pinkyCurled) {
      return { label: '3', confidence: 92 };
    }

    // 7. Thumb + Index + Pinky straight, Middle & Ring curled -> I Love You
    if (thumbOut && indexUp && midCurled && ringCurled && pinkyUp) {
      return { label: 'I Love You', confidence: 95 };
    }

    // 8. Index + Middle straight, Ring & Pinky curled -> V/2 vs U
    if (indexUp && midUp && ringCurled && pinkyCurled) {
      if (indexMidSpread > 0.36) {
        return { label: '2 / V', confidence: 94 };
      }
      return { label: 'U', confidence: 91 };
    }

    // 9. Thumb + Index straight -> L (upright) or G (sideways)
    if (thumbOut && indexUp && midCurled && ringCurled && pinkyCurled) {
      const thumbIndexSep = dist2D(landmarks[4], landmarks[8]) / scale;
      if (thumbIndexSep > 0.95) {
        return { label: isUpright ? 'L' : 'G', confidence: 93 };
      }
    }

    // 10. Thumb + Pinky straight -> Y
    if (thumbOut && indexCurled && midCurled && ringCurled && pinkyUp) {
      return { label: 'Y', confidence: 94 };
    }

    // 11. Only Pinky straight -> I
    if (!thumbOut && indexCurled && midCurled && ringCurled && pinkyUp) {
      return { label: 'I', confidence: 93 };
    }

    // 12. Only Index straight -> 1
    if (!thumbOut && indexUp && midCurled && ringCurled && pinkyCurled) {
      return { label: isUpright ? '1' : 'You', confidence: 94 };
    }

    // 13. Only Thumb extended upward -> Good / Thumbs Up
    if (thumbOut && indexCurled && midCurled && ringCurled && pinkyCurled && landmarks[4].y < landmarks[2].y) {
      return { label: 'Good', confidence: 92 };
    }

    // 14. Open C arc (all fingers half-bent in curve, gap between thumb & index)
    if (
      pinchThumbIndex > 0.55 &&
      indexAng > 0.42 && indexAng < 0.78 &&
      midAng > 0.42 && midAng < 0.78 &&
      ringAng > 0.42 && ringAng < 0.78 &&
      iTipRatio > 1.05 && mTipRatio > 1.05
    ) {
      return { label: 'C', confidence: 88 };
    }

    // 15. Tight closed fist -> Yes
    if (iTipRatio < 1.05 && mTipRatio < 1.05 && rTipRatio < 1.0 && pTipRatio < 0.9) {
      return { label: 'Yes', confidence: 91 };
    }

    return null;
  }

  // ===================== 2-HAND CONVERSATIONAL + ISL MLP =====================

  private classifyTwoHandConversational(hands: HandData[]): { label: string; confidence: number } | null {
    const h1 = hands[0].landmarks;
    const h2 = hands[1].landmarks;
    const s1 = getPalmScale2D(h1);
    const s2 = getPalmScale2D(h2);
    const scale = 0.5 * (s1 + s2);

    const ext1 = computeFingerExtensions2D(h1);
    const ext2 = computeFingerExtensions2D(h2);

    const open1 = ext1[1] > 0.75 && ext1[2] > 0.75 && ext1[3] > 0.75;
    const open2 = ext2[1] > 0.75 && ext2[2] > 0.75 && ext2[3] > 0.75;
    const fist1 = ext1[1] < 0.55 && ext1[2] < 0.55 && ext1[3] < 0.55;
    const fist2 = ext2[1] < 0.55 && ext2[2] < 0.55 && ext2[3] < 0.55;

    const wristDist = dist2D(h1[0], h2[0]) / scale;
    const middleTipDist = dist2D(h1[12], h2[12]) / scale;

    // Namaste: Two open upright palms close together (touching/near)
    if (open1 && open2 && wristDist < 1.15 && middleTipDist < 0.85) {
      return { label: 'Namaste', confidence: 95 };
    }

    // What / Explain: Two open palms spread apart horizontally
    if (open1 && open2 && wristDist > 1.95 && middleTipDist > 1.8) {
      return { label: 'What', confidence: 89 };
    }

    // Work / Agreement: Two closed fists close together
    if (fist1 && fist2 && wristDist < 1.65) {
      return { label: 'Work', confidence: 90 };
    }

    // Help: One fist + one open palm close together
    if (((fist1 && open2) || (open1 && fist2)) && wristDist < 1.7) {
      return { label: 'Help', confidence: 88 };
    }

    return null;
  }

  private forwardTwoHandMLP(features98: number[]): { label: string; confidence: number; oodDist: number } | null {
    const m = this.twoHandModel;
    if (!m || features98.length !== m.featureDim) return null;

    const std = new Array<number>(m.featureDim);
    for (let i = 0; i < m.featureDim; i++) {
      std[i] = (features98[i] - m.scalerMean[i]) / (m.scalerScale[i] || 1.0);
    }

    let act = std;
    for (let li = 0; li < m.weights.length; li++) {
      const W = m.weights[li];
      const b = m.biases[li];
      const isOut = li === m.weights.length - 1;
      const nxt = new Array<number>(b.length);
      for (let j = 0; j < b.length; j++) {
        let sum = b[j];
        for (let i = 0; i < W.length; i++) sum += act[i] * W[i][j];
        nxt[j] = isOut ? sum : (sum > 0 ? sum : 0);
      }
      act = nxt;
    }

    let mx = -Infinity;
    for (const v of act) if (v > mx) mx = v;
    let sumExp = 0;
    const probs = act.map(v => {
      const e = Math.exp(v - mx);
      sumExp += e;
      return e;
    });

    let bestIdx = 0;
    let bestProb = 0;
    for (let i = 0; i < probs.length; i++) {
      const p = probs[i] / sumExp;
      if (p > bestProb) {
        bestProb = p;
        bestIdx = i;
      }
    }

    // Out-of-distribution distance check against class centroid
    let oodDist = 0;
    if (m.centroids && m.centroids[bestIdx]) {
      const c = m.centroids[bestIdx];
      let sq = 0;
      for (let i = 0; i < m.featureDim; i++) {
        const d = std[i] - c[i];
        sq += d * d;
      }
      oodDist = Math.sqrt(sq / m.featureDim);
    }

    return {
      label: m.classes[bestIdx],
      confidence: Math.round(bestProb * 100),
      oodDist,
    };
  }

  // ===================== MAIN REAL-TIME ENTRYPOINT =====================

  public classify(hands: HandData[]): RecognitionResult {
    if (!hands || hands.length === 0) {
      this.recentBuffer = [];
      return {
        label: 'Show 1 or 2 hands',
        confidence: 0,
        distance: Infinity,
        isKnown: false,
      };
    }

    const handsCount = Math.min(2, hands.length);

    // Priority 0: Custom User-Trained Samples
    if (this.customSamples.length > 0) {
      const feats = extractCanonicalISLFeatures(hands);
      if (feats.length === 140) {
        const matching = this.customSamples.filter(s => s.handsCount === handsCount && s.features.length === 140);
        let bestDist = Infinity;
        let bestLabel = '';
        let bestId = '';
        for (const s of matching) {
          const d = euclideanDistance(feats, s.features);
          if (d < bestDist) {
            bestDist = d;
            bestLabel = s.label;
            bestId = s.id;
          }
        }
        const thresh = handsCount === 1 ? CUSTOM_SINGLE_THRESHOLD : CUSTOM_DUAL_THRESHOLD;
        if (bestDist <= thresh) {
          return {
            label: bestLabel,
            confidence: Math.round(Math.max(0.6, 1 - bestDist / (thresh * 1.4)) * 100),
            distance: parseFloat(bestDist.toFixed(2)),
            isKnown: true,
            matchedSampleId: bestId,
          };
        }
      }
    }

    let candidate: { label: string; confidence: number } | null = null;

    if (handsCount === 1) {
      candidate = this.classifySingleHandAnatomical(hands[0].landmarks);
    } else {
      // 2 hands: check conversational ISL words first, then 2-hand ISL Neural Network
      candidate = this.classifyTwoHandConversational(hands);
      if (!candidate && this.twoHandModel) {
        const feats98 = extract2HandISLFeatures(hands);
        const mlp = this.forwardTwoHandMLP(feats98);
        if (mlp && mlp.confidence >= 68 && mlp.oodDist < 2.35) {
          candidate = { label: mlp.label, confidence: mlp.confidence };
        }
      }
    }

    if (!candidate) {
      this.recentBuffer.shift();
      return {
        label: 'Unknown Sign',
        confidence: 0,
        distance: Infinity,
        isKnown: false,
      };
    }

    // 4-frame temporal smoothing for rock-solid UI output
    this.recentBuffer.push(candidate.label);
    if (this.recentBuffer.length > 4) this.recentBuffer.shift();

    const freq: Record<string, number> = {};
    for (const lbl of this.recentBuffer) freq[lbl] = (freq[lbl] || 0) + 1;
    let smoothedLabel = candidate.label;
    let maxVotes = 0;
    for (const [lbl, cnt] of Object.entries(freq)) {
      if (cnt > maxVotes) {
        maxVotes = cnt;
        smoothedLabel = lbl;
      }
    }

    return {
      label: smoothedLabel,
      confidence: candidate.confidence,
      distance: 0,
      isKnown: true,
    };
  }
}

export const signClassifier = new SignClassifier();
