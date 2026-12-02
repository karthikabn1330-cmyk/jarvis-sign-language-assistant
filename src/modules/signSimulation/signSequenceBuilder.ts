import canonicalPosesRaw from '../../data/islCanonicalPoses.json';

export type Vec3 = [number, number, number];

export interface CanonicalPose {
  handsCount: 1 | 2;
  hand1: Vec3[]; // 21 landmarks
  hand2: Vec3[] | null;
}

export interface SignAnimationStep {
  id: string;
  token: string;        // Word or character shown in chip & subtitle
  parentWord: string;   // Original word in sentence
  type: 'word' | 'letter';
  handsCount: 1 | 2;
  description: string;
  durationMs: number;
  frames: {
    hand1: Vec3[];
    hand2: Vec3[] | null;
  }[];
}

const CANONICAL_POSES = canonicalPosesRaw as unknown as Record<string, CanonicalPose>;

// Builds a procedural 21-landmark hand pose in canonical MediaPipe coordinates
// (y negative = upward, z negative = toward viewer)
function buildHand(
  offset: Vec3,
  curl: { thumb: number; index: number; middle: number; ring: number; pinky: number },
  tiltX: number = 0, // + tilts forward/down, - tilts back
  tiltZ: number = 0  // rotation in XY plane (radians)
): Vec3[] {
  const basePts: Vec3[] = [[0, 0, 0]];

  const rotatePt = (x: number, y: number, z: number): Vec3 => {
    // Tilt around X axis (palm pitch)
    const cx = Math.cos(tiltX);
    const sx = Math.sin(tiltX);
    const y1 = y * cx - z * sx;
    const z1 = y * sx + z * cx;
    // Rotate around Z axis
    const cz = Math.cos(tiltZ);
    const sz = Math.sin(tiltZ);
    const x2 = x * cz - y1 * sz;
    const y2 = x * sz + y1 * cz;
    return [
      Number((x2 + offset[0]).toFixed(4)),
      Number((y2 + offset[1]).toFixed(4)),
      Number((z1 + offset[2]).toFixed(4)),
    ];
  };

  // Thumb (4 segments)
  const tc = curl.thumb;
  const thumbPts: Vec3[] = [
    [-0.28, -0.22, -0.05],
    [-0.50 + tc * 0.22, -0.45, -0.08 - tc * 0.1],
    [-0.68 + tc * 0.38, -0.68 + tc * 0.12, -0.10 - tc * 0.15],
    [-0.84 + tc * 0.52, -0.90 + tc * 0.25, -0.12 - tc * 0.22],
  ];
  thumbPts.forEach(p => basePts.push(rotatePt(p[0], p[1], p[2])));

  // 4 fingers (Index, Middle, Ring, Pinky)
  const specs: { x: number; mcpY: number; len: number; c: number }[] = [
    { x: -0.34, mcpY: -1.0, len: 1.05, c: curl.index },
    { x: 0.0, mcpY: -1.02, len: 1.15, c: curl.middle },
    { x: 0.30, mcpY: -0.96, len: 1.02, c: curl.ring },
    { x: 0.56, mcpY: -0.84, len: 0.80, c: curl.pinky },
  ];

  specs.forEach(sp => {
    const s1 = sp.len * 0.38;
    const s2 = sp.len * 0.33;
    const s3 = sp.len * 0.29;
    // Joint bend angles controlled by curl 0..1
    const a1 = sp.c * 1.45;
    const a2 = sp.c * 2.4;
    const a3 = sp.c * 2.9;

    const pMcp: Vec3 = [sp.x, sp.mcpY, 0];
    const pPip: Vec3 = [sp.x, pMcp[1] - s1 * Math.cos(a1), -s1 * Math.sin(a1)];
    const pDip: Vec3 = [sp.x, pPip[1] - s2 * Math.cos(a2), pPip[2] - s2 * Math.sin(a2)];
    const pTip: Vec3 = [sp.x, pDip[1] - s3 * Math.cos(a3), pDip[2] - s3 * Math.sin(a3)];

    [pMcp, pPip, pDip, pTip].forEach(p => basePts.push(rotatePt(p[0], p[1], p[2])));
  });

  return basePts;
}

// Idle lower resting pose for inactive hand
export const REST_HAND_LEFT: Vec3[] = buildHand([-1.1, 1.3, 0.2], { thumb: 0.3, index: 0.4, middle: 0.4, ring: 0.4, pinky: 0.4 }, 0.3, 0.1);
export const REST_HAND_RIGHT: Vec3[] = buildHand([1.1, 1.3, 0.2], { thumb: 0.3, index: 0.4, middle: 0.4, ring: 0.4, pinky: 0.4 }, 0.3, -0.1);

// Whole-word conversational ISL gesture animations (2-3 motion keyframes each)
const WORD_ANIMATIONS: Record<string, {
  handsCount: 1 | 2;
  description: string;
  durationMs: number;
  frames: { hand1: Vec3[]; hand2: Vec3[] | null }[];
}> = {
  HELLO: {
    handsCount: 1,
    description: 'Open palm raised and waving gently outward',
    durationMs: 1100,
    frames: [
      { hand1: buildHand([0.1, 0.3, 0], { thumb: 0, index: 0, middle: 0, ring: 0, pinky: 0 }, 0, -0.22), hand2: null },
      { hand1: buildHand([0.25, 0.25, 0], { thumb: 0, index: 0, middle: 0, ring: 0, pinky: 0 }, 0, 0.24), hand2: null },
      { hand1: buildHand([0.1, 0.3, 0], { thumb: 0, index: 0, middle: 0, ring: 0, pinky: 0 }, 0, -0.15), hand2: null },
    ],
  },
  HI: {
    handsCount: 1,
    description: 'Open palm gentle wave',
    durationMs: 950,
    frames: [
      { hand1: buildHand([0.1, 0.3, 0], { thumb: 0, index: 0, middle: 0, ring: 0, pinky: 0 }, 0, -0.2), hand2: null },
      { hand1: buildHand([0.22, 0.25, 0], { thumb: 0, index: 0, middle: 0, ring: 0, pinky: 0 }, 0, 0.2), hand2: null },
    ],
  },
  NAMASTE: {
    handsCount: 2,
    description: 'Both open palms pressed together upright at chest level',
    durationMs: 1200,
    frames: [
      {
        hand1: buildHand([-0.22, 0.35, 0], { thumb: 0.1, index: 0, middle: 0, ring: 0, pinky: 0 }, 0.1, 0.15),
        hand2: buildHand([0.22, 0.35, 0], { thumb: 0.1, index: 0, middle: 0, ring: 0, pinky: 0 }, 0.1, -0.15),
      },
      {
        hand1: buildHand([-0.14, 0.25, -0.1], { thumb: 0.1, index: 0, middle: 0, ring: 0, pinky: 0 }, 0.15, 0.1),
        hand2: buildHand([0.14, 0.25, -0.1], { thumb: 0.1, index: 0, middle: 0, ring: 0, pinky: 0 }, 0.15, -0.1),
      },
    ],
  },
  GOOD: {
    handsCount: 1,
    description: 'Right hand thumbs-up raised forward affirmatively',
    durationMs: 950,
    frames: [
      { hand1: buildHand([0, 0.4, 0], { thumb: 0, index: 0.95, middle: 0.95, ring: 0.95, pinky: 0.95 }, 0, 0.2), hand2: null },
      { hand1: buildHand([0, 0.2, -0.2], { thumb: 0, index: 0.95, middle: 0.95, ring: 0.95, pinky: 0.95 }, 0, 0.25), hand2: null },
    ],
  },
  MORNING: {
    handsCount: 2,
    description: 'Left forearm base while right open hand rises upward like sunrise',
    durationMs: 1150,
    frames: [
      {
        hand1: buildHand([-0.5, 0.65, 0], { thumb: 0.1, index: 0.05, middle: 0.05, ring: 0.05, pinky: 0.05 }, 0.8, 1.3),
        hand2: buildHand([0.4, 0.75, 0], { thumb: 0, index: 0, middle: 0, ring: 0, pinky: 0 }, 0.2, 0),
      },
      {
        hand1: buildHand([-0.5, 0.65, 0], { thumb: 0.1, index: 0.05, middle: 0.05, ring: 0.05, pinky: 0.05 }, 0.8, 1.3),
        hand2: buildHand([0.3, 0.05, -0.1], { thumb: 0, index: 0, middle: 0, ring: 0, pinky: 0 }, 0.1, 0),
      },
    ],
  },
  THANK: {
    handsCount: 1,
    description: 'Flat open palm arcing forward from chin toward listener',
    durationMs: 1050,
    frames: [
      { hand1: buildHand([0, 0.05, 0.2], { thumb: 0.1, index: 0.05, middle: 0.05, ring: 0.05, pinky: 0.05 }, -0.4, 0), hand2: null },
      { hand1: buildHand([0, 0.35, -0.6], { thumb: 0.1, index: 0.05, middle: 0.05, ring: 0.05, pinky: 0.05 }, 0.6, 0), hand2: null },
    ],
  },
  THANKS: {
    handsCount: 1,
    description: 'Flat open palm arcing forward from chin toward listener',
    durationMs: 1050,
    frames: [
      { hand1: buildHand([0, 0.05, 0.2], { thumb: 0.1, index: 0.05, middle: 0.05, ring: 0.05, pinky: 0.05 }, -0.4, 0), hand2: null },
      { hand1: buildHand([0, 0.35, -0.6], { thumb: 0.1, index: 0.05, middle: 0.05, ring: 0.05, pinky: 0.05 }, 0.6, 0), hand2: null },
    ],
  },
  YOU: {
    handsCount: 1,
    description: 'Index finger extended pointing cleanly forward toward listener',
    durationMs: 800,
    frames: [
      { hand1: buildHand([0, 0.3, 0], { thumb: 0.8, index: 0, middle: 0.95, ring: 0.95, pinky: 0.95 }, 1.1, 0), hand2: null },
      { hand1: buildHand([0, 0.3, -0.35], { thumb: 0.8, index: 0, middle: 0.95, ring: 0.95, pinky: 0.95 }, 1.2, 0), hand2: null },
    ],
  },
  I: {
    handsCount: 1,
    description: 'Index finger pointing inward toward self/chest',
    durationMs: 800,
    frames: [
      { hand1: buildHand([0, 0.35, -0.2], { thumb: 0.8, index: 0, middle: 0.95, ring: 0.95, pinky: 0.95 }, -0.8, 0.2), hand2: null },
      { hand1: buildHand([0, 0.35, 0.25], { thumb: 0.8, index: 0, middle: 0.95, ring: 0.95, pinky: 0.95 }, -0.9, 0.2), hand2: null },
    ],
  },
  ME: {
    handsCount: 1,
    description: 'Index finger pointing inward toward self/chest',
    durationMs: 800,
    frames: [
      { hand1: buildHand([0, 0.35, -0.2], { thumb: 0.8, index: 0, middle: 0.95, ring: 0.95, pinky: 0.95 }, -0.8, 0.2), hand2: null },
      { hand1: buildHand([0, 0.35, 0.25], { thumb: 0.8, index: 0, middle: 0.95, ring: 0.95, pinky: 0.95 }, -0.9, 0.2), hand2: null },
    ],
  },
  WELCOME: {
    handsCount: 2,
    description: 'Both open hands sweeping gracefully inward toward torso',
    durationMs: 1150,
    frames: [
      {
        hand1: buildHand([-0.85, 0.3, -0.4], { thumb: 0, index: 0.1, middle: 0.1, ring: 0.1, pinky: 0.1 }, 0.7, 0.3),
        hand2: buildHand([0.85, 0.3, -0.4], { thumb: 0, index: 0.1, middle: 0.1, ring: 0.1, pinky: 0.1 }, 0.7, -0.3),
      },
      {
        hand1: buildHand([-0.35, 0.45, 0.1], { thumb: 0, index: 0.1, middle: 0.1, ring: 0.1, pinky: 0.1 }, 0.4, 0.15),
        hand2: buildHand([0.35, 0.45, 0.1], { thumb: 0, index: 0.1, middle: 0.1, ring: 0.1, pinky: 0.1 }, 0.4, -0.15),
      },
    ],
  },
  WHAT: {
    handsCount: 2,
    description: 'Both open palms tilted upward oscillating slightly (WH-question)',
    durationMs: 1100,
    frames: [
      {
        hand1: buildHand([-0.65, 0.4, 0], { thumb: 0, index: 0.15, middle: 0.15, ring: 0.15, pinky: 0.15 }, 0.9, 0.3),
        hand2: buildHand([0.65, 0.4, 0], { thumb: 0, index: 0.15, middle: 0.15, ring: 0.15, pinky: 0.15 }, 0.9, -0.3),
      },
      {
        hand1: buildHand([-0.85, 0.35, -0.1], { thumb: 0, index: 0.1, middle: 0.1, ring: 0.1, pinky: 0.1 }, 1.0, 0.5),
        hand2: buildHand([0.85, 0.35, -0.1], { thumb: 0, index: 0.1, middle: 0.1, ring: 0.1, pinky: 0.1 }, 1.0, -0.5),
      },
    ],
  },
  HOW: {
    handsCount: 2,
    description: 'Both curved hands held knuckle-to-knuckle rotating palms open upward',
    durationMs: 1100,
    frames: [
      {
        hand1: buildHand([-0.35, 0.35, 0], { thumb: 0.4, index: 0.5, middle: 0.5, ring: 0.5, pinky: 0.5 }, 0.5, -0.4),
        hand2: buildHand([0.35, 0.35, 0], { thumb: 0.4, index: 0.5, middle: 0.5, ring: 0.5, pinky: 0.5 }, 0.5, 0.4),
      },
      {
        hand1: buildHand([-0.55, 0.4, -0.2], { thumb: 0, index: 0.1, middle: 0.1, ring: 0.1, pinky: 0.1 }, 0.9, 0.2),
        hand2: buildHand([0.55, 0.4, -0.2], { thumb: 0, index: 0.1, middle: 0.1, ring: 0.1, pinky: 0.1 }, 0.9, -0.2),
      },
    ],
  },
  DOING: {
    handsCount: 2,
    description: 'Both hands gently alternating forward in an action/work motion',
    durationMs: 1100,
    frames: [
      {
        hand1: buildHand([-0.5, 0.45, -0.1], { thumb: 0.3, index: 0.4, middle: 0.4, ring: 0.4, pinky: 0.4 }, 0.7, 0.2),
        hand2: buildHand([0.5, 0.35, -0.3], { thumb: 0.3, index: 0.4, middle: 0.4, ring: 0.4, pinky: 0.4 }, 0.7, -0.2),
      },
      {
        hand1: buildHand([-0.5, 0.35, -0.3], { thumb: 0.3, index: 0.4, middle: 0.4, ring: 0.4, pinky: 0.4 }, 0.7, 0.2),
        hand2: buildHand([0.5, 0.45, -0.1], { thumb: 0.3, index: 0.4, middle: 0.4, ring: 0.4, pinky: 0.4 }, 0.7, -0.2),
      },
    ],
  },
  WORK: {
    handsCount: 2,
    description: 'Both closed fists tapping wrist-over-wrist cleanly',
    durationMs: 1050,
    frames: [
      {
        hand1: buildHand([-0.25, 0.45, 0], { thumb: 0.8, index: 0.95, middle: 0.95, ring: 0.95, pinky: 0.95 }, 0.8, 0.3),
        hand2: buildHand([0.25, 0.15, -0.1], { thumb: 0.8, index: 0.95, middle: 0.95, ring: 0.95, pinky: 0.95 }, 0.8, -0.3),
      },
      {
        hand1: buildHand([-0.25, 0.45, 0], { thumb: 0.8, index: 0.95, middle: 0.95, ring: 0.95, pinky: 0.95 }, 0.8, 0.3),
        hand2: buildHand([0.1, 0.3, -0.1], { thumb: 0.8, index: 0.95, middle: 0.95, ring: 0.95, pinky: 0.95 }, 0.8, -0.3),
      },
    ],
  },
  YES: {
    handsCount: 1,
    description: 'Closed fist nodding downward affirmatively',
    durationMs: 900,
    frames: [
      { hand1: buildHand([0, 0.35, 0], { thumb: 0.8, index: 0.95, middle: 0.95, ring: 0.95, pinky: 0.95 }, 0, 0), hand2: null },
      { hand1: buildHand([0, 0.4, -0.15], { thumb: 0.8, index: 0.95, middle: 0.95, ring: 0.95, pinky: 0.95 }, 0.65, 0), hand2: null },
    ],
  },
  NO: {
    handsCount: 1,
    description: 'Index and middle fingers closing down to meet thumb',
    durationMs: 900,
    frames: [
      { hand1: buildHand([0, 0.35, 0], { thumb: 0.2, index: 0.1, middle: 0.1, ring: 0.95, pinky: 0.95 }, 0.3, 0), hand2: null },
      { hand1: buildHand([0, 0.35, 0], { thumb: 0.65, index: 0.75, middle: 0.75, ring: 0.95, pinky: 0.95 }, 0.4, 0), hand2: null },
    ],
  },
  PLEASE: {
    handsCount: 1,
    description: 'Flat open palm circling politely on chest',
    durationMs: 1050,
    frames: [
      { hand1: buildHand([-0.15, 0.35, 0.1], { thumb: 0, index: 0, middle: 0, ring: 0, pinky: 0 }, 0.1, 0.2), hand2: null },
      { hand1: buildHand([0.15, 0.45, 0.1], { thumb: 0, index: 0, middle: 0, ring: 0, pinky: 0 }, 0.1, 0.2), hand2: null },
    ],
  },
  HELP: {
    handsCount: 2,
    description: 'Thumbs-up fist resting on open palm, lifting upward together',
    durationMs: 1100,
    frames: [
      {
        hand1: buildHand([-0.1, 0.65, 0], { thumb: 0, index: 0.05, middle: 0.05, ring: 0.05, pinky: 0.05 }, 1.2, 0.2),
        hand2: buildHand([0.1, 0.45, -0.1], { thumb: 0, index: 0.95, middle: 0.95, ring: 0.95, pinky: 0.95 }, 0.1, -0.2),
      },
      {
        hand1: buildHand([-0.1, 0.35, 0], { thumb: 0, index: 0.05, middle: 0.05, ring: 0.05, pinky: 0.05 }, 1.2, 0.2),
        hand2: buildHand([0.1, 0.15, -0.1], { thumb: 0, index: 0.95, middle: 0.95, ring: 0.95, pinky: 0.95 }, 0.1, -0.2),
      },
    ],
  },
  LOVE: {
    handsCount: 1,
    description: 'Thumb, index, and pinky extended cleanly (ILY gesture)',
    durationMs: 1000,
    frames: [
      { hand1: buildHand([0, 0.3, 0], { thumb: 0, index: 0, middle: 0.95, ring: 0.95, pinky: 0 }, 0, 0), hand2: null },
      { hand1: buildHand([0, 0.25, -0.1], { thumb: 0, index: 0, middle: 0.95, ring: 0.95, pinky: 0 }, 0, 0.1), hand2: null },
    ],
  },
  GOODBYE: {
    handsCount: 1,
    description: 'Open upright palm waving gently side to side',
    durationMs: 1100,
    frames: [
      { hand1: buildHand([0.1, 0.3, 0], { thumb: 0, index: 0, middle: 0, ring: 0, pinky: 0 }, 0, -0.22), hand2: null },
      { hand1: buildHand([-0.1, 0.3, 0], { thumb: 0, index: 0, middle: 0, ring: 0, pinky: 0 }, 0, 0.22), hand2: null },
    ],
  },
  BYE: {
    handsCount: 1,
    description: 'Open upright palm waving gently side to side',
    durationMs: 950,
    frames: [
      { hand1: buildHand([0.1, 0.3, 0], { thumb: 0, index: 0, middle: 0, ring: 0, pinky: 0 }, 0, -0.22), hand2: null },
      { hand1: buildHand([-0.1, 0.3, 0], { thumb: 0, index: 0, middle: 0, ring: 0, pinky: 0 }, 0, 0.22), hand2: null },
    ],
  },
};

/**
 * Retrieves real dataset 3D two-hand or single-hand pose for a character A-Z or 0-9
 */
export function getDatasetCharPose(ch: string): CanonicalPose | null {
  const upper = ch.toUpperCase();
  const key = upper === '0' ? 'O' : upper;
  return CANONICAL_POSES[key] || null;
}

/**
 * Converts any English sentence into a smooth 3D ISL Sign Language animation sequence
 */
export function buildSignSequence(
  sentence: string,
  mode: 'smart' | 'fingerspell' = 'smart'
): SignAnimationStep[] {
  const clean = sentence.trim();
  if (!clean) return [];

  const words = clean
    .replace(/[^\w\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);

  const steps: SignAnimationStep[] = [];
  let idxCounter = 0;

  for (const rawWord of words) {
    const upperWord = rawWord.toUpperCase();

    // In Smart mode, use dedicated word gesture animations when available
    if (mode === 'smart' && WORD_ANIMATIONS[upperWord]) {
      const anim = WORD_ANIMATIONS[upperWord];
      steps.push({
        id: `step_${idxCounter++}_${upperWord}`,
        token: rawWord,
        parentWord: rawWord,
        type: 'word',
        handsCount: anim.handsCount,
        description: anim.description,
        durationMs: anim.durationMs,
        frames: anim.frames,
      });
      continue;
    }

    // Otherwise fingerspell each letter/digit using REAL ISL dataset 3D coordinates
    const chars = Array.from(upperWord).filter(c => /^[A-Z0-9]$/.test(c));
    for (const ch of chars) {
      const pose = getDatasetCharPose(ch);
      if (pose) {
        steps.push({
          id: `step_${idxCounter++}_${ch}`,
          token: ch,
          parentWord: rawWord,
          type: 'letter',
          handsCount: pose.handsCount,
          description: `ISL ${pose.handsCount === 2 ? 'Two-Hand' : 'One-Hand'} sign for "${ch}" (from dataset)`,
          durationMs: 650,
          frames: [{ hand1: pose.hand1, hand2: pose.hand2 }],
        });
      }
    }
  }

  return steps;
}
