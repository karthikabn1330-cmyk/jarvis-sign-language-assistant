import { SignSample, RecognitionResult, HandData } from '../../types';
import { extractFeaturesFromHands, euclideanDistance, getFingerExtensionState } from './normalizer';
import { SEED_SIGN_SAMPLES } from './seedData';

const STORAGE_KEY = 'jarvis_sign_training_samples_v1';
// Distance threshold for a valid gesture match (63 normalized dimensions)
const SINGLE_HAND_THRESHOLD = 3.8;
const DUAL_HAND_THRESHOLD = 5.2;

class SignClassifier {
  private samples: SignSample[] = [];

  constructor() {
    this.loadSamples();
  }

  /**
   * Load samples from LocalStorage or seed defaults
   */
  public loadSamples(): SignSample[] {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) {
          this.samples = parsed;
          return this.samples;
        }
      }
    } catch (e) {
      console.warn('Failed to load stored sign samples, falling back to seeds:', e);
    }

    // Initialize with verified academic seed samples
    this.samples = [...SEED_SIGN_SAMPLES];
    this.saveSamples();
    return this.samples;
  }

  /**
   * Save current samples to LocalStorage
   */
  public saveSamples(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.samples));
    } catch (e) {
      console.error('Error saving sign samples to storage:', e);
    }
  }

  /**
   * Get all stored samples
   */
  public getSamples(): SignSample[] {
    return this.samples;
  }

  /**
   * Get unique labels
   */
  public getLabels(): string[] {
    const set = new Set<string>();
    this.samples.forEach(s => set.add(s.label));
    return Array.from(set);
  }

  /**
   * Add a new training sample
   */
  public addSample(label: string, features: number[], handsCount: number): SignSample {
    const trimmed = label.trim();
    const newSample: SignSample = {
      id: `sample_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      label: trimmed,
      timestamp: Date.now(),
      features: [...features],
      handsCount
    };

    this.samples.push(newSample);
    this.saveSamples();
    return newSample;
  }

  /**
   * Delete a sample by ID
   */
  public deleteSample(id: string): void {
    this.samples = this.samples.filter(s => s.id !== id);
    this.saveSamples();
  }

  /**
   * Delete all samples for a specific label
   */
  public deleteLabel(label: string): void {
    this.samples = this.samples.filter(s => s.label.toLowerCase() !== label.toLowerCase());
    this.saveSamples();
  }

  /**
   * Reset to initial seed samples
   */
  public resetToSeeds(): void {
    this.samples = [...SEED_SIGN_SAMPLES];
    this.saveSamples();
  }

  /**
   * Clear all training samples
   */
  public clearAll(): void {
    this.samples = [];
    this.saveSamples();
  }

  /**
   * Classify live hand landmarks using k-Nearest Neighbors (k=3 or 1-NN)
   */
  public classify(hands: HandData[]): RecognitionResult {
    if (!hands || hands.length === 0) {
      return {
        label: 'No Hands Detected',
        confidence: 0,
        distance: Infinity,
        isKnown: false
      };
    }

    if (this.samples.length === 0) {
      return {
        label: 'No training data available. Please collect examples first.',
        confidence: 0,
        distance: Infinity,
        isKnown: false
      };
    }

    const { features, handsCount } = extractFeaturesFromHands(hands);
    if (features.length === 0) {
      return {
        label: 'Unknown Sign',
        confidence: 0,
        distance: Infinity,
        isKnown: false
      };
    }

    // Filter samples matching hand count
    const matchingSamples = this.samples.filter(s => s.handsCount === handsCount);
    if (matchingSamples.length === 0) {
      return {
        label: 'Unknown Sign',
        confidence: 0,
        distance: Infinity,
        isKnown: false
      };
    }

    // Compute Euclidean distance to all samples
    const distances: { sample: SignSample; dist: number }[] = [];
    for (const sample of matchingSamples) {
      if (sample.features.length === features.length) {
        const dist = euclideanDistance(features, sample.features);
        distances.push({ sample, dist });
      }
    }

    if (distances.length === 0) {
      return {
        label: 'Unknown Sign',
        confidence: 0,
        distance: Infinity,
        isKnown: false
      };
    }

    distances.sort((a, b) => a.dist - b.dist);

    const closest = distances[0];
    const threshold = handsCount === 1 ? SINGLE_HAND_THRESHOLD : DUAL_HAND_THRESHOLD;

    if (closest.dist > threshold) {
      return {
        label: 'Unknown Sign',
        confidence: 0,
        distance: parseFloat(closest.dist.toFixed(2)),
        isKnown: false
      };
    }

    // k-NN Voting with top k (min of 3 or available)
    const k = Math.min(3, distances.length);
    const votes: Record<string, { count: number; totalDist: number }> = {};
    for (let i = 0; i < k; i++) {
      const item = distances[i];
      if (item.dist <= threshold * 1.25) {
        if (!votes[item.sample.label]) {
          votes[item.sample.label] = { count: 0, totalDist: 0 };
        }
        votes[item.sample.label].count += 1;
        votes[item.sample.label].totalDist += item.dist;
      }
    }

    // Find highest voted label
    let bestLabel = closest.sample.label;
    let maxVotes = 0;
    let minAvgDist = Infinity;

    for (const [label, data] of Object.entries(votes)) {
      if (data.count > maxVotes || (data.count === maxVotes && data.totalDist / data.count < minAvgDist)) {
        maxVotes = data.count;
        minAvgDist = data.totalDist / data.count;
        bestLabel = label;
      }
    }

    // Honest physical confidence estimation based strictly on Euclidean proximity to prototype
    // 0 distance => 100%, threshold distance => 50%
    const normalizedProximity = Math.max(0, Math.min(1, 1 - (closest.dist / (threshold * 1.5))));
    const confidencePct = Math.round(normalizedProximity * 100);

    return {
      label: bestLabel,
      confidence: confidencePct,
      distance: parseFloat(closest.dist.toFixed(2)),
      isKnown: true,
      matchedSampleId: closest.sample.id
    };
  }
}

export const signClassifier = new SignClassifier();
