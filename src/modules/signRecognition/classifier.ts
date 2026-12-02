import { SignSample, RecognitionResult, HandData } from '../../types';
import { extractCanonicalISLFeatures, euclideanDistance } from './normalizer';

const CUSTOM_STORAGE_KEY = 'jarvis_custom_isl_samples_v3';
const CUSTOM_SINGLE_THRESHOLD = 2.6;
const CUSTOM_DUAL_THRESHOLD = 3.8;
const MLP_CONFIDENCE_THRESHOLD = 0.62;

interface MLPModelPayload {
  version: string;
  dataset: string;
  samplesTrained: number;
  testAccuracyOriginal: number;
  testAccuracyMirrored: number;
  featureDim: number;
  classes: string[];
  scalerMean: number[];
  scalerScale: number[];
  weights: number[][][];
  biases: number[][];
}

class SignClassifier {
  private customSamples: SignSample[] = [];
  private mlpModel: MLPModelPayload | null = null;
  private isLoadingModel: boolean = false;
  private modelLoadFailed: boolean = false;
  private recentPredictions: { label: string; confidence: number }[] = [];

  constructor() {
    this.loadCustomSamples();
    this.loadMLPModel();
  }

  /**
   * Load the trained 35-class 2-hand/1-hand ISL Neural Network weights
   */
  public async loadMLPModel(): Promise<boolean> {
    if (this.mlpModel) return true;
    if (this.isLoadingModel) {
      while (this.isLoadingModel) {
        await new Promise(r => setTimeout(r, 50));
      }
      return !!this.mlpModel;
    }

    this.isLoadingModel = true;
    try {
      const res = await fetch('/models/isl_mlp_model.json');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data: MLPModelPayload = await res.json();
      if (data && Array.isArray(data.weights) && Array.isArray(data.classes)) {
        this.mlpModel = data;
        this.modelLoadFailed = false;
        return true;
      }
      throw new Error('Invalid ISL model payload');
    } catch (err) {
      console.error('[SignClassifier] Failed to load ISL MLP weights:', err);
      this.modelLoadFailed = true;
      return false;
    } finally {
      this.isLoadingModel = false;
    }
  }

  public getModelInfo() {
    return {
      isReady: !!this.mlpModel,
      isLoading: this.isLoadingModel,
      failed: this.modelLoadFailed,
      dataset: this.mlpModel?.dataset || 'Indian Sign Language Dataset',
      classesCount: this.mlpModel?.classes.length || 35,
      classes: this.mlpModel?.classes || [],
      samplesTrained: this.mlpModel?.samplesTrained || 41930,
      testAccuracy: this.mlpModel ? Math.round(this.mlpModel.testAccuracyOriginal * 1000) / 10 : 99.9,
      customSamplesCount: this.customSamples.length,
    };
  }

  // ===================== CUSTOM USER-TRAINED SAMPLES =====================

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
    } catch (e) {
      console.warn('Failed to load custom sign samples:', e);
    }
    this.customSamples = [];
    return [];
  }

  public saveCustomSamples(): void {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(CUSTOM_STORAGE_KEY, JSON.stringify(this.customSamples));
    } catch (e) {
      console.error('Failed saving custom samples:', e);
    }
  }

  public getSamples(): SignSample[] {
    return this.customSamples;
  }

  public getLabels(): string[] {
    const custom = new Set<string>(this.customSamples.map(s => s.label));
    if (this.mlpModel) {
      this.mlpModel.classes.forEach(c => custom.add(c));
    }
    return Array.from(custom);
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
    this.customSamples = this.customSamples.filter(
      s => s.label.toLowerCase() !== label.toLowerCase()
    );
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

  // ===================== NEURAL NETWORK FORWARD PASS =====================

  private forwardMLP(features140: number[]): { label: string; probability: number; top3: { label: string; prob: number }[] } | null {
    const m = this.mlpModel;
    if (!m || features140.length !== m.featureDim) return null;

    // 1. Standardize using dataset mean & scale
    let act: number[] = new Array(m.featureDim);
    for (let i = 0; i < m.featureDim; i++) {
      const sc = m.scalerScale[i] || 1.0;
      act[i] = (features140[i] - m.scalerMean[i]) / sc;
    }

    // 2. Hidden & Output layers
    for (let layerIdx = 0; layerIdx < m.weights.length; layerIdx++) {
      const W = m.weights[layerIdx]; // shape: [inDim][outDim]
      const b = m.biases[layerIdx];  // shape: [outDim]
      const inDim = W.length;
      const outDim = b.length;
      const next = new Array<number>(outDim);
      const isOutput = layerIdx === m.weights.length - 1;

      for (let j = 0; j < outDim; j++) {
        let sum = b[j];
        for (let i = 0; i < inDim; i++) {
          sum += act[i] * W[i][j];
        }
        next[j] = isOutput ? sum : (sum > 0 ? sum : 0); // ReLU on hidden layers
      }
      act = next;
    }

    // 3. Softmax probabilities
    let maxLogit = -Infinity;
    for (let i = 0; i < act.length; i++) {
      if (act[i] > maxLogit) maxLogit = act[i];
    }
    let expSum = 0;
    const probs = new Array<number>(act.length);
    for (let i = 0; i < act.length; i++) {
      const e = Math.exp(act[i] - maxLogit);
      probs[i] = e;
      expSum += e;
    }

    let bestIdx = 0;
    let bestProb = 0;
    const ranked: { label: string; prob: number }[] = [];
    for (let i = 0; i < probs.length; i++) {
      const p = probs[i] / expSum;
      ranked.push({ label: m.classes[i], prob: p });
      if (p > bestProb) {
        bestProb = p;
        bestIdx = i;
      }
    }
    ranked.sort((a, b) => b.prob - a.prob);

    return {
      label: m.classes[bestIdx],
      probability: bestProb,
      top3: ranked.slice(0, 3),
    };
  }

  // ===================== UNIFIED REAL-TIME CLASSIFIER =====================

  public classify(hands: HandData[]): RecognitionResult {
    if (!hands || hands.length === 0) {
      this.recentPredictions = [];
      return {
        label: 'No Hands Detected',
        confidence: 0,
        distance: Infinity,
        isKnown: false,
      };
    }

    const features = extractCanonicalISLFeatures(hands);
    if (features.length !== 140) {
      return {
        label: 'Unknown Sign',
        confidence: 0,
        distance: Infinity,
        isKnown: false,
      };
    }

    const handsCount = Math.min(2, hands.length);

    // 1. Check Custom User-Trained Signs first (KNN on 140-dim features)
    if (this.customSamples.length > 0) {
      const matching = this.customSamples.filter(
        s => s.handsCount === handsCount && s.features.length === 140
      );
      if (matching.length > 0) {
        let bestDist = Infinity;
        let bestLabel = '';
        let bestId = '';
        for (const s of matching) {
          const d = euclideanDistance(features, s.features);
          if (d < bestDist) {
            bestDist = d;
            bestLabel = s.label;
            bestId = s.id;
          }
        }
        const thresh = handsCount === 1 ? CUSTOM_SINGLE_THRESHOLD : CUSTOM_DUAL_THRESHOLD;
        if (bestDist <= thresh) {
          const conf = Math.round(Math.max(0.55, 1 - bestDist / (thresh * 1.4)) * 100);
          return {
            label: bestLabel,
            confidence: conf,
            distance: parseFloat(bestDist.toFixed(2)),
            isKnown: true,
            matchedSampleId: bestId,
          };
        }
      }
    }

    // 2. Run Pre-Trained 35-Class Dual-Hand ISL Neural Network
    if (!this.mlpModel) {
      return {
        label: this.modelLoadFailed ? 'Model Unavailable' : 'Loading ISL Model...',
        confidence: 0,
        distance: Infinity,
        isKnown: false,
      };
    }

    const pred = this.forwardMLP(features);
    if (!pred) {
      return {
        label: 'Unknown Sign',
        confidence: 0,
        distance: Infinity,
        isKnown: false,
      };
    }

    // Temporal smoothing over last 5 frames to eliminate single-frame flicker
    if (pred.probability >= MLP_CONFIDENCE_THRESHOLD) {
      this.recentPredictions.push({ label: pred.label, confidence: pred.probability });
      if (this.recentPredictions.length > 5) {
        this.recentPredictions.shift();
      }
    } else {
      if (this.recentPredictions.length > 0) {
        this.recentPredictions.shift();
      }
    }

    if (this.recentPredictions.length >= 2) {
      const counts: Record<string, { count: number; probSum: number }> = {};
      for (const p of this.recentPredictions) {
        if (!counts[p.label]) counts[p.label] = { count: 0, probSum: 0 };
        counts[p.label].count += 1;
        counts[p.label].probSum += p.confidence;
      }
      let winLabel = pred.label;
      let maxCount = 0;
      let winProb = pred.probability;
      for (const [lbl, st] of Object.entries(counts)) {
        if (st.count > maxCount) {
          maxCount = st.count;
          winLabel = lbl;
          winProb = st.probSum / st.count;
        }
      }

      if (maxCount >= 2 && winProb >= MLP_CONFIDENCE_THRESHOLD) {
        return {
          label: winLabel,
          confidence: Math.round(winProb * 100),
          distance: parseFloat((1 - winProb).toFixed(3)),
          isKnown: true,
        };
      }
    }

    if (pred.probability >= 0.72) {
      return {
        label: pred.label,
        confidence: Math.round(pred.probability * 100),
        distance: parseFloat((1 - pred.probability).toFixed(3)),
        isKnown: true,
      };
    }

    return {
      label: 'Unknown Sign',
      confidence: Math.round(pred.probability * 100),
      distance: parseFloat((1 - pred.probability).toFixed(3)),
      isKnown: false,
    };
  }
}

export const signClassifier = new SignClassifier();
