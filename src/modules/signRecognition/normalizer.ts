import { Landmark, HandData } from '../../types';

/**
 * Computes 5 anatomical finger extension scores (0.0 = tightly curled, 1.0 = straight)
 * from 2D XY bone vector dot products (100% invariant to Z depth scale, distance, and rotation).
 * Order: [thumb, index, middle, ring, pinky]
 */
export function computeFingerExtensions2D(landmarks: Landmark[]): [number, number, number, number, number] {
  if (!landmarks || landmarks.length < 21) return [0, 0, 0, 0, 0];

  const chains: [number, number, number, number][] = [
    [1, 2, 3, 4],     // Thumb
    [5, 6, 7, 8],     // Index
    [9, 10, 11, 12],  // Middle
    [13, 14, 15, 16], // Ring
    [17, 18, 19, 20], // Pinky
  ];

  const scores: number[] = [];
  for (const [a, b, c, d] of chains) {
    const p0 = landmarks[a];
    const p1 = landmarks[b];
    const p2 = landmarks[c];
    const p3 = landmarks[d];

    const v1x = p1.x - p0.x, v1y = p1.y - p0.y;
    const v2x = p2.x - p1.x, v2y = p2.y - p1.y;
    const v3x = p3.x - p2.x, v3y = p3.y - p2.y;

    const n1 = Math.sqrt(v1x * v1x + v1y * v1y) + 1e-6;
    const n2 = Math.sqrt(v2x * v2x + v2y * v2y) + 1e-6;
    const n3 = Math.sqrt(v3x * v3x + v3y * v3y) + 1e-6;

    const cos1 = Math.max(-1, Math.min(1, (v1x * v2x + v1y * v2y) / (n1 * n2)));
    const cos2 = Math.max(-1, Math.min(1, (v2x * v3x + v2y * v3y) / (n2 * n3)));

    const ext = 0.5 * ((cos1 + 1) * 0.5) + 0.5 * ((cos2 + 1) * 0.5);
    scores.push(ext);
  }

  return scores as [number, number, number, number, number];
}

export function dist2D(a: Landmark, b: Landmark): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.sqrt(dx * dx + dy * dy);
}

export function getPalmScale2D(landmarks: Landmark[]): number {
  const d = dist2D(landmarks[0], landmarks[9]);
  return Math.max(d, 1e-4);
}

/**
 * Extracts exact 98-dim 2D+Angle invariant vector expected by isl_2hand_mlp.json
 */
export function extract2HandISLFeatures(hands: HandData[]): number[] {
  if (!hands || hands.length < 2) return [];
  const valid = hands
    .filter(h => h.landmarks && h.landmarks.length >= 21)
    .slice(0, 2)
    .map(h => h.landmarks.slice(0, 21));
  if (valid.length < 2) return [];

  // Sort consistently by wrist X coordinate
  valid.sort((a, b) => a[0].x - b[0].x);
  const h1 = valid[0];
  const h2 = valid[1];

  const s1 = getPalmScale2D(h1);
  const s2 = getPalmScale2D(h2);
  const scale = 0.5 * (s1 + s2);
  const ox = 0.5 * (h1[0].x + h2[0].x);
  const oy = 0.5 * (h1[0].y + h2[0].y);

  const out = new Array<number>(98).fill(0);
  for (let i = 0; i < 21; i++) {
    out[i * 2] = (h1[i].x - ox) / scale;
    out[i * 2 + 1] = (h1[i].y - oy) / scale;
    out[42 + i * 2] = (h2[i].x - ox) / scale;
    out[42 + i * 2 + 1] = (h2[i].y - oy) / scale;
  }

  out[84] = (h2[0].x - h1[0].x) / scale;
  out[85] = (h2[0].y - h1[0].y) / scale;

  const ext1 = computeFingerExtensions2D(h1);
  const ext2 = computeFingerExtensions2D(h2);
  for (let i = 0; i < 5; i++) {
    out[86 + i] = ext1[i];
    out[91 + i] = ext2[i];
  }

  const tips = [4, 8, 12, 16, 20];
  let minTipD = Infinity;
  for (const t1 of tips) {
    for (const t2 of tips) {
      const d = dist2D(h1[t1], h2[t2]) / scale;
      if (d < minTipD) minTipD = d;
    }
  }
  const idxD = dist2D(h1[8], h2[8]) / scale;
  out[96] = Math.min(minTipD, 5.0);
  out[97] = Math.min(idxD, 5.0);

  return out;
}

/**
 * Canonical 140-dim feature vector used for custom user-recorded / uploaded signs (1 or 2 hands)
 */
export function extractCanonicalISLFeatures(hands: HandData[]): number[] {
  if (!hands || hands.length === 0) return [];
  const validHands = hands
    .filter(h => h.landmarks && h.landmarks.length >= 21)
    .slice(0, 2)
    .map(h => h.landmarks.slice(0, 21).map(pt => ({ x: pt.x, y: pt.y, z: 0 })));

  if (validHands.length === 0) return [];
  validHands.sort((a, b) => a[0].x - b[0].x);

  const scales = validHands.map(h => Math.max(dist2D(h[0], h[9]), 1e-4));
  const meanScale = scales.reduce((a, b) => a + b, 0) / scales.length;
  const origin = validHands.length === 2
    ? { x: 0.5 * (validHands[0][0].x + validHands[1][0].x), y: 0.5 * (validHands[0][0].y + validHands[1][0].y) }
    : { x: validHands[0][0].x, y: validHands[0][0].y };

  const out = new Array<number>(140).fill(0);
  const h1 = validHands[0];
  for (let i = 0; i < 21; i++) {
    out[i * 3] = (h1[i].x - origin.x) / meanScale;
    out[i * 3 + 1] = (h1[i].y - origin.y) / meanScale;
  }

  const tips = [4, 8, 12, 16, 20];
  for (let i = 0; i < 5; i++) {
    out[130 + i] = dist2D(h1[tips[i]], h1[0]) / scales[0];
  }

  if (validHands.length === 2) {
    const h2 = validHands[1];
    for (let i = 0; i < 21; i++) {
      out[63 + i * 3] = (h2[i].x - origin.x) / meanScale;
      out[63 + i * 3 + 1] = (h2[i].y - origin.y) / meanScale;
    }
    out[126] = 1.0;
    out[127] = (h2[0].x - h1[0].x) / meanScale;
    out[128] = (h2[0].y - h1[0].y) / meanScale;
    for (let i = 0; i < 5; i++) {
      out[135 + i] = dist2D(h2[tips[i]], h2[0]) / scales[1];
    }
  }

  return out;
}

export function extractFeaturesFromHands(hands: HandData[]): { features: number[]; handsCount: number } {
  const canonical = extractCanonicalISLFeatures(hands);
  return {
    features: canonical,
    handsCount: Math.min(2, hands?.length || 0),
  };
}

export function euclideanDistance(vecA: number[], vecB: number[]): number {
  if (vecA.length !== vecB.length || vecA.length === 0) return Infinity;
  let sum = 0;
  for (let i = 0; i < vecA.length; i++) {
    const d = vecA[i] - vecB[i];
    sum += d * d;
  }
  return Math.sqrt(sum);
}
