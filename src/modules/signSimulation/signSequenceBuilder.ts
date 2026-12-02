// Anatomical Forward-Kinematics (FK) ISL Sentence & Word Gesture Engine
// Supports English-to-ISL gloss conversion + 75+ whole-word gestures + 2-hand/1-hand A-Z & 0-9 fingerspelling

export interface FingerFK {
  curl: number;    // 0.0 (straight) to 1.45 (closed fist)
  spread?: number; // lateral angle in radians
}

export interface HandFKPose {
  pos: [number, number, number]; // Wrist center in signing space (Right hand typically x<=0, Left hand x>=0 from front viewer perspective)
  rot: [number, number, number]; // Euler XYZ in radians (0,0,0 = palm facing viewer, fingers pointing up)
  thumb: FingerFK;
  index: FingerFK;
  middle: FingerFK;
  ring: FingerFK;
  pinky: FingerFK;
}

export interface DualHandKeyframe {
  right: HandFKPose; // Signer's Right hand (viewer's left side)
  left: HandFKPose;  // Signer's Left hand (viewer's right side)
}

export interface SignAnimationStep {
  id: string;
  token: string;
  glossLabel: string;
  type: 'word' | 'letter';
  handsCount: 1 | 2;
  description: string;
  durationMs: number;
  frames: DualHandKeyframe[];
}

export interface ISLTranslationPlan {
  originalSentence: string;
  islGloss: string[];
  steps: SignAnimationStep[];
}

// Comfortable resting poses directly in front of the back-wall wrist mounts
export const REST_RIGHT: HandFKPose = {
  pos: [-0.85, -0.32, 0.1],
  rot: [0.15, 0.15, 0.05],
  thumb: { curl: 0.25, spread: 0.1 },
  index: { curl: 0.38, spread: 0 },
  middle: { curl: 0.4, spread: 0 },
  ring: { curl: 0.42, spread: 0 },
  pinky: { curl: 0.45, spread: 0 },
};

export const REST_LEFT: HandFKPose = {
  pos: [0.85, -0.32, 0.1],
  rot: [0.15, -0.15, -0.05],
  thumb: { curl: 0.25, spread: 0.1 },
  index: { curl: 0.38, spread: 0 },
  middle: { curl: 0.4, spread: 0 },
  ring: { curl: 0.42, spread: 0 },
  pinky: { curl: 0.45, spread: 0 },
};

function makePose(partial: Partial<HandFKPose> & { pos?: [number, number, number]; rot?: [number, number, number] }): HandFKPose {
  return {
    pos: partial.pos || [-0.4, -0.35, 0.15],
    rot: partial.rot || [0, 0, 0],
    thumb: partial.thumb || { curl: 0.1, spread: 0.15 },
    index: partial.index || { curl: 0.05, spread: 0 },
    middle: partial.middle || { curl: 0.05, spread: 0 },
    ring: partial.ring || { curl: 0.05, spread: 0 },
    pinky: partial.pinky || { curl: 0.05, spread: 0 },
  };
}

const FIST = {
  thumb: { curl: 0.95, spread: 0.1 },
  index: { curl: 1.35, spread: 0 },
  middle: { curl: 1.38, spread: 0 },
  ring: { curl: 1.38, spread: 0 },
  pinky: { curl: 1.35, spread: 0 },
};

const OPEN_FLAT = {
  thumb: { curl: 0.08, spread: 0.25 },
  index: { curl: 0.04, spread: 0.06 },
  middle: { curl: 0.04, spread: 0 },
  ring: { curl: 0.05, spread: -0.05 },
  pinky: { curl: 0.06, spread: -0.1 },
};

const THUMBS_UP = {
  thumb: { curl: 0.0, spread: 0.45 },
  index: { curl: 1.35, spread: 0 },
  middle: { curl: 1.38, spread: 0 },
  ring: { curl: 1.38, spread: 0 },
  pinky: { curl: 1.35, spread: 0 },
};

const POINT_INDEX = {
  thumb: { curl: 1.0, spread: 0.1 },
  index: { curl: 0.02, spread: 0 },
  middle: { curl: 1.35, spread: 0 },
  ring: { curl: 1.38, spread: 0 },
  pinky: { curl: 1.35, spread: 0 },
};

const PEACE_V = {
  thumb: { curl: 1.0, spread: 0.1 },
  index: { curl: 0.02, spread: 0.18 },
  middle: { curl: 0.02, spread: -0.18 },
  ring: { curl: 1.35, spread: 0 },
  pinky: { curl: 1.35, spread: 0 },
};

const THREE_UP = {
  thumb: { curl: 0.9, spread: 0.1 },
  index: { curl: 0.02, spread: 0.15 },
  middle: { curl: 0.02, spread: 0 },
  ring: { curl: 0.02, spread: -0.15 },
  pinky: { curl: 1.35, spread: 0 },
};

const FOUR_UP = {
  thumb: { curl: 1.1, spread: -0.1 },
  index: { curl: 0.02, spread: 0.1 },
  middle: { curl: 0.02, spread: 0.03 },
  ring: { curl: 0.02, spread: -0.04 },
  pinky: { curl: 0.04, spread: -0.1 },
};

const CUPPED_C = {
  thumb: { curl: 0.35, spread: 0.35 },
  index: { curl: 0.55, spread: 0.03 },
  middle: { curl: 0.58, spread: 0 },
  ring: { curl: 0.6, spread: -0.02 },
  pinky: { curl: 0.62, spread: -0.05 },
};

const RING_O = {
  thumb: { curl: 0.72, spread: 0.15 },
  index: { curl: 0.92, spread: 0 },
  middle: { curl: 0.95, spread: 0 },
  ring: { curl: 0.96, spread: 0 },
  pinky: { curl: 0.95, spread: 0 },
};

const OK_F = {
  thumb: { curl: 0.72, spread: 0.1 },
  index: { curl: 0.95, spread: 0 },
  middle: { curl: 0.04, spread: 0.06 },
  ring: { curl: 0.04, spread: -0.02 },
  pinky: { curl: 0.05, spread: -0.08 },
};

// Whole-Word ISL Gesture Dictionary (Daily, Student, Corporate, Questions)
interface WordGestureDef {
  handsCount: 1 | 2;
  description: string;
  durationMs: number;
  frames: DualHandKeyframe[];
}

const WORD_GESTURES: Record<string, WordGestureDef> = {
  HELLO: {
    handsCount: 1,
    description: 'Open palm raised and waving gently side-to-side',
    durationMs: 1100,
    frames: [
      { right: makePose({ pos: [-0.25, -0.2, 0.15], rot: [0, 0, -0.22], ...OPEN_FLAT }), left: REST_LEFT },
      { right: makePose({ pos: [-0.15, -0.18, 0.15], rot: [0, 0, 0.25], ...OPEN_FLAT }), left: REST_LEFT },
    ],
  },
  HI: {
    handsCount: 1,
    description: 'Open palm gentle wave greeting',
    durationMs: 950,
    frames: [
      { right: makePose({ pos: [-0.25, -0.2, 0.15], rot: [0, 0, -0.2], ...OPEN_FLAT }), left: REST_LEFT },
      { right: makePose({ pos: [-0.15, -0.18, 0.15], rot: [0, 0, 0.22], ...OPEN_FLAT }), left: REST_LEFT },
    ],
  },
  NAMASTE: {
    handsCount: 2,
    description: 'Both open palms brought cleanly together upright at chest level',
    durationMs: 1200,
    frames: [
      {
        right: makePose({ pos: [-0.46, -0.32, 0.2], rot: [0.1, 1.15, -0.08], ...OPEN_FLAT }),
        left: makePose({ pos: [0.46, -0.32, 0.2], rot: [0.1, -1.15, 0.08], ...OPEN_FLAT }),
      },
      {
        right: makePose({ pos: [-0.42, -0.24, 0.25], rot: [0.15, 1.25, -0.05], ...OPEN_FLAT }),
        left: makePose({ pos: [0.42, -0.24, 0.25], rot: [0.15, -1.25, 0.05], ...OPEN_FLAT }),
      },
    ],
  },
  GOOD: {
    handsCount: 1,
    description: 'Right hand thumbs-up held affirmatively forward',
    durationMs: 950,
    frames: [
      { right: makePose({ pos: [-0.15, -0.35, 0.1], rot: [0, 1.15, -0.15], ...THUMBS_UP }), left: REST_LEFT },
      { right: makePose({ pos: [-0.15, -0.25, 0.32], rot: [0, 1.2, -0.1], ...THUMBS_UP }), left: REST_LEFT },
    ],
  },
  MORNING: {
    handsCount: 2,
    description: 'Left arm forms horizon while right flat palm rises upward like the sun',
    durationMs: 1200,
    frames: [
      {
        right: makePose({ pos: [-0.35, -0.58, 0.15], rot: [0.2, 0.2, 0], ...OPEN_FLAT }),
        left: makePose({ pos: [0.45, -0.62, 0.15], rot: [-1.1, 0, 1.3], ...OPEN_FLAT }),
      },
      {
        right: makePose({ pos: [-0.25, -0.05, 0.2], rot: [0.1, 0.15, 0], ...OPEN_FLAT }),
        left: makePose({ pos: [0.45, -0.62, 0.15], rot: [-1.1, 0, 1.3], ...OPEN_FLAT }),
      },
    ],
  },
  EVENING: {
    handsCount: 2,
    description: 'Right hand arcs gently downward over horizontal left arm (sunset)',
    durationMs: 1150,
    frames: [
      {
        right: makePose({ pos: [-0.25, -0.1, 0.15], rot: [0.4, 0.1, 0], ...OPEN_FLAT }),
        left: makePose({ pos: [0.45, -0.55, 0.15], rot: [-1.1, 0, 1.3], ...OPEN_FLAT }),
      },
      {
        right: makePose({ pos: [-0.25, -0.65, 0.2], rot: [0.9, 0.1, 0], ...OPEN_FLAT }),
        left: makePose({ pos: [0.45, -0.55, 0.15], rot: [-1.1, 0, 1.3], ...OPEN_FLAT }),
      },
    ],
  },
  THANK: {
    handsCount: 1,
    description: 'Flat palm starts near chin and sweeps gracefully forward toward listener',
    durationMs: 1050,
    frames: [
      { right: makePose({ pos: [-0.25, -0.05, 0.05], rot: [0.25, 0.15, 0], ...OPEN_FLAT }), left: REST_LEFT },
      { right: makePose({ pos: [-0.25, -0.32, 0.45], rot: [0.75, 0.15, 0], ...OPEN_FLAT }), left: REST_LEFT },
    ],
  },
  THANKS: {
    handsCount: 1,
    description: 'Flat palm sweeps forward from chin toward listener',
    durationMs: 1050,
    frames: [
      { right: makePose({ pos: [-0.25, -0.05, 0.05], rot: [0.25, 0.15, 0], ...OPEN_FLAT }), left: REST_LEFT },
      { right: makePose({ pos: [-0.25, -0.32, 0.45], rot: [0.75, 0.15, 0], ...OPEN_FLAT }), left: REST_LEFT },
    ],
  },
  WELCOME: {
    handsCount: 2,
    description: 'Both open hands palms upward sweeping inward toward self in invitation',
    durationMs: 1150,
    frames: [
      {
        right: makePose({ pos: [-0.95, -0.45, 0.45], rot: [-1.1, 0.25, 0], ...OPEN_FLAT }),
        left: makePose({ pos: [0.95, -0.45, 0.45], rot: [-1.1, -0.25, 0], ...OPEN_FLAT }),
      },
      {
        right: makePose({ pos: [-0.45, -0.4, 0.05], rot: [-1.0, 0.45, 0], ...OPEN_FLAT }),
        left: makePose({ pos: [0.45, -0.4, 0.05], rot: [-1.0, -0.45, 0], ...OPEN_FLAT }),
      },
    ],
  },
  YOU: {
    handsCount: 1,
    description: 'Index finger points cleanly forward toward listener',
    durationMs: 850,
    frames: [
      { right: makePose({ pos: [-0.3, -0.3, 0.15], rot: [0.85, 0.25, 0], ...POINT_INDEX }), left: REST_LEFT },
      { right: makePose({ pos: [-0.3, -0.3, 0.42], rot: [0.95, 0.25, 0], ...POINT_INDEX }), left: REST_LEFT },
    ],
  },
  YOUR: {
    handsCount: 1,
    description: 'Flat palm facing outward toward listener (possessive)',
    durationMs: 850,
    frames: [
      { right: makePose({ pos: [-0.15, -0.35, 0.15], rot: [0.1, 0, 0], ...OPEN_FLAT }), left: REST_LEFT },
      { right: makePose({ pos: [-0.15, -0.35, 0.45], rot: [0.1, 0, 0], ...OPEN_FLAT }), left: REST_LEFT },
    ],
  },
  I: {
    handsCount: 1,
    description: 'Index finger pointing inward toward chest (self)',
    durationMs: 850,
    frames: [
      { right: makePose({ pos: [-0.2, -0.35, 0.3], rot: [-1.1, 0.3, 0], ...POINT_INDEX }), left: REST_LEFT },
      { right: makePose({ pos: [-0.05, -0.35, -0.05], rot: [-1.25, 0.35, 0], ...POINT_INDEX }), left: REST_LEFT },
    ],
  },
  ME: {
    handsCount: 1,
    description: 'Index finger pointing inward toward chest (self)',
    durationMs: 850,
    frames: [
      { right: makePose({ pos: [-0.2, -0.35, 0.3], rot: [-1.1, 0.3, 0], ...POINT_INDEX }), left: REST_LEFT },
      { right: makePose({ pos: [-0.05, -0.35, -0.05], rot: [-1.25, 0.35, 0], ...POINT_INDEX }), left: REST_LEFT },
    ],
  },
  WE: {
    handsCount: 2,
    description: 'Both hands sweep across front chest space inclusively',
    durationMs: 1000,
    frames: [
      {
        right: makePose({ pos: [-0.55, -0.35, 0.2], rot: [0.8, 0.5, 0], ...POINT_INDEX }),
        left: makePose({ pos: [0.55, -0.35, 0.2], rot: [0.8, -0.5, 0], ...POINT_INDEX }),
      },
      {
        right: makePose({ pos: [-0.25, -0.35, 0.05], rot: [-0.9, 0.5, 0], ...POINT_INDEX }),
        left: makePose({ pos: [0.25, -0.35, 0.05], rot: [-0.9, -0.5, 0], ...POINT_INDEX }),
      },
    ],
  },
  THIS: {
    handsCount: 2,
    description: 'Right index points firmly down onto open left palm (demonstrative)',
    durationMs: 900,
    frames: [
      {
        right: makePose({ pos: [-0.15, -0.15, 0.25], rot: [1.5, 0, -0.2], ...POINT_INDEX }),
        left: makePose({ pos: [0.35, -0.55, 0.2], rot: [-1.25, 0, 0.1], ...OPEN_FLAT }),
      },
      {
        right: makePose({ pos: [0.15, -0.38, 0.22], rot: [1.75, 0, -0.25], ...POINT_INDEX }),
        left: makePose({ pos: [0.35, -0.55, 0.2], rot: [-1.25, 0, 0.1], ...OPEN_FLAT }),
      },
    ],
  },
  WHAT: {
    handsCount: 2,
    description: 'Both open palms turned upward, shaking gently side-to-side (WH-question)',
    durationMs: 1100,
    frames: [
      {
        right: makePose({ pos: [-0.72, -0.38, 0.25], rot: [-1.15, 0.2, 0.25], ...OPEN_FLAT }),
        left: makePose({ pos: [0.72, -0.38, 0.25], rot: [-1.15, -0.2, -0.25], ...OPEN_FLAT }),
      },
      {
        right: makePose({ pos: [-0.92, -0.32, 0.28], rot: [-1.1, 0.3, 0.45], ...OPEN_FLAT }),
        left: makePose({ pos: [0.92, -0.32, 0.28], rot: [-1.1, -0.3, -0.45], ...OPEN_FLAT }),
      },
    ],
  },
  HOW: {
    handsCount: 2,
    description: 'Both curved hands rotate smoothly outward into open palms',
    durationMs: 1100,
    frames: [
      {
        right: makePose({ pos: [-0.42, -0.38, 0.2], rot: [-0.2, 1.1, -0.3], ...CUPPED_C }),
        left: makePose({ pos: [0.42, -0.38, 0.2], rot: [-0.2, -1.1, 0.3], ...CUPPED_C }),
      },
      {
        right: makePose({ pos: [-0.65, -0.35, 0.3], rot: [-1.15, 0.2, 0.2], ...OPEN_FLAT }),
        left: makePose({ pos: [0.65, -0.35, 0.3], rot: [-1.15, -0.2, -0.2], ...OPEN_FLAT }),
      },
    ],
  },
  WHY: {
    handsCount: 1,
    description: 'Hand moves from forehead outward into Y-hand questioning pose',
    durationMs: 1050,
    frames: [
      { right: makePose({ pos: [-0.15, 0.25, 0.05], rot: [0.1, 0.4, 0], ...OPEN_FLAT }), left: REST_LEFT },
      {
        right: makePose({
          pos: [-0.45, -0.05, 0.42],
          rot: [0.4, 0.15, 0.2],
          thumb: { curl: 0, spread: 0.45 },
          index: { curl: 1.25 },
          middle: { curl: 1.3 },
          ring: { curl: 1.3 },
          pinky: { curl: 0.02, spread: -0.2 },
        }),
        left: REST_LEFT,
      },
    ],
  },
  WHEN: {
    handsCount: 2,
    description: 'Right index finger circles around upright left index finger',
    durationMs: 1100,
    frames: [
      {
        right: makePose({ pos: [-0.25, -0.22, 0.32], rot: [0.4, 0.4, -0.2], ...POINT_INDEX }),
        left: makePose({ pos: [0.25, -0.45, 0.2], rot: [0, -0.2, 0], ...POINT_INDEX }),
      },
      {
        right: makePose({ pos: [0.05, -0.25, 0.25], rot: [0.6, 0.1, -0.3], ...POINT_INDEX }),
        left: makePose({ pos: [0.25, -0.45, 0.2], rot: [0, -0.2, 0], ...POINT_INDEX }),
      },
    ],
  },
  WHERE: {
    handsCount: 1,
    description: 'Index finger upright shaking slightly side-to-side (location question)',
    durationMs: 950,
    frames: [
      { right: makePose({ pos: [-0.25, -0.3, 0.25], rot: [0, 0, -0.25], ...POINT_INDEX }), left: REST_LEFT },
      { right: makePose({ pos: [0.05, -0.3, 0.25], rot: [0, 0, 0.25], ...POINT_INDEX }), left: REST_LEFT },
    ],
  },
  DO: {
    handsCount: 2,
    description: 'Both curved hands alternating smoothly forward (action / doing)',
    durationMs: 1050,
    frames: [
      {
        right: makePose({ pos: [-0.52, -0.42, 0.25], rot: [-0.95, 0.15, 0], ...CUPPED_C }),
        left: makePose({ pos: [0.52, -0.42, 0.1], rot: [-0.95, -0.15, 0], ...CUPPED_C }),
      },
      {
        right: makePose({ pos: [-0.52, -0.42, 0.1], rot: [-0.95, 0.15, 0], ...CUPPED_C }),
        left: makePose({ pos: [0.52, -0.42, 0.25], rot: [-0.95, -0.15, 0], ...CUPPED_C }),
      },
    ],
  },
  WORK: {
    handsCount: 2,
    description: 'Both fists tap gently wrist-over-wrist (work / job / occupation)',
    durationMs: 1100,
    frames: [
      {
        right: makePose({ pos: [-0.2, -0.18, 0.22], rot: [0.9, 0.2, 0.3], ...FIST }),
        left: makePose({ pos: [0.2, -0.48, 0.18], rot: [0.9, -0.2, -0.3], ...FIST }),
      },
      {
        right: makePose({ pos: [-0.12, -0.3, 0.2], rot: [0.9, 0.2, 0.3], ...FIST }),
        left: makePose({ pos: [0.2, -0.48, 0.18], rot: [0.9, -0.2, -0.3], ...FIST }),
      },
    ],
  },
  JOB: {
    handsCount: 2,
    description: 'Both fists tap gently wrist-over-wrist (job / profession)',
    durationMs: 1100,
    frames: [
      {
        right: makePose({ pos: [-0.2, -0.18, 0.22], rot: [0.9, 0.2, 0.3], ...FIST }),
        left: makePose({ pos: [0.2, -0.48, 0.18], rot: [0.9, -0.2, -0.3], ...FIST }),
      },
      {
        right: makePose({ pos: [-0.12, -0.3, 0.2], rot: [0.9, 0.2, 0.3], ...FIST }),
        left: makePose({ pos: [0.2, -0.48, 0.18], rot: [0.9, -0.2, -0.3], ...FIST }),
      },
    ],
  },
  PROJECT: {
    handsCount: 2,
    description: 'Two hands outline plan/structure in shared workspace (project)',
    durationMs: 1150,
    frames: [
      {
        right: makePose({ pos: [-0.45, -0.3, 0.2], rot: [0.4, 0.8, 0], ...OPEN_FLAT }),
        left: makePose({ pos: [0.45, -0.45, 0.2], rot: [0.4, -0.8, 0], ...OPEN_FLAT }),
      },
      {
        right: makePose({ pos: [-0.45, -0.45, 0.4], rot: [0.7, 0.6, 0], ...OPEN_FLAT }),
        left: makePose({ pos: [0.45, -0.3, 0.4], rot: [0.7, -0.6, 0], ...OPEN_FLAT }),
      },
    ],
  },
  IMPORTANT: {
    handsCount: 2,
    description: 'Both F/OK hands arc upward and meet firmly at center (important / value)',
    durationMs: 1150,
    frames: [
      {
        right: makePose({ pos: [-0.65, -0.58, 0.2], rot: [0.2, 1.2, 0], ...OK_F }),
        left: makePose({ pos: [0.65, -0.58, 0.2], rot: [0.2, -1.2, 0], ...OK_F }),
      },
      {
        right: makePose({ pos: [-0.24, -0.18, 0.28], rot: [0.1, 1.35, 0], ...OK_F }),
        left: makePose({ pos: [0.24, -0.18, 0.28], rot: [0.1, -1.35, 0], ...OK_F }),
      },
    ],
  },
  MEETING: {
    handsCount: 2,
    description: 'Both curved hands with upright fingertips come together face-to-face',
    durationMs: 1150,
    frames: [
      {
        right: makePose({ pos: [-0.75, -0.38, 0.2], rot: [0, 1.35, 0], ...CUPPED_C }),
        left: makePose({ pos: [0.75, -0.38, 0.2], rot: [0, -1.35, 0], ...CUPPED_C }),
      },
      {
        right: makePose({ pos: [-0.26, -0.38, 0.25], rot: [0, 1.45, 0], ...CUPPED_C }),
        left: makePose({ pos: [0.26, -0.38, 0.25], rot: [0, -1.45, 0], ...CUPPED_C }),
      },
    ],
  },
  DISCUSS: {
    handsCount: 2,
    description: 'Both open hands gesture back-and-forth across each other (discussion)',
    durationMs: 1100,
    frames: [
      {
        right: makePose({ pos: [-0.5, -0.32, 0.25], rot: [-0.6, 0.6, 0], ...OPEN_FLAT }),
        left: makePose({ pos: [0.5, -0.48, 0.25], rot: [-0.6, -0.6, 0], ...OPEN_FLAT }),
      },
      {
        right: makePose({ pos: [-0.5, -0.48, 0.25], rot: [-0.6, 0.6, 0], ...OPEN_FLAT }),
        left: makePose({ pos: [0.5, -0.32, 0.25], rot: [-0.6, -0.6, 0], ...OPEN_FLAT }),
      },
    ],
  },
  EXPLAIN: {
    handsCount: 2,
    description: 'Both hands extend forward alternatingly (clarify / explain)',
    durationMs: 1100,
    frames: [
      {
        right: makePose({ pos: [-0.45, -0.35, 0.15], rot: [-0.3, 1.1, 0], ...OPEN_FLAT }),
        left: makePose({ pos: [0.45, -0.35, 0.4], rot: [-0.3, -1.1, 0], ...OPEN_FLAT }),
      },
      {
        right: makePose({ pos: [-0.45, -0.35, 0.4], rot: [-0.3, 1.1, 0], ...OPEN_FLAT }),
        left: makePose({ pos: [0.45, -0.35, 0.15], rot: [-0.3, -1.1, 0], ...OPEN_FLAT }),
      },
    ],
  },
  UNDERSTAND: {
    handsCount: 1,
    description: 'Index finger flicks cleanly upward near temple (comprehension)',
    durationMs: 950,
    frames: [
      { right: makePose({ pos: [-0.3, 0.15, 0.1], rot: [0.1, 0.6, 0], ...FIST }), left: REST_LEFT },
      { right: makePose({ pos: [-0.3, 0.18, 0.15], rot: [0.1, 0.6, 0], ...POINT_INDEX }), left: REST_LEFT },
    ],
  },
  LEARN: {
    handsCount: 2,
    description: 'Right hand gathers knowledge from open left palm up to forehead',
    durationMs: 1150,
    frames: [
      {
        right: makePose({ pos: [0.05, -0.35, 0.25], rot: [0.8, 0.2, 0], ...OPEN_FLAT }),
        left: makePose({ pos: [0.4, -0.55, 0.2], rot: [-1.25, 0, 0.15], ...OPEN_FLAT }),
      },
      {
        right: makePose({ pos: [-0.15, 0.15, 0.1], rot: [-0.2, 0.3, 0], ...RING_O }),
        left: makePose({ pos: [0.4, -0.55, 0.2], rot: [-1.25, 0, 0.15], ...OPEN_FLAT }),
      },
    ],
  },
  STUDENT: {
    handsCount: 2,
    description: 'Learn gesture followed by person indicator downward with both palms',
    durationMs: 1200,
    frames: [
      {
        right: makePose({ pos: [-0.15, 0.1, 0.15], rot: [-0.2, 0.3, 0], ...RING_O }),
        left: makePose({ pos: [0.4, -0.52, 0.2], rot: [-1.25, 0, 0.15], ...OPEN_FLAT }),
      },
      {
        right: makePose({ pos: [-0.45, -0.45, 0.2], rot: [0, 1.35, 0], ...OPEN_FLAT }),
        left: makePose({ pos: [0.45, -0.45, 0.2], rot: [0, -1.35, 0], ...OPEN_FLAT }),
      },
    ],
  },
  STUDY: {
    handsCount: 2,
    description: 'Right hand moves smoothly across open left palm (reading / studying)',
    durationMs: 1100,
    frames: [
      {
        right: makePose({ pos: [-0.2, -0.25, 0.3], rot: [0.6, 0.4, 0], ...OPEN_FLAT }),
        left: makePose({ pos: [0.35, -0.52, 0.22], rot: [-1.2, 0, 0.2], ...OPEN_FLAT }),
      },
      {
        right: makePose({ pos: [0.15, -0.3, 0.3], rot: [0.6, 0.4, 0], ...OPEN_FLAT }),
        left: makePose({ pos: [0.35, -0.52, 0.22], rot: [-1.2, 0, 0.2], ...OPEN_FLAT }),
      },
    ],
  },
  HELP: {
    handsCount: 2,
    description: 'Right thumbs-up fist resting on open left palm, lifting upward',
    durationMs: 1100,
    frames: [
      {
        right: makePose({ pos: [0.05, -0.25, 0.24], rot: [0, 1.2, -0.1], ...THUMBS_UP }),
        left: makePose({ pos: [0.22, -0.58, 0.22], rot: [-1.3, 0, 0.1], ...OPEN_FLAT }),
      },
      {
        right: makePose({ pos: [0.05, 0.05, 0.24], rot: [0, 1.2, -0.1], ...THUMBS_UP }),
        left: makePose({ pos: [0.22, -0.28, 0.22], rot: [-1.3, 0, 0.1], ...OPEN_FLAT }),
      },
    ],
  },
  PLEASE: {
    handsCount: 1,
    description: 'Flat palm circles politely on chest',
    durationMs: 1000,
    frames: [
      { right: makePose({ pos: [-0.2, -0.3, 0.05], rot: [-0.25, 0.4, 0], ...OPEN_FLAT }), left: REST_LEFT },
      { right: makePose({ pos: [0.08, -0.4, 0.05], rot: [-0.25, 0.4, 0], ...OPEN_FLAT }), left: REST_LEFT },
    ],
  },
  SORRY: {
    handsCount: 1,
    description: 'Closed fist circles gently over chest (apology)',
    durationMs: 1000,
    frames: [
      { right: makePose({ pos: [-0.18, -0.32, 0.08], rot: [-0.2, 0.3, 0], ...FIST }), left: REST_LEFT },
      { right: makePose({ pos: [0.05, -0.4, 0.08], rot: [-0.2, 0.3, 0], ...FIST }), left: REST_LEFT },
    ],
  },
  YES: {
    handsCount: 1,
    description: 'Closed fist nods downward affirmatively',
    durationMs: 850,
    frames: [
      { right: makePose({ pos: [-0.15, -0.32, 0.2], rot: [0, 0, 0], ...FIST }), left: REST_LEFT },
      { right: makePose({ pos: [-0.15, -0.38, 0.25], rot: [0.75, 0, 0], ...FIST }), left: REST_LEFT },
    ],
  },
  NO: {
    handsCount: 1,
    description: 'Index & middle fingers snap down to thumb',
    durationMs: 850,
    frames: [
      { right: makePose({ pos: [-0.15, -0.32, 0.2], rot: [0.35, 0.2, 0], ...PEACE_V }), left: REST_LEFT },
      { right: makePose({ pos: [-0.15, -0.32, 0.22], rot: [0.45, 0.2, 0], ...RING_O }), left: REST_LEFT },
    ],
  },
  FINE: {
    handsCount: 1,
    description: 'Open 5 hand taps lightly forward from chest',
    durationMs: 900,
    frames: [
      { right: makePose({ pos: [-0.1, -0.35, 0.05], rot: [0, 1.35, 0], ...OPEN_FLAT }), left: REST_LEFT },
      { right: makePose({ pos: [-0.1, -0.32, 0.25], rot: [0, 1.35, 0], ...OPEN_FLAT }), left: REST_LEFT },
    ],
  },
  NICE: {
    handsCount: 2,
    description: 'Right palm slides cleanly across left palm',
    durationMs: 1000,
    frames: [
      {
        right: makePose({ pos: [0.05, -0.35, 0.25], rot: [1.1, 0, 0], ...OPEN_FLAT }),
        left: makePose({ pos: [0.35, -0.52, 0.22], rot: [-1.25, 0, 0.15], ...OPEN_FLAT }),
      },
      {
        right: makePose({ pos: [0.45, -0.35, 0.38], rot: [1.1, 0, 0], ...OPEN_FLAT }),
        left: makePose({ pos: [0.35, -0.52, 0.22], rot: [-1.25, 0, 0.15], ...OPEN_FLAT }),
      },
    ],
  },
  MEET: {
    handsCount: 2,
    description: 'Both upright index fingers come together facing each other',
    durationMs: 1000,
    frames: [
      {
        right: makePose({ pos: [-0.65, -0.35, 0.2], rot: [0, 1.2, 0], ...POINT_INDEX }),
        left: makePose({ pos: [0.65, -0.35, 0.2], rot: [0, -1.2, 0], ...POINT_INDEX }),
      },
      {
        right: makePose({ pos: [-0.16, -0.35, 0.24], rot: [0, 1.2, 0], ...POINT_INDEX }),
        left: makePose({ pos: [0.16, -0.35, 0.24], rot: [0, -1.2, 0], ...POINT_INDEX }),
      },
    ],
  },
  LOVE: {
    handsCount: 1,
    description: 'Thumb, index, and pinky extended cleanly (ILY gesture)',
    durationMs: 1000,
    frames: [
      {
        right: makePose({
          pos: [-0.15, -0.3, 0.2],
          rot: [0, 0, 0],
          thumb: { curl: 0, spread: 0.45 },
          index: { curl: 0.02, spread: 0.08 },
          middle: { curl: 1.35 },
          ring: { curl: 1.35 },
          pinky: { curl: 0.02, spread: -0.18 },
        }),
        left: REST_LEFT,
      },
    ],
  },
  GOODBYE: {
    handsCount: 1,
    description: 'Open upright palm waves warmly side-to-side',
    durationMs: 1100,
    frames: [
      { right: makePose({ pos: [-0.25, -0.25, 0.2], rot: [0, 0, -0.22], ...OPEN_FLAT }), left: REST_LEFT },
      { right: makePose({ pos: [-0.15, -0.25, 0.2], rot: [0, 0, 0.25], ...OPEN_FLAT }), left: REST_LEFT },
    ],
  },
  BYE: {
    handsCount: 1,
    description: 'Open palm gentle parting wave',
    durationMs: 950,
    frames: [
      { right: makePose({ pos: [-0.25, -0.25, 0.2], rot: [0, 0, -0.2], ...OPEN_FLAT }), left: REST_LEFT },
      { right: makePose({ pos: [-0.15, -0.25, 0.2], rot: [0, 0, 0.2], ...OPEN_FLAT }), left: REST_LEFT },
    ],
  },
  NEED: {
    handsCount: 1,
    description: 'Bent index finger dips downward firmly (need / must)',
    durationMs: 850,
    frames: [
      { right: makePose({ pos: [-0.15, -0.25, 0.2], rot: [0.3, 0, 0], index: { curl: 0.7 }, thumb: { curl: 0.9 }, middle: { curl: 1.35 }, ring: { curl: 1.35 }, pinky: { curl: 1.35 } }), left: REST_LEFT },
      { right: makePose({ pos: [-0.15, -0.4, 0.25], rot: [0.85, 0, 0], index: { curl: 0.7 }, thumb: { curl: 0.9 }, middle: { curl: 1.35 }, ring: { curl: 1.35 }, pinky: { curl: 1.35 } }), left: REST_LEFT },
    ],
  },
  WANT: {
    handsCount: 2,
    description: 'Both curved hands draw gently inward toward body',
    durationMs: 1000,
    frames: [
      {
        right: makePose({ pos: [-0.6, -0.35, 0.45], rot: [-1.1, 0.2, 0], ...CUPPED_C }),
        left: makePose({ pos: [0.6, -0.35, 0.45], rot: [-1.1, -0.2, 0], ...CUPPED_C }),
      },
      {
        right: makePose({ pos: [-0.5, -0.4, 0.12], rot: [-1.0, 0.25, 0], ...CUPPED_C }),
        left: makePose({ pos: [0.5, -0.4, 0.12], rot: [-1.0, -0.25, 0], ...CUPPED_C }),
      },
    ],
  },
  WATER: {
    handsCount: 1,
    description: 'Three fingers (W) tap lightly near chin/lips',
    durationMs: 950,
    frames: [
      { right: makePose({ pos: [-0.05, -0.05, 0.1], rot: [0, 0.7, 0], ...THREE_UP }), left: REST_LEFT },
      { right: makePose({ pos: [-0.02, -0.05, -0.02], rot: [0, 0.7, 0], ...THREE_UP }), left: REST_LEFT },
    ],
  },
  HOME: {
    handsCount: 2,
    description: 'Both flat hands angle together forming a roof peak',
    durationMs: 1050,
    frames: [
      {
        right: makePose({ pos: [-0.36, -0.25, 0.2], rot: [0, 1.1, -0.55], ...OPEN_FLAT }),
        left: makePose({ pos: [0.36, -0.25, 0.2], rot: [0, -1.1, 0.55], ...OPEN_FLAT }),
      },
    ],
  },
  NAME: {
    handsCount: 2,
    description: 'Right two fingers tap twice gently across left two fingers',
    durationMs: 1000,
    frames: [
      {
        right: makePose({ pos: [-0.2, -0.22, 0.25], rot: [1.1, 0.2, -0.3], ...PEACE_V }),
        left: makePose({ pos: [0.25, -0.45, 0.2], rot: [1.1, -0.4, 0.3], ...PEACE_V }),
      },
      {
        right: makePose({ pos: [-0.08, -0.35, 0.22], rot: [1.1, 0.2, -0.3], ...PEACE_V }),
        left: makePose({ pos: [0.25, -0.45, 0.2], rot: [1.1, -0.4, 0.3], ...PEACE_V }),
      },
    ],
  },
};

// Synonyms that map cleanly onto base ISL gestures
const WORD_SYNONYMS: Record<string, string> = {
  DOING: 'DO',
  DID: 'DO',
  WORKED: 'WORK',
  WORKING: 'WORK',
  OCCUPATION: 'JOB',
  CAREER: 'JOB',
  PROFESSION: 'JOB',
  ROLE: 'JOB',
  PROJECTS: 'PROJECT',
  IMPORTANCE: 'IMPORTANT',
  ESSENTIAL: 'IMPORTANT',
  EXPLAINING: 'EXPLAIN',
  CLARIFY: 'EXPLAIN',
  UNDERSTOOD: 'UNDERSTAND',
  LEARNING: 'LEARN',
  STUDENTS: 'STUDENT',
  STUDYING: 'STUDY',
  DISCUSSING: 'DISCUSS',
  MEETINGS: 'MEETING',
  HELPING: 'HELP',
  THANKYOU: 'THANK',
  OKAY: 'GOOD',
  OK: 'GOOD',
  GREAT: 'GOOD',
  WELL: 'FINE',
  MY: 'I',
  MEETINGYOU: 'MEET',
};

// Anatomically modeled ISL A-Z & 0-9 Alphabet Poses (using 2 hands for 2-hand ISL letters!)
const ALPHABET_POSES: Record<string, WordGestureDef> = {
  A: {
    handsCount: 2,
    description: 'ISL "A": Left flat palm open, right fist/index touches thumb base',
    durationMs: 700,
    frames: [{
      right: makePose({ pos: [-0.28, -0.35, 0.22], rot: [0.3, 0.9, -0.2], ...THUMBS_UP }),
      left: makePose({ pos: [0.35, -0.45, 0.2], rot: [-1.1, -0.3, 0.2], ...OPEN_FLAT }),
    }],
  },
  B: {
    handsCount: 2,
    description: 'ISL "B": Both open hands facing forward with thumbs touching',
    durationMs: 700,
    frames: [{
      right: makePose({ pos: [-0.32, -0.38, 0.22], rot: [0, 0.2, 0], ...FOUR_UP }),
      left: makePose({ pos: [0.32, -0.38, 0.22], rot: [0, -0.2, 0], ...FOUR_UP }),
    }],
  },
  C: {
    handsCount: 1,
    description: 'ISL "C": Curved hand forming clean open C shape',
    durationMs: 700,
    frames: [{ right: makePose({ pos: [0, -0.35, 0.2], rot: [0, 0.9, 0], ...CUPPED_C }), left: REST_LEFT }],
  },
  D: {
    handsCount: 2,
    description: 'ISL "D": Upright left index finger with curved right hand closing the loop',
    durationMs: 700,
    frames: [{
      right: makePose({ pos: [-0.28, -0.35, 0.22], rot: [0.1, 0.8, 0], ...CUPPED_C }),
      left: makePose({ pos: [0.22, -0.4, 0.2], rot: [0, -0.2, 0], ...POINT_INDEX }),
    }],
  },
  E: {
    handsCount: 2,
    description: 'ISL "E": Right curled fingers rest across open left hand',
    durationMs: 700,
    frames: [{
      right: makePose({ pos: [-0.15, -0.32, 0.25], rot: [0.6, 0.5, 0], ...CUPPED_C }),
      left: makePose({ pos: [0.32, -0.48, 0.2], rot: [-1.1, 0, 0.2], ...OPEN_FLAT }),
    }],
  },
  F: {
    handsCount: 2,
    description: 'ISL "F": Two index fingers crossed horizontally across each other',
    durationMs: 700,
    frames: [{
      right: makePose({ pos: [-0.18, -0.3, 0.26], rot: [0.9, 0.3, -0.5], ...PEACE_V }),
      left: makePose({ pos: [0.25, -0.42, 0.2], rot: [0.9, -0.3, 0.5], ...PEACE_V }),
    }],
  },
  G: {
    handsCount: 2,
    description: 'ISL "G": Both fists stacked neatly one above the other',
    durationMs: 700,
    frames: [{
      right: makePose({ pos: [-0.08, -0.18, 0.24], rot: [0.2, 0.4, 0], ...FIST }),
      left: makePose({ pos: [0.08, -0.52, 0.2], rot: [0.2, -0.4, 0], ...FIST }),
    }],
  },
  H: {
    handsCount: 2,
    description: 'ISL "H": Right flat hand slides smoothly across open left palm',
    durationMs: 700,
    frames: [{
      right: makePose({ pos: [-0.05, -0.35, 0.26], rot: [1.0, 0.1, 0], ...OPEN_FLAT }),
      left: makePose({ pos: [0.3, -0.5, 0.2], rot: [-1.2, 0, 0.1], ...OPEN_FLAT }),
    }],
  },
  I: {
    handsCount: 1,
    description: 'ISL "I": Pinky finger extended upright cleanly',
    durationMs: 650,
    frames: [{
      right: makePose({ pos: [0, -0.35, 0.2], rot: [0, 0, 0], thumb: { curl: 0.9 }, index: { curl: 1.35 }, middle: { curl: 1.35 }, ring: { curl: 1.35 }, pinky: { curl: 0.02 } }),
      left: REST_LEFT,
    }],
  },
  J: {
    handsCount: 1,
    description: 'ISL "J": Pinky finger traces clean J curve',
    durationMs: 750,
    frames: [
      { right: makePose({ pos: [-0.1, -0.25, 0.2], rot: [0, 0, 0], thumb: { curl: 0.9 }, index: { curl: 1.35 }, middle: { curl: 1.35 }, ring: { curl: 1.35 }, pinky: { curl: 0.02 } }), left: REST_LEFT },
      { right: makePose({ pos: [0.15, -0.45, 0.25], rot: [0.3, 0, 0.3], thumb: { curl: 0.9 }, index: { curl: 1.35 }, middle: { curl: 1.35 }, ring: { curl: 1.35 }, pinky: { curl: 0.02 } }), left: REST_LEFT },
    ],
  },
  K: {
    handsCount: 2,
    description: 'ISL "K": Hooked right index meets upright left index finger',
    durationMs: 700,
    frames: [{
      right: makePose({ pos: [-0.22, -0.32, 0.24], rot: [0.1, 0.6, -0.4], ...PEACE_V }),
      left: makePose({ pos: [0.22, -0.4, 0.2], rot: [0, -0.2, 0], ...POINT_INDEX }),
    }],
  },
  L: {
    handsCount: 1,
    description: 'ISL "L": Thumb and index extended at 90-degree L shape',
    durationMs: 650,
    frames: [{
      right: makePose({ pos: [0, -0.35, 0.2], rot: [0, 0, 0], thumb: { curl: 0, spread: 0.5 }, index: { curl: 0.02 }, middle: { curl: 1.35 }, ring: { curl: 1.35 }, pinky: { curl: 1.35 } }),
      left: REST_LEFT,
    }],
  },
  M: {
    handsCount: 2,
    description: 'ISL "M": Three fingers of right hand rest across open left palm',
    durationMs: 700,
    frames: [{
      right: makePose({ pos: [-0.08, -0.3, 0.26], rot: [1.1, 0.3, -0.2], ...THREE_UP }),
      left: makePose({ pos: [0.28, -0.52, 0.2], rot: [-1.2, 0, 0.15], ...OPEN_FLAT }),
    }],
  },
  N: {
    handsCount: 2,
    description: 'ISL "N": Two fingers of right hand rest across open left palm',
    durationMs: 700,
    frames: [{
      right: makePose({ pos: [-0.08, -0.3, 0.26], rot: [1.1, 0.3, -0.2], ...PEACE_V }),
      left: makePose({ pos: [0.28, -0.52, 0.2], rot: [-1.2, 0, 0.15], ...OPEN_FLAT }),
    }],
  },
  O: {
    handsCount: 1,
    description: 'ISL "O": All fingers curve smoothly into closed O ring',
    durationMs: 650,
    frames: [{ right: makePose({ pos: [0, -0.35, 0.2], rot: [0, 0.7, 0], ...RING_O }), left: REST_LEFT }],
  },
  P: {
    handsCount: 2,
    description: 'ISL "P": Right thumb-index circle touches upright left index tip',
    durationMs: 700,
    frames: [{
      right: makePose({ pos: [-0.22, -0.25, 0.24], rot: [0.2, 0.5, -0.3], ...OK_F }),
      left: makePose({ pos: [0.22, -0.4, 0.2], rot: [0, -0.2, 0], ...POINT_INDEX }),
    }],
  },
  Q: {
    handsCount: 2,
    description: 'ISL "Q": Right index hooks onto left thumb-index loop',
    durationMs: 700,
    frames: [{
      right: makePose({ pos: [-0.2, -0.32, 0.24], rot: [0.5, 0.5, 0], ...POINT_INDEX }),
      left: makePose({ pos: [0.24, -0.4, 0.2], rot: [0, -0.6, 0], ...RING_O }),
    }],
  },
  R: {
    handsCount: 2,
    description: 'ISL "R": Curved right index rests in open left palm',
    durationMs: 700,
    frames: [{
      right: makePose({ pos: [-0.1, -0.32, 0.26], rot: [0.8, 0.3, 0], thumb: { curl: 0.9 }, index: { curl: 0.6 }, middle: { curl: 1.35 }, ring: { curl: 1.35 }, pinky: { curl: 1.35 } }),
      left: makePose({ pos: [0.28, -0.52, 0.2], rot: [-1.2, 0, 0.15], ...OPEN_FLAT }),
    }],
  },
  S: {
    handsCount: 2,
    description: 'ISL "S": Both pinkies interlock cleanly in front',
    durationMs: 700,
    frames: [{
      right: makePose({ pos: [-0.22, -0.35, 0.22], rot: [0.2, 0.6, -0.2], ...FIST }),
      left: makePose({ pos: [0.22, -0.38, 0.22], rot: [0.2, -0.6, 0.2], ...FIST }),
    }],
  },
  T: {
    handsCount: 2,
    description: 'ISL "T": Right index touches side of open left palm forming T',
    durationMs: 700,
    frames: [{
      right: makePose({ pos: [-0.2, -0.35, 0.24], rot: [0.8, 0.8, 0], ...POINT_INDEX }),
      left: makePose({ pos: [0.28, -0.48, 0.2], rot: [-1.1, 0, 0.1], ...OPEN_FLAT }),
    }],
  },
  U: {
    handsCount: 1,
    description: 'ISL "U": Index and middle fingers extended together upright',
    durationMs: 650,
    frames: [{
      right: makePose({ pos: [0, -0.35, 0.2], rot: [0, 0, 0], thumb: { curl: 1.0 }, index: { curl: 0.02, spread: 0 }, middle: { curl: 0.02, spread: 0 }, ring: { curl: 1.35 }, pinky: { curl: 1.35 } }),
      left: REST_LEFT,
    }],
  },
  V: {
    handsCount: 1,
    description: 'ISL "V": Index and middle fingers spread into V shape',
    durationMs: 650,
    frames: [{ right: makePose({ pos: [0, -0.35, 0.2], rot: [0, 0, 0], ...PEACE_V }), left: REST_LEFT }],
  },
  W: {
    handsCount: 2,
    description: 'ISL "W": Both open hands interlock angled gently in W shape',
    durationMs: 700,
    frames: [{
      right: makePose({ pos: [-0.28, -0.35, 0.22], rot: [0.2, 0.5, -0.25], ...OPEN_FLAT }),
      left: makePose({ pos: [0.28, -0.35, 0.22], rot: [0.2, -0.5, 0.25], ...OPEN_FLAT }),
    }],
  },
  X: {
    handsCount: 2,
    description: 'ISL "X": Both index fingers crossed cleanly in X shape',
    durationMs: 700,
    frames: [{
      right: makePose({ pos: [-0.14, -0.32, 0.24], rot: [0.2, 0.3, -0.55], ...POINT_INDEX }),
      left: makePose({ pos: [0.14, -0.32, 0.2], rot: [0.2, -0.3, 0.55], ...POINT_INDEX }),
    }],
  },
  Y: {
    handsCount: 2,
    description: 'ISL "Y": Right thumb-pinky Y hand rests on left thumb-index bridge',
    durationMs: 700,
    frames: [{
      right: makePose({ pos: [-0.2, -0.3, 0.24], rot: [0.3, 0.4, -0.2], thumb: { curl: 0, spread: 0.4 }, index: { curl: 1.3 }, middle: { curl: 1.35 }, ring: { curl: 1.35 }, pinky: { curl: 0.02 } }),
      left: makePose({ pos: [0.28, -0.45, 0.2], rot: [-0.8, -0.4, 0.2], ...OPEN_FLAT }),
    }],
  },
  Z: {
    handsCount: 2,
    description: 'ISL "Z": Right hand angled forward against open left palm',
    durationMs: 700,
    frames: [{
      right: makePose({ pos: [-0.15, -0.28, 0.26], rot: [0.5, 0.8, -0.3], ...OPEN_FLAT }),
      left: makePose({ pos: [0.25, -0.48, 0.2], rot: [-1.1, -0.2, 0.2], ...OPEN_FLAT }),
    }],
  },
  '0': { handsCount: 1, description: 'Number 0', durationMs: 650, frames: [{ right: makePose({ pos: [0, -0.35, 0.2], rot: [0, 0.6, 0], ...RING_O }), left: REST_LEFT }] },
  '1': { handsCount: 1, description: 'Number 1', durationMs: 650, frames: [{ right: makePose({ pos: [0, -0.35, 0.2], rot: [0, 0, 0], ...POINT_INDEX }), left: REST_LEFT }] },
  '2': { handsCount: 1, description: 'Number 2', durationMs: 650, frames: [{ right: makePose({ pos: [0, -0.35, 0.2], rot: [0, 0, 0], ...PEACE_V }), left: REST_LEFT }] },
  '3': { handsCount: 1, description: 'Number 3', durationMs: 650, frames: [{ right: makePose({ pos: [0, -0.35, 0.2], rot: [0, 0, 0], ...THREE_UP }), left: REST_LEFT }] },
  '4': { handsCount: 1, description: 'Number 4', durationMs: 650, frames: [{ right: makePose({ pos: [0, -0.35, 0.2], rot: [0, 0, 0], ...FOUR_UP }), left: REST_LEFT }] },
  '5': { handsCount: 1, description: 'Number 5', durationMs: 650, frames: [{ right: makePose({ pos: [0, -0.35, 0.2], rot: [0, 0, 0], ...OPEN_FLAT }), left: REST_LEFT }] },
  '6': { handsCount: 1, description: 'Number 6', durationMs: 650, frames: [{ right: makePose({ pos: [0, -0.35, 0.2], rot: [0, 0, 0], thumb: { curl: 0.7 }, index: { curl: 0.04 }, middle: { curl: 0.04 }, ring: { curl: 0.04 }, pinky: { curl: 0.9 } }), left: REST_LEFT }] },
  '7': { handsCount: 1, description: 'Number 7', durationMs: 650, frames: [{ right: makePose({ pos: [0, -0.35, 0.2], rot: [0, 0, 0], thumb: { curl: 0.7 }, index: { curl: 0.04 }, middle: { curl: 0.04 }, ring: { curl: 0.9 }, pinky: { curl: 0.04 } }), left: REST_LEFT }] },
  '8': { handsCount: 1, description: 'Number 8', durationMs: 650, frames: [{ right: makePose({ pos: [0, -0.35, 0.2], rot: [0, 0, 0], thumb: { curl: 0.7 }, index: { curl: 0.04 }, middle: { curl: 0.9 }, ring: { curl: 0.04 }, pinky: { curl: 0.04 } }), left: REST_LEFT }] },
  '9': { handsCount: 1, description: 'Number 9', durationMs: 650, frames: [{ right: makePose({ pos: [0, -0.35, 0.2], rot: [0, 0, 0], ...OK_F }), left: REST_LEFT }] },
};

// Stop-words dropped naturally in Indian Sign Language Topic-Comment grammar
const ISL_STOP_WORDS = new Set(['IS', 'ARE', 'AM', 'WAS', 'WERE', 'THE', 'A', 'AN', 'OF', 'KIND', 'TO', 'FOR', 'IN', 'ON', 'AT', 'BE']);
const WH_QUESTIONS = new Set(['WHAT', 'HOW', 'WHY', 'WHEN', 'WHERE', 'WHO']);

/**
 * Reorders an English sentence into natural ISL Gloss order:
 * e.g. "What are you doing?" -> ["YOU", "DO", "WHAT"]
 *      "Why this project is important?" -> ["THIS", "PROJECT", "IMPORTANT", "WHY"]
 *      "What kind of job you do?" -> ["YOU", "JOB", "DO", "WHAT"]
 */
export function convertEnglishToISLGloss(sentence: string): string[] {
  const words = sentence
    .toUpperCase()
    .replace(/[^A-Z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);

  const mainTokens: string[] = [];
  const whTokens: string[] = [];

  for (const w of words) {
    if (ISL_STOP_WORDS.has(w)) continue;
    const mapped = WORD_SYNONYMS[w] || w;
    if (WH_QUESTIONS.has(mapped)) {
      whTokens.push(mapped);
    } else {
      mainTokens.push(mapped);
    }
  }

  return [...mainTokens, ...whTokens];
}

export function buildSignPlan(
  sentence: string,
  mode: 'smart' | 'fingerspell' = 'smart'
): ISLTranslationPlan {
  const clean = sentence.trim() || 'Hello';
  const rawWords = clean
    .toUpperCase()
    .replace(/[^A-Z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);

  const gloss = mode === 'smart' ? convertEnglishToISLGloss(clean) : rawWords;
  const steps: SignAnimationStep[] = [];
  let counter = 0;

  for (const token of gloss) {
    if (mode === 'smart' && WORD_GESTURES[token]) {
      const def = WORD_GESTURES[token];
      steps.push({
        id: `step_${counter++}_${token}`,
        token,
        glossLabel: token,
        type: 'word',
        handsCount: def.handsCount,
        description: def.description,
        durationMs: def.durationMs,
        frames: def.frames,
      });
      continue;
    }

    // Spell unknown/custom words letter-by-letter cleanly with ISL 2-hand/1-hand alphabet
    for (const ch of Array.from(token)) {
      const alpha = ALPHABET_POSES[ch];
      if (alpha) {
        steps.push({
          id: `step_${counter++}_${ch}`,
          token: ch,
          glossLabel: `${token} (${ch})`,
          type: 'letter',
          handsCount: alpha.handsCount,
          description: alpha.description,
          durationMs: alpha.durationMs,
          frames: alpha.frames,
        });
      }
    }
  }

  return {
    originalSentence: clean,
    islGloss: gloss,
    steps,
  };
}
