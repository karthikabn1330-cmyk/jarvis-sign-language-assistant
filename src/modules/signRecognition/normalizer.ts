import { Landmark, HandData } from '../../types';

/**
 * Extracts the exact 140-element translation-, scale-, and order-invariant
 * dual-hand feature vector expected by the trained ISL Neural Network (isl_mlp_model.json).
 *
 * Layout (140 floats):
 *   [0..62]   : Hand 1 (leftmost wrist x) 21x3 coords centered at origin, scaled by mean palm size
 *   [63..125] : Hand 2 (rightmost wrist x) 21x3 coords centered at origin, scaled by mean palm size (0s if 1 hand)
 *   [126]     : two_hands_flag (1.0 if 2 hands else 0.0)
 *   [127..129]: normalized (wrist2 - wrist1) vector (0s if 1 hand)
 *   [130..134]: Hand 1 normalized fingertip-to-wrist distances (landmarks 4, 8, 12, 16, 20)
 *   [135..139]: Hand 2 normalized fingertip-to-wrist distances (or 0s if 1 hand)
 */
export function extractCanonicalISLFeatures(hands: HandData[]): number[] {
  if (!hands || hands.length === 0) {
    return [];
  }

  // Filter valid 21-landmark hands (up to 2)
  const validHands = hands
    .filter(h => h.landmarks && h.landmarks.length >= 21)
    .slice(0, 2)
    .map(h => h.landmarks.slice(0, 21).map(pt => ({ x: pt.x, y: pt.y, z: pt.z || 0 })));

  if (validHands.length === 0) {
    return [];
  }

  // Sort consistently by wrist X coordinate (matches Python training script exactly)
  validHands.sort((a, b) => a[0].x - b[0].x);

  // Compute palm scale per hand: wrist (0) to middle MCP (9), fallback to max norm from wrist
  const scales: number[] = validHands.map(h => {
    const dx = h[9].x - h[0].x;
    const dy = h[9].y - h[0].y;
    const dz = h[9].z - h[0].z;
    let d = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (d < 1e-5) {
      let maxD = 0;
      for (let i = 1; i < 21; i++) {
        const vx = h[i].x - h[0].x;
        const vy = h[i].y - h[0].y;
        const vz = h[i].z - h[0].z;
        const dist = Math.sqrt(vx * vx + vy * vy + vz * vz);
        if (dist > maxD) maxD = dist;
      }
      d = maxD;
    }
    return Math.max(d, 1e-4);
  });

  const meanScale = scales.reduce((acc, v) => acc + v, 0) / scales.length;

  // Origin: midpoint between both wrists if 2 hands, or wrist if 1 hand
  const origin = validHands.length === 2
    ? {
        x: 0.5 * (validHands[0][0].x + validHands[1][0].x),
        y: 0.5 * (validHands[0][0].y + validHands[1][0].y),
        z: 0.5 * (validHands[0][0].z + validHands[1][0].z),
      }
    : { ...validHands[0][0] };

  const out = new Array<number>(140).fill(0);

  // Hand 1 normalized coordinates [0..62]
  const h1 = validHands[0];
  for (let i = 0; i < 21; i++) {
    out[i * 3] = (h1[i].x - origin.x) / meanScale;
    out[i * 3 + 1] = (h1[i].y - origin.y) / meanScale;
    out[i * 3 + 2] = (h1[i].z - origin.z) / meanScale;
  }

  // Hand 1 fingertip distances [130..134]
  const tips = [4, 8, 12, 16, 20];
  for (let i = 0; i < tips.length; i++) {
    const t = h1[tips[i]];
    const dx = t.x - h1[0].x;
    const dy = t.y - h1[0].y;
    const dz = t.z - h1[0].z;
    out[130 + i] = Math.sqrt(dx * dx + dy * dy + dz * dz) / scales[0];
  }

  if (validHands.length === 2) {
    const h2 = validHands[1];
    for (let i = 0; i < 21; i++) {
      out[63 + i * 3] = (h2[i].x - origin.x) / meanScale;
      out[63 + i * 3 + 1] = (h2[i].y - origin.y) / meanScale;
      out[63 + i * 3 + 2] = (h2[i].z - origin.z) / meanScale;
    }

    out[126] = 1.0;
    out[127] = (h2[0].x - h1[0].x) / meanScale;
    out[128] = (h2[0].y - h1[0].y) / meanScale;
    out[129] = (h2[0].z - h1[0].z) / meanScale;

    for (let i = 0; i < tips.length; i++) {
      const t = h2[tips[i]];
      const dx = t.x - h2[0].x;
      const dy = t.y - h2[0].y;
      const dz = t.z - h2[0].z;
      out[135 + i] = Math.sqrt(dx * dx + dy * dy + dz * dz) / scales[1];
    }
  } else {
    out[126] = 0.0;
  }

  return out;
}

/**
 * Legacy helper preserved for custom sample capture (now uses canonical 140-dim vector)
 */
export function extractFeaturesFromHands(hands: HandData[]): { features: number[]; handsCount: number } {
  const canonical = extractCanonicalISLFeatures(hands);
  return {
    features: canonical,
    handsCount: Math.min(2, hands?.length || 0),
  };
}

export function normalizeHandLandmarks(landmarks: Landmark[]): number[] {
  if (!landmarks || landmarks.length < 21) return [];
  const wrist = landmarks[0];
  const middleMcp = landmarks[9];
  const dx = middleMcp.x - wrist.x;
  const dy = middleMcp.y - wrist.y;
  const dz = (middleMcp.z || 0) - (wrist.z || 0);
  const scale = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1.0;

  const out: number[] = [];
  for (let i = 0; i < 21; i++) {
    const pt = landmarks[i];
    out.push(
      (pt.x - wrist.x) / scale,
      (pt.y - wrist.y) / scale,
      ((pt.z || 0) - (wrist.z || 0)) / scale
    );
  }
  return out;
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
