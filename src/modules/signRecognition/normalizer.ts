import { Landmark, HandData } from '../../types';

/**
 * Normalizes 21 landmarks of a single hand:
 * 1. Shifts wrist (landmark 0) to origin (0, 0, 0)
 * 2. Normalizes scale by dividing by Euclidean distance from wrist to Middle Finger MCP (landmark 9)
 * Returns a 63-element feature array [x0, y0, z0, ..., x20, y20, z20]
 */
export function normalizeHandLandmarks(landmarks: Landmark[]): number[] {
  if (!landmarks || landmarks.length < 21) {
    return [];
  }

  const wrist = landmarks[0];
  const middleMcp = landmarks[9];

  // Palm scale: distance from wrist to middle MCP joint
  const dx = middleMcp.x - wrist.x;
  const dy = middleMcp.y - wrist.y;
  const dz = (middleMcp.z || 0) - (wrist.z || 0);
  const scale = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1.0;

  const normalized: number[] = [];
  for (let i = 0; i < 21; i++) {
    const pt = landmarks[i];
    normalized.push(
      (pt.x - wrist.x) / scale,
      (pt.y - wrist.y) / scale,
      ((pt.z || 0) - (wrist.z || 0)) / scale
    );
  }

  return normalized;
}

/**
 * Normalizes detected hands into a unified feature vector:
 * Supports single hand (63 features) or dual hands (126 features)
 */
export function extractFeaturesFromHands(hands: HandData[]): { features: number[]; handsCount: number } {
  if (!hands || hands.length === 0) {
    return { features: [], handsCount: 0 };
  }

  // If two hands, sort consistently (Left first, then Right, or by screen X)
  const sortedHands = [...hands].sort((a, b) => {
    if (a.handedness === b.handedness) {
      return a.landmarks[0].x - b.landmarks[0].x;
    }
    return a.handedness === 'Left' ? -1 : 1;
  });

  if (sortedHands.length === 1) {
    const handFeatures = normalizeHandLandmarks(sortedHands[0].landmarks);
    return { features: handFeatures, handsCount: 1 };
  }

  // 2 hands: concatenate features of both hands (126 values)
  const hand1 = normalizeHandLandmarks(sortedHands[0].landmarks);
  const hand2 = normalizeHandLandmarks(sortedHands[1].landmarks);

  return {
    features: [...hand1, ...hand2],
    handsCount: 2
  };
}

/**
 * Calculates Euclidean distance between two feature vectors of the same length
 */
export function euclideanDistance(vecA: number[], vecB: number[]): number {
  if (vecA.length !== vecB.length || vecA.length === 0) {
    return Infinity;
  }

  let sum = 0;
  for (let i = 0; i < vecA.length; i++) {
    const diff = vecA[i] - vecB[i];
    sum += diff * diff;
  }
  return Math.sqrt(sum);
}

/**
 * Helper to compute finger state (extended vs curled)
 * Returns boolean array [thumb, index, middle, ring, pinky]
 */
export function getFingerExtensionState(landmarks: Landmark[]): boolean[] {
  if (!landmarks || landmarks.length < 21) {
    return [false, false, false, false, false];
  }

  const wrist = landmarks[0];

  const distSq = (p1: Landmark, p2: Landmark) => {
    const x = p1.x - p2.x;
    const y = p1.y - p2.y;
    return x * x + y * y;
  };

  // Thumb: Tip (4) vs IP (3) vs MCP (2)
  const thumbTipDist = distSq(landmarks[4], wrist);
  const thumbMcpDist = distSq(landmarks[2], wrist);
  const thumbExtended = thumbTipDist > thumbMcpDist * 1.15;

  // Index: Tip (8) vs PIP (6)
  const indexExtended = distSq(landmarks[8], wrist) > distSq(landmarks[6], wrist);

  // Middle: Tip (12) vs PIP (10)
  const middleExtended = distSq(landmarks[12], wrist) > distSq(landmarks[10], wrist);

  // Ring: Tip (16) vs PIP (14)
  const ringExtended = distSq(landmarks[16], wrist) > distSq(landmarks[14], wrist);

  // Pinky: Tip (20) vs PIP (18)
  const pinkyExtended = distSq(landmarks[20], wrist) > distSq(landmarks[18], wrist);

  return [thumbExtended, indexExtended, middleExtended, ringExtended, pinkyExtended];
}
